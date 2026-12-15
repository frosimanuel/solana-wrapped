import { DEATH_SILENCE_DAYS, DEATH_VOLUME_USD } from "./constants";
import { dayIndexOfDate, dayIndexOfSeconds, dayIndexToIso, deathDate, deathProvenance, prepareCandles } from "./death";
import type { QuietGap, TokenStatus, TokenStatusInput } from "./types";

function emptyStatus(status: TokenStatus["status"], provenance: string): TokenStatus {
  return {
    status,
    diedOn: null,
    revivedOn: null,
    silentDays: null,
    daysDead: null,
    previousDeaths: [],
    diedOnGraduationDay: false,
    deathDayVolumeUsd: null,
    provenance,
  };
}

/**
 * alive | dead | zombie | dust | unknown | unpriced (spec 1.2 rules 2-8).
 * Zombie: alive now, but a quiet gap of 30+ days ended on or after the user's first interaction.
 */
export function tokenStatus(input: TokenStatusInput): TokenStatus {
  const thresholdUsd = input.thresholdUsd ?? DEATH_VOLUME_USD;
  const provenance = deathProvenance(thresholdUsd, DEATH_SILENCE_DAYS, input.asOf);

  if (input.inCap === false) return emptyStatus("unpriced", provenance);

  const death = deathDate(input.candles, { thresholdUsd, asOf: input.asOf });
  if (death.kind === "unknown") return emptyStatus("unknown", provenance);
  if (death.kind === "dust") return emptyStatus("dust", provenance);

  if (death.kind === "dead") {
    const previousDeaths: readonly QuietGap[] = death.gaps;
    const completedDay =
      input.launchpadCompletedAt === undefined ? null : dayIndexOfDate(input.launchpadCompletedAt);
    const onlyCandleDay = onlyQualifyingDay(input, thresholdUsd);
    const isGraduationDayOnly =
      death.qualifyingCount === 1 && completedDay !== null && onlyCandleDay === completedDay;
    const deathDay = dayIndexOfDate(input.asOf) - (death.daysSilent ?? 0);
    const ownLastDay = input.lastInteraction === undefined ? null : dayIndexOfDate(input.lastInteraction);
    // Rule 2 of lib/report/consistency.ts: a wallet trade after the death date means not dead for this wallet,
    // the same exclusion /autopsy applies ("death-date-before-a-wallet-trade").
    const isTradedAfterDeath = ownLastDay !== null && ownLastDay > deathDay;
    if (isTradedAfterDeath) return emptyStatus("alive", provenance);
    const daysDead = dayIndexOfDate(input.asOf) - deathDay;
    if (daysDead < DEATH_SILENCE_DAYS) return emptyStatus("alive", provenance);
    return {
      status: "dead",
      diedOn: dayIndexToIso(deathDay),
      revivedOn: null,
      silentDays: null,
      daysDead,
      previousDeaths,
      diedOnGraduationDay: isGraduationDayOnly,
      deathDayVolumeUsd: death.lastQualifyingVolumeUsd,
      provenance,
    };
  }

  const firstDay = dayIndexOfDate(input.firstInteraction);
  const revivedAfterFirstTouch = death.gaps.filter((g) => Date.parse(`${g.revivedOn}T00:00:00Z`) / 86400000 >= firstDay);
  if (revivedAfterFirstTouch.length > 0) {
    const gap = revivedAfterFirstTouch[revivedAfterFirstTouch.length - 1];
    return {
      status: "zombie",
      diedOn: gap!.diedOn,
      revivedOn: gap!.revivedOn,
      silentDays: gap!.silentDays,
      daysDead: null,
      previousDeaths: [],
      diedOnGraduationDay: false,
      deathDayVolumeUsd: null,
      provenance,
    };
  }

  return { ...emptyStatus("alive", provenance), deathDayVolumeUsd: null };
}

function onlyQualifyingDay(input: TokenStatusInput, thresholdUsd: number): number | null {
  const usable = prepareCandles(input.candles, input.asOf).filter((c) => c[5] >= thresholdUsd);
  if (usable.length !== 1) return null;
  return dayIndexOfSeconds(usable[0]![0]);
}

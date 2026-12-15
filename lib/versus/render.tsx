import type { ReactElement } from "react";
import { ATTRIBUTION_LOGO_RATIO, ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { FIELDS } from "@/lib/design/fields";
import { fontFamily, fontWeights } from "@/lib/design/tokens";
import { displayFamily } from "@/lib/card/fonts";
import type { RoundId, Side, VersusResult } from "./compare";
import { BRAND_NAME } from "@/lib/content/brand";

export const VERSUS_IMAGE_WIDTH = 1200;
export const VERSUS_IMAGE_HEIGHT = 630;

const BASE = FIELDS.night.field;
const INK = FIELDS.night.ink;
const ACCENT = FIELDS.night.accent;
const RULE = "rgba(243, 234, 215, 0.22)";
const INK_SOFT = "rgba(243, 234, 215, 0.78)";
const PAD = 56;
const MAX_AWARDS = 3;

export interface VersusAward {
  readonly title: string;
  readonly handle: string;
  /** The figure that earned it, as the round prints it ("14x", "$9,672"). */
  readonly figure: string;
  readonly isRoast: boolean;
}

/** Which titles lead the image: money and the best trade before activity counts, the fumble before the rest. */
const AWARD_ORDER: readonly RoundId[] = ["year-result", "best-trade", "vs-sol", "left-on-table", "graveyard", "volume", "trades", "active-days"];
const ROAST_ORDER: readonly RoundId[] = ["left-on-table", "year-result", "graveyard", "vs-sol", "active-days"];

function rank(order: readonly RoundId[], id: RoundId): number {
  const i = order.indexOf(id);
  return i === -1 ? order.length : i;
}

/** The awards worth printing: winners' titles first, then roasts, at most three. */
export function headlineAwards(result: VersusResult, max: number = MAX_AWARDS): readonly VersusAward[] {
  const handleOf = (side: Side): string => (side === "a" ? result.a.handle : result.b.handle);
  const other = (side: Side): Side => (side === "a" ? "b" : "a");
  const figureOf = (round: VersusResult["rounds"][number], side: Side): string => (side === "a" ? round.a.text : round.b.text);
  const decided = result.rounds.filter((r) => r.winner !== "tie");
  const awards: VersusAward[] = [];
  const roasts: VersusAward[] = [];
  for (const round of [...decided].sort((x, y) => rank(AWARD_ORDER, x.id) - rank(AWARD_ORDER, y.id))) {
    if (round.winner === "tie" || round.award === null) continue;
    awards.push({ title: round.award, handle: handleOf(round.winner), figure: figureOf(round, round.winner), isRoast: false });
  }
  for (const round of [...decided].sort((x, y) => rank(ROAST_ORDER, x.id) - rank(ROAST_ORDER, y.id))) {
    if (round.winner === "tie" || round.roast === null) continue;
    const loser = other(round.winner);
    roasts.push({ title: round.roast, handle: handleOf(loser), figure: figureOf(round, loser), isRoast: true });
  }
  // One roast always makes the cut when there is one: self-mockery is what gets shared.
  const firstRoast = roasts[0];
  const room = firstRoast === undefined ? max : max - 1;
  const head = awards.slice(0, room);
  // The side that lost the match still gets its best trophy on the card when it won a round,
  // so both friends see their name on the image they pass around.
  const missing = awards.find((award) => !head.some((h) => h.handle === award.handle));
  const covered = missing === undefined || room === 0 ? head : [...head.slice(0, room - 1), missing];
  return firstRoast === undefined ? covered : [...covered, firstRoast];
}

function PlayerBlock({ handle, persona, align, isWinner }: { readonly handle: string; readonly persona: string | null; readonly align: "flex-start" | "flex-end"; readonly isWinner: boolean }): ReactElement {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align, width: 360 }}>
      <div style={{ display: "flex", fontSize: 34, color: isWinner ? ACCENT : INK }}>{handle}</div>
      {persona === null ? null : <div style={{ display: "flex", fontSize: 24, color: INK_SOFT, marginTop: 6 }}>{persona}</div>}
    </div>
  );
}

/** The versus share image tree for ImageResponse. Flexbox and inline styles only; null result draws the empty match. */
export function VersusTree({ result, handles, logoSrc }: { readonly result: VersusResult | null; readonly handles: readonly [string, string]; readonly logoSrc?: string }): ReactElement {
  const awards = result === null ? [] : headlineAwards(result);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: VERSUS_IMAGE_WIDTH,
        height: VERSUS_IMAGE_HEIGHT,
        padding: PAD,
        backgroundColor: BASE,
        color: INK,
        fontFamily,
        fontWeight: fontWeights.extrabold,
      }}
    >
      <div style={{ display: "flex", fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color: INK_SOFT }}>{`${BRAND_NAME} 2026 · Head to head`}</div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 40 }}>
        <PlayerBlock handle={result?.a.handle ?? handles[0]} persona={result?.a.persona ?? null} align="flex-start" isWinner={result?.winner === "a"} />
        <div style={{ display: "flex", fontFamily: displayFamily, fontWeight: 400, fontSize: 150, lineHeight: 1 }}>
          {result === null ? "VS" : `${result.score.a}:${result.score.b}`}
        </div>
        <PlayerBlock handle={result?.b.handle ?? handles[1]} persona={result?.b.persona ?? null} align="flex-end" isWinner={result?.winner === "b"} />
      </div>

      <div style={{ display: "flex", fontSize: 34, marginTop: 24, color: INK }}>
        {result === null ? "Two wallets, one year, same rules." : result.verdict}
      </div>

      <div style={{ display: "flex", flexDirection: "column", marginTop: 20, flexGrow: 1 }}>
        {awards.map((award) => (
          <div key={`${award.title}-${award.handle}`} style={{ display: "flex", justifyContent: "space-between", borderTop: `2px solid ${RULE}`, paddingTop: 10, paddingBottom: 10, fontSize: 26 }}>
            <div style={{ display: "flex", fontFamily: displayFamily, fontWeight: 400, textTransform: "uppercase", color: award.isRoast ? INK_SOFT : ACCENT }}>{award.title}</div>
            <div style={{ display: "flex", color: INK_SOFT }}>{`${award.figure} · ${award.handle}`}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", fontSize: 20, color: INK_SOFT }}>
        {logoSrc === undefined ? (
          <div style={{ display: "flex" }}>{ATTRIBUTION_TEXT}</div>
        ) : (
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", marginRight: 12 }}>{ATTRIBUTION_PREFIX}</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoSrc} height={28} width={Math.round(28 * ATTRIBUTION_LOGO_RATIO)} alt="CoinGecko API" />
          </div>
        )}
      </div>
    </div>
  );
}

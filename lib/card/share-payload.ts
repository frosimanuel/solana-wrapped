import type { ArchetypeId } from "@/lib/slides/archetype";
import { reportLabelPool, toSlideViewModel, type SlideView, type SlideViewModel } from "@/lib/slides/view-model";
import { fitLabel, sourceLabel } from "@/lib/content/token-label";
import type { TokenRef } from "@/lib/report/extras-schema";
import { reconcileReport } from "@/lib/report/consistency";
import { MAX_LABEL_LENGTH, sanitizeLabel } from "@/lib/report/sanitize";
import { topTokenLabelFor } from "@/lib/slides/copy";
import { isRecentCut } from "@/lib/slides/beats/shared";
import type { Report } from "@/lib/report/types";

/** The moments the share card can lead with (lib/card/model.ts picks one). All optional: a thin report has few. */
export interface ShareMoments {
  /**
   * The priced sell-then-climb with the most dollars left behind: the same sale the what-if slide leads with (D-037).
   * `split` is true when the same token was also sold on other days, so the card says "the part you sold".
   */
  readonly missed?: {
    readonly symbol: string;
    readonly multiple: number;
    readonly soldAt: string;
    readonly missedUsd?: number;
    readonly split?: boolean;
  };
  /** The priced sell-then-fall with the biggest saving. */
  readonly dodged?: {
    readonly symbol: string;
    readonly soldAt: string;
    readonly dropPct?: number;
    readonly savedUsd?: number;
    readonly died: boolean;
    /** The death date (never before the sale, lib/report/consistency.ts). Absent on shares stored before Dec 9. */
    readonly diedAt?: string;
  };
  readonly win?: { readonly symbol: string; readonly multiple: number; readonly profitUsd: number; readonly soldAt?: string };
  /** Your result against holding SOL over the same window (extras.solStory). */
  readonly sol?: { readonly yourResultUsd: number; readonly holdSolResultUsd: number };
  /** The top row of "Still in your wallet" when that screen is in the deck and it is not SOL: what you kept. */
  readonly held?: { readonly symbol: string; readonly valueUsd: number };
}

/**
 * The archetype the card slide shows (D-049), frozen at share time so the image says what the slide said. Absent on
 * shares stored before it existed: the poster then leads with its headline instead (never a guessed archetype).
 */
export interface ShareArchetype {
  readonly id: ArchetypeId;
  readonly title: string;
}

export interface SharePayload {
  readonly address: string;
  readonly year: 2026;
  readonly generatedAt: string;
  readonly tradeCount?: number;
  /** Sold-only profit. Kept for share links stored before `resultUsd` existed; new payloads carry both. */
  readonly realizedPnlUsd?: number;
  /** The card slide's result: sold plus still held (`extras.pnlTotalUsd`), else the realized figure. */
  readonly resultUsd?: number;
  readonly graveyard: { readonly count: number; readonly symbols: readonly string[] };
  readonly percentile?: { readonly metric: string; readonly percentile: number; readonly sampleSize: number };
  readonly counterfactual?: { readonly peakMultiple: number; readonly soldAt: string };
  /** History cap reached: the report covers `truncatedFrom` (else January 1) to this day (ISO date). Absent for a complete report. */
  readonly truncatedAt?: string;
  /** First day a cut report covers when the cut kept the newest transactions (ISO date). Absent: it starts January 1. */
  readonly truncatedFrom?: string;
  /** Text of the best-moment punchline, the same one the slides show. */
  readonly bestMoment: string | null;
  /** The percentile sample's method ("placeholder" or the real one). Null when no percentile is shared. */
  readonly percentileMethod: string | null;
  /**
   * The swap-count leader (lib/report/consistency.ts) and its label ("Most swaps", or "Only token" for a one-token
   * year). Shares stored before Dec 9 have no label: theirs was the top by dollars, shown as "Top token".
   */
  readonly topToken: { readonly symbol: string; readonly mint: string; readonly label?: string } | null;
  readonly archetype?: ShareArchetype;
  readonly moments?: ShareMoments;
  readonly createdAt: number;
}

const MAX_SYMBOLS = 3;

/**
 * R4-07/08: the name a payload carries for a token is its report-wide label (the one the slides show, mint suffix
 * included when the ticker is shared or a copycat), unmasked, cleaned and within the stored label length. The card
 * masks and caps it for its own layout (lib/card/model.ts) and keeps the suffix whole.
 */
function shareName(pool: readonly TokenRef[], token: { readonly symbol: string; readonly mint?: string }): string {
  // D-061: stored unmasked (the card masks it at display); the suffix survives the stored length cap.
  return fitLabel(sourceLabel({ symbol: sanitizeLabel(token.symbol), ...(token.mint === undefined ? {} : { mint: token.mint }) }, pool), MAX_LABEL_LENGTH);
}

function slideOf<K extends SlideView["key"]>(vm: SlideViewModel, key: K): Extract<SlideView, { key: K }> | undefined {
  return vm.slides.find((s): s is Extract<SlideView, { key: K }> => s.key === key);
}

/** The archetype the persona slide shows, read from the same deck (one pick, so the image says what the slide said). */
function buildArchetype(vm: SlideViewModel, tradeCount: number | undefined): ShareArchetype | undefined {
  // No totals section is a zero-activity report: the slide has no card data, so there is nothing to name.
  if (tradeCount === undefined || tradeCount === 0) return undefined;
  const persona = slideOf(vm, "persona")?.data;
  if (persona === null || persona === undefined) return undefined;
  return { id: persona.archetype.id, title: persona.archetype.title };
}

/**
 * Which moments a deck screen shows, so the card never leads with a sale, a trade or a SOL figure no earlier screen
 * put in front of the reader (R3: the farmer's card led with an SKR sale no slide had shown).
 */
interface ShownMoments {
  readonly saleKind: "missed" | "dodged" | null;
  readonly win: boolean;
  readonly sol: boolean;
  readonly held: { readonly symbol: string; readonly valueUsd: number } | null;
}

const SOL_SYMBOLS: ReadonlySet<string> = new Set(["SOL", "WSOL"]);

function shownMoments(vm: SlideViewModel, report: Report, pool: readonly TokenRef[]): ShownMoments {
  const whatIf = slideOf(vm, "what-if")?.data ?? null;
  const solYear = slideOf(vm, "solyear")?.data ?? null;
  const tradesData = slideOf(vm, "trades")?.data ?? null;
  const isHeldShown = slideOf(vm, "held") !== undefined;
  const topHolding = report.extras?.holdings?.top.slice().sort((a, b) => b.valueUsd - a.valueUsd)[0];
  const isTokenHolding = topHolding !== undefined && !SOL_SYMBOLS.has(topHolding.token.symbol.toUpperCase());
  const held = isHeldShown && isTokenHolding && topHolding !== undefined ? { symbol: shareName(pool, topHolding.token), valueUsd: topHolding.valueUsd } : null;
  return {
    saleKind: whatIf?.kind ?? null,
    win: tradesData?.win !== null && tradesData?.win !== undefined,
    sol: (whatIf !== null && whatIf.sol !== null) || (solYear !== null && solYear.comparison !== null),
    held,
  };
}

function buildMoments(report: Report, shown: ShownMoments, pool: readonly TokenRef[]): ShareMoments | undefined {
  const extras = report.extras;
  if (extras === undefined) return undefined;
  let missed: ShareMoments["missed"];
  let dodged: ShareMoments["dodged"];
  let bestSaved = -1;
  let bestMissedUsd = -1;
  let missedCf: (typeof extras.counterfactuals)[number] | undefined;
  for (const cf of extras.counterfactuals) {
    if (!cf.priced) continue;
    // Same pick as the what-if slide (pickCounterfactuals): the sale with the most dollars left behind.
    if (cf.kind === "missed" && cf.missedUsd !== undefined && cf.missedUsd > bestMissedUsd) {
      bestMissedUsd = cf.missedUsd;
      missedCf = cf;
    }
    const saved = cf.savedUsd ?? 0;
    if (cf.kind === "dodged" && saved > bestSaved) {
      bestSaved = saved;
      dodged = {
        symbol: shareName(pool, cf.token),
        soldAt: cf.soldAt,
        ...(cf.dropPct === undefined ? {} : { dropPct: cf.dropPct }),
        ...(cf.savedUsd === undefined ? {} : { savedUsd: cf.savedUsd }),
        died: cf.diedAt !== undefined,
        ...(cf.diedAt === undefined ? {} : { diedAt: cf.diedAt }),
      };
    }
  }
  if (missedCf !== undefined && missedCf.multiple !== undefined) {
    const chosen = missedCf;
    const isSameToken = (other: typeof chosen): boolean => (chosen.token.mint === undefined ? other.token.symbol === chosen.token.symbol : other.token.mint === chosen.token.mint);
    const isSplit = extras.counterfactuals.some((other) => other.kind === "missed" && other.priced && isSameToken(other) && other.soldAt.slice(0, 10) !== chosen.soldAt.slice(0, 10));
    missed = {
      symbol: shareName(pool, chosen.token),
      multiple: chosen.multiple ?? 0,
      soldAt: chosen.soldAt,
      missedUsd: chosen.missedUsd,
      ...(isSplit ? { split: true } : {}),
    };
  }
  if (shown.saleKind !== "missed") missed = undefined;
  if (shown.saleKind !== "dodged") dodged = undefined;
  const win = extras.win?.realized === true && shown.win ? extras.win : undefined;
  const moments: ShareMoments = {
    ...(missed === undefined ? {} : { missed }),
    ...(dodged === undefined ? {} : { dodged }),
    ...(win === undefined
      ? {}
      : {
          win: {
            symbol: shareName(pool, win.token),
            multiple: win.multiple,
            profitUsd: win.profitUsd,
            ...(win.soldAt === undefined ? {} : { soldAt: win.soldAt }),
          },
        }),
    ...(extras.solStory === undefined || !shown.sol
      ? {}
      : { sol: { yourResultUsd: extras.solStory.yourResultUsd, holdSolResultUsd: extras.solStory.holdSolResultUsd } }),
    ...(shown.held === null ? {} : { held: shown.held }),
  };
  return Object.keys(moments).length === 0 ? undefined : moments;
}

/**
 * Derived only from the finished report held server-side; the client supplies nothing but the job id. Pure, with no
 * secrets and no I/O, so it is not `server-only`: the card slide builds the same model from the report it already
 * holds, which is what keeps the slide and the image saying one thing (D-042).
 */
export function buildSharePayload(reportArg: Report, now: number): SharePayload {
  // The same reconciled report the slides read, so the card and the deck name one top token and one death date.
  const report = reconcileReport(reportArg);
  // R4-07: the same report-wide pool the slides label from, so the card names each mint as the deck does.
  const pool = reportLabelPool(report);
  let tradeCount: number | undefined;
  let realizedPnlUsd: number | undefined;
  let graveyardCount = 0;
  let symbols: string[] = [];
  let percentile: SharePayload["percentile"];
  let counterfactual: SharePayload["counterfactual"];
  let percentileMethod: string | null = null;

  for (const slide of report.sections) {
    if (slide.kind === "totals") {
      tradeCount = slide.tradeCount;
      realizedPnlUsd = slide.realizedPnlUsd;
    } else if (slide.kind === "graveyard") {
      graveyardCount = slide.tokens.length;
      symbols = slide.tokens.slice(0, MAX_SYMBOLS).map((t) => shareName(pool, t));
    } else if (slide.kind === "percentile") {
      // A hidden percentile (placeholder sample in production) is never shared.
      if (slide.hidden !== true) {
        percentile = { metric: slide.metric, percentile: slide.percentile, sampleSize: slide.sampleSize };
        percentileMethod = slide.method ?? (slide.placeholder === true ? "placeholder" : null);
      }
    } else if (counterfactual === undefined) {
      counterfactual = { peakMultiple: slide.peakMultiple, soldAt: slide.soldAt };
    }
  }

  const top = report.extras?.totals.topToken;
  const tokenCount = report.extras?.totals.tokenCount ?? 0;
  const topToken = top?.mint === undefined ? null : { symbol: shareName(pool, top), mint: top.mint, label: topTokenLabelFor(tokenCount) };

  // The deck the slides show, so the card's lead and title point only at what a screen showed.
  const vm = toSlideViewModel(report);
  const moments = buildMoments(report, shownMoments(vm, report, pool), pool);
  // R4-05: the card names the stones in the order the graveyard screen (and the persona reason) shows them.
  const stoneMints = (slideOf(vm, "graveyard")?.data?.tombstones ?? []).flatMap((t) => (t.token.mint === undefined ? [] : [t.token.mint]));
  const graveSlide = report.sections.find((s) => s.kind === "graveyard");
  if (stoneMints.length > 0 && graveSlide?.kind === "graveyard") {
    const byMint = new Map(graveSlide.tokens.map((t) => [t.mint, t]));
    symbols = stoneMints.slice(0, MAX_SYMBOLS).flatMap((m) => {
      const dead = byMint.get(m);
      return dead === undefined ? [] : [shareName(pool, dead)];
    });
  }
  const archetype = buildArchetype(vm, tradeCount);
  // The card slide shows this figure (view-model: `extras.pnlTotalUsd ?? totals.realizedPnlUsd`), so the image does too.
  const resultUsd = report.extras?.pnlTotalUsd ?? realizedPnlUsd;

  return {
    address: report.address,
    year: report.year,
    generatedAt: report.generatedAt,
    ...(tradeCount === undefined ? {} : { tradeCount }),
    ...(realizedPnlUsd === undefined ? {} : { realizedPnlUsd }),
    ...(resultUsd === undefined ? {} : { resultUsd }),
    graveyard: { count: graveyardCount, symbols },
    ...(percentile === undefined ? {} : { percentile }),
    ...(counterfactual === undefined ? {} : { counterfactual }),
    ...(report.extras?.coverage?.truncatedAt === undefined ? {} : { truncatedAt: report.extras.coverage.truncatedAt }),
    ...(report.extras !== undefined && isRecentCut(report.extras) ? { truncatedFrom: report.extras.coverage.windowStart } : {}),
    bestMoment: report.bestMoment?.text ?? null,
    percentileMethod,
    topToken,
    ...(archetype === undefined ? {} : { archetype }),
    ...(moments === undefined ? {} : { moments }),
    createdAt: now,
  };
}

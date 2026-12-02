import { formatCount, formatDate, formatDuration, formatMoney, formatMultiple, truncateDisplay } from "@/lib/content/format";
import { bestMoment, selectDeck } from "@/lib/content/select";
import type { PunchlineContext, PunchlineFields, SelectedPunchline, SlideKey } from "@/lib/content/types";
import type { Provenance, Report } from "@/lib/report/types";
import { SLIDE_COPY, SOL_PROVENANCE_LINE } from "@/lib/slides/copy";
import type { SlideExtras, TokenRef } from "@/lib/slides/extras";
import type { SlideMetrics } from "@/lib/slides/metrics";

const PERIOD_YEAR = 2026;
const YEAR_END = Date.UTC(PERIOD_YEAR, 11, 31, 23, 59, 59);
const TOKEN_CHIP_MAX = 12;
const MAX_TOMBSTONES = 5;

export interface TokenView {
  /** Display symbol, already truncated. */
  readonly symbol: string;
  readonly mint?: string;
  readonly logoUrl?: string;
}

export interface DrawerEntry {
  readonly source: "coingecko" | "helius";
  readonly endpoint: string;
  readonly method?: string;
  readonly window?: string;
}

export interface ProvenanceView {
  /** The two-sentence "How we computed this" text from slides-copy.md. */
  readonly summary: string;
  readonly entries: readonly DrawerEntry[];
}

interface Common<K extends SlideKey> {
  readonly key: K;
  readonly label: string;
  readonly headline: string;
  readonly subline: string;
  readonly provenance: ProvenanceView;
  readonly punchlines: readonly SelectedPunchline[];
  /** Non-null when the slide has no data: show this sentence instead of numbers. */
  readonly emptyText: string | null;
}

export type IntroSlide = Common<"intro"> & { readonly data: { readonly shortAddress: string; readonly period: string; readonly teaser: string } | null };
export type TotalsSlide = Common<"totals"> & {
  readonly data: { readonly trades: string; readonly tokens: string; readonly volume: string; readonly topToken: TokenView | null } | null;
};
export type BusiestDaySlide = Common<"busiest-day"> & {
  readonly data: { readonly date: string; readonly trades: string; readonly volume: string; readonly busiestHour: string; readonly topToken: TokenView | null } | null;
};
export type TradeView = {
  readonly token: TokenView;
  readonly bought: string;
  readonly sold: string | null;
  readonly held: string;
  readonly amount: string;
  readonly multiple: string | null;
  readonly realized: boolean;
};
export type BiggestWinSlide = Common<"biggest-win"> & { readonly data: TradeView | null };
export type BiggestLossSlide = Common<"biggest-loss"> & { readonly data: TradeView | null };
export interface CounterfactualItem {
  readonly token: TokenView;
  readonly priced: boolean;
  readonly soldOn: string;
  readonly peakOn: string | null;
  readonly daysBetween: string | null;
  readonly rise: string | null;
  readonly leftOnTable: string | null;
}
export type CounterfactualSlide = Common<"counterfactual"> & {
  readonly data: { readonly items: readonly CounterfactualItem[]; readonly vsSol: { readonly label: string; readonly ahead: boolean } | null } | null;
};
export interface Tombstone {
  readonly token: TokenView;
  readonly firstTraded: string | null;
  readonly lastActive: string;
  readonly lived: string | null;
}
export type GraveyardSlide = Common<"graveyard"> & {
  readonly data: { readonly count: string; readonly tombstones: readonly Tombstone[]; readonly moreCount: number } | null;
};
export interface PercentileBar {
  readonly key: "trades" | "volume" | "profit" | "tokens";
  readonly label: string;
  readonly topPct: number;
  readonly text: string;
  readonly note: string | null;
}
export type PercentileSlide = Common<"percentile"> & {
  readonly data: {
    readonly headlineRank: string;
    readonly topPct: number;
    readonly metricLabel: string;
    readonly bars: readonly PercentileBar[];
    readonly sample: string;
    readonly collected: string | null;
  } | null;
};
export type AirdropsAndFeesSlide = Common<"airdrops-and-fees"> & {
  readonly data: {
    readonly airdrops: { readonly count: string; readonly value: string; readonly best: string | null } | null;
    readonly fees: { readonly usd: string; readonly sol: string; readonly failed: string; readonly tips: string | null } | null;
  } | null;
};
export type SolStorySlide = Common<"sol-story"> & {
  readonly data: {
    readonly solRange: string;
    readonly solChange: string;
    readonly yours: string;
    readonly ifSol: string;
    readonly difference: string;
    readonly ahead: boolean;
    /** D-018: shown with the slide wherever the SOL comparison appears. */
    readonly provenanceLine: string;
  } | null;
};
export type ClosingSlide = Common<"closing-card"> & {
  readonly data: { readonly trades: string; readonly tokens: string; readonly result: string; readonly resultIsGain: boolean | null } | null;
};
export type ShareCardSlide = Common<"share-card"> & {
  readonly data: { readonly moment: string; readonly stats: readonly string[]; readonly shortAddress: string; readonly period: string } | null;
};

export type SlideView =
  | IntroSlide
  | TotalsSlide
  | BusiestDaySlide
  | BiggestWinSlide
  | BiggestLossSlide
  | CounterfactualSlide
  | GraveyardSlide
  | PercentileSlide
  | AirdropsAndFeesSlide
  | SolStorySlide
  | ClosingSlide
  | ShareCardSlide;

export interface Banners {
  readonly fallbackMode: boolean;
  readonly sharingOff: boolean;
  readonly pricedTopTokens: number | null;
  /** Formatted date ("September 1") or null. */
  readonly truncatedAt: string | null;
}

export interface SlideViewModel {
  readonly address: string;
  readonly shortAddress: string;
  readonly period: string;
  readonly slides: readonly SlideView[];
  readonly banners: Banners;
  readonly metrics: SlideMetrics;
  readonly bestMoment: SelectedPunchline | null;
}

/** `Ab3d...x9Qz`: first 4, three dots, last 4. */
export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function periodLabel(generatedAt: string): string {
  const generated = Date.parse(generatedAt);
  const isYearOver = !Number.isNaN(generated) && generated > YEAR_END;
  return isYearOver ? `${PERIOD_YEAR}` : `${PERIOD_YEAR} so far`;
}

function token(ref: TokenRef): TokenView {
  return { symbol: truncateDisplay(ref.symbol, TOKEN_CHIP_MAX), mint: ref.mint, logoUrl: ref.logoUrl };
}

function plural(n: number, one: string, many: string): string {
  return `${formatCount(n)} ${n === 1 ? one : many}`;
}

function date(iso: string): string {
  return formatDate(iso, PERIOD_YEAR);
}

const BAR_LABELS = {
  trades: "number of trades",
  volume: "trading volume",
  profit: "profit",
  tokens: "tokens tried",
} as const;

function metricLabel(metric: string): string {
  if (metric === "trades" || metric === "volume" || metric === "profit" || metric === "tokens") return BAR_LABELS[metric];
  return metric;
}

function entriesFrom(...items: readonly (Provenance | undefined)[]): DrawerEntry[] {
  const out: DrawerEntry[] = [];
  for (const p of items) {
    if (p === undefined) continue;
    out.push({ source: p.source, endpoint: p.endpoint, method: p.method, window: p.window });
  }
  return out;
}

// Endpoint names used when a slide has no provenance in the Report yet. Both appear in docs/research.
const DEFAULT_ENTRIES: readonly DrawerEntry[] = [
  { source: "helius", endpoint: "getTransactionsForAddress", method: "Your swaps, one per transaction", window: "Jan 1 to today, UTC" },
  { source: "coingecko", endpoint: "/onchain/networks/solana/tokens/{mint}/ohlcv/day", method: "Daily closing price on the day of each trade", window: "Jan 1 to today, UTC" },
];

function sectionOf<K extends Report["sections"][number]["kind"]>(report: Report, kind: K): Extract<Report["sections"][number], { kind: K }> | undefined {
  return report.sections.find((s): s is Extract<Report["sections"][number], { kind: K }> => s.kind === kind);
}

function symbolForMint(mint: string, extras: SlideExtras | undefined): string {
  const cf = extras?.counterfactuals.find((c) => c.token.mint === mint);
  if (cf) return cf.token.symbol;
  return shortAddress(mint);
}

function topPctFrom(percentile: number): number {
  return Math.max(1, Math.round(100 - percentile));
}

interface Derived {
  readonly metrics: SlideMetrics;
  readonly fields: PunchlineFields;
  readonly slideFields: NonNullable<PunchlineContext["slideFields"]>;
}

function derive(report: Report, extras: SlideExtras | undefined, topPct: { value: number; label: string; tokensTopPct: number | null } | null): Derived {
  const m: Record<string, number | boolean> = {};
  const totals = sectionOf(report, "totals");
  const graveyard = sectionOf(report, "graveyard");
  if (totals) m["totals.swaps"] = totals.tradeCount;
  if (extras) {
    m["totals.volumeUsd"] = extras.totals.volumeUsd;
    m["totals.activeDays"] = extras.totals.activeDays;
    if (extras.busiest) m["busiest.swaps"] = extras.busiest.swaps;
    const pnl = extras.pnlTotalUsd ?? totals?.realizedPnlUsd;
    if (pnl !== undefined) m["pnl.totalUsd"] = pnl;
    if (extras.pnlUnrealizedShare !== undefined) m["pnl.unrealizedShare"] = extras.pnlUnrealizedShare;
    if (extras.solStory) m["pnl.vsSolUsd"] = extras.solStory.yourResultUsd - extras.solStory.holdSolResultUsd;
    if (extras.win) {
      m["win.usd"] = extras.win.profitUsd;
      m["win.multiple"] = extras.win.multiple;
      m["win.holdDays"] = extras.win.holdDays;
    }
    // Known once the totals are known: the loss analysis ran, it found a loss or it did not.
    m["loss.exists"] = extras.loss !== undefined;
    if (extras.loss) m["loss.usd"] = extras.loss.lossUsd;
    const priced = extras.counterfactuals.filter((c) => c.priced && c.missedUsd !== undefined);
    m["counterfactual.sellCount"] = extras.counterfactuals.length;
    const best = [...priced].sort((a, b) => (b.missedUsd ?? 0) - (a.missedUsd ?? 0))[0];
    m["counterfactual.missedUsd"] = best?.missedUsd ?? 0;
    if (best?.daysBetween !== undefined) {
      m["counterfactual.daysEarly"] = best.daysBetween;
      m["counterfactual.sellToPeakDays"] = best.daysBetween;
    }
    if (best?.multiple !== undefined) {
      m["counterfactual.multiple"] = best.multiple;
      m["counterfactual.sellMultipleOfPeak"] = 1 / best.multiple;
    }
    if (extras.airdrops) {
      m["airdrops.count"] = extras.airdrops.count;
      m["airdrops.valueUsd"] = extras.airdrops.valueUsd;
    }
    if (extras.fees) {
      m["fees.usd"] = extras.fees.usd;
      m["fees.failedCount"] = extras.fees.failedCount;
      // D-018: tip detection is not implemented, so a 0 is "unknown", never a stat.
      if (extras.fees.tipsUsd > 0) m["fees.tipsUsd"] = extras.fees.tipsUsd;
    }
    if (extras.graveyardDetails.length > 0) {
      const lives = extras.graveyardDetails.map((d) => d.livedDays);
      m["graveyard.shortestLifeDays"] = Math.min(...lives);
      m["graveyard.longestLifeDays"] = Math.max(...lives);
    }
  }
  if (graveyard) m["graveyard.deadCount"] = graveyard.tokens.length;
  if (topPct) {
    m["percentile.bestTopPct"] = topPct.value;
    if (topPct.tokensTopPct !== null) m["percentile.tokens.topPct"] = topPct.tokensTopPct;
  }

  const fields: Record<string, number | string> = {};
  if (totals) fields.swaps = totals.tradeCount;
  if (extras) {
    fields.tokens = extras.totals.tokenCount;
    fields.volume = extras.totals.volumeUsd;
    fields.activeDays = extras.totals.activeDays;
    if (extras.totals.topToken) fields.topToken = extras.totals.topToken.symbol;
  }

  const slideFields: Record<string, PunchlineFields> = {};
  if (extras?.busiest) {
    slideFields["busiest-day"] = {
      busiestDate: extras.busiest.date,
      busiestSwaps: extras.busiest.swaps,
      ...(extras.busiest.topToken ? { topToken: extras.busiest.topToken.symbol } : {}),
    };
  }
  if (extras?.win) {
    slideFields["biggest-win"] = {
      token: extras.win.token.symbol,
      profit: extras.win.profitUsd,
      multiple: extras.win.multiple,
      holdDays: extras.win.holdDays,
    };
  }
  if (extras?.loss) slideFields["biggest-loss"] = { token: extras.loss.token.symbol, loss: extras.loss.lossUsd };
  if (extras) {
    const priced = extras.counterfactuals.filter((c) => c.priced && c.missedUsd !== undefined);
    const best = [...priced].sort((a, b) => (b.missedUsd ?? 0) - (a.missedUsd ?? 0))[0];
    if (best) {
      slideFields.counterfactual = {
        token: best.token.symbol,
        saleDate: best.soldAt,
        ...(best.daysBetween !== undefined ? { daysEarly: best.daysBetween, days: best.daysBetween } : {}),
        ...(best.multiple !== undefined ? { multiple: best.multiple } : {}),
        ...(best.missedUsd !== undefined ? { missed: best.missedUsd } : {}),
      };
    }
  }
  if (graveyard && graveyard.tokens[0]) {
    const first = graveyard.tokens[0];
    const lives = extras?.graveyardDetails.map((d) => d.livedDays) ?? [];
    slideFields.graveyard = {
      token: first.symbol,
      deathDate: first.deathDate,
      deadCount: graveyard.tokens.length,
      ...(lives.length > 0 ? { shortLife: Math.min(...lives), longLife: Math.max(...lives) } : {}),
    };
  }
  if (topPct) {
    slideFields.percentile = {
      topPct: topPct.value,
      metricLabel: topPct.label,
      sampleSize: sectionOf(report, "percentile")?.sampleSize ?? 0,
    };
  }
  if (extras?.airdrops || extras?.fees) {
    slideFields["airdrops-and-fees"] = {
      ...(extras.airdrops ? { airdropCount: extras.airdrops.count, airdropValue: extras.airdrops.valueUsd } : {}),
      ...(extras.fees ? { fees: extras.fees.usd, feesSol: extras.fees.sol, failed: extras.fees.failedCount, ...(extras.fees.tipsUsd > 0 ? { tips: extras.fees.tipsUsd } : {}) } : {}),
    };
  }
  if (extras?.solStory) {
    slideFields["sol-story"] = { vsSol: Math.abs(extras.solStory.yourResultUsd - extras.solStory.holdSolResultUsd) };
  }
  if (extras?.win) slideFields["closing-card"] = { profit: extras.win.profitUsd };
  const pnlTotal = extras?.pnlTotalUsd ?? totals?.realizedPnlUsd;
  if (pnlTotal !== undefined) {
    slideFields.pnl = { profit: Math.abs(pnlTotal), loss: Math.abs(pnlTotal) };
    slideFields["closing-card"] = { ...(slideFields["closing-card"] ?? {}), period: undefined as never };
    delete (slideFields["closing-card"] as Record<string, unknown>).period;
  }
  return { metrics: m as SlideMetrics, fields, slideFields };
}

function signed(value: number): string {
  const sign = value >= 0 ? "+" : "-";
  return `${sign}${formatMoney(value)}`;
}

/**
 * Report (plus the not-yet-in-Report extras) to everything the deck renders. Pure: no clock, no network.
 * TODO(wiring lane): fold `SlideExtras` into the Report schema and drop the second parameter.
 */
export function toSlideViewModel(report: Report, extrasArg?: SlideExtras): SlideViewModel {
  const extras: SlideExtras | undefined = extrasArg ?? report.extras;
  const period = periodLabel(report.generatedAt);
  const short = shortAddress(report.address);
  const totals = sectionOf(report, "totals");
  const graveyard = sectionOf(report, "graveyard");
  const cfSection = sectionOf(report, "counterfactual");
  const pctRaw = sectionOf(report, "percentile");
  const pctSection = pctRaw?.hidden === true ? undefined : pctRaw;

  // Percentile: best of the report's own metric and the extras' bars.
  const bars: PercentileBar[] = (extras?.percentileBars ?? []).map((b) => ({
    key: b.key,
    label: BAR_LABELS[b.key],
    topPct: b.topPct,
    text: `Top ${b.topPct}%`,
    note: b.key === "profit" ? "Trades visible to CoinGecko" : null,
  }));
  let topPctInfo: { value: number; label: string; tokensTopPct: number | null } | null = null;
  if (pctSection) {
    const own = topPctFrom(pctSection.percentile);
    topPctInfo = { value: own, label: metricLabel(pctSection.metric), tokensTopPct: null };
    if (bars.length === 0) {
      const key = pctSection.metric;
      const isKnown = key === "trades" || key === "volume" || key === "profit" || key === "tokens";
      if (isKnown) bars.push({ key, label: BAR_LABELS[key], topPct: own, text: `Top ${own}%`, note: key === "profit" ? "Trades visible to CoinGecko" : null });
    }
  }
  if (bars.length > 0 && pctSection) {
    const best = [...bars].sort((a, b) => a.topPct - b.topPct)[0];
    const tokenBar = bars.find((b) => b.key === "tokens");
    if (best) topPctInfo = { value: best.topPct, label: best.label, tokensTopPct: tokenBar?.topPct ?? null };
  }

  const derived = derive(report, extras, topPctInfo);
  const ctx: PunchlineContext = {
    address: report.address,
    period,
    metrics: derived.metrics,
    fields: derived.fields,
    slideFields: derived.slideFields,
  };
  const deck = selectDeck(ctx);
  const moment = bestMoment(ctx);
  const isZeroActivity = totals !== undefined && totals.tradeCount === 0;

  function common<K extends SlideKey>(key: K, entries: readonly DrawerEntry[], hasData: boolean): Common<K> {
    const copy = SLIDE_COPY[key];
    return {
      key,
      label: copy.label,
      headline: copy.headline,
      subline: copy.subline,
      provenance: { summary: copy.drawer, entries: entries.length > 0 ? entries : DEFAULT_ENTRIES },
      punchlines: deck[key] ?? [],
      emptyText: hasData ? null : copy.empty.replaceAll("{period}", period),
    };
  }

  const baseEntries = entriesFrom(totals?.provenance);

  const intro: IntroSlide = {
    ...common("intro", baseEntries, !isZeroActivity && totals !== undefined),
    data:
      totals && !isZeroActivity
        ? {
            shortAddress: short,
            period,
            teaser: `${plural(totals.tradeCount, "trade", "trades")}${extras ? `, ${plural(extras.totals.tokenCount, "token", "tokens")}` : ""}`,
          }
        : null,
  };

  const totalsSlide: TotalsSlide = {
    ...common("totals", baseEntries, totals !== undefined && !isZeroActivity),
    data:
      totals && extras && !isZeroActivity
        ? {
            trades: plural(totals.tradeCount, "trade", "trades"),
            tokens: plural(extras.totals.tokenCount, "token", "tokens"),
            volume: `${formatMoney(extras.totals.volumeUsd)} traded`,
            topToken: extras.totals.topToken ? token(extras.totals.topToken) : null,
          }
        : null,
  };

  const b = extras?.busiest;
  const busiest: BusiestDaySlide = {
    ...common("busiest-day", baseEntries, b !== undefined),
    data: b
      ? {
          date: date(b.date),
          trades: plural(b.swaps, "trade", "trades"),
          volume: formatMoney(b.volumeUsd),
          busiestHour: `${String(b.busiestHourUtc).padStart(2, "0")}:00 to ${String((b.busiestHourUtc + 1) % 24).padStart(2, "0")}:00 UTC, the world clock`,
          topToken: b.topToken ? token(b.topToken) : null,
        }
      : null,
  };

  const w = extras?.win;
  const win: BiggestWinSlide = {
    ...common("biggest-win", entriesFrom(w?.provenance, ...baseEntries.map(() => undefined)).length > 0 ? entriesFrom(w?.provenance) : baseEntries, w !== undefined),
    data: w
      ? {
          token: token(w.token),
          bought: date(w.boughtAt),
          sold: w.soldAt ? date(w.soldAt) : null,
          held: formatDuration(w.holdDays),
          amount: formatMoney(w.profitUsd),
          multiple: formatMultiple(w.multiple),
          realized: w.realized,
        }
      : null,
  };

  const l = extras?.loss;
  const loss: BiggestLossSlide = {
    ...common("biggest-loss", l?.provenance ? entriesFrom(l.provenance) : baseEntries, l !== undefined),
    data: l
      ? {
          token: token(l.token),
          bought: date(l.boughtAt),
          sold: l.soldAt ? date(l.soldAt) : null,
          held: formatDuration(l.holdDays),
          amount: formatMoney(l.lossUsd),
          multiple: null,
          realized: l.realized,
        }
      : null,
  };

  const cfItems: CounterfactualItem[] = (extras?.counterfactuals ?? []).slice(0, 3).map((c) => ({
    token: token(c.token),
    priced: c.priced,
    soldOn: date(c.soldAt),
    peakOn: c.priced && c.peakAt ? date(c.peakAt) : null,
    daysBetween: c.priced && c.daysBetween !== undefined ? formatDuration(c.daysBetween) : null,
    rise: c.priced && c.multiple !== undefined ? formatMultiple(c.multiple) : null,
    leftOnTable: c.priced && c.missedUsd !== undefined ? formatMoney(c.missedUsd) : null,
  }));
  if (extras === undefined && cfSection) {
    cfItems.push({
      token: { symbol: truncateDisplay(symbolForMint(cfSection.mint, extras), TOKEN_CHIP_MAX), mint: cfSection.mint },
      priced: true,
      soldOn: date(cfSection.soldAt),
      peakOn: null,
      daysBetween: null,
      rise: formatMultiple(cfSection.peakMultiple),
      leftOnTable: null,
    });
  }
  let vsSol: { label: string; ahead: boolean } | null = null;
  if (extras?.solStory) {
    const diff = extras.solStory.yourResultUsd - extras.solStory.holdSolResultUsd;
    const ahead = diff >= 0;
    vsSol = { label: `${formatMoney(diff)} ${ahead ? "ahead" : "behind"}`, ahead };
  }
  const counterfactual: CounterfactualSlide = {
    ...common("counterfactual", entriesFrom(cfSection?.provenance), cfItems.some((i) => i.priced)),
    data: cfItems.some((i) => i.priced) ? { items: cfItems, vsSol } : null,
  };

  const deadTokens = graveyard?.tokens ?? [];
  const graveyardSlide: GraveyardSlide = {
    ...common("graveyard", entriesFrom(graveyard?.provenance), deadTokens.length > 0),
    data:
      deadTokens.length > 0
        ? {
            count: plural(deadTokens.length, "token", "tokens"),
            tombstones: deadTokens.slice(0, MAX_TOMBSTONES).map((t) => {
              const details = extras?.graveyardDetails.find((d) => d.mint === t.mint);
              return {
                token: { symbol: truncateDisplay(t.symbol, TOKEN_CHIP_MAX), mint: t.mint, logoUrl: details?.logoUrl },
                firstTraded: details ? date(details.firstTradedAt) : null,
                lastActive: date(t.deathDate),
                lived: details ? plural(Math.round(details.livedDays), "day", "days") : null,
              };
            }),
            moreCount: Math.max(0, deadTokens.length - MAX_TOMBSTONES),
          }
        : null,
  };

  const percentileSlide: PercentileSlide = {
    ...common("percentile", entriesFrom(pctSection?.provenance), pctSection !== undefined && topPctInfo !== null),
    data:
      pctSection && topPctInfo
        ? {
            headlineRank: `Top ${topPctInfo.value}%`,
            topPct: topPctInfo.value,
            metricLabel: topPctInfo.label,
            bars,
            sample: `${formatCount(pctSection.sampleSize)} wallets`,
            collected: extras?.percentileCollectedAt ? date(extras.percentileCollectedAt) : null,
          }
        : null,
  };

  const a = extras?.airdrops;
  const f = extras?.fees;
  const airdropsFees: AirdropsAndFeesSlide = {
    ...common("airdrops-and-fees", baseEntries, a !== undefined || f !== undefined),
    data:
      a || f
        ? {
            airdrops: a
              ? {
                  count: plural(a.count, "token", "tokens"),
                  value: `${formatMoney(a.valueUsd)} on arrival`,
                  best: a.best ? `${truncateDisplay(a.best.token.symbol, TOKEN_CHIP_MAX)}, ${formatMoney(a.best.usd)}` : null,
                }
              : null,
            fees: f
              ? { usd: formatMoney(f.usd), sol: `${f.sol.toFixed(2)} SOL`, failed: formatCount(f.failedCount), tips: f.tipsUsd > 0 ? formatMoney(f.tipsUsd) : null }
              : null,
          }
        : null,
  };

  const solEntries: readonly DrawerEntry[] = [
    { source: "coingecko", endpoint: "coins/solana/market_chart/range", method: SOL_PROVENANCE_LINE, window: "Jan 1 to today, UTC" },
    ...baseEntries,
  ];
  const s = extras?.solStory;
  let solStory: SolStorySlide;
  if (s) {
    const diff = s.yourResultUsd - s.holdSolResultUsd;
    const change = Math.round(((s.solToUsd - s.solFromUsd) / s.solFromUsd) * 100);
    solStory = {
      ...common("sol-story", solEntries, true),
      data: {
        solRange: `${formatMoney(s.solFromUsd)} to ${formatMoney(s.solToUsd)}`,
        solChange: `${change >= 0 ? "+" : "-"}${Math.abs(change)}%`,
        yours: signed(s.yourResultUsd),
        ifSol: signed(s.holdSolResultUsd),
        difference: `${formatMoney(diff)} ${diff >= 0 ? "ahead" : "behind"}`,
        ahead: diff >= 0,
        provenanceLine: SOL_PROVENANCE_LINE,
      },
    };
  } else {
    solStory = { ...common("sol-story", baseEntries, false), data: null };
  }

  const result = extras?.pnlTotalUsd ?? totals?.realizedPnlUsd;
  const closing: ClosingSlide = {
    ...common("closing-card", baseEntries, true),
    emptyText: isZeroActivity ? SLIDE_COPY["closing-card"].empty : null,
    data:
      totals && !isZeroActivity
        ? {
            trades: plural(totals.tradeCount, "trade", "trades"),
            tokens: extras ? plural(extras.totals.tokenCount, "token", "tokens") : "",
            result: result === undefined ? "" : signed(result),
            resultIsGain: result === undefined ? null : result >= 0,
          }
        : null,
  };

  const shareCard: ShareCardSlide = {
    ...common("share-card", baseEntries, moment !== null || deck.totals?.[0] !== undefined),
    data: {
      moment: moment?.text ?? deck.totals?.[0]?.text ?? "",
      stats: [
        totals ? plural(totals.tradeCount, "trade", "trades") : "",
        extras ? plural(extras.totals.tokenCount, "token", "tokens") : "",
        topPctInfo ? `Top ${topPctInfo.value}%` : "",
      ].filter((x) => x !== ""),
      shortAddress: short,
      period,
    },
  };

  let slides: SlideView[];
  if (isZeroActivity) {
    slides = [intro, totalsSlide, closing];
  } else {
    const hasAirdropsOrFees = a !== undefined || f !== undefined;
    slides = [intro, totalsSlide, busiest, win, loss, counterfactual, graveyardSlide, percentileSlide];
    if (hasAirdropsOrFees) slides.push(airdropsFees);
    slides.push(solStory, closing, shareCard);
  }

  const coverage = extras?.coverage;
  return {
    address: report.address,
    shortAddress: short,
    period,
    slides,
    banners: {
      fallbackMode: coverage?.fallbackMode ?? false,
      sharingOff: coverage?.sharingOff ?? false,
      pricedTopTokens: coverage?.pricedTopTokens ?? null,
      truncatedAt: coverage?.truncatedAt ? date(coverage.truncatedAt) : null,
    },
    metrics: derived.metrics,
    bestMoment: moment,
  };
}

// buildReceipt: the Report as one plain, checkable file (receipt v1, lib/receipt/types.ts). Pure: no I/O, no clock. Prose and
// provenance come from the deck's own view model, numbers and dated series from the Report itself, each named by its path.
import type { SlideKey } from "@/lib/content/types";
import { reconcileReport } from "@/lib/report/consistency";
import type { Report, ReportCoverage } from "@/lib/report/types";
import { toSlideViewModel, type SlideView, type SlideViewModel } from "@/lib/slides/view-model";
import { hasSolStakes } from "@/lib/slides/beats/shared";
import { DEFAULT_LOCALE, receiptStrings, type Locale, type ReceiptStrings } from "./i18n";
import { RECEIPT_VERSION, type Receipt, type ReceiptAmount, type ReceiptLimit, type ReceiptSection, type ReceiptSeries, type ReceiptUnit, type ReceiptUnmeasured } from "./types";

const ISO_DAY_LENGTH = 10;

/**
 * Builds the receipt. `generatedAt` is an argument, not the clock, so one report always gives the same bytes: callers pass
 * `report.generatedAt`. Numbers, series and paths read the reconciled Report (`reconcileReport`, lib/report/consistency.ts),
 * the same corrected Report the deck reads: a stored report's legacy death dates and pre-January SOL points never come back.
 * `locale` picks the words of the amount labels, series labels and limit sentences (lib/receipt/i18n.ts); every number,
 * date, path and the deck's own prose are the same in every locale.
 */
export function buildReceipt(report: Report, generatedAt: string, locale: Locale = DEFAULT_LOCALE): Receipt {
  const t = receiptStrings(locale);
  const model = toSlideViewModel(report);
  const source = reconcileReport(report);
  const deckKeys = new Set<SlideKey>(model.slides.map((s) => s.key));
  return {
    receipt: RECEIPT_VERSION,
    address: source.address,
    generatedAt,
    window: windowOf(source, model),
    coverage: source.coverage ?? null,
    sections: model.slides.map(sectionOf),
    series: seriesOf(source, deckKeys, t),
    amounts: amountsOf(source, deckKeys, t),
    limits: limitsOf(source, model, t),
    unmeasured: unmeasuredOf(source, t),
  };
}

/**
 * The deck's own gate (comparableSolStory in lib/slides/view-model.ts): no SOL comparison on a cut report, where the unseen
 * sales leave lots "still held" and both sides are valued at bake time, after the window ends; none when both sides are $0.
 */
function isSolComparable(report: Report): boolean {
  const story = report.extras?.solStory;
  if (story === undefined || report.extras?.coverage.truncatedAt !== undefined) return false;
  return hasSolStakes(story);
}

/** Jito tips are not collected yet: the pipeline writes `tipsUsd: 0` (assemble.ts), so a zero is "not measured", not $0. */
function isTipsMeasured(report: Report): boolean {
  return (report.extras?.fees?.tipsUsd ?? 0) > 0;
}

function sectionOf(slide: SlideView): ReceiptSection {
  const hero = slide.hero === null ? null : heroOf(slide.hero.text, slide.hero.tag, slide.hero.unit);
  return {
    key: slide.key,
    label: slide.label,
    setup: slide.setup,
    headline: slide.headline,
    subline: slide.subline,
    hero,
    emptyText: slide.emptyText,
    punchlines: slide.punchlines.map((p) => p.text),
    source: slide.source,
    provenance: {
      summary: slide.provenance.summary,
      entries: slide.provenance.entries.map((e) => ({ ...e })),
      notes: [...(slide.provenance.notes ?? [])],
    },
  };
}

function heroOf(text: string, tag: string, unit: string | undefined): ReceiptSection["hero"] {
  return unit === undefined ? { text, tag } : { text, tag, unit };
}

function windowOf(report: Report, model: SlideViewModel): Receipt["window"] {
  const yearStart = `${report.year}-01-01`;
  const yearEnd = `${report.year}-12-31`;
  const truncatedAt = report.extras?.coverage.truncatedAt ?? null;
  const from = report.coverage === undefined ? yearStart : isoDayOf(report.coverage.windowStart ?? report.coverage.from);
  const reportDay = report.generatedAt.slice(0, ISO_DAY_LENGTH);
  const uncutEnd = reportDay > yearEnd ? yearEnd : reportDay;
  // A cut that kept the newest transactions ends on the report day and is cut where the window starts.
  const recentCutFrom = report.coverage?.windowStart === undefined ? null : isoDayOf(report.coverage.windowStart);
  return { from, to: truncatedAt ?? uncutEnd, label: model.period, truncatedAt: recentCutFrom ?? truncatedAt };
}

function isoDayOf(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().slice(0, ISO_DAY_LENGTH);
}

function seriesOf(report: Report, deckKeys: ReadonlySet<SlideKey>, t: ReceiptStrings): ReceiptSeries[] {
  const out: ReceiptSeries[] = [];
  const activeDays = report.extras?.rhythm?.activeDays;
  if (activeDays !== undefined && activeDays.length > 0) {
    out.push({
      id: "activeDays",
      path: "extras.rhythm.activeDays",
      label: t.seriesLabels.activeDays,
      unit: "swaps",
      section: inDeck("rhythm", deckKeys),
      points: activeDays.map((d) => [d.date, d.swaps]),
    });
  }
  const sol = report.extras?.solYear?.points;
  if (sol !== undefined && sol.length > 0) {
    out.push({
      id: "solWeekly",
      path: "extras.solYear.points",
      label: t.seriesLabels.solWeekly,
      unit: "usd",
      section: inDeck("solyear", deckKeys),
      points: sol.map(([date, usd]) => [date, usd]),
    });
  }
  return out;
}

function inDeck(key: SlideKey, deckKeys: ReadonlySet<SlideKey>): SlideKey | null {
  return deckKeys.has(key) ? key : null;
}

interface AmountRow {
  readonly path: string;
  readonly label: string;
  readonly unit: ReceiptUnit;
  readonly value: number | undefined;
  readonly token?: string;
  readonly mint?: string | undefined;
  readonly date?: string;
  readonly section: SlideKey;
}

/** A token row's display symbol and its identity. The mint is copied only when the Report has it, never looked up. */
function tokenFields(t: { readonly symbol: string; readonly mint?: string | undefined }): { token: string; mint: string | undefined } {
  return { token: t.symbol, mint: t.mint };
}

/** Collects named numbers. A row whose value is absent from the Report is dropped, never filled in. */
class Amounts {
  readonly rows: ReceiptAmount[] = [];
  constructor(private readonly deckKeys: ReadonlySet<SlideKey>) {}

  add(row: AmountRow): void {
    if (row.value === undefined || !Number.isFinite(row.value)) return;
    const amount: ReceiptAmount = { path: row.path, label: row.label, unit: row.unit, value: row.value, section: inDeck(row.section, this.deckKeys) };
    if (row.token !== undefined) amount.token = row.token;
    if (row.mint !== undefined) amount.mint = row.mint;
    if (row.date !== undefined) amount.date = row.date;
    this.rows.push(amount);
  }
}

function amountsOf(report: Report, deckKeys: ReadonlySet<SlideKey>, t: ReceiptStrings): ReceiptAmount[] {
  const a = new Amounts(deckKeys);
  addSectionAmounts(report, a, t);
  const x = report.extras;
  if (x === undefined) return a.rows;

  a.add({ path: "extras.totals.volumeUsd", label: t.amounts.volumeUsd, unit: "usd", value: x.totals.volumeUsd, section: "totals" });
  a.add({ path: "extras.totals.tokenCount", label: t.amounts.tokenCount, unit: "count", value: x.totals.tokenCount, section: "totals" });
  a.add({ path: "extras.totals.activeDays", label: t.amounts.activeDays, unit: "days", value: x.totals.activeDays, section: "rhythm" });
  a.add({ path: "extras.pnlTotalUsd", label: t.amounts.pnlTotalUsd, unit: "usd", value: x.pnlTotalUsd, section: "totals" });
  a.add({ path: "extras.pnlUnrealizedShare", label: t.amounts.pnlUnrealizedShare, unit: "share", value: x.pnlUnrealizedShare, section: "totals" });

  if (x.win !== undefined) {
    const { token, mint } = tokenFields(x.win.token);
    const date = x.win.soldAt;
    a.add({ path: "extras.win.profitUsd", label: t.amounts.winProfitUsd, unit: "usd", value: x.win.profitUsd, token, mint, date, section: "trades" });
    a.add({ path: "extras.win.multiple", label: t.amounts.winMultiple, unit: "multiple", value: x.win.multiple, token, mint, date, section: "trades" });
    a.add({ path: "extras.win.holdDays", label: t.amounts.winHoldDays, unit: "days", value: x.win.holdDays, token, mint, date, section: "trades" });
  }
  if (x.loss !== undefined) {
    const { token, mint } = tokenFields(x.loss.token);
    const date = x.loss.soldAt;
    a.add({ path: "extras.loss.lossUsd", label: t.amounts.lossUsd, unit: "usd", value: x.loss.lossUsd, token, mint, date, section: "trades" });
    a.add({ path: "extras.loss.holdDays", label: t.amounts.lossHoldDays, unit: "days", value: x.loss.holdDays, token, mint, date, section: "trades" });
  }

  // Hold times: first buy to last sale per token, copied from the Report. The median is absent under five round trips
  // (MIN_TRIPS_FOR_MEDIAN, lib/report/stages/wave-extras.ts), and an absent value gets no row.
  if (x.holds !== undefined) {
    a.add({ path: "extras.holds.medianDays", label: t.amounts.holdsMedianDays, unit: "days", value: x.holds.medianDays, section: "longhold" });
    const { token, mint } = tokenFields(x.holds.longest.token);
    a.add({ path: "extras.holds.longest.days", label: t.amounts.holdsLongestDays, unit: "days", value: x.holds.longest.days, token, mint, date: x.holds.longest.to, section: "longhold" });
  }

  x.counterfactuals.forEach((cf, i) => {
    const base = `extras.counterfactuals[${i}]`;
    const { token, mint } = tokenFields(cf.token);
    const date = cf.soldAt;
    if (cf.kind === "missed") {
      a.add({ path: `${base}.missedUsd`, label: t.amounts.missedUsd, unit: "usd", value: cf.missedUsd, token, mint, date, section: "what-if" });
      a.add({ path: `${base}.multiple`, label: t.amounts.missedMultiple, unit: "multiple", value: cf.multiple, token, mint, date, section: "what-if" });
      a.add({ path: `${base}.daysBetween`, label: t.amounts.missedDaysBetween, unit: "days", value: cf.daysBetween, token, mint, date, section: "what-if" });
      return;
    }
    a.add({ path: `${base}.savedUsd`, label: t.amounts.savedUsd, unit: "usd", value: cf.savedUsd, token, mint, date, section: "what-if" });
    a.add({ path: `${base}.dropPct`, label: t.amounts.savedDropPct, unit: "pct", value: cf.dropPct, token, mint, date, section: "what-if" });
  });

  if (x.sellStats !== undefined) {
    a.add({ path: "extras.sellStats.sells", label: t.amounts.sells, unit: "count", value: x.sellStats.sells, section: "what-if" });
    a.add({ path: "extras.sellStats.winRate", label: t.amounts.winRate, unit: "share", value: x.sellStats.winRate, section: "what-if" });
    a.add({ path: "extras.sellStats.missedTotalUsd", label: t.amounts.missedTotalUsd, unit: "usd", value: x.sellStats.missedTotalUsd, section: "what-if" });
    a.add({ path: "extras.sellStats.savedTotalUsd", label: t.amounts.savedTotalUsd, unit: "usd", value: x.sellStats.savedTotalUsd, section: "what-if" });
  }

  if (x.solStory !== undefined && isSolComparable(report)) {
    a.add({ path: "extras.solStory.yourResultUsd", label: t.amounts.yourResultUsd, unit: "usd", value: x.solStory.yourResultUsd, section: "what-if" });
    a.add({ path: "extras.solStory.holdSolResultUsd", label: t.amounts.holdSolResultUsd, unit: "usd", value: x.solStory.holdSolResultUsd, section: "what-if" });
    a.add({ path: "extras.solStory.solFromUsd", label: t.amounts.solFromUsd, unit: "usd", value: x.solStory.solFromUsd, section: "solyear" });
    a.add({ path: "extras.solStory.solToUsd", label: t.amounts.solToUsd, unit: "usd", value: x.solStory.solToUsd, section: "solyear" });
  }

  addGraveyardAmounts(report, a, t);

  if (x.busiest !== undefined) {
    a.add({ path: "extras.busiest.swaps", label: t.amounts.busiestSwaps, unit: "count", value: x.busiest.swaps, date: x.busiest.date, section: "busiest" });
    a.add({ path: "extras.busiest.volumeUsd", label: t.amounts.busiestVolumeUsd, unit: "usd", value: x.busiest.volumeUsd, date: x.busiest.date, section: "busiest" });
  }
  const { topSwaps, topVolumeUsd } = t.amounts;
  (x.topTokens ?? []).forEach((t, i) => {
    a.add({ path: `extras.topTokens[${i}].swaps`, label: topSwaps, unit: "count", value: t.swaps, ...tokenFields(t.token), section: "top5" });
    a.add({ path: `extras.topTokens[${i}].volumeUsd`, label: topVolumeUsd, unit: "usd", value: t.volumeUsd, ...tokenFields(t.token), section: "top5" });
  });
  if (x.fees !== undefined) {
    a.add({ path: "extras.fees.usd", label: t.amounts.feesUsd, unit: "usd", value: x.fees.usd, section: "fees" });
    a.add({ path: "extras.fees.sol", label: t.amounts.feesSol, unit: "sol", value: x.fees.sol, section: "fees" });
    a.add({ path: "extras.fees.failedCount", label: t.amounts.failedCount, unit: "count", value: x.fees.failedCount, section: "fees" });
    if (isTipsMeasured(report)) a.add({ path: "extras.fees.tipsUsd", label: t.amounts.tipsUsd, unit: "usd", value: x.fees.tipsUsd, section: "fees" });
  }
  if (x.holdings !== undefined) {
    a.add({ path: "extras.holdings.totalValueUsd", label: t.amounts.holdingsValueUsd, unit: "usd", value: x.holdings.totalValueUsd, section: "held" });
    a.add({ path: "extras.holdings.count", label: t.amounts.holdingsCount, unit: "count", value: x.holdings.count, section: "held" });
  }
  if (x.airdrops !== undefined) {
    a.add({ path: "extras.airdrops.count", label: t.amounts.airdropsCount, unit: "count", value: x.airdrops.count, section: "totals" });
    a.add({ path: "extras.airdrops.valueUsd", label: t.amounts.airdropsValueUsd, unit: "usd", value: x.airdrops.valueUsd, section: "totals" });
  }
  // The rank is shown only when the deck shows it (placeholder samples and thin wallets get no rank, D-014).
  if (deckKeys.has("percentile")) {
    x.percentileBars.forEach((b, i) => {
      a.add({ path: `extras.percentileBars[${i}].topPct`, label: t.amounts.rankBy(b.key), unit: "pct", value: b.topPct, section: "percentile" });
    });
  }
  return a.rows;
}

function addSectionAmounts(report: Report, a: Amounts, t: ReceiptStrings): void {
  report.sections.forEach((s, i) => {
    if (s.kind !== "totals") return;
    a.add({ path: `sections[${i}].tradeCount`, label: t.amounts.tradeCount, unit: "count", value: s.tradeCount, section: "totals" });
    a.add({ path: `sections[${i}].realizedPnlUsd`, label: t.amounts.realizedPnlUsd, unit: "usd", value: s.realizedPnlUsd, section: "totals" });
  });
}

/**
 * One row per dead token: days it lived, dated with its death day. Symbol and death date come from the reconciled graveyard
 * section. A token that died the day you first traded it gets no row: zero days is the deck's "quiet from the day you first
 * traded it", not a lifespan.
 */
function addGraveyardAmounts(report: Report, a: Amounts, t: ReceiptStrings): void {
  const graveyard = report.sections.find((s) => s.kind === "graveyard");
  const deaths = new Map<string, { symbol: string; deathDate: string }>();
  if (graveyard?.kind === "graveyard") for (const t of graveyard.tokens) deaths.set(t.mint, t);
  (report.extras?.graveyardDetails ?? []).forEach((g, i) => {
    const death = deaths.get(g.mint);
    if (death === undefined || Math.round(g.livedDays) === 0) return;
    a.add({ path: `extras.graveyardDetails[${i}].livedDays`, label: t.amounts.livedDays, unit: "days", value: g.livedDays, token: death.symbol, mint: g.mint, date: death.deathDate, section: "graveyard" });
  });
}

/** Plain sentences, one per gap. Each `code` is the coverage field that set it. */
function limitsOf(report: Report, model: SlideViewModel, t: ReceiptStrings): ReceiptLimit[] {
  const c = report.coverage;
  const say = t.limits;
  if (c === undefined) return [{ code: "coverageMissing", text: say.coverageMissing }];
  const out: ReceiptLimit[] = [];
  const push = (code: keyof ReportCoverage, text: string | null): void => {
    if (text !== null) out.push({ code, text });
  };
  const truncatedAt = report.extras?.coverage.truncatedAt;
  // Set only when the cut kept the newest transactions: the report starts that day instead of January 1.
  const cutFrom = c.windowStart === undefined ? undefined : isoDayOf(c.windowStart);
  if (c.truncated) push("truncated", say.truncated(model.banners.truncatedLine, truncatedAt, c.transactions, report.year, cutFrom));
  if (c.pricingBudgetHit) push("pricingBudgetHit", say.pricingBudgetHit(c.tokensPriced, c.tokensRequested));
  if (c.parserOutage) push("parserOutage", say.parserOutage);
  if (c.unlabeledMonths > 0) push("unlabeledMonths", say.unlabeledMonths(c.unlabeledMonths));
  if (c.malformed > 0) push("malformed", say.malformed(c.malformed));
  if (c.unpricedSwaps > 0) push("unpricedSwaps", say.unpricedSwaps(c.unpricedSwaps));
  if (c.noBasis > 0) push("noBasis", say.noBasis(c.noBasis));
  if (c.noPriceHistory > 0) push("noPriceHistory", say.noPriceHistory(c.noPriceHistory));
  if (c.tokensFailed > 0) push("tokensFailed", say.tokensFailed(c.tokensFailed));
  if (c.unpricedHoldings > 0) push("unpricedHoldings", say.unpricedHoldings(c.unpricedHoldings));
  if (c.feesUnknown) push("feesUnknown", say.feesUnknown);
  if ((c.perpsTxCount ?? 0) > 0) push("perpsTxCount", say.perps(c.perpsTxCount ?? 0));
  if (c.droppedDust > 0) push("droppedDust", say.droppedDust(c.droppedDust));
  if (c.droppedUntouched > 0) push("droppedUntouched", say.droppedUntouched(c.droppedUntouched));
  if (report.extras?.holdings?.truncated === true) out.push({ code: "extras.holdings.truncated", text: say.holdingsTruncated });
  if (report.extras?.solStory !== undefined && truncatedAt !== undefined) {
    const valuedOn = report.generatedAt.slice(0, ISO_DAY_LENGTH);
    out.push({ code: "extras.solStory", text: say.solStoryDropped(truncatedAt, valuedOn, cutFrom) });
  }
  if (report.extras?.fees !== undefined && !isTipsMeasured(report)) {
    out.push({ code: "extras.fees.tipsUsd", text: say.tipsUnmeasured });
  }
  return out;
}

/**
 * Figures no v1 Report holds, each kept as null with its sentence. Swap and launchpad fees: a trade's amounts are the wallet's
 * own balance changes with only the network fee added back (lib/report/stages/normalize.ts), so pool, launchpad and app fees
 * sit inside what was paid and received and are never split out. Result by day: realized profit is summed for the year,
 * never bucketed by day (`extras.rhythm` holds swap counts only).
 */
function unmeasuredOf(report: Report, t: ReceiptStrings): ReceiptUnmeasured[] {
  const out: ReceiptUnmeasured[] = [];
  if (report.extras?.fees !== undefined) out.push({ path: "extras.fees.swapFeesUsd", value: null, text: t.unmeasured.swapFeesUsd });
  out.push({ path: "extras.rhythm.dailyResultUsd", value: null, text: t.unmeasured.dailyResultUsd });
  return out;
}

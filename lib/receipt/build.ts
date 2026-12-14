// buildReceipt: the Report as one plain, checkable file (receipt v1, lib/receipt/types.ts). Pure: no I/O, no clock. Prose and
// provenance come from the deck's own view model, numbers and dated series from the Report itself, each named by its path.
import type { SlideKey } from "@/lib/content/types";
import { reconcileReport } from "@/lib/report/consistency";
import type { Report, ReportCoverage } from "@/lib/report/types";
import { noBasisNoteFor, toSlideViewModel, type SlideView, type SlideViewModel } from "@/lib/slides/view-model";
import { hasSolStakes } from "@/lib/slides/beats/shared";
import { perpsLine } from "@/lib/slides/copy";
import { RECEIPT_VERSION, type Receipt, type ReceiptAmount, type ReceiptLimit, type ReceiptSection, type ReceiptSeries, type ReceiptUnit } from "./types";

const ISO_DAY_LENGTH = 10;

/**
 * Builds the receipt. `generatedAt` is an argument, not the clock, so one report always gives the same bytes: callers pass
 * `report.generatedAt`. Numbers, series and paths read the reconciled Report (`reconcileReport`, lib/report/consistency.ts),
 * the same corrected Report the deck reads: a stored report's legacy death dates and pre-January SOL points never come back.
 */
export function buildReceipt(report: Report, generatedAt: string): Receipt {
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
    series: seriesOf(source, deckKeys),
    amounts: amountsOf(source, deckKeys),
    limits: limitsOf(source, model),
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
  const from = report.coverage === undefined ? yearStart : isoDayOf(report.coverage.from);
  const reportDay = report.generatedAt.slice(0, ISO_DAY_LENGTH);
  const uncutEnd = reportDay > yearEnd ? yearEnd : reportDay;
  return { from, to: truncatedAt ?? uncutEnd, label: model.period, truncatedAt };
}

function isoDayOf(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().slice(0, ISO_DAY_LENGTH);
}

function seriesOf(report: Report, deckKeys: ReadonlySet<SlideKey>): ReceiptSeries[] {
  const out: ReceiptSeries[] = [];
  const activeDays = report.extras?.rhythm?.activeDays;
  if (activeDays !== undefined && activeDays.length > 0) {
    out.push({
      id: "activeDays",
      path: "extras.rhythm.activeDays",
      label: "Days you traded (UTC) and swaps that day",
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
      label: "SOL price in USD, one point a week",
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

function amountsOf(report: Report, deckKeys: ReadonlySet<SlideKey>): ReceiptAmount[] {
  const a = new Amounts(deckKeys);
  addSectionAmounts(report, a);
  const x = report.extras;
  if (x === undefined) return a.rows;

  a.add({ path: "extras.totals.volumeUsd", label: "Dollars moved in trades", unit: "usd", value: x.totals.volumeUsd, section: "totals" });
  a.add({ path: "extras.totals.tokenCount", label: "Tokens traded", unit: "count", value: x.totals.tokenCount, section: "totals" });
  a.add({ path: "extras.totals.activeDays", label: "Days with a trade", unit: "days", value: x.totals.activeDays, section: "rhythm" });
  a.add({ path: "extras.pnlTotalUsd", label: "Profit or loss, sold and still held", unit: "usd", value: x.pnlTotalUsd, section: "totals" });
  a.add({ path: "extras.pnlUnrealizedShare", label: "Share of that result still unsold", unit: "share", value: x.pnlUnrealizedShare, section: "totals" });

  if (x.win !== undefined) {
    const { token, mint } = tokenFields(x.win.token);
    const date = x.win.soldAt;
    a.add({ path: "extras.win.profitUsd", label: "Best trade: profit", unit: "usd", value: x.win.profitUsd, token, mint, date, section: "trades" });
    a.add({ path: "extras.win.multiple", label: "Best trade: times the money", unit: "multiple", value: x.win.multiple, token, mint, date, section: "trades" });
    a.add({ path: "extras.win.holdDays", label: "Best trade: days held", unit: "days", value: x.win.holdDays, token, mint, date, section: "trades" });
  }
  if (x.loss !== undefined) {
    const { token, mint } = tokenFields(x.loss.token);
    const date = x.loss.soldAt;
    a.add({ path: "extras.loss.lossUsd", label: "Toughest trade: loss", unit: "usd", value: x.loss.lossUsd, token, mint, date, section: "trades" });
    a.add({ path: "extras.loss.holdDays", label: "Toughest trade: days held", unit: "days", value: x.loss.holdDays, token, mint, date, section: "trades" });
  }

  x.counterfactuals.forEach((cf, i) => {
    const base = `extras.counterfactuals[${i}]`;
    const { token, mint } = tokenFields(cf.token);
    const date = cf.soldAt;
    if (cf.kind === "missed") {
      a.add({ path: `${base}.missedUsd`, label: "Sold, then it climbed: dollars left behind", unit: "usd", value: cf.missedUsd, token, mint, date, section: "what-if" });
      a.add({ path: `${base}.multiple`, label: "Sold, then it climbed: peak over sale price", unit: "multiple", value: cf.multiple, token, mint, date, section: "what-if" });
      a.add({ path: `${base}.daysBetween`, label: "Sold, then it climbed: days from sale to peak", unit: "days", value: cf.daysBetween, token, mint, date, section: "what-if" });
      return;
    }
    a.add({ path: `${base}.savedUsd`, label: "Sold before a fall: dollars saved", unit: "usd", value: cf.savedUsd, token, mint, date, section: "what-if" });
    a.add({ path: `${base}.dropPct`, label: "Sold before a fall: percent it fell", unit: "pct", value: cf.dropPct, token, mint, date, section: "what-if" });
  });

  if (x.sellStats !== undefined) {
    a.add({ path: "extras.sellStats.sells", label: "Sales", unit: "count", value: x.sellStats.sells, section: "what-if" });
    a.add({ path: "extras.sellStats.winRate", label: "Share of priced sales above what you paid", unit: "share", value: x.sellStats.winRate, section: "what-if" });
    a.add({ path: "extras.sellStats.missedTotalUsd", label: "Total left behind by selling early", unit: "usd", value: x.sellStats.missedTotalUsd, section: "what-if" });
    a.add({ path: "extras.sellStats.savedTotalUsd", label: "Total saved by selling before a fall", unit: "usd", value: x.sellStats.savedTotalUsd, section: "what-if" });
  }

  if (x.solStory !== undefined && isSolComparable(report)) {
    a.add({ path: "extras.solStory.yourResultUsd", label: "Your result over the window", unit: "usd", value: x.solStory.yourResultUsd, section: "what-if" });
    a.add({ path: "extras.solStory.holdSolResultUsd", label: "Result if you had held SOL instead", unit: "usd", value: x.solStory.holdSolResultUsd, section: "what-if" });
    a.add({ path: "extras.solStory.solFromUsd", label: "SOL price at the start", unit: "usd", value: x.solStory.solFromUsd, section: "solyear" });
    a.add({ path: "extras.solStory.solToUsd", label: "SOL price at the end", unit: "usd", value: x.solStory.solToUsd, section: "solyear" });
  }

  addGraveyardAmounts(report, a);

  if (x.busiest !== undefined) {
    a.add({ path: "extras.busiest.swaps", label: "Busiest day: swaps", unit: "count", value: x.busiest.swaps, date: x.busiest.date, section: "busiest" });
    a.add({ path: "extras.busiest.volumeUsd", label: "Busiest day: dollars moved", unit: "usd", value: x.busiest.volumeUsd, date: x.busiest.date, section: "busiest" });
  }
  (x.topTokens ?? []).forEach((t, i) => {
    a.add({ path: `extras.topTokens[${i}].swaps`, label: "Most traded: swaps", unit: "count", value: t.swaps, ...tokenFields(t.token), section: "top5" });
    a.add({ path: `extras.topTokens[${i}].volumeUsd`, label: "Most traded: dollars moved", unit: "usd", value: t.volumeUsd, ...tokenFields(t.token), section: "top5" });
  });
  if (x.fees !== undefined) {
    a.add({ path: "extras.fees.usd", label: "Network fees in dollars", unit: "usd", value: x.fees.usd, section: "fees" });
    a.add({ path: "extras.fees.sol", label: "Network fees in SOL", unit: "sol", value: x.fees.sol, section: "fees" });
    a.add({ path: "extras.fees.failedCount", label: "Failed transactions", unit: "count", value: x.fees.failedCount, section: "fees" });
    if (isTipsMeasured(report)) a.add({ path: "extras.fees.tipsUsd", label: "Jito tips in dollars", unit: "usd", value: x.fees.tipsUsd, section: "fees" });
  }
  if (x.holdings !== undefined) {
    a.add({ path: "extras.holdings.totalValueUsd", label: "Value held now", unit: "usd", value: x.holdings.totalValueUsd, section: "held" });
    a.add({ path: "extras.holdings.count", label: "Tokens held now", unit: "count", value: x.holdings.count, section: "held" });
  }
  if (x.airdrops !== undefined) {
    a.add({ path: "extras.airdrops.count", label: "Airdrops received", unit: "count", value: x.airdrops.count, section: "totals" });
    a.add({ path: "extras.airdrops.valueUsd", label: "Airdrops: dollar value", unit: "usd", value: x.airdrops.valueUsd, section: "totals" });
  }
  // The rank is shown only when the deck shows it (placeholder samples and thin wallets get no rank, D-014).
  if (deckKeys.has("percentile")) {
    x.percentileBars.forEach((b, i) => {
      a.add({ path: `extras.percentileBars[${i}].topPct`, label: `Rank by ${b.key}: top percent of sampled wallets`, unit: "pct", value: b.topPct, section: "percentile" });
    });
  }
  return a.rows;
}

function addSectionAmounts(report: Report, a: Amounts): void {
  report.sections.forEach((s, i) => {
    if (s.kind !== "totals") return;
    a.add({ path: `sections[${i}].tradeCount`, label: "Trades", unit: "count", value: s.tradeCount, section: "totals" });
    a.add({ path: `sections[${i}].realizedPnlUsd`, label: "Profit or loss on what you sold", unit: "usd", value: s.realizedPnlUsd, section: "totals" });
  });
}

/**
 * One row per dead token: days it lived, dated with its death day. Symbol and death date come from the reconciled graveyard
 * section. A token that died the day you first traded it gets no row: zero days is the deck's "quiet from the day you first
 * traded it", not a lifespan.
 */
function addGraveyardAmounts(report: Report, a: Amounts): void {
  const graveyard = report.sections.find((s) => s.kind === "graveyard");
  const deaths = new Map<string, { symbol: string; deathDate: string }>();
  if (graveyard?.kind === "graveyard") for (const t of graveyard.tokens) deaths.set(t.mint, t);
  (report.extras?.graveyardDetails ?? []).forEach((g, i) => {
    const death = deaths.get(g.mint);
    if (death === undefined || Math.round(g.livedDays) === 0) return;
    a.add({ path: `extras.graveyardDetails[${i}].livedDays`, label: "Stopped trading: days it lived after your first trade", unit: "days", value: g.livedDays, token: death.symbol, mint: g.mint, date: death.deathDate, section: "graveyard" });
  });
}

/** Plain sentences, one per gap. Each `code` is the coverage field that set it. */
function limitsOf(report: Report, model: SlideViewModel): ReceiptLimit[] {
  const c = report.coverage;
  if (c === undefined) return [{ code: "coverageMissing", text: "This report was made before we kept a coverage record, so its gaps are not listed." }];
  const out: ReceiptLimit[] = [];
  const push = (code: keyof ReportCoverage, text: string | null): void => {
    if (text !== null) out.push({ code, text });
  };
  if (c.truncated) push("truncated", model.banners.truncatedLine ?? "This wallet has more history than we read: the newest transactions are not in this receipt.");
  if (c.pricingBudgetHit) {
    push("pricingBudgetHit", `We reached our limit of CoinGecko price lookups for this report: ${n(c.tokensPriced)} of ${n(c.tokensRequested)} tokens have prices, and the other tokens have no price in this report.`);
  }
  if (c.parserOutage) push("parserOutage", "The service that names which app a trade went through was down, so trades are not labeled by app. Amounts are still exact.");
  if (c.unlabeledMonths > 0) push("unlabeledMonths", `${n(c.unlabeledMonths)} ${plural(c.unlabeledMonths, "month has", "months have")} trades without an app label. Amounts are still exact.`);
  if (c.malformed > 0) push("malformed", `${n(c.malformed)} ${plural(c.malformed, "transaction", "transactions")} came back in a shape we could not read and ${plural(c.malformed, "is", "are")} left out.`);
  if (c.unpricedSwaps > 0) push("unpricedSwaps", `${n(c.unpricedSwaps)} ${plural(c.unpricedSwaps, "swap", "swaps")} had no CoinGecko price on the day, so ${plural(c.unpricedSwaps, "it carries", "they carry")} no dollar amount.`);
  if (c.noBasis > 0) push("noBasis", noBasisNoteFor(c.noBasis));
  if (c.noPriceHistory > 0) push("noPriceHistory", `${n(c.noPriceHistory)} ${plural(c.noPriceHistory, "time", "times")} a token had no daily price history on CoinGecko, so it carries no dollar amount.`);
  if (c.tokensFailed > 0) push("tokensFailed", `CoinGecko had no price history at all for ${n(c.tokensFailed)} ${plural(c.tokensFailed, "token", "tokens")} (dead or unknown).`);
  if (c.unpricedHoldings > 0) push("unpricedHoldings", `${n(c.unpricedHoldings)} ${plural(c.unpricedHoldings, "token", "tokens")} still held had no price, so ${plural(c.unpricedHoldings, "it is", "they are")} left out of the dollar figures.`);
  if (c.feesUnknown) push("feesUnknown", "Network fees were not available for this report, so they are not counted.");
  if ((c.perpsTxCount ?? 0) > 0) push("perpsTxCount", perpsLine(c.perpsTxCount ?? 0));
  if (c.droppedDust > 0) push("droppedDust", `${n(c.droppedDust)} tiny unsolicited token ${plural(c.droppedDust, "transfer was", "transfers were")} skipped as spam.`);
  if (c.droppedUntouched > 0) push("droppedUntouched", `${n(c.droppedUntouched)} ${plural(c.droppedUntouched, "transaction", "transactions")} listed this address without moving its balances, so ${plural(c.droppedUntouched, "it is", "they are")} not counted.`);
  if (report.extras?.holdings?.truncated === true) out.push({ code: "extras.holdings.truncated", text: "The balance list we can read was cut, so what you hold now shows the top tokens we could see." });
  const truncatedAt = report.extras?.coverage.truncatedAt;
  if (report.extras?.solStory !== undefined && truncatedAt !== undefined) {
    const valuedOn = report.generatedAt.slice(0, ISO_DAY_LENGTH);
    out.push({ code: "extras.solStory", text: `The comparison with simply holding SOL is left out. Your trades stop on ${truncatedAt}, but both sides of that comparison are valued on ${valuedOn}, outside this window.` });
  }
  if (report.extras?.fees !== undefined && !isTipsMeasured(report)) {
    out.push({ code: "extras.fees.tipsUsd", text: "Tips paid to Jito validators were not measured, so this receipt has no figure for them. Network and priority fees are counted." });
  }
  return out;
}

function n(value: number): string {
  return value.toLocaleString("en-US");
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/**
 * Wave 2, regret chart: add `extras.regretSeries` to committed reports without re-baking them.
 *
 *   set -a; source /home/dev/.secrets/solana-wrapped.env; set +a
 *   pnpm tsx --conditions=react-server scripts/backfill-regret-series.ts [--dry-run] [address…]
 *
 * Per wallet: the what-if slide's first item (toSlideViewModel, no selection logic of its own), matched to the stored
 * counterfactual by token, sale day and kind; one `onchain/networks/solana/tokens/{mint}/ohlcv/day` page through the
 * shared budget-counting, cached client (the call and pool choice the counterfactual was priced with), ending the day
 * after the counterfactual's window. The series is written only when `seriesMatchesCounterfactual` passes; otherwise the
 * fixture is left untouched. The only change to a fixture is the added `extras.regretSeries` key.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getCoinGeckoClient } from "../lib/clients/coingecko";
import { formatDate } from "../lib/content/format";
import { buildRegretSeries, counterfactualWindowEnd, REGRET_LEAD_DAYS, type RegretCandle } from "../lib/report/regret-series";
import { addDays, dayOfUnix } from "../lib/report/pricing/dates";
import { reportSchema } from "../lib/report/types";
import { MIN_CHART_POINTS, regretChartFor, seriesMatchesCounterfactual, type StoredCounterfactual } from "../lib/slides/regret-chart";
import { toSlideViewModel } from "../lib/slides/view-model";

const BAKED = [
  "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
  "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
  "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
  "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS",
] as const;
const FIXTURE_DIR = "fixtures/report";
const PERIOD_YEAR = 2026;

type Json = Record<string, unknown>;

function unixOfDay(day: string): number {
  return Date.parse(`${day}T00:00:00Z`) / 1000;
}

/** The stored counterfactual the what-if slide leads with, or a reason there is none. */
function leadCounterfactual(raw: Json): { readonly cf: StoredCounterfactual; readonly symbol: string } | string {
  const report = reportSchema.parse(raw);
  const model = toSlideViewModel(report);
  const slide = model.slides.find((s) => s.key === "what-if");
  if (slide === undefined || slide.key !== "what-if") return "no what-if slide in this deck";
  const first = slide.data?.items[0];
  if (first === undefined) return "the what-if slide shows no sale";
  const matches = (report.extras?.counterfactuals ?? []).filter(
    (c) => c.priced && c.kind === first.kind && c.token.mint === first.token.mint && formatDate(c.soldAt, PERIOD_YEAR) === first.soldOn,
  );
  const cf = matches[0];
  if (cf === undefined) return `no stored counterfactual matches ${first.token.symbol} ${first.soldOn}`;
  return { cf, symbol: first.token.symbol };
}

async function backfill(address: string, isDryRun: boolean): Promise<void> {
  const file = path.join(FIXTURE_DIR, `${address}.json`);
  const before = readFileSync(file, "utf8");
  const raw = JSON.parse(before) as Json;
  if (`${JSON.stringify(raw, null, 2)}\n` !== before) throw new Error(`${file}: does not round-trip; refusing to rewrite it`);
  const lead = leadCounterfactual(raw);
  if (typeof lead === "string") {
    console.log(`${address.slice(0, 4)}: skipped, ${lead} (0 calls)`);
    return;
  }
  const { cf, symbol } = lead;
  const mint = cf.token.mint;
  if (mint === undefined) throw new Error(`${address}: lead counterfactual has no mint`);
  const asOfDay = String(raw.generatedAt).slice(0, 10);
  const windowEnd = counterfactualWindowEnd(cf.soldAt, asOfDay);

  const client = getCoinGeckoClient();
  const page = await client.getTokenDayCandles(mint, { beforeTimestamp: unixOfDay(addDays(windowEnd, 1)), includeInactive: true });
  const candles: RegretCandle[] = page.candles.map((c) => ({ day: dayOfUnix(c.timestamp), close: c.close, volumeUsd: c.volumeUsd }));
  const oldest = candles.reduce<string | null>((min, c) => (min === null || c.day < min ? c.day : min), null);
  const isLeadCovered = oldest !== null && oldest <= addDays(cf.soldAt, -REGRET_LEAD_DAYS);

  const peakDate = cf.kind === "missed" ? (cf.peakAt ?? null) : (cf.lowAt ?? null);
  const series = buildRegretSeries({
    kind: cf.kind,
    mint,
    symbol,
    coinId: page.coingeckoCoinId,
    saleDate: cf.soldAt,
    peakDate,
    asOfDay,
    candles,
    fetchedAt: new Date().toISOString(),
  });
  const guard = seriesMatchesCounterfactual(series, cf);
  const extras = raw.extras as Json;
  const chart = regretChartFor({ counterfactuals: [cf], regretSeries: series });

  // The sale's own price is not stored for a missed sale; what can be reached is the price the stored multiple implies.
  // Report whether it sits inside the sale day's candle range (same response), as a cross-check, not a gate.
  let saleRange = "n/a";
  const saleCandle = page.candles.find((c) => dayOfUnix(c.timestamp) === cf.soldAt);
  const peakClose = series.closes.find(([d]) => d === cf.peakAt)?.[1];
  if (cf.kind === "missed" && saleCandle !== undefined && peakClose !== undefined && cf.multiple !== undefined) {
    const implied = peakClose / cf.multiple;
    const isInside = implied >= saleCandle.low && implied <= saleCandle.high;
    saleRange = `implied sale price ${implied.toPrecision(4)} ${isInside ? "inside" : "OUTSIDE"} the sale day's range [${saleCandle.low.toPrecision(4)}, ${saleCandle.high.toPrecision(4)}]`;
  }

  console.log(
    [
      `${address.slice(0, 4)}: ${symbol} ${cf.kind} sold ${cf.soldAt}, end ${peakDate ?? "stopped trading"}, window to ${windowEnd}`,
      `  candles in page ${candles.length} (oldest ${oldest ?? "none"}, lead covered: ${isLeadCovered}), kept ${series.closes.length}, thin window days ${series.thinDays?.length ?? 0}, coinId ${series.coinId ?? "null"}`,
      `  guard ${guard.ok ? "PASS" : `FAIL at ${guard.failed}`} [${guard.passed.join(", ")}]${guard.multipleUnchecked ? " (multiple unchecked: sale price not stored)" : ""}`,
      `  ${saleRange}`,
      `  chart: ${chart === null ? `none (fewer than ${MIN_CHART_POINTS} points or no sale candle)` : `${chart.points.length} points, sale index ${chart.saleIndex}, end index ${chart.peakIndex}`}`,
    ].join("\n"),
  );

  if (!guard.ok || chart === null) {
    console.log("  not written");
    return;
  }
  if (isDryRun) {
    console.log("  dry run: not written");
    return;
  }
  // First key of extras, so the diff only adds lines (no trailing comma lands on an existing line).
  const next = { ...raw, extras: { regretSeries: series, ...extras } };
  writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`  written to ${file}`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const isDryRun = args.includes("--dry-run");
  const addresses = args.filter((a) => !a.startsWith("--"));
  for (const address of addresses.length > 0 ? addresses : BAKED) await backfill(address, isDryRun);
  const stats = getCoinGeckoClient().budget.stats();
  console.log(`CoinGecko HTTP calls this run: ${stats.calls} (retries ${stats.retries}); cached pages cost 0`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

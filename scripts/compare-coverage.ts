// Coverage comparison: CoinGecko wallet trades vs the Helius swap list the pipeline builds, joined on tx_hash.
// Usage: set -a; source .env; set +a; pnpm compare:coverage <wallet> [<wallet> ...]
// Keys come from process.env (COINGECKO_API_KEY, HELIUS_API_KEY) and are never logged. No request URL is written to
// disk: the cache and the evidence hold response-derived data only. Budget: 150 CoinGecko calls, 40 Helius calls in total.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { createFileCache } from "../lib/cache/file";
import type { Cache } from "../lib/cache/types";
import { createMemoryCache } from "../lib/cache/memory";
import { createHeliusClient, type FullPage, type FullRequest, type HeliusClient, type ParseResult } from "../lib/clients/helius";
import { BudgetExceededError, createBudgetedFetch, type BudgetedFetch } from "../lib/clients/fetch-with-budget";
import { fetchWalletTransactions, HISTORY_FROM_SECONDS, type FetchClient } from "../lib/report/stages/helius-fetch";
import { normalizeTransactions } from "../lib/report/stages/normalize";
import { SOL_MINT, type SwapEvent, type WalletEvent } from "../lib/events/types";
import type { HeliusFullTransaction } from "../lib/clients/helius";

export const COINGECKO_CALL_CAP = 150;
export const HELIUS_CALL_CAP = 40;
/** Stop before the cap is hit, so a window is never half fetched. */
export const CAP_MARGIN = 2;
const WINDOW_SECONDS = 29 * 86_400;
const CG_BASE = "https://pro-api.coingecko.com/api/v3/onchain/networks/solana/wallets";
/** A SOL amount counts as different when it is off by more than this share (fees sit around 1%). */
export const AMOUNT_TOLERANCE = 0.001;
const EVIDENCE_DIR = path.join("docs", "research", "evidence");
const CACHE_DIR = path.join("data", "cache", "compare");

// ---- shapes ----

export interface CgTradeRow {
  readonly id: string;
  readonly txHash: string;
  readonly timestamp: number;
  readonly kind: string;
  readonly poolDex: string | null;
  readonly fromToken: string;
  readonly toToken: string;
  readonly fromAmount: number;
  readonly toAmount: number;
}

export interface Leg {
  readonly mint: string;
  readonly amount: number;
}

export interface HeliusSwapRecord {
  readonly signature: string;
  readonly protocol: string | null;
  /** Transaction version as Helius reports it ("legacy", "0", "1"), null when absent. */
  readonly version: string | null;
  readonly failed: boolean;
  readonly hops: number;
  readonly tokenIn: Leg | null;
  readonly tokenOut: Leg | null;
}

export interface CoverageInput {
  readonly heliusSwaps: readonly HeliusSwapRecord[];
  /** Non-swap Helius events by signature (event kind). */
  readonly heliusOther: Readonly<Record<string, string>>;
  readonly cgRows: readonly CgTradeRow[];
}

export interface AmountDiff {
  readonly txHash: string;
  readonly side: "buy" | "sell";
  readonly heliusSol: number;
  readonly cgSol: number;
  readonly diffSol: number;
  readonly cgRows: number;
}

export interface OnlyHelius {
  readonly signature: string;
  readonly protocol: string | null;
  readonly version: string | null;
}

export interface OnlyCg {
  readonly txHash: string;
  readonly reason: string;
  readonly rows: number;
  readonly poolDexes: readonly string[];
}

export interface CoverageCounts {
  readonly heliusSwaps: number;
  readonly heliusFailedSwaps: number;
  readonly cgRows: number;
  readonly cgTransactions: number;
  readonly both: number;
  readonly onlyHelius: number;
  readonly onlyCg: number;
  readonly cgMultiRowTransactions: number;
  readonly cgMultiRowInBoth: number;
  readonly cgRowsInMultiRowTransactions: number;
  readonly cgRowsWithSolLeg: number;
  readonly cgTransactionsWithSolLeg: number;
  readonly amountCompared: number;
  readonly amountDiffering: number;
  readonly cgLowerThanHelius: number;
  readonly cgHigherThanHelius: number;
  readonly sumAbsDiffSol: number;
  readonly maxAbsDiffSol: number;
}

export interface BreakdownEntry {
  readonly heliusSwaps: number;
  readonly inBoth: number;
}

export interface CoverageReport {
  readonly counts: CoverageCounts;
  readonly byProtocol: Readonly<Record<string, BreakdownEntry>>;
  readonly byVersion: Readonly<Record<string, BreakdownEntry>>;
  readonly onlyHelius: readonly OnlyHelius[];
  readonly onlyCg: readonly OnlyCg[];
  readonly onlyCgByReason: Readonly<Record<string, number>>;
  readonly amountDiffs: readonly AmountDiff[];
}

// ---- pure join ----

function groupByTx(rows: readonly CgTradeRow[]): Map<string, CgTradeRow[]> {
  const map = new Map<string, CgTradeRow[]>();
  for (const row of rows) {
    const list = map.get(row.txHash);
    if (list === undefined) map.set(row.txHash, [row]);
    else list.push(row);
  }
  return map;
}

export function dedupeCgRows(rows: readonly CgTradeRow[]): readonly CgTradeRow[] {
  const seen = new Set<string>();
  const out: CgTradeRow[] = [];
  for (const row of rows) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    out.push(row);
  }
  return out;
}

function hasSolLeg(row: CgTradeRow): boolean {
  return row.fromToken === SOL_MINT || row.toToken === SOL_MINT;
}

function bump(map: Record<string, { heliusSwaps: number; inBoth: number }>, key: string, isBoth: boolean): void {
  const entry = map[key] ?? { heliusSwaps: 0, inBoth: 0 };
  entry.heliusSwaps += 1;
  if (isBoth) entry.inBoth += 1;
  map[key] = entry;
}

/** SOL moved by the wallet according to CoinGecko: net over every hop row of the transaction. */
function cgNetSol(rows: readonly CgTradeRow[], side: "buy" | "sell"): number {
  let out = 0;
  let received = 0;
  for (const row of rows) {
    if (row.fromToken === SOL_MINT) out += row.fromAmount;
    if (row.toToken === SOL_MINT) received += row.toAmount;
  }
  return side === "buy" ? out - received : received - out;
}

function heliusSolSide(swap: HeliusSwapRecord): { side: "buy" | "sell"; amount: number } | null {
  if (swap.tokenIn !== null && swap.tokenIn.mint === SOL_MINT && swap.tokenOut?.mint !== SOL_MINT) {
    return { side: "buy", amount: swap.tokenIn.amount };
  }
  if (swap.tokenOut !== null && swap.tokenOut.mint === SOL_MINT && swap.tokenIn?.mint !== SOL_MINT) {
    return { side: "sell", amount: swap.tokenOut.amount };
  }
  return null;
}

function reasonForMissing(txHash: string, input: CoverageInput, failed: ReadonlySet<string>): string {
  if (failed.has(txHash)) return "helius_failed_swap";
  const other = input.heliusOther[txHash];
  if (other !== undefined) return `helius_non_swap:${other}`;
  return "absent_from_helius_swap_list";
}

export function compareCoverage(input: CoverageInput): CoverageReport {
  const cgRows = dedupeCgRows(input.cgRows);
  const byTx = groupByTx(cgRows);
  const okSwaps = input.heliusSwaps.filter((s) => !s.failed);
  const failed = new Set(input.heliusSwaps.filter((s) => s.failed).map((s) => s.signature));
  const heliusSet = new Set(okSwaps.map((s) => s.signature));

  const byProtocol: Record<string, { heliusSwaps: number; inBoth: number }> = {};
  const byVersion: Record<string, { heliusSwaps: number; inBoth: number }> = {};
  const onlyHelius: OnlyHelius[] = [];
  const amountDiffs: AmountDiff[] = [];
  let both = 0;
  let multiRowInBoth = 0;
  let compared = 0;
  let differing = 0;
  let cgLower = 0;
  let cgHigher = 0;
  let sumAbs = 0;
  let maxAbs = 0;

  for (const swap of okSwaps) {
    const rows = byTx.get(swap.signature);
    const isBoth = rows !== undefined;
    bump(byProtocol, swap.protocol ?? "unlabeled", isBoth);
    bump(byVersion, swap.version ?? "unknown", isBoth);
    if (!isBoth) {
      onlyHelius.push({ signature: swap.signature, protocol: swap.protocol, version: swap.version });
      continue;
    }
    both += 1;
    if (rows.length > 1) multiRowInBoth += 1;
    const solSide = heliusSolSide(swap);
    const hasCgSol = rows.some(hasSolLeg);
    if (solSide === null || !hasCgSol) continue;
    compared += 1;
    const cgSol = cgNetSol(rows, solSide.side);
    const diff = cgSol - solSide.amount;
    const relative = solSide.amount === 0 ? Math.abs(diff) : Math.abs(diff) / solSide.amount;
    if (relative <= AMOUNT_TOLERANCE) continue;
    differing += 1;
    if (diff < 0) cgLower += 1;
    else cgHigher += 1;
    sumAbs += Math.abs(diff);
    maxAbs = Math.max(maxAbs, Math.abs(diff));
    amountDiffs.push({ txHash: swap.signature, side: solSide.side, heliusSol: solSide.amount, cgSol, diffSol: diff, cgRows: rows.length });
  }

  const onlyCg: OnlyCg[] = [];
  const onlyCgByReason: Record<string, number> = {};
  let multiRowTxs = 0;
  let multiRowRows = 0;
  let solTxs = 0;
  let solRows = 0;
  for (const [txHash, rows] of byTx) {
    if (rows.length > 1) {
      multiRowTxs += 1;
      multiRowRows += rows.length;
    }
    const solCount = rows.filter(hasSolLeg).length;
    solRows += solCount;
    if (solCount > 0) solTxs += 1;
    if (heliusSet.has(txHash)) continue;
    const reason = reasonForMissing(txHash, input, failed);
    onlyCgByReason[reason] = (onlyCgByReason[reason] ?? 0) + 1;
    const dexes = [...new Set(rows.map((r) => r.poolDex ?? "unknown"))];
    onlyCg.push({ txHash, reason, rows: rows.length, poolDexes: dexes });
  }

  return {
    counts: {
      heliusSwaps: okSwaps.length,
      heliusFailedSwaps: failed.size,
      cgRows: cgRows.length,
      cgTransactions: byTx.size,
      both,
      onlyHelius: onlyHelius.length,
      onlyCg: onlyCg.length,
      cgMultiRowTransactions: multiRowTxs,
      cgMultiRowInBoth: multiRowInBoth,
      cgRowsInMultiRowTransactions: multiRowRows,
      cgRowsWithSolLeg: solRows,
      cgTransactionsWithSolLeg: solTxs,
      amountCompared: compared,
      amountDiffering: differing,
      cgLowerThanHelius: cgLower,
      cgHigherThanHelius: cgHigher,
      sumAbsDiffSol: sumAbs,
      maxAbsDiffSol: maxAbs,
    },
    byProtocol,
    byVersion,
    onlyHelius,
    onlyCg,
    onlyCgByReason,
    amountDiffs,
  };
}

// ---- Helius side ----

export function swapRecordFromEvent(event: SwapEvent, version: string | null): HeliusSwapRecord {
  const tokenIn = event.tokenIn === null ? null : { mint: event.tokenIn.mint, amount: Number(event.tokenIn.amount) };
  const tokenOut = event.tokenOut === null ? null : { mint: event.tokenOut.mint, amount: Number(event.tokenOut.amount) };
  return { signature: event.signature, protocol: event.protocol, version, failed: event.failed, hops: event.hops, tokenIn, tokenOut };
}

export function splitHeliusEvents(
  events: readonly WalletEvent[],
  versions: ReadonlyMap<string, string | null>,
): { readonly swaps: readonly HeliusSwapRecord[]; readonly other: Readonly<Record<string, string>> } {
  const swaps: HeliusSwapRecord[] = [];
  const other: Record<string, string> = {};
  for (const event of events) {
    if (event.kind === "swap") swaps.push(swapRecordFromEvent(event, versions.get(event.signature) ?? null));
    else other[event.signature] = event.kind;
  }
  return { swaps, other };
}

export function versionLabel(tx: HeliusFullTransaction): string | null {
  const v = tx.version;
  if (v === undefined || v === null) return null;
  return String(v);
}

export class CapNearError extends Error {
  constructor(provider: string, calls: number, cap: number) {
    super(`Stopping: ${provider} calls at ${calls} of ${cap} (margin ${CAP_MARGIN}). Nothing partial was written for the current wallet; re-run to continue from the cache.`);
    this.name = "CapNearError";
  }
}

function cachedHeliusClient(inner: HeliusClient, cache: Cache, cap: number): FetchClient {
  function guard(): void {
    const calls = inner.budget.stats().calls;
    if (calls >= cap - CAP_MARGIN) throw new CapNearError("helius", calls, cap);
  }
  return {
    async getTransactionsForAddress(request: FullRequest): Promise<FullPage> {
      const key = `compare:helius:txs:v1:${JSON.stringify(request)}`;
      const cached = await cache.get<FullPage>(key);
      if (cached !== null) return cached;
      guard();
      const page = await inner.getTransactionsForAddress(request);
      await cache.set(key, page);
      return page;
    },
    async parseTransactions(signatures: readonly string[]): Promise<ParseResult> {
      const key = `compare:helius:parsed:v1:${signatures.join(",")}`;
      const cached = await cache.get<ParseResult>(key);
      if (cached !== null) return cached;
      guard();
      const result = await inner.parseTransactions(signatures);
      await cache.set(key, result);
      return result;
    },
  };
}

// ---- CoinGecko side ----

const cgPageSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      attributes: z.object({
        tx_hash: z.string(),
        block_timestamp: z.string(),
        kind: z.string(),
        pool_dex: z.string().nullish(),
        from_token_address: z.string(),
        to_token_address: z.string(),
        from_token_amount: z.string(),
        to_token_amount: z.string(),
      }),
    }),
  ),
  meta: z.object({ next_cursor: z.string().nullish() }).nullish(),
});

export function parseCgPage(json: unknown): { readonly rows: readonly CgTradeRow[]; readonly nextCursor: string | null } {
  const page = cgPageSchema.parse(json);
  const rows = page.data.map((r) => ({
    id: r.id,
    txHash: r.attributes.tx_hash,
    timestamp: Math.floor(Date.parse(r.attributes.block_timestamp) / 1000),
    kind: r.attributes.kind,
    poolDex: r.attributes.pool_dex ?? null,
    fromToken: r.attributes.from_token_address,
    toToken: r.attributes.to_token_address,
    fromAmount: Number(r.attributes.from_token_amount),
    toAmount: Number(r.attributes.to_token_amount),
  }));
  return { rows, nextCursor: page.meta?.next_cursor ?? null };
}

export function cgWindows(from: number, to: number): readonly { readonly from: number; readonly to: number }[] {
  const windows: { from: number; to: number }[] = [];
  for (let start = from; start <= to; start += WINDOW_SECONDS) {
    windows.push({ from: start, to: Math.min(start + WINDOW_SECONDS - 1, to) });
  }
  return windows;
}

interface CgPageEntry {
  readonly rows: readonly CgTradeRow[];
  readonly nextCursor: string | null;
}

async function fetchCgWallet(
  wallet: string,
  from: number,
  to: number,
  budget: BudgetedFetch,
  cache: Cache,
  apiKey: string,
): Promise<readonly CgTradeRow[]> {
  const all: CgTradeRow[] = [];
  for (const window of cgWindows(from, to)) {
    let cursor: string | null = null;
    let more = true;
    while (more) {
      const key: string = `compare:cg:trades:v1:${wallet}:${window.from}:${window.to}:${cursor ?? ""}`;
      let entry: CgPageEntry | null = await cache.get<CgPageEntry>(key);
      if (entry === null) {
        const calls = budget.stats().calls;
        if (calls >= COINGECKO_CALL_CAP - CAP_MARGIN) throw new CapNearError("coingecko", calls, COINGECKO_CALL_CAP);
        const c = cursor === null ? "" : `&cursor=${encodeURIComponent(cursor)}`;
        const res = await budget.fetch(`${CG_BASE}/${wallet}/trades?from=${window.from}&to=${window.to}&per_page=300${c}`, {
          headers: { "x-cg-pro-api-key": apiKey, accept: "application/json" },
        });
        if (!res.ok) throw new Error(`CoinGecko HTTP ${res.status} for wallet trades window ${window.from}-${window.to}`);
        entry = parseCgPage(await res.json());
        await cache.set(key, entry);
      }
      all.push(...entry.rows);
      more = entry.nextCursor !== null && entry.rows.length > 0;
      cursor = entry.nextCursor;
    }
  }
  return all;
}

// ---- orchestration ----

export interface SpentCalls {
  readonly coingecko: number;
  readonly helius: number;
  readonly heliusCredits: number;
  readonly heliusParsedEventsCalls: number;
}

interface WalletMeta {
  cgCalls: number;
  heliusCalls: number;
  heliusCredits: number;
  heliusParsedEventsCalls: number;
}

export interface WalletEvidence {
  readonly wallet: string;
  readonly generatedAt: string;
  readonly window: { readonly from: number; readonly to: number; readonly fromIso: string; readonly toIso: string };
  readonly callsThisRun: SpentCalls;
  /** Cumulative calls ever spent to fill the cache for this wallet and window. */
  readonly callsSpentTotal: SpentCalls;
  readonly heliusTransactions: number;
  readonly heliusUnlabeledMonths: number;
  readonly report: CoverageReport;
}

export function shortAddress(wallet: string): string {
  return wallet.slice(0, 6);
}

function pct(part: number, whole: number): string {
  if (whole === 0) return "n/a";
  return `${((part / whole) * 100).toFixed(1)}%`;
}

export function renderMarkdown(evidence: readonly WalletEvidence[], date: string, totals: SpentCalls): string {
  const head = evidence.map((e) => `\`${shortAddress(e.wallet)}...\``);
  function row(label: string, pick: (e: WalletEvidence) => string): string {
    return `| ${label} | ${evidence.map(pick).join(" | ")} |`;
  }
  const lines: string[] = [];
  lines.push("# Coverage: CoinGecko wallet trades vs Helius swap list");
  lines.push("");
  lines.push(`Generated ${date} by \`scripts/compare-coverage.ts\` (\`pnpm compare:coverage <wallet...>\`). Nothing here is hand-edited.`);
  lines.push("");
  lines.push("## Method");
  lines.push("");
  lines.push("- CoinGecko: `onchain/networks/solana/wallets/{address}/trades`, `per_page=300`, 29-day windows (the API rejects more than 30 days) from 2026-01-01T00:00:00Z to the end of the previous UTC day, following `meta.next_cursor`. Rows deduped by `id`.");
  lines.push("- Helius: the pipeline's own stages. `fetchWalletTransactions` (`getTransactionsForAddress`, full details, plus `POST /v1/parsed-events/transactions` labels) then `normalizeTransactions`. A Helius swap is a normalized `swap` event that did not fail. Version is the `version` field of the full transaction.");
  lines.push("- Join key: transaction signature = CoinGecko `tx_hash`. A CoinGecko transaction can have several rows (one per pool hop).");
  lines.push(`- Amount comparison: for swaps present on both sides with a SOL leg, the wallet's SOL according to Helius (balance deltas or summary) against CoinGecko's net SOL over all hop rows (SOL out minus SOL in for a buy). Different means more than ${AMOUNT_TOLERANCE * 100}% apart.`);
  lines.push("- Calls are counted by the budgeted fetch wrapper (retries included). Re-runs read `data/cache/compare/` and cost no calls; the call rows show the cumulative cost of filling the cache.");
  lines.push("");
  lines.push("## Results");
  lines.push("");
  lines.push(`| Measure | ${head.join(" | ")} |`);
  lines.push(`|---|${head.map(() => "---").join("|")}|`);
  lines.push(row("Helius swaps (not failed)", (e) => String(e.report.counts.heliusSwaps)));
  lines.push(row("CoinGecko rows", (e) => String(e.report.counts.cgRows)));
  lines.push(row("CoinGecko distinct transactions", (e) => String(e.report.counts.cgTransactions)));
  lines.push(row("Swaps in both", (e) => String(e.report.counts.both)));
  lines.push(row("Swaps only in Helius", (e) => `${e.report.counts.onlyHelius} (${pct(e.report.counts.onlyHelius, e.report.counts.heliusSwaps)} of Helius swaps)`));
  lines.push(row("Transactions only in CoinGecko", (e) => String(e.report.counts.onlyCg)));
  lines.push(row("CoinGecko transactions split in several rows", (e) => `${e.report.counts.cgMultiRowTransactions} (${pct(e.report.counts.cgMultiRowTransactions, e.report.counts.cgTransactions)}; ${e.report.counts.cgRowsInMultiRowTransactions} rows)`));
  lines.push(row("CoinGecko rows with a SOL leg shown as wSOL (So111...112)", (e) => `${e.report.counts.cgRowsWithSolLeg} rows in ${e.report.counts.cgTransactionsWithSolLeg} transactions`));
  lines.push(row("SOL amounts compared (both, SOL leg)", (e) => String(e.report.counts.amountCompared)));
  lines.push(row("SOL amounts that differ", (e) => `${e.report.counts.amountDiffering} (CoinGecko lower ${e.report.counts.cgLowerThanHelius}, higher ${e.report.counts.cgHigherThanHelius}; sum ${e.report.counts.sumAbsDiffSol.toFixed(4)} SOL, max ${e.report.counts.maxAbsDiffSol.toFixed(4)} SOL)`));
  lines.push(row("Helius transactions fetched", (e) => String(e.heliusTransactions)));
  lines.push(row("CoinGecko calls (cumulative)", (e) => String(e.callsSpentTotal.coingecko)));
  lines.push(row("Helius calls (cumulative; credits est.)", (e) => `${e.callsSpentTotal.helius} (${e.callsSpentTotal.heliusCredits} credits, ${e.callsSpentTotal.heliusParsedEventsCalls} parsed-events)`));
  lines.push("");
  lines.push(`Total spent across the wallets listed: CoinGecko ${totals.coingecko} of ${COINGECKO_CALL_CAP}, Helius ${totals.helius} of ${HELIUS_CALL_CAP}.`);
  lines.push("");
  for (const e of evidence) {
    lines.push(`## ${shortAddress(e.wallet)}... breakdown`);
    lines.push("");
    lines.push(`Wallet \`${e.wallet}\`, window ${e.window.fromIso} to ${e.window.toIso}.`);
    lines.push("");
    lines.push("| Helius protocol | Helius swaps | Also in CoinGecko |");
    lines.push("|---|---|---|");
    for (const [name, v] of Object.entries(e.report.byProtocol)) lines.push(`| ${name} | ${v.heliusSwaps} | ${v.inBoth} (${pct(v.inBoth, v.heliusSwaps)}) |`);
    lines.push("");
    lines.push("| Transaction version (Helius) | Helius swaps | Also in CoinGecko |");
    lines.push("|---|---|---|");
    for (const [name, v] of Object.entries(e.report.byVersion)) lines.push(`| ${name} | ${v.heliusSwaps} | ${v.inBoth} (${pct(v.inBoth, v.heliusSwaps)}) |`);
    lines.push("");
    const reasons = Object.entries(e.report.onlyCgByReason);
    if (reasons.length > 0) {
      lines.push("| Only in CoinGecko, why | Transactions |");
      lines.push("|---|---|");
      for (const [reason, n] of reasons) lines.push(`| ${reason} | ${n} |`);
      lines.push("");
    }
  }
  return `${lines.join("\n")}\n`;
}

async function runWallet(
  wallet: string,
  window: { from: number; to: number },
  env: { cg: BudgetedFetch; helius: HeliusClient; cache: Cache; cgKey: string },
): Promise<WalletEvidence> {
  const metaKey = `compare:meta:v1:${wallet}:${window.to}`;
  const meta = (await env.cache.get<WalletMeta>(metaKey)) ?? { cgCalls: 0, heliusCalls: 0, heliusCredits: 0, heliusParsedEventsCalls: 0 };
  const cg0 = env.cg.stats().calls;
  const h0 = env.helius.budget.stats().calls;
  const u0 = env.helius.usage();

  const cgRows = await fetchCgWallet(wallet, window.from, window.to, env.cg, env.cache, env.cgKey);
  const fetched = await fetchWalletTransactions(
    wallet,
    { client: cachedHeliusClient(env.helius, env.cache, HELIUS_CALL_CAP), cache: createMemoryCache(), now: () => (window.to + 1) * 1000 },
    { from: window.from, to: window.to },
  );
  const normalized = normalizeTransactions(fetched.inputs, wallet);
  const versions = new Map<string, string | null>();
  for (const input of fetched.inputs) versions.set(input.tx.transaction.signatures[0] as string, versionLabel(input.tx));
  const split = splitHeliusEvents(normalized.events, versions);

  const spent: SpentCalls = {
    coingecko: env.cg.stats().calls - cg0,
    helius: env.helius.budget.stats().calls - h0,
    heliusCredits: env.helius.usage().credits - u0.credits,
    heliusParsedEventsCalls: env.helius.usage().parsedEventsCalls - u0.parsedEventsCalls,
  };
  meta.cgCalls += spent.coingecko;
  meta.heliusCalls += spent.helius;
  meta.heliusCredits += spent.heliusCredits;
  meta.heliusParsedEventsCalls += spent.heliusParsedEventsCalls;
  await env.cache.set(metaKey, meta);

  return {
    wallet,
    generatedAt: new Date().toISOString(),
    window: { ...window, fromIso: new Date(window.from * 1000).toISOString(), toIso: new Date(window.to * 1000).toISOString() },
    callsThisRun: spent,
    callsSpentTotal: { coingecko: meta.cgCalls, helius: meta.heliusCalls, heliusCredits: meta.heliusCredits, heliusParsedEventsCalls: meta.heliusParsedEventsCalls },
    heliusTransactions: fetched.inputs.length,
    heliusUnlabeledMonths: fetched.coverage.unlabeledMonths,
    report: compareCoverage({ heliusSwaps: split.swaps, heliusOther: split.other, cgRows }),
  };
}

async function main(): Promise<number> {
  const wallets = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  if (wallets.length === 0) {
    console.error("usage: pnpm compare:coverage <wallet> [<wallet> ...]");
    return 2;
  }
  const cgKey = process.env.COINGECKO_API_KEY ?? "";
  if (cgKey === "" || (process.env.HELIUS_API_KEY ?? "") === "") {
    console.error("COINGECKO_API_KEY and HELIUS_API_KEY must be set (set -a; source .env; set +a)");
    return 2;
  }
  const todayStart = Math.floor(Date.now() / 86_400_000) * 86_400;
  const window = { from: HISTORY_FROM_SECONDS, to: todayStart - 1 };
  const cache = createFileCache({ dir: path.resolve(process.cwd(), CACHE_DIR) });
  const cg = createBudgetedFetch({ provider: "coingecko-compare", maxCalls: COINGECKO_CALL_CAP, requestsPerSecond: 4 });
  const helius = createHeliusClient({ maxCalls: HELIUS_CALL_CAP, requestsPerSecond: 4 });

  mkdirSync(EVIDENCE_DIR, { recursive: true });
  const evidence: WalletEvidence[] = [];
  for (const wallet of wallets) {
    console.log(`wallet ${shortAddress(wallet)}... (coingecko ${cg.stats().calls}/${COINGECKO_CALL_CAP}, helius ${helius.budget.stats().calls}/${HELIUS_CALL_CAP})`);
    const result = await runWallet(wallet, window, { cg, helius, cache, cgKey });
    writeFileSync(path.join(EVIDENCE_DIR, `coverage-${shortAddress(wallet)}.json`), `${JSON.stringify(result, null, 2)}\n`);
    evidence.push(result);
  }
  const totals: SpentCalls = {
    coingecko: evidence.reduce((n, e) => n + e.callsSpentTotal.coingecko, 0),
    helius: evidence.reduce((n, e) => n + e.callsSpentTotal.helius, 0),
    heliusCredits: evidence.reduce((n, e) => n + e.callsSpentTotal.heliusCredits, 0),
    heliusParsedEventsCalls: evidence.reduce((n, e) => n + e.callsSpentTotal.heliusParsedEventsCalls, 0),
  };
  const date = new Date().toISOString().slice(0, 10);
  writeFileSync(path.join(EVIDENCE_DIR, "coverage.md"), renderMarkdown(evidence, date, totals));
  console.log(`done: this run coingecko ${cg.stats().calls}, helius ${helius.budget.stats().calls}; evidence in ${EVIDENCE_DIR}`);
  return 0;
}

const isEntry = (process.argv[1] ?? "").endsWith("compare-coverage.ts");
if (isEntry) {
  main().then(
    (code) => process.exit(code),
    (err: unknown) => {
      if (err instanceof CapNearError || err instanceof BudgetExceededError) {
        console.error(err.message);
        process.exit(3);
      }
      console.error(err instanceof Error ? `${err.name}: ${err.message}` : "unknown error");
      process.exit(1);
    },
  );
}

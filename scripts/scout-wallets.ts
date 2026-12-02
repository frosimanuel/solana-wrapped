// Wallet scout: finds public wallets whose 2026 contains the moments the product is built around.
// Live run: SCOUT_LIVE=1, keys in the environment. Run with
//   set -a; source .env; set +a; SCOUT_LIVE=1 pnpm exec tsx --conditions=react-server scripts/scout-wallets.ts
// Every HTTP request goes through one counting, disk-cached, rate-limited fetch (data/cache/scout/http/), so a restart
// re-spends nothing and the call caps are hard. Keys and Helius URLs are never written to disk or printed.
// Writes: reads only. It never touches fixtures/, lib/ or scripts/demo-bake.ts.
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { classifyWallet } from "../lib/report/percentile/bots";
import { collectCandidates } from "../lib/report/percentile/sampler/collect";
import { createLiveApi } from "../lib/report/percentile/sampler/api-live";
import { MIN_MISSED_USD, MIN_SELL_USD } from "../lib/report/pricing/constants";
import { computeCounterfactuals } from "../lib/report/pricing/counterfactual";
import { dayOfUnix } from "../lib/report/pricing/dates";
import type { DailySeries, Ledger, PricingInputs } from "../lib/report/pricing/types";
import type { Report } from "../lib/report/types";

// ---- pure part: ranking and scoring (unit tested) ----

export const MIN_TX = 20;
export const PREFERRED_MAX_TX = 200;
export const SKIP_ABOVE_TX = 400;
export const MISSED_MIN_RATIO = 3;
export const CF_MAX_DAYS = 30;
export const GRAVEYARD_MIN = 3;
export const BEST_TRADE_MIN_MULTIPLE = 2;
export const BAD_TRADE_MIN_USD = 25;

export type TxBand = "skip" | "thin" | "ok" | "preferred";

/** 20 to 200 is preferred, 201 to 400 is allowed, above 400 is skipped, under 20 is thin (little to show). */
export function txBand(count: number): TxBand {
  if (count > SKIP_ABOVE_TX) return "skip";
  if (count > PREFERRED_MAX_TX) return "ok";
  if (count >= MIN_TX) return "preferred";
  return "thin";
}

export interface RankInput {
  readonly address: string;
  /** Transactions in 2026 from Helius (`signatures` mode, one call). */
  readonly txCount: number;
}

export interface Ranked extends RankInput {
  readonly band: TxBand;
}

const BAND_ORDER: Readonly<Record<TxBand, number>> = { preferred: 0, ok: 1, thin: 2, skip: 3 };

/** Drops `skip`, then preferred before ok before thin; inside a band the closer to 80 transactions the better. */
export function rankCandidates(input: readonly RankInput[]): readonly Ranked[] {
  const ranked: Ranked[] = input.map((c) => ({ ...c, band: txBand(c.txCount) })).filter((c) => c.band !== "skip");
  return ranked.sort((a, b) => {
    const byBand = BAND_ORDER[a.band] - BAND_ORDER[b.band];
    if (byBand !== 0) return byBand;
    const byDistance = Math.abs(a.txCount - 80) - Math.abs(b.txCount - 80);
    if (byDistance !== 0) return byDistance;
    return a.address.localeCompare(b.address);
  });
}

export interface ProbeStats {
  readonly address: string;
  /** Distinct tx hashes in the newest 30-day page of CoinGecko wallet trades. */
  readonly recentTx: number;
  readonly hasMore: boolean;
}

/** Which probed wallets are worth a Helius signatures call: trading now, not a full page, newest activity first. */
export function selectForHelius(probes: readonly ProbeStats[], limit: number): readonly ProbeStats[] {
  const usable = probes.filter((p) => p.recentTx >= 2 && !p.hasMore);
  return usable
    .slice()
    .sort((a, b) => Math.abs(a.recentTx - 15) - Math.abs(b.recentTx - 15) || a.address.localeCompare(b.address))
    .slice(0, limit);
}

export const MOMENTS = ["missed", "dodged", "graveyard", "best", "bad"] as const;
export type Moment = (typeof MOMENTS)[number];

export interface MomentFigure {
  readonly moment: Moment;
  readonly detail: string;
}

export interface MomentScore {
  readonly moments: readonly Moment[];
  readonly figures: readonly MomentFigure[];
}

function fmtUsd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

/** Scores one report (the shape the pipeline produces) against the five moments. */
export function scoreMoments(report: Pick<Report, "extras" | "sections">): MomentScore {
  const figures: MomentFigure[] = [];
  const extras = report.extras;
  const counterfactuals = extras?.counterfactuals ?? [];

  const missed = counterfactuals
    .filter((c) => c.kind === "missed" && c.priced && (c.multiple ?? 0) >= MISSED_MIN_RATIO && (c.daysBetween ?? Infinity) <= CF_MAX_DAYS)
    .sort((a, b) => (b.multiple ?? 0) - (a.multiple ?? 0))[0];
  if (missed !== undefined) {
    figures.push({
      moment: "missed",
      detail: `${missed.token.symbol}: sold ${missed.soldAt}, peak ${missed.peakAt ?? "?"} (${missed.daysBetween ?? "?"} days later), ${(missed.multiple ?? 0).toFixed(1)}x, ${fmtUsd(missed.missedUsd ?? 0)} missed`,
    });
  }

  const dodged = counterfactuals.filter((c) => c.kind === "dodged" && c.priced).sort((a, b) => (b.savedUsd ?? 0) - (a.savedUsd ?? 0))[0];
  if (dodged !== undefined) {
    const how = dodged.diedAt !== undefined ? `stopped trading ${dodged.diedAt}` : `fell ${Math.round(dodged.dropPct ?? 0)}%`;
    figures.push({ moment: "dodged", detail: `${dodged.token.symbol}: sold ${dodged.soldAt}, ${how}, ${fmtUsd(dodged.savedUsd ?? 0)} saved` });
  }

  const graveyard = report.sections.find((s) => s.kind === "graveyard");
  const dead = graveyard !== undefined && "tokens" in graveyard ? graveyard.tokens : [];
  if (dead.length >= GRAVEYARD_MIN) {
    const names = dead
      .slice(0, 5)
      .map((t) => t.symbol)
      .join(", ");
    figures.push({ moment: "graveyard", detail: `${dead.length} dead tokens (${names})` });
  }

  const win = extras?.win;
  if (win !== undefined && win.multiple >= BEST_TRADE_MIN_MULTIPLE) {
    figures.push({ moment: "best", detail: `${win.token.symbol}: ${win.multiple.toFixed(1)}x, +${fmtUsd(win.profitUsd)}, held ${Math.round(win.holdDays)} days` });
  }

  const loss = extras?.loss;
  if (loss !== undefined && loss.lossUsd >= BAD_TRADE_MIN_USD) {
    figures.push({ moment: "bad", detail: `${loss.token.symbol}: -${fmtUsd(loss.lossUsd)}, held ${Math.round(loss.holdDays)} days` });
  }

  return { moments: figures.map((f) => f.moment), figures };
}

/** Best priced "missed" counterfactual at any ratio, as text. Lets a run show how far wallets are from the 3x line. */
export function bestMissedAny(report: Pick<Report, "extras">): string | null {
  const all = (report.extras?.counterfactuals ?? []).filter((c) => c.kind === "missed" && c.priced);
  const top = all.sort((a, b) => (b.multiple ?? 0) - (a.multiple ?? 0))[0];
  if (top === undefined) return null;
  return `${top.token.symbol}: sold ${top.soldAt}, ${(top.multiple ?? 0).toFixed(1)}x within ${top.daysBetween ?? "?"} days, ${fmtUsd(top.missedUsd ?? 0)} missed`;
}

export interface ScoredWallet {
  readonly address: string;
  readonly moments: readonly Moment[];
}

/** Smallest set (at most `maxWallets`) of wallets whose moments together cover all five; null when none does. */
export function findCover(wallets: readonly ScoredWallet[], maxWallets = 3): readonly ScoredWallet[] | null {
  const useful = wallets.filter((w) => w.moments.length > 0);
  function covers(set: readonly ScoredWallet[]): boolean {
    const have = new Set(set.flatMap((w) => w.moments));
    return MOMENTS.every((m) => have.has(m));
  }
  for (let size = 1; size <= maxWallets; size += 1) {
    const found = search(useful, size, 0, [], covers);
    if (found !== null) return found;
  }
  return null;
}

function search(
  pool: readonly ScoredWallet[],
  size: number,
  from: number,
  chosen: readonly ScoredWallet[],
  covers: (set: readonly ScoredWallet[]) => boolean,
): readonly ScoredWallet[] | null {
  if (chosen.length === size) return covers(chosen) ? chosen : null;
  for (let i = from; i < pool.length; i += 1) {
    const found = search(pool, size, i + 1, [...chosen, pool[i] as ScoredWallet], covers);
    if (found !== null) return found;
  }
  return null;
}

/** Start of the UTC day. Probe windows use it so request URLs repeat within a day and the disk cache hits on a rerun. */
export function dayFloor(nowSec: number): number {
  return Math.floor(nowSec / 86400) * 86400;
}

// ---- token-seeded discovery (pure, unit tested) ----

export const SEED_MIN_RISE = 5;
const DAY_VOLUME_FLOOR_USD = 100;

export interface PoolListed {
  readonly mint: string;
  readonly name: string;
  readonly createdAt: string;
}

/** Base token and creation date of every pool in a listing response (trending_pools, new_pools, pools). */
export function parsePoolListing(json: unknown): readonly PoolListed[] {
  const data = (json as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return [];
  const out: PoolListed[] = [];
  for (const raw of data) {
    const item = raw as { attributes?: { name?: unknown; pool_created_at?: unknown }; relationships?: { base_token?: { data?: { id?: unknown } } } };
    const id = item.relationships?.base_token?.data?.id;
    if (typeof id !== "string" || !id.startsWith("solana_")) continue;
    out.push({ mint: id.slice("solana_".length), name: String(item.attributes?.name ?? ""), createdAt: String(item.attributes?.pool_created_at ?? "") });
  }
  return out;
}

export interface TokenProfile {
  readonly peakHigh: number;
  readonly peakTs: number;
  readonly lowBeforePeak: number;
  /** peakHigh over the lowest low between `sinceTs` and the peak. */
  readonly riseMultiple: number;
  /** 0 to 1: how far the last close sits under the peak. */
  readonly dropFromPeak: number;
  readonly lastVolumeTs: number | null;
}

/** Peak, rise and fall of a token since `sinceTs` from day candles [ts, o, h, l, c, volumeUsd] (any order). Null when unusable. */
export function profileToken(candles: readonly (readonly number[])[], sinceTs: number): TokenProfile | null {
  const rows = candles.filter((c) => c.length >= 6 && (c[0] as number) >= sinceTs).sort((a, b) => (a[0] as number) - (b[0] as number));
  if (rows.length < 3) return null;
  let peak = rows[0] as readonly number[];
  for (const r of rows) if ((r[2] as number) > (peak[2] as number)) peak = r;
  const peakHigh = peak[2] as number;
  const upToPeak = rows.filter((r) => (r[0] as number) <= (peak[0] as number));
  const lowBeforePeak = Math.min(...upToPeak.map((r) => r[3] as number).filter((v) => v > 0));
  if (!(peakHigh > 0) || !Number.isFinite(lowBeforePeak)) return null;
  const withVolume = rows.filter((r) => (r[5] as number) >= DAY_VOLUME_FLOOR_USD);
  const lastClose = (rows[rows.length - 1] as readonly number[])[4] as number;
  return {
    peakHigh,
    peakTs: peak[0] as number,
    lowBeforePeak,
    riseMultiple: peakHigh / lowBeforePeak,
    dropFromPeak: Math.max(0, 1 - lastClose / peakHigh),
    lastVolumeTs: withVolume.length === 0 ? null : ((withVolume[withVolume.length - 1] as readonly number[])[0] as number),
  };
}

/** A token worth pulling top traders for: it rose at least SEED_MIN_RISE times from a low to a peak in the window. */
export function isSeedToken(profile: TokenProfile | null): boolean {
  return profile !== null && profile.riseMultiple >= SEED_MIN_RISE;
}

// ---- sell-anchored qualifying rule (D-030 item 2; pure, unit tested) ----
// The rule is the engine's own: `computeCounterfactuals` runs on a one-sell ledger, so the 7-day gate (`MIN_PARTIAL_DAYS`),
// the 30-day window (`CF_WINDOW_DAYS`, capped at asOf), the closes-only peak and the volume floor cannot drift from the product.
// The scout only adds its stricter thresholds on top: ratio >= MISSED_MIN_RATIO and missed USD >= MIN_MISSED_USD.

export const ANCHOR_MIN_MISSED_USD = MIN_MISSED_USD;

export interface AnchorSell {
  readonly wallet: string;
  readonly mint: string;
  readonly signature: string;
  readonly blockTime: number;
  readonly qty: number;
  /** This sell's own price, never a wallet average. */
  readonly unitPriceUsd: number;
  readonly proceedsUsd: number;
}

/** Everything needed to audit a pick without replaying anything. */
export interface SellEvidence {
  readonly wallet: string;
  readonly mint: string;
  readonly symbol: string | null;
  readonly signature: string;
  readonly sellDay: string;
  readonly sellPriceUsd: number;
  readonly qty: number;
  readonly proceedsUsd: number;
  readonly peakCloseDay: string;
  readonly peakCloseUsd: number;
  readonly ratio: number;
  readonly missedUsd: number;
  /** Candles inside the window (days with a candle), not the calendar length. */
  readonly windowDays: number;
  readonly windowStart: string;
  readonly windowEnd: string;
  /** True when the window was cut at asOf (sell less than 30 days old). */
  readonly partialWindow: boolean;
}

export type AnchorVerdict =
  | { readonly qualifies: true; readonly evidence: SellEvidence }
  | { readonly qualifies: false; readonly reason: string; readonly ratio: number | null };

function seriesFromOhlcv(mint: string, ohlcv: readonly (readonly number[])[]): DailySeries {
  const candles = new Map<string, { day: string; close: number; volumeUsd: number | null }>();
  for (const row of ohlcv) {
    if (row.length < 6) continue;
    const day = dayOfUnix(row[0] as number);
    candles.set(day, { day, close: row[4] as number, volumeUsd: row[5] as number });
  }
  return { mint, denomination: "usd", candles, origin: "onchain/ohlcv/day", endpoint: `onchain/networks/solana/tokens/${mint}/ohlcv/day`, coingeckoCoinId: null };
}

/**
 * One sell against the token's day candles [ts, o, h, l, c, volumeUsd], judged by the engine. Closes only: the open, high and
 * low of a candle never enter. A sell under MIN_PARTIAL_DAYS old, a peak before the sell, or a peak after the 30-day window
 * all fail here because the engine's window does not contain them.
 */
export function anchoredMiss(sell: AnchorSell, ohlcv: readonly (readonly number[])[], asOf: Date, symbol: string | null = null): AnchorVerdict {
  const ledger = {
    perToken: new Map([[sell.mint, { mint: sell.mint, tradedUsd: sell.proceedsUsd }]]),
    sells: [{ mint: sell.mint, signature: sell.signature, blockTime: sell.blockTime, qty: sell.qty, unitPriceUsd: sell.unitPriceUsd, proceedsUsd: sell.proceedsUsd }],
    buys: [],
  } as unknown as Ledger;
  const inputs: PricingInputs = { sol: null, series: new Map([[sell.mint, seriesFromOhlcv(sell.mint, ohlcv)]]), currentPrices: new Map() };
  const result = computeCounterfactuals(ledger, inputs, asOf);
  const cf = result.sells[0];
  if (cf === undefined) return { qualifies: false, reason: result.notQualified[0]?.reason ?? "not-evaluated", ratio: null };
  const enough = cf.ratio !== null && cf.ratio >= MISSED_MIN_RATIO && cf.missedUsd >= ANCHOR_MIN_MISSED_USD;
  if (!enough || cf.ratio === null || cf.peakUsd === null || cf.peakDay === null) return { qualifies: false, reason: "below-threshold", ratio: cf.ratio };
  return {
    qualifies: true,
    evidence: {
      wallet: sell.wallet,
      mint: sell.mint,
      symbol,
      signature: sell.signature,
      sellDay: cf.day,
      sellPriceUsd: cf.sellPriceUsd,
      qty: cf.qty,
      proceedsUsd: cf.proceedsUsd,
      peakCloseDay: cf.peakDay,
      peakCloseUsd: cf.peakUsd,
      ratio: cf.ratio,
      missedUsd: cf.missedUsd,
      windowDays: cf.windowDays,
      windowStart: cf.windowStart,
      windowEnd: cf.windowEnd,
      partialWindow: cf.partial,
    },
  };
}

export interface AnchoredWallet {
  readonly wallet: string;
  readonly totalMissedUsd: number;
  readonly best: SellEvidence;
  readonly sells: readonly SellEvidence[];
}

/** Wallets by total missed USD over their qualifying sells (biggest first), best single sell inside each. */
export function aggregateAnchored(evidence: readonly SellEvidence[]): readonly AnchoredWallet[] {
  const byWallet = new Map<string, SellEvidence[]>();
  for (const e of evidence) {
    const list = byWallet.get(e.wallet) ?? [];
    list.push(e);
    byWallet.set(e.wallet, list);
  }
  const out: AnchoredWallet[] = [];
  for (const [wallet, sells] of byWallet) {
    const sorted = [...sells].sort((a, b) => b.missedUsd - a.missedUsd || a.signature.localeCompare(b.signature));
    const best = sorted[0] as SellEvidence;
    out.push({ wallet, totalMissedUsd: sorted.reduce((s, e) => s + e.missedUsd, 0), best, sells: sorted });
  }
  return out.sort((a, b) => b.totalMissedUsd - a.totalMissedUsd || a.wallet.localeCompare(b.wallet));
}

/** A raw CoinGecko wallet trade row (attributes) that sold `mint`: the sell's own price, amount and USD. Null when it is not a priced sell. */
export function sellFromTradeAttributes(wallet: string, attrs: Record<string, unknown>): AnchorSell | null {
  const isSell = attrs.kind === "sell";
  const mint = attrs.from_token_address;
  const hash = attrs.tx_hash;
  const when = Date.parse(String(attrs.block_timestamp));
  const qty = Number(attrs.from_token_amount);
  const price = Number(attrs.price_from_in_usd);
  const proceeds = Number(attrs.volume_in_usd);
  const usable = typeof mint === "string" && typeof hash === "string" && Number.isFinite(when) && qty > 0 && price > 0 && proceeds > 0;
  if (!isSell || !usable) return null;
  return { wallet, mint, signature: hash, blockTime: Math.floor(when / 1000), qty, unitPriceUsd: price, proceedsUsd: proceeds };
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

// ---- impure part: counted, cached, rate limited fetch ----

export const CG_CAP = 300;
export const HELIUS_CAP = 80;
const RPS = 2;
const CACHE_DIR = "data/cache/scout";

export class ScoutBudgetError extends Error {
  readonly provider: "coingecko" | "helius";
  constructor(provider: "coingecko" | "helius") {
    super(`scout cap reached for ${provider}`);
    this.name = "ScoutBudgetError";
    this.provider = provider;
  }
}

export interface Counter {
  coingecko: number;
  helius: number;
  cacheHits: number;
}

interface CountingFetch {
  readonly counter: Counter;
  readonly install: () => void;
}

function providerOf(url: string): "coingecko" | "helius" | null {
  if (url.startsWith("https://pro-api.coingecko.com/")) return "coingecko";
  if (url.startsWith("https://mainnet.helius-rpc.com/")) return "helius";
  return null;
}

/** Cache key: method, URL without its query for Helius (the key lives there), and the body. Never the key. */
function cacheKey(provider: "coingecko" | "helius", url: string, body: string): string {
  const stable = provider === "helius" ? url.split("?")[0] : url;
  return createHash("sha256").update(`${provider}|${stable}|${body}`).digest("hex");
}

function createCountingFetch(cacheDir: string, caps: { readonly coingecko: number; readonly helius: number }): CountingFetch {
  const counter: Counter = { coingecko: 0, helius: 0, cacheHits: 0 };
  const httpDir = path.join(cacheDir, "http");
  mkdirSync(httpDir, { recursive: true });
  const realFetch = globalThis.fetch.bind(globalThis);
  let chain: Promise<unknown> = Promise.resolve();
  let lastSent = 0;

  async function send(provider: "coingecko" | "helius", input: string, init: RequestInit | undefined): Promise<Response> {
    if (counter[provider] >= caps[provider]) throw new ScoutBudgetError(provider);
    const wait = lastSent + 1000 / RPS - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastSent = Date.now();
    counter[provider] += 1;
    return realFetch(input, init);
  }

  async function scoutFetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
    let url: string;
    if (typeof input === "string") url = input;
    else if (input instanceof URL) url = input.href;
    else url = input.url;
    const provider = providerOf(url);
    if (provider === null) return realFetch(input, init);
    const body = typeof init?.body === "string" ? init.body : "";
    const file = path.join(httpDir, `${cacheKey(provider, url, body)}.json`);
    if (existsSync(file)) {
      counter.cacheHits += 1;
      const cached = JSON.parse(readFileSync(file, "utf8")) as { status: number; text: string };
      return new Response(cached.text, { status: cached.status, headers: { "content-type": "application/json" } });
    }
    // One request at a time, in order: keeps the rate at or under RPS whatever the callers do.
    const run = chain.then(() => send(provider, url, init));
    chain = run.catch(() => undefined);
    const response = await run;
    const text = await response.text();
    // Only successful bodies are cached; an error is retried (and counted) on the next run.
    if (response.ok) writeFileSync(file, JSON.stringify({ status: response.status, text }));
    return new Response(text, { status: response.status, headers: { "content-type": "application/json" } });
  }

  return {
    counter,
    install: () => {
      globalThis.fetch = scoutFetch as typeof fetch;
    },
  };
}

// ---- live run ----

const YEAR_START = Date.UTC(2026, 0, 1) / 1000;
const HELIUS_RPC = "https://mainnet.helius-rpc.com/";
/** The pipeline takes about 20 Helius calls and up to 60+ CoinGecko calls for one wallet. */
const PIPELINE_MIN_HELIUS = 18;
const PIPELINE_MIN_CG = 30;

interface Args {
  readonly probes: number;
  readonly heliusRank: number;
  readonly pools: number;
  readonly dir: string;
  readonly cgCap: number;
  readonly heliusCap: number;
  readonly discovery: "anchored" | "pools";
  readonly samplerDir: string;
  /** CoinGecko calls the exact-price stage may spend (one per wallet and sell day). */
  readonly exactCap: number;
  /** Engine runs on the top qualifiers. */
  readonly confirm: number;
  /** Extra wallets (full addresses, comma separated) to run through the engine without a scout claim. */
  readonly confirmAlso: readonly string[];
  readonly rescore: boolean;
  /** Address prefixes to score (comma separated); empty means all. */
  readonly only: readonly string[];
}

function parseArgs(argv: readonly string[]): Args {
  function num(name: string, fallback: number): number {
    const i = argv.indexOf(name);
    const n = i >= 0 ? Number(argv[i + 1]) : fallback;
    return Number.isInteger(n) && n > 0 ? n : fallback;
  }
  const i = argv.indexOf("--dir");
  return { probes: num("--probes", 70), heliusRank: num("--helius-rank", 14), pools: num("--pools", 8), dir: i >= 0 ? String(argv[i + 1]) : CACHE_DIR, cgCap: num("--cg-cap", CG_CAP),
    heliusCap: num("--helius-cap", HELIUS_CAP),
    discovery: argv.includes("--discovery") && argv[argv.indexOf("--discovery") + 1] === "pools" ? "pools" : "anchored",
    samplerDir: argv.includes("--sampler-dir") ? String(argv[argv.indexOf("--sampler-dir") + 1]) : "data/cache/sampler",
    exactCap: num("--exact-cap", 400),
    confirmAlso: argv.includes("--confirm-also") ? String(argv[argv.indexOf("--confirm-also") + 1]).split(",").filter((a) => a !== "") : [],
    confirm: argv.includes("--confirm") ? Number(argv[argv.indexOf("--confirm") + 1]) || 0 : 0,
    rescore: argv.includes("--rescore"),
    only: argv.includes("--only") ? String(argv[argv.indexOf("--only") + 1]).split(",").filter((a) => a !== "") : [],
  };
}

async function heliusSignatureCount(apiKey: string, address: string): Promise<number> {
  const response = await fetch(`${HELIUS_RPC}?api-key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "1",
      method: "getTransactionsForAddress",
      params: [
        address,
        {
          transactionDetails: "signatures",
          limit: 1000,
          sortOrder: "desc",
          maxSupportedTransactionVersion: 1,
          filters: { blockTime: { gte: YEAR_START } },
        },
      ],
    }),
  });
  if (!response.ok) throw new Error(`helius HTTP ${response.status}`);
  const json = (await response.json()) as { result?: { data?: unknown[]; paginationToken?: string | null }; error?: unknown };
  if (json.error !== undefined || json.result?.data === undefined) throw new Error("helius error body");
  // The token is returned even on short pages (seen live: 24 rows plus a token), so only a full page counts as "1,000 or more".
  const more = json.result.data.length >= 1000;
  return more ? SKIP_ABOVE_TX + 1 : json.result.data.length;
}

interface ResultLine {
  readonly address: string;
  readonly txCount: number;
  readonly ok: boolean;
  readonly error?: string;
  readonly moments: readonly Moment[];
  readonly figures: readonly MomentFigure[];
  readonly missedAny?: string | null;
  readonly summary?: { readonly swaps: number; readonly volumeUsd: number; readonly activeDays: number };
}

// ---- sell-anchored scan (impure: reads the sampler cache, spends CoinGecko only for exact sell prices) ----

export interface SamplerRow {
  readonly id: string;
  readonly txHash: string;
  readonly timestamp: number;
  readonly kind: string;
  readonly fromToken: string;
  readonly volumeUsd: number;
}

export interface ProxyHit {
  readonly wallet: string;
  readonly mint: string;
  readonly signature: string;
  readonly blockTime: number;
  readonly proxyMissedUsd: number;
}

/**
 * Stage A, zero calls. Sampler rows carry no token amounts, so the sell's price is unknown here. The sell-day candle LOW is
 * the most generous price the sell could have had: a sell that does not reach the line even at the low is dropped, and one that
 * does is only a candidate until stage B reads its real price. The verdict itself still comes from `anchoredMiss`.
 */
export function proxyCandidates(wallet: string, rows: readonly SamplerRow[], ohlcvByMint: ReadonlyMap<string, readonly (readonly number[])[]>, asOf: Date): readonly ProxyHit[] {
  const seen = new Set<string>();
  const hits: ProxyHit[] = [];
  for (const row of rows) {
    if (row.kind !== "sell" || seen.has(row.id) || !(row.volumeUsd >= MIN_SELL_USD)) continue;
    seen.add(row.id);
    const candles = ohlcvByMint.get(row.fromToken);
    if (candles === undefined) continue;
    const day = dayOfUnix(row.timestamp);
    const dayCandle = candles.find((c) => c.length >= 6 && dayOfUnix(c[0] as number) === day);
    const low = dayCandle === undefined ? 0 : (dayCandle[3] as number);
    if (!(low > 0)) continue;
    const verdict = anchoredMiss(
      { wallet, mint: row.fromToken, signature: row.txHash, blockTime: row.timestamp, qty: row.volumeUsd / low, unitPriceUsd: low, proceedsUsd: row.volumeUsd },
      candles,
      asOf,
    );
    if (verdict.qualifies) hits.push({ wallet, mint: row.fromToken, signature: row.txHash, blockTime: row.timestamp, proxyMissedUsd: verdict.evidence.missedUsd });
  }
  return hits;
}

interface SamplerData {
  readonly keptWallets: readonly string[];
  readonly rowsByWallet: ReadonlyMap<string, SamplerRow[]>;
  readonly ohlcv: ReadonlyMap<string, readonly (readonly number[])[]>;
}

function readSampler(dir: string): SamplerData {
  const kept: string[] = [];
  for (const line of readFileSync(path.join(dir, "wallets-300.jsonl"), "utf8").split("\n")) {
    if (line.trim() === "") continue;
    const entry = JSON.parse(line) as { wallet: string; kept: boolean };
    if (entry.kept) kept.push(entry.wallet);
  }
  const rowsByWallet = new Map<string, SamplerRow[]>();
  const ohlcv = new Map<string, readonly (readonly number[])[]>();
  for (const shard of readdirSync(dir, { withFileTypes: true })) {
    if (!shard.isDirectory()) continue;
    for (const name of readdirSync(path.join(dir, shard.name))) {
      const entry = JSON.parse(readFileSync(path.join(dir, shard.name, name), "utf8")) as { key: string; value: string };
      const key = JSON.parse(entry.key) as string[];
      const value = JSON.parse(entry.value) as unknown;
      if (key[0] === "ohlcv" && Array.isArray(value)) ohlcv.set(String(key[1]), value as number[][]);
      if (key[0] === "walletTrades") {
        const rows = (value as { rows?: SamplerRow[] }).rows ?? [];
        const list = rowsByWallet.get(String(key[1])) ?? [];
        list.push(...rows);
        rowsByWallet.set(String(key[1]), list);
      }
    }
  }
  return { keptWallets: kept, rowsByWallet, ohlcv };
}

interface RunContext {
  readonly cgKey: string;
  readonly args: Args;
  readonly counter: Counter;
  readonly log: (line: string) => void;
  readonly env: Readonly<Record<string, string | undefined>>;
}

const CG_BASE = "https://pro-api.coingecko.com/api/v3/onchain/networks/solana";

async function cgFetchJson(cgKey: string, pathAndQuery: string): Promise<unknown | null> {
  const response = await fetch(`${CG_BASE}${pathAndQuery}`, { headers: { "x-cg-pro-api-key": cgKey, accept: "application/json" } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`CoinGecko HTTP ${response.status} for ${pathAndQuery.split("?")[0]}`);
  return response.json();
}

async function runAnchored(ctx: RunContext): Promise<void> {
  const { cgKey, args, counter, log } = ctx;
  const asOf = new Date();
  const sampler = readSampler(args.samplerDir);
  log(`stage A: ${sampler.keptWallets.length} kept wallets, ${sampler.ohlcv.size} cached tokens (0 calls)`);

  // Stage A: candidates per wallet, ranked by the generous proxy.
  const hitsByWallet = new Map<string, ProxyHit[]>();
  for (const wallet of sampler.keptWallets) {
    const hits = proxyCandidates(wallet, sampler.rowsByWallet.get(wallet) ?? [], sampler.ohlcv, asOf);
    if (hits.length > 0) hitsByWallet.set(wallet, [...hits]);
  }
  const rankedWallets = [...hitsByWallet.entries()]
    .map(([wallet, hits]) => ({ wallet, hits, proxy: hits.reduce((s, h) => s + h.proxyMissedUsd, 0) }))
    .sort((a, b) => b.proxy - a.proxy || a.wallet.localeCompare(b.wallet));
  log(`stage A: ${rankedWallets.length} wallets with at least one candidate sell, ${rankedWallets.reduce((s, w) => s + w.hits.length, 0)} sells`);

  // Stage B: the real price of each candidate sell, one wallet-trades call per wallet and sell day.
  const evidence: SellEvidence[] = [];
  const rejected: { wallet: string; mint: string; signature: string; reason: string; ratio: number | null }[] = [];
  const stageBStart = counter.coingecko;
  let stoppedEarly = false;
  stageB: for (const entry of rankedWallets) {
    const byDay = new Map<number, ProxyHit[]>();
    for (const hit of entry.hits) {
      const dayStart = dayFloor(hit.blockTime);
      byDay.set(dayStart, [...(byDay.get(dayStart) ?? []), hit]);
    }
    for (const [dayStart, hits] of byDay) {
      if (counter.coingecko - stageBStart >= args.exactCap) {
        stoppedEarly = true;
        break stageB;
      }
      const wanted = new Set(hits.map((h) => `${h.signature}|${h.mint}`));
      let cursor = "";
      for (let page = 0; page < 3; page += 1) {
        const body = (await cgFetchJson(cgKey, `/wallets/${entry.wallet}/trades?from=${dayStart}&to=${dayStart + 86399}&per_page=300${cursor}`)) as {
          data?: { attributes?: Record<string, unknown> }[];
          meta?: { next_cursor?: string | null };
        } | null;
        for (const row of body?.data ?? []) {
          const sell = sellFromTradeAttributes(entry.wallet, row.attributes ?? {});
          if (sell === null || !wanted.has(`${sell.signature}|${sell.mint}`)) continue;
          const verdict = anchoredMiss(sell, sampler.ohlcv.get(sell.mint) ?? [], asOf);
          if (verdict.qualifies) evidence.push(verdict.evidence);
          else rejected.push({ wallet: sell.wallet, mint: sell.mint, signature: sell.signature, reason: verdict.reason, ratio: verdict.ratio });
        }
        const next = body?.meta?.next_cursor;
        if (typeof next !== "string" || next === "") break;
        cursor = `&cursor=${encodeURIComponent(next)}`;
      }
    }
  }
  const qualifiers = aggregateAnchored(evidence);
  log(`stage B: ${evidence.length} sells qualify in ${qualifiers.length} wallets, ${rejected.length} rejected at the real price${stoppedEarly ? " (exact cap reached)" : ""}`);

  // Symbols for the top qualifiers only (one call per token).
  const symbols = new Map<string, string | null>();
  for (const q of qualifiers.slice(0, 12)) {
    for (const e of q.sells.slice(0, 3)) {
      if (symbols.has(e.mint)) continue;
      const info = (await cgFetchJson(cgKey, `/tokens/${e.mint}/info`)) as { data?: { attributes?: { symbol?: string } } } | null;
      symbols.set(e.mint, info?.data?.attributes?.symbol ?? null);
    }
  }
  const withSymbols = qualifiers.map((q) => ({
    ...q,
    best: { ...q.best, symbol: symbols.get(q.best.mint) ?? q.best.symbol },
    sells: q.sells.map((e) => ({ ...e, symbol: symbols.get(e.mint) ?? e.symbol })),
  }));
  writeFileSync(path.join(args.dir, "anchored.json"), JSON.stringify({ asOf: asOf.toISOString(), qualifiers: withSymbols, rejected }, null, 2));
  for (const q of withSymbols.slice(0, 15)) {
    log(`${shortAddress(q.wallet)} total missed $${q.totalMissedUsd.toFixed(0)} over ${q.sells.length} sells; best ${q.best.symbol ?? shortAddress(q.best.mint)} sold ${q.best.sellDay} at ${q.best.sellPriceUsd.toPrecision(4)}, peak close ${q.best.peakCloseUsd.toPrecision(4)} on ${q.best.peakCloseDay}, ${q.best.ratio.toFixed(1)}x, $${q.best.missedUsd.toFixed(0)}`);
  }

  // Stage C: the real engine on the top qualifiers.
  if (args.confirm > 0 || args.confirmAlso.length > 0) {
    const { runLivePipeline } = await import("../lib/report/demo-bake");
    const confirmFile = path.join(args.dir, "confirm.jsonl");
    const targets: { wallet: string; best: SellEvidence | null }[] = [...withSymbols.slice(0, args.confirm).map((q) => ({ wallet: q.wallet, best: q.best })), ...args.confirmAlso.map((wallet) => ({ wallet, best: null }))];
    for (const q of targets) {
      let line: Record<string, unknown>;
      try {
        const run = await runLivePipeline(q.wallet, ctx.env);
        const rows = (run.report.extras?.counterfactuals ?? []).filter((c) => c.kind === "missed");
        line = {
          wallet: q.wallet,
          expected: q.best,
          engineMissed: rows.map((c) => ({ symbol: c.token.symbol, mint: c.token.mint ?? null, soldAt: c.soldAt, peakAt: c.peakAt ?? null, multiple: c.multiple ?? null, missedUsd: c.missedUsd ?? null, priced: c.priced })),
          engineMissedForExpectedMint: rows.filter((c) => q.best !== null && c.token.mint === q.best.mint).map((c) => ({ soldAt: c.soldAt, multiple: c.multiple ?? null, missedUsd: c.missedUsd ?? null })),
          swaps: run.report.extras?.totals.tokenCount ?? 0,
        };
      } catch (error) {
        line = { wallet: q.wallet, expected: q.best, error: error instanceof ScoutBudgetError ? error.message : String(error instanceof Error ? error.message : "failed") };
      }
      appendFileSync(confirmFile, `${JSON.stringify(line)}\n`);
      log(`confirm ${shortAddress(q.wallet)}: ${JSON.stringify(line.engineMissedForExpectedMint ?? line.error)}`);
    }
  }
}

async function main(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): Promise<number> {
  if (env.SCOUT_LIVE !== "1") {
    console.log(`dry run: set SCOUT_LIVE=1 to spend up to ${CG_CAP} CoinGecko and ${HELIUS_CAP} Helius calls (2 rps).`);
    return 0;
  }
  const cgKey = env.COINGECKO_API_KEY ?? "";
  const heliusKey = env.HELIUS_API_KEY ?? "";
  if (cgKey === "" || heliusKey === "") {
    console.error("missing keys: COINGECKO_API_KEY, HELIUS_API_KEY");
    return 2;
  }
  const args = parseArgs(argv);
  mkdirSync(args.dir, { recursive: true });
  const counting = createCountingFetch(args.dir, { coingecko: args.cgCap, helius: args.heliusCap });
  counting.install();
  const { counter } = counting;
  const resultsFile = path.join(args.dir, "results.jsonl");
  const log = (line: string): void => console.log(`[cg ${counter.coingecko}/${args.cgCap} helius ${counter.helius}/${args.heliusCap} cache ${counter.cacheHits}] ${line}`);
  let stopReason = "finished";

  if (args.discovery === "anchored") {
    try {
      await runAnchored({ cgKey, args, counter, log, env });
    } catch (error) {
      const capHit = error instanceof ScoutBudgetError;
      console.log(JSON.stringify({ stopReason: capHit ? `budget cap (${error.provider})` : `error: ${error instanceof Error ? error.message : "unknown"}` }));
    }
    console.log(JSON.stringify({ calls: { coingecko: counter.coingecko, helius: counter.helius }, cacheHits: counter.cacheHits }));
    return 0;
  }

  try {
    let addresses: readonly string[];
    {
      // 1. discovery: mid-rank and trending pools (the top pools repeat the same arbitrage bots, see sampler-measurements).
      const api = createLiveApi(cgKey, args.cgCap);
      const found = await collectCandidates(api, {
        mix: { top: 0, mid: args.pools, trending: args.pools, new: 0 },
        pagesPerPool: 1,
        targetCandidates: args.probes * 3,
        seedCallCap: 2 + args.pools * 2,
      });
      log(`discovery: ${found.candidates.length} candidates from ${found.pools.length} pools`);

      // 2. bot probe on the newest 30 days (1 CoinGecko call each), keep non-bots, remember how busy they are now.
      const now = dayFloor(Math.floor(Date.now() / 1000));
      const probes: ProbeStats[] = [];
      let probed = 0;
      for (const address of found.candidates) {
        if (probed >= args.probes) break;
        probed += 1;
        const page = await api.walletTrades(address, now - 30 * 86400 + 1, now, null);
        const verdict = classifyWallet(page.rows, { requireActive: false });
        if (!verdict.kept) continue;
        probes.push({ address, recentTx: new Set(page.rows.map((r) => r.txHash)).size, hasMore: page.nextCursor !== null });
      }
      log(`probe: ${probed} probed, ${probes.length} kept as non-bots`);
      addresses = selectForHelius(probes, args.heliusRank).map((p) => p.address);
    }

    // 3. cheap rank: Helius signatures count for 2026 (1 call each).
    const counted: RankInput[] = [];
    for (const address of addresses) {
      if (counter.helius >= args.heliusCap - PIPELINE_MIN_HELIUS * 2) break;
      counted.push({ address, txCount: await heliusSignatureCount(heliusKey, address) });
    }
    const ranked = rankCandidates(counted);
    writeFileSync(path.join(args.dir, "ranked.json"), JSON.stringify(ranked, null, 2));
    log(`rank: ${counted.length} counted, ${ranked.length} within 400 tx; top ${ranked
      .slice(0, 5)
      .map((r) => `${shortAddress(r.address)}=${r.txCount}`)
      .join(" ")}`);

    // 4. pipeline on the top candidates until three wallets cover every moment or a cap is near.
    const { runLivePipeline } = await import("../lib/report/demo-bake");
    const scored: ResultLine[] = [];
    for (const candidate of ranked) {
      const nearCap = args.heliusCap - counter.helius < PIPELINE_MIN_HELIUS || args.cgCap - counter.coingecko < PIPELINE_MIN_CG;
      if (nearCap) {
        stopReason = "budget cap (not enough left for another wallet)";
        break;
      }
      let line: ResultLine;
      try {
        const run = await runLivePipeline(candidate.address, env);
        const score = scoreMoments(run.report);
        line = {
          address: candidate.address,
          txCount: candidate.txCount,
          ok: true,
          moments: score.moments,
          figures: score.figures,
          missedAny: bestMissedAny(run.report),
          summary: {
            swaps: run.report.extras?.totals.tokenCount ?? 0,
            volumeUsd: run.report.extras?.totals.volumeUsd ?? 0,
            activeDays: run.report.extras?.totals.activeDays ?? 0,
          },
        };
      } catch (error) {
        const capHit = error instanceof ScoutBudgetError;
        line = { address: candidate.address, txCount: candidate.txCount, ok: false, error: capHit ? error.message : String(error instanceof Error ? error.message : "failed"), moments: [], figures: [] };
        if (capHit) stopReason = `budget cap (${error.provider})`;
      }
      scored.push(line);
      appendFileSync(resultsFile, `${JSON.stringify(line)}\n`);
      log(`${shortAddress(line.address)} tx=${line.txCount} ok=${line.ok} moments=[${line.moments.join(",")}]`);
      if (stopReason !== "finished") break;
      const cover = findCover(scored.filter((s) => s.ok));
      if (cover !== null) {
        stopReason = `cover found: ${cover.map((c) => shortAddress(c.address)).join(", ")}`;
        break;
      }
    }
  } catch (error) {
    stopReason = error instanceof ScoutBudgetError ? `budget cap (${error.provider})` : `error: ${error instanceof Error ? error.message : "unknown"}`;
  }
  log(`stop: ${stopReason}`);
  console.log(JSON.stringify({ stopReason, calls: { coingecko: counter.coingecko, helius: counter.helius }, cacheHits: counter.cacheHits, results: resultsFile }));
  return 0;
}

const isDirectRun = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  main(process.argv.slice(2), process.env).then(
    (code) => process.exit(code),
    (error: unknown) => {
      console.error(error instanceof Error ? error.message : "scout failed");
      process.exit(1);
    },
  );
}

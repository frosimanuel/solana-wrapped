// Wallet scout: finds public wallets whose 2026 contains the moments the product is built around.
// Live run: SCOUT_LIVE=1, keys in the environment. Run with
//   set -a; source .env; set +a; SCOUT_LIVE=1 pnpm exec tsx --conditions=react-server scripts/scout-wallets.ts
// Every HTTP request goes through one counting, disk-cached, rate-limited fetch (data/cache/scout/http/), so a restart
// re-spends nothing and the call caps are hard. Keys and Helius URLs are never written to disk or printed.
// Writes: reads only. It never touches fixtures/, lib/ or scripts/demo-bake.ts.
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { classifyWallet } from "../lib/report/percentile/bots";
import { collectCandidates } from "../lib/report/percentile/sampler/collect";
import { createLiveApi } from "../lib/report/percentile/sampler/api-live";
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
export const SELLER_MIN_RATIO = 3;
export const SELLER_MIN_USD = 25;
export const SELLER_MAX_USD = 50_000;
export const SELLER_MAX_TRADES = 20;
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

export interface TraderRow {
  readonly address: string;
  readonly totalBuyUsd: number;
  readonly totalSellUsd: number;
  readonly buyCount: number;
  readonly sellCount: number;
  readonly avgSellPriceUsd: number;
  readonly tokenBalance: number | null;
  readonly label: string | null;
}

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Trader rows of `tokens/{mint}/top_traders` (string numbers in the API). */
export function parseTopTraders(json: unknown): readonly TraderRow[] {
  const traders = (json as { data?: { attributes?: { traders?: unknown } } } | null)?.data?.attributes?.traders;
  if (!Array.isArray(traders)) return [];
  return traders.flatMap((raw) => {
    const t = raw as Record<string, unknown>;
    if (typeof t.address !== "string") return [];
    const labelText = typeof t.label === "string" ? t.label : "";
    const nameText = typeof t.name === "string" ? t.name : "";
    const joined = labelText !== "" ? labelText : nameText;
    const label = joined === "" ? null : joined;
    return [
      {
        address: t.address,
        totalBuyUsd: num(t.total_buy_usd),
        totalSellUsd: num(t.total_sell_usd),
        buyCount: num(t.total_buy_count),
        sellCount: num(t.total_sell_count),
        avgSellPriceUsd: num(t.average_sell_price_usd),
        tokenBalance: t.token_balance === null || t.token_balance === undefined ? null : num(t.token_balance),
        label,
      },
    ];
  });
}

/** peakHigh over the wallet's average sell price when it looks like a small human who exited; null otherwise. */
export function sellerRatio(t: TraderRow, peakHigh: number): number | null {
  const small = t.buyCount + t.sellCount <= SELLER_MAX_TRADES;
  const sizeOk = t.totalSellUsd >= SELLER_MIN_USD && t.totalSellUsd <= SELLER_MAX_USD;
  const exited = t.tokenBalance === null || t.tokenBalance * t.avgSellPriceUsd < 0.2 * t.totalSellUsd;
  if (t.label !== null || t.sellCount < 1 || !small || !sizeOk || !exited || !(t.avgSellPriceUsd > 0)) return null;
  const ratio = peakHigh / t.avgSellPriceUsd;
  return ratio >= SELLER_MIN_RATIO ? ratio : null;
}

export interface SellerHit {
  readonly address: string;
  readonly mints: readonly string[];
  readonly bestRatio: number;
}

/** Wallets that exited several rising tokens first, then the biggest peak-over-sell ratio. Tokens that hit more than once is the cheap sign of a graveyard too. */
export function aggregateSellers(entries: readonly { readonly mint: string; readonly peakHigh: number; readonly traders: readonly TraderRow[] }[]): readonly SellerHit[] {
  const byAddress = new Map<string, { mints: string[]; bestRatio: number }>();
  for (const entry of entries) {
    for (const trader of entry.traders) {
      const ratio = sellerRatio(trader, entry.peakHigh);
      if (ratio === null) continue;
      const hit = byAddress.get(trader.address) ?? { mints: [], bestRatio: 0 };
      hit.mints.push(entry.mint);
      hit.bestRatio = Math.max(hit.bestRatio, ratio);
      byAddress.set(trader.address, hit);
    }
  }
  return [...byAddress.entries()]
    .map(([address, hit]) => ({ address, mints: hit.mints, bestRatio: hit.bestRatio }))
    .sort((a, b) => b.mints.length - a.mints.length || b.bestRatio - a.bestRatio || a.address.localeCompare(b.address));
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
const WSOL = "So11111111111111111111111111111111111111112";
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
  readonly discovery: "tokens" | "pools";
  readonly listings: number;
  readonly seedTokens: number;
  readonly traderTokens: number;
  readonly sellerCandidates: number;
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
    discovery: argv.includes("--discovery") && argv[argv.indexOf("--discovery") + 1] === "pools" ? "pools" : "tokens",
    listings: Math.min(6, num("--listings", 6)),
    seedTokens: num("--seed-tokens", 60),
    traderTokens: num("--trader-tokens", 12),
    sellerCandidates: num("--seller-candidates", 30),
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

const CG_ONCHAIN = "https://pro-api.coingecko.com/api/v3/onchain/networks/solana";

async function cgJson(cgKey: string, pathAndQuery: string): Promise<unknown | null> {
  const response = await fetch(`${CG_ONCHAIN}${pathAndQuery}`, { headers: { "x-cg-pro-api-key": cgKey, accept: "application/json" } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`CoinGecko HTTP ${response.status} for ${pathAndQuery.split("?")[0]}`);
  return response.json();
}

/**
 * Seller-first discovery: tokens that rose at least SEED_MIN_RISE times in 2026 (found through pool listings and one day-OHLCV call
 * each), then the top sellers of each (one top_traders call each), keeping small wallets that exited well under the peak.
 * The OHLCV URL is the one the pipeline uses, so the scoring run reuses these responses from the disk cache.
 */
async function discoverBySellers(cgKey: string, args: Args, log: (line: string) => void): Promise<readonly SellerHit[]> {
  const listings = ["/trending_pools?page=1", "/new_pools?page=1", "/new_pools?page=2", "/pools?sort=h24_volume_usd_desc&page=2", "/pools?sort=h24_volume_usd_desc&page=3", "/pools?sort=h24_volume_usd_desc&page=4"];
  const pools: PoolListed[] = [];
  for (const listing of listings.slice(0, args.listings)) pools.push(...parsePoolListing(await cgJson(cgKey, listing)));
  const yearIso = new Date(YEAR_START * 1000).toISOString();
  const seen = new Set<string>();
  const mints: string[] = [];
  // Pools created in 2026 first: a token that is both young and listed is the likelier pump or dump.
  const ordered = [...pools.filter((p) => p.createdAt >= yearIso), ...pools.filter((p) => p.createdAt < yearIso)];
  for (const pool of ordered) {
    if (seen.has(pool.mint) || pool.mint === WSOL) continue;
    seen.add(pool.mint);
    mints.push(pool.mint);
  }
  log(`seed: ${pools.length} pools, ${mints.length} distinct tokens, checking up to ${args.seedTokens}`);

  const entries: { mint: string; peakHigh: number; traders: readonly TraderRow[] }[] = [];
  let checked = 0;
  for (const mint of mints) {
    if (checked >= args.seedTokens || entries.length >= args.traderTokens) break;
    checked += 1;
    const ohlcv = (await cgJson(cgKey, `/tokens/${mint}/ohlcv/day?limit=1000&include_inactive_source=true`)) as { data?: { attributes?: { ohlcv_list?: number[][] } } } | null;
    const profile = profileToken(ohlcv?.data?.attributes?.ohlcv_list ?? [], YEAR_START);
    if (!isSeedToken(profile) || profile === null) continue;
    const traders = parseTopTraders(await cgJson(cgKey, `/tokens/${mint}/top_traders?traders=50&sort=total_sell_usd_desc&include_address_label=true`));
    entries.push({ mint, peakHigh: profile.peakHigh, traders });
    log(`seed token ${shortAddress(mint)}: ${profile.riseMultiple.toFixed(1)}x up, ${Math.round(profile.dropFromPeak * 100)}% off peak, ${traders.length} traders`);
  }
  const hits = aggregateSellers(entries);
  writeFileSync(path.join(args.dir, "sellers.json"), JSON.stringify(hits.slice(0, 200), null, 2));
  log(`seed: ${checked} tokens checked, ${entries.length} rose ${SEED_MIN_RISE}x or more, ${hits.length} candidate sellers`);
  return hits;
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

  try {
    let addresses: readonly string[];
    if (args.discovery === "tokens") {
      const hits = await discoverBySellers(cgKey, args, log);
      const already = existsSync(resultsFile) && !args.rescore
        ? new Set(
            readFileSync(resultsFile, "utf8")
              .split("\n")
              .filter((l) => l.trim() !== "")
              .map((l) => (JSON.parse(l) as { address: string }).address),
          )
        : new Set<string>();
      const wanted = (address: string): boolean => args.only.length === 0 || args.only.some((prefix) => address.startsWith(prefix));
      addresses = hits.filter((h) => !already.has(h.address) && wanted(h.address)).slice(0, args.sellerCandidates).map((h) => h.address);
    } else {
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

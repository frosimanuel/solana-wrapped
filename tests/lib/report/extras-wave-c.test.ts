import { describe, expect, it } from "vitest";
import { reportExtrasSchema } from "@/lib/report/extras-schema";
import { makeAsset, type WalletEvent } from "@/lib/events/types";
import { priceAndMeasure } from "@/lib/report/pricing";
import { USDC_MINT, WSOL_MINT } from "@/lib/report/pricing/constants";
import { toPnlEvents } from "@/lib/report/stages/pnl-adapter";
import { assembleReport, type AssembleInput } from "@/lib/report/stages/assemble";
import type { FetchState, MetricsState } from "@/lib/report/stages/pipeline";
import { summarize } from "@/lib/report/stages/summarize";
import { computeSolYear } from "@/lib/report/stages/wave-extras";
import { makeSeries, unix } from "./pricing/helpers";
import { extrasRich, type RichShape } from "@/tests/fixtures/extras-rich";
import demoExtras from "@/fixtures/report/demo-extras.json";
import a from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import b from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import c from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";

describe("schema, Wave C fields", () => {
  it("parses every baked report and the demo extras", () => {
    for (const f of [a, b, c]) {
      const extras = (f as { extras?: unknown }).extras;
      reportExtrasSchema.parse(extras);
    }
    expect(reportExtrasSchema.safeParse(demoExtras).success).toBe(true);
  });

  it("the synthetic rich fixtures parse for every deck shape", () => {
    const shapes: RichShape[] = ["heavy", "degen", "graveyard-heavy", "holder", "thin"];
    for (const s of shapes) expect(extrasRich[s].totals.tokenCount).toBeGreaterThan(0);
  });

  it("rejects caps: 6 top tokens, 13 token facts, 61 sol points", () => {
    const base = extrasRich.heavy;
    const t = base.topTokens![0]!;
    expect(reportExtrasSchema.safeParse({ ...base, topTokens: Array(6).fill(t) }).success).toBe(false);
    expect(reportExtrasSchema.safeParse({ ...base, tokenFacts: Array(13).fill({ mint: "m" }) }).success).toBe(false);
    expect(reportExtrasSchema.safeParse({ ...base, solYear: { ...base.solYear!, points: Array(61).fill(["2026-01-01", 1]) } }).success).toBe(false);
  });
});

// ---- assembly from events ----
const TOK_A = "TokAAAA1111111111111111111111111111111111111";
const TOK_B = "TokBBBB1111111111111111111111111111111111111";
const ASOF = new Date("2026-12-01T12:00:00Z");

function swapEv(sig: string, iso: string, mint: string, side: "buy" | "sell", qty: number, usd: number, protocol: string | null = null): WalletEvent {
  const token = makeAsset(mint, BigInt(Math.round(qty * 1e6)), 6);
  const cash = makeAsset(USDC_MINT, BigInt(Math.round(usd * 1e6)), 6);
  return {
    kind: "swap", signature: sig, blockTime: unix(iso), slot: 1, failed: false, feeLamports: 5000, source: "helius",
    tokenIn: side === "buy" ? cash : token, tokenOut: side === "buy" ? token : cash, protocol, hops: 0, circular: false, attribution: "summary",
  };
}
function airdropEv(sig: string, iso: string): WalletEvent {
  return { kind: "airdrop", signature: sig, blockTime: unix(iso), slot: 1, failed: false, feeLamports: 0, source: "helius", asset: makeAsset(TOK_B, BigInt(1000000), 6), heuristic: true };
}

function dayRange(from: string, n: number): [string, number, number | null][] {
  const out: [string, number, number | null][] = [];
  for (let i = 0; i < n; i++) out.push([new Date(Date.parse(`${from}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10), 1, 1000]);
  return out;
}

const fetchState = (over: Partial<FetchState> = {}): FetchState => ({
  from: 1767225600, to: unix("2026-12-01T00:00:00Z"), monthIndex: 12, kept: 10, truncated: false, windowEnd: unix("2026-12-01T00:00:00Z"), lastBlockTime: null,
  months: [], monthsFromCache: 0, monthsFetched: 12, parsedEventsCalls: 1, unlabeledMonths: 0, malformed: 0, droppedDust: 0, droppedUntouched: 0, complete: true, ...over,
});
const metrics: MetricsState = { symbols: { [TOK_A]: "AAA", [TOK_B]: "BBB" }, bars: [], sampleAvailable: false, deadPercent: 0, percentile: null };

function extrasFor(events: WalletEvent[], opts: { sol?: [string, number, number | null][]; fetch?: Partial<FetchState>; extra?: Partial<AssembleInput> } = {}) {
  const sol = opts.sol === undefined ? null : makeSeries(WSOL_MINT, opts.sol, "usd", "coins/market_chart/range");
  const series = new Map([
    [TOK_A, makeSeries(TOK_A, dayRange("2026-02-01", 200), "usd")],
    [TOK_B, makeSeries(TOK_B, dayRange("2026-02-01", 200), "usd")],
  ]);
  const p = priceAndMeasure(toPnlEvents(events), { sol, series, currentPrices: new Map() }, ASOF);
  const summary = summarize({ events, ledger: p.ledger, counterfactuals: p.counterfactuals, sol, series, graveyard: [], asOf: p.asOf });
  const input: AssembleInput = {
    address: "SyntheticAddr", generatedAt: "2026-12-01T12:00:00Z", fetch: fetchState(opts.fetch), summary, metrics,
    pricing: { requested: 2, priced: 2, failed: 0, budgetHit: false }, hidePlaceholderPercentile: false, ...opts.extra,
  };
  return assembleReport(input).extras!;
}

describe("assembly: present", () => {
  const events = [
    swapEv("a1", "2026-02-03T10:00:00Z", TOK_A, "buy", 100, 100, "pump_fun"),
    swapEv("a2", "2026-02-04T10:00:00Z", TOK_A, "buy", 100, 100, "jupiter"),
    swapEv("a3", "2026-02-04T11:00:00Z", TOK_B, "buy", 50, 40, null),
    airdropEv("d0", "2026-02-02T09:00:00Z"),
    swapEv("a4", "2026-02-13T10:00:00Z", TOK_A, "sell", 200, 300, "pump_fun_amm"),
    swapEv("a5", "2026-02-13T12:00:00Z", TOK_B, "sell", 50, 30, "jupiter"),
  ];
  const sol: [string, number, number | null][] = [["2026-01-01", 100, null], ["2026-01-02", 110, null], ["2026-01-03", 88, null], ["2026-01-04", 120, null], ["2026-01-05", 90, null]];
  const x = extrasFor(events, { sol });

  it("firstSwap and lastSwap are swaps, never the airdrop that came first", () => {
    expect(x.firstSwap).toMatchObject({ date: "2026-02-03", token: { mint: TOK_A, symbol: "AAA" } });
    expect(x.lastSwap).toMatchObject({ date: "2026-02-13", token: { mint: TOK_B } });
  });
  it("rhythm counts swaps per active day and month, streak and break from the totals", () => {
    expect(x.rhythm?.activeDays).toEqual([{ date: "2026-02-03", swaps: 1 }, { date: "2026-02-04", swaps: 2 }, { date: "2026-02-13", swaps: 2 }]);
    expect(x.rhythm?.monthly).toEqual([{ month: "2026-02", swaps: 5 }]);
    expect(x.rhythm?.longestStreak).toEqual({ days: 2, from: "2026-02-03", to: "2026-02-04" });
    expect(x.rhythm?.longestBreak).toEqual({ days: 8, from: "2026-02-05", to: "2026-02-12" });
  });
  it("topTokens ranks by swap count with volume for priced tokens", () => {
    expect(x.topTokens?.map((t) => [t.token.mint, t.swaps])).toEqual([[TOK_A, 3], [TOK_B, 2]]);
    expect(x.topTokens?.[0]?.volumeUsd).toBeGreaterThan(0);
  });
  it("holds is first buy to last sell, fastest only among wins", () => {
    expect(x.holds?.longest).toMatchObject({ token: { mint: TOK_A }, days: 10, from: "2026-02-03", to: "2026-02-13" });
    expect(x.holds?.medianDays).toBeUndefined(); // 2 round trips, under the 5 needed
    expect(x.holds?.fastest).toMatchObject({ token: { mint: TOK_A }, days: 10 });
  });
  it("moves are per transaction", () => {
    expect(x.moves?.biggestBuy).toMatchObject({ token: { mint: TOK_A }, usd: 100 });
    expect(x.moves?.biggestSale).toMatchObject({ token: { mint: TOK_A }, usd: 300 });
  });
  it("sellStats counts sells; win rate absent under 5 sells", () => {
    expect(x.sellStats?.sells).toBe(2);
    expect(x.sellStats?.winRate).toBeUndefined();
  });
  it("pumpShare counts only labeled swaps in the denominator", () => {
    expect(x.pumpShare).toEqual({ labeled: 4, pumpfun: 2 });
  });
  it("solYear: daily high, low, worst day, window end", () => {
    expect(x.solYear).toMatchObject({
      first: { date: "2026-01-01", usd: 100 }, last: { date: "2026-01-05", usd: 90 }, high: { date: "2026-01-04", usd: 120 }, low: { date: "2026-01-03", usd: 88 },
      worstDay: { date: "2026-01-05" }, windowEnd: "2026-12-01",
    });
    expect(x.solYear?.worstDay.pct).toBeCloseTo(-25, 5);
  });
  it("coverage.windowStart is the day the history request starts", () => {
    expect(x.coverage.windowStart).toBe("2026-01-01");
  });
});

describe("assembly: thin and absent", () => {
  it("a single buy: no streak break, no holds, no moves.biggestSale, no sellStats, no pumpShare without labels", () => {
    const x = extrasFor([swapEv("only", "2026-03-01T10:00:00Z", TOK_A, "buy", 10, 10)]);
    expect(x.firstSwap?.date).toBe("2026-03-01");
    expect(x.rhythm?.activeDays).toHaveLength(1);
    expect(x.rhythm?.longestBreak).toBeUndefined();
    expect(x.holds).toBeUndefined();
    expect(x.moves?.biggestSale).toBeUndefined();
    expect(x.moves?.biggestBuy?.usd).toBe(10);
    expect(x.sellStats).toBeUndefined();
    expect(x.pumpShare).toBeUndefined();
    expect(x.solYear).toBeUndefined();
  });
  it("no swaps at all (airdrop only): every swap-derived field is absent", () => {
    const x = extrasFor([airdropEv("d", "2026-03-01T00:00:00Z")]);
    for (const k of ["firstSwap", "lastSwap", "rhythm", "topTokens", "holds", "moves", "sellStats", "pumpShare"] as const) expect(x[k]).toBeUndefined();
  });
  it("win rate and median appear once there are enough sells and round trips", () => {
    const evs: WalletEvent[] = [];
    for (let i = 0; i < 6; i++) {
      evs.push(swapEv(`b${i}`, `2026-03-0${i + 1}T10:00:00Z`, TOK_A, "buy", 10, 10));
      evs.push(swapEv(`s${i}`, `2026-03-0${i + 1}T20:00:00Z`, TOK_A, "sell", 10, i % 2 === 0 ? 20 : 5));
    }
    const x = extrasFor(evs);
    expect(x.sellStats?.sells).toBe(6);
    expect(x.sellStats?.winRate).toBeCloseTo(0.5, 5);
  });
  it("tokenFacts: kept as captured, capped at 12, deduped; absent when none supplied", () => {
    const many = Array.from({ length: 15 }, (_, i) => ({ mint: `M${i % 14}`, categories: i === 0 ? ["Animal"] : undefined, holders: i === 0 ? 5 : undefined }));
    const x = extrasFor([swapEv("o", "2026-03-01T10:00:00Z", TOK_A, "buy", 1, 1)], { extra: { tokenInfo: many } });
    expect(x.tokenFacts).toHaveLength(12);
    expect(x.tokenFacts?.[0]).toEqual({ mint: "M0", categories: ["Animal"], holders: 5 });
    expect(x.tokenFacts?.[1]?.categories).toEqual([]);
    expect(extrasFor([swapEv("o", "2026-03-01T10:00:00Z", TOK_A, "buy", 1, 1)]).tokenFacts).toBeUndefined();
  });
  it("holdings and peerBest pass through; holdings with zero count are absent; narratives is never stored", () => {
    const x = extrasFor([swapEv("o", "2026-03-01T10:00:00Z", TOK_A, "buy", 1, 1)], {
      extra: { holdings: { totalValueUsd: 9, count: 7, top: [{ mint: TOK_A, valueUsd: 1 }, { mint: TOK_B, valueUsd: 5 }], truncated: true }, peerBest: { mint: TOK_A, bestPeerPnlUsd: 5, yourPnlUsd: 1 } },
    });
    expect(x.holdings?.top.map((t) => t.token.mint)).toEqual([TOK_B, TOK_A]);
    expect(x.holdings?.truncated).toBe(true);
    expect(x.peerBest?.token.symbol).toBe("AAA");
    expect("narratives" in x).toBe(false);
    const none = extrasFor([swapEv("o", "2026-03-01T10:00:00Z", TOK_A, "buy", 1, 1)], { extra: { holdings: { totalValueUsd: 0, count: 0, top: [], truncated: false } } });
    expect(none.holdings).toBeUndefined();
  });
});

describe("truncated window (shaped like 5FZf: data stops Nov 13, SOL series runs to Dec 2)", () => {
  const sol: [string, number, number | null][] = [["2026-11-10", 100, null], ["2026-11-11", 98, null], ["2026-11-12", 95, null], ["2026-11-13", 90, null], ["2026-11-14", 50, null], ["2026-12-02", 40, null]];
  const x = extrasFor([swapEv("t", "2026-11-12T10:00:00Z", TOK_A, "buy", 1, 1)], {
    sol, fetch: { truncated: true, windowEnd: unix("2026-11-13T00:00:00Z"), to: unix("2026-12-02T00:00:00Z") },
  });
  it("solYear ends at the window end, not at the bake-time price, and its low ignores later days", () => {
    expect(x.solYear?.last).toEqual({ date: "2026-11-13", usd: 90 });
    expect(x.solYear?.windowEnd).toBe("2026-11-13");
    expect(x.solYear?.low.usd).toBe(90);
    expect(x.coverage.truncatedAt).toBe("2026-11-13");
  });
});

describe("computeSolYear", () => {
  it("is absent under two points or with no consecutive days", () => {
    expect(computeSolYear([["2026-01-01", 1]], "2026-12-01")).toBeUndefined();
    expect(computeSolYear([["2026-01-01", 1], ["2026-01-05", 2]], "2026-12-01")).toBeUndefined();
    expect(computeSolYear(undefined, "2026-12-01")).toBeUndefined();
  });
  it("weekly points, at most 60, always ending on the last day; extremes come from the daily series", () => {
    const daily: [string, number][] = [];
    for (let i = 0; i < 330; i++) daily.push([new Date(Date.parse("2026-01-01T00:00:00Z") + i * 86400000).toISOString().slice(0, 10), i === 100 ? 500 : 100 + (i % 3)]);
    const y = computeSolYear(daily, "2026-12-31");
    expect(y?.points.length).toBeLessThanOrEqual(60);
    expect(y?.points[y.points.length - 1]?.[0]).toBe(daily[329]?.[0]);
    expect(y?.high.usd).toBe(500);
    expect(reportExtrasSchema.shape.solYear.safeParse(y).success).toBe(true);
  });
});

describe("assembly: one 'most traded' (data-consistency lane)", () => {
  // TOK_B has the most dollars (one big buy); TOK_A has the most swaps. Feb 4 is the busiest day and TOK_A leads it.
  const events = [
    swapEv("c1", "2026-02-03T10:00:00Z", TOK_B, "buy", 1000, 900),
    swapEv("c2", "2026-02-04T10:00:00Z", TOK_A, "buy", 10, 10),
    swapEv("c3", "2026-02-04T11:00:00Z", TOK_A, "buy", 10, 10),
    swapEv("c4", "2026-02-04T12:00:00Z", TOK_B, "sell", 10, 9),
    swapEv("c5", "2026-02-10T12:00:00Z", TOK_A, "sell", 20, 20),
  ];
  const x = extrasFor(events);

  it("the top token is the swap-count leader (the Top five's No. 1), not the token with the most dollars", () => {
    expect(x.topTokens?.[0]?.token.mint).toBe(TOK_A);
    expect(x.totals.topToken?.mint).toBe(TOK_A);
  });
  it("the busiest day names its own leader, never the year's", () => {
    expect(x.busiest?.date).toBe("2026-02-04");
    expect(x.busiest?.dayTopToken?.mint).toBe(TOK_A);
    expect(x.busiest?.topToken).toBeUndefined();
  });
});

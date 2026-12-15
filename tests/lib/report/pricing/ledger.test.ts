import { describe, expect, it } from "vitest";
import { USDC_MINT, WSOL_MINT } from "@/lib/report/pricing/constants";
import { computeLedger } from "@/lib/report/pricing/ledger";
import { priceSwap } from "@/lib/report/pricing/swap-price";
import type { PnlEvent, PricingInputs, SwapEvent } from "@/lib/report/pricing/types";
import { fixture, fixtureSeries, GROK, HOMELESS, makeSeries, solSeries, unix, WIF } from "./helpers";

const ASOF = new Date("2026-12-01T12:00:00Z");

function rel(actual: number, expected: number): void {
  expect(Math.abs(actual - expected) / Math.abs(expected)).toBeLessThan(1e-9);
}

function inputs(partial: Partial<PricingInputs> = {}): PricingInputs {
  return { sol: null, series: new Map(), currentPrices: new Map(), ...partial };
}

function sell(mint: string, qty: number, usd: number, iso: string, sig: string): SwapEvent {
  return {
    kind: "swap",
    signature: sig,
    blockTime: unix(iso),
    feeLamports: 5000,
    legOut: { mint, amount: qty, decimals: 6 },
    legIn: { mint: USDC_MINT, amount: usd, decimals: 6 },
  };
}

function buy(mint: string, qty: number, usd: number, iso: string, sig: string): SwapEvent {
  return {
    kind: "swap",
    signature: sig,
    blockTime: unix(iso),
    feeLamports: 5000,
    legOut: { mint: USDC_MINT, amount: usd, decimals: 6 },
    legIn: { mint, amount: qty, decimals: 6 },
  };
}

interface TradeRow {
  attributes: {
    kind: string;
    tx_hash: string;
    block_timestamp: string;
    from_token_address: string;
    to_token_address: string;
    from_token_amount: string;
    to_token_amount: string;
    price_from_in_usd: string;
    price_to_in_usd: string;
  };
}

function grokEvents(perRowSol: boolean): SwapEvent[] {
  const rows = fixture<{ data: TradeRow[] }>("wallet-trades-Hq48-30d.json").data;
  return rows.map((row) => {
    const a = row.attributes;
    const time = unix(a.block_timestamp);
    const from = { mint: a.from_token_address as string, amount: Number(a.from_token_amount), decimals: 6 };
    const to = { mint: a.to_token_address as string, amount: Number(a.to_token_amount), decimals: 9 };
    const isBuy = a.kind === "buy";
    const solRow = isBuy ? Number(a.price_from_in_usd) : Number(a.price_to_in_usd);
    return {
      kind: "swap" as const,
      signature: a.tx_hash as string,
      blockTime: time,
      feeLamports: 0,
      legOut: from,
      legIn: to,
      ...(perRowSol ? { solUsdOverride: solRow } : {}),
    };
  });
}

const SOL_PRICE = 71.366853475945643;
const grokInputs = (): PricingInputs =>
  inputs({
    sol: solSeries([["2026-11-30", SOL_PRICE]]),
    currentPrices: new Map([[GROK, Number(fixture<{ data: { attributes: { token_prices: Record<string, string> } } }>("token-price-multi.json").data.attributes.token_prices[GROK])]]),
  });

describe("priceSwap", () => {
  it("values a SOL-quoted swap with the SOL daily close (A)", () => {
    const first = grokEvents(false)[0] as SwapEvent;
    const p = priceSwap(first, grokInputs());
    expect(p.source).toBe("sol");
    rel(p.valueUsd ?? 0, Number(first.legOut.mint === WSOL_MINT ? first.legOut.amount : first.legIn.amount) * SOL_PRICE);
  });

  it("pins USDC and USDT to 1.00 USD", () => {
    const p = priceSwap(sell("X", 10, 123.45, "2026-05-01T00:00:00Z", "s"), inputs());
    expect(p).toMatchObject({ source: "stable", valueUsd: 123.45 });
  });

  it("values a token-token swap from both candles and flags a >25% disagreement", () => {
    const a = makeSeries("A", [["2026-05-01", 2, 1000]]);
    const b = makeSeries("B", [["2026-05-01", 1, 1000]]);
    const swap: SwapEvent = {
      kind: "swap",
      signature: "s",
      blockTime: unix("2026-05-01T10:00:00Z"),
      feeLamports: 0,
      legOut: { mint: "A", amount: 10, decimals: 6 },
      legIn: { mint: "B", amount: 10, decimals: 6 },
    };
    const p = priceSwap(swap, inputs({ series: new Map([["A", a], ["B", b]]) }));
    expect(p).toMatchObject({ source: "token-token", valueUsd: 20, priceDisagreement: true });
    const near = priceSwap(swap, inputs({ series: new Map([["A", a], ["B", makeSeries("B", [["2026-05-01", 1.9, 1]])]]) }));
    expect(near.priceDisagreement).toBe(false);
  });

  it("returns unpriced, never 0, when no leg can be priced", () => {
    const swap: SwapEvent = { ...sell("A", 1, 1, "2026-05-01T00:00:00Z", "s"), legIn: { mint: "B", amount: 1, decimals: 6 } };
    expect(priceSwap(swap, inputs())).toMatchObject({ source: "unpriced", valueUsd: null });
  });

  it("uses the UTC date of the trade at 23:59:59 and 00:00:00", () => {
    const sol = solSeries([["2026-05-01", 100], ["2026-05-02", 200]]);
    const mk = (iso: string): SwapEvent => ({
      kind: "swap",
      signature: iso,
      blockTime: unix(iso),
      feeLamports: 0,
      legOut: { mint: WSOL_MINT, amount: 1, decimals: 9 },
      legIn: { mint: "T", amount: 5, decimals: 6 },
    });
    expect(priceSwap(mk("2026-05-01T23:59:59Z"), inputs({ sol })).valueUsd).toBe(100);
    expect(priceSwap(mk("2026-05-02T00:00:00Z"), inputs({ sol })).valueUsd).toBe(200);
  });
});

describe("GROKTIMUS ledger (spec 8.1)", () => {
  const ledger = computeLedger(grokEvents(false), grokInputs(), ASOF);
  const grok = ledger.perToken.get(GROK);

  it("realizes 18,551.435892 at the injected SOL price", () => {
    rel(ledger.totals.realizedUsd, 18551.435892);
    expect(ledger.realizations).toHaveLength(15);
    expect(ledger.realizations.every((r) => r.basisKind === "average")).toBe(true);
  });

  it("keeps the average cost on sells and holds the remainder with its basis", () => {
    expect(grok?.qty).toBeCloseTo(15418437.88298, 4);
    rel((grok?.qty ?? 0) * (grok?.avgCostUsd ?? 0), 2730.499751);
    rel(grok?.avgCostUsd ?? 0, 0.00017709315115);
  });

  it("values the remainder at token_price and keeps unrealized apart from realized", () => {
    rel(ledger.totals.unrealizedUsd, 7071.013189);
    rel(ledger.totals.totalPnlUsd, 25622.449081);
    expect(grok?.valuedAt).toBe("current");
    expect(ledger.totals.realizedUsd).not.toBe(ledger.totals.totalPnlUsd);
    expect(ledger.totals.stillHolding).toBe(1);
  });

  it("per-row SOL pricing gives 18,554.424999 and a remaining basis of 2,733.599102", () => {
    const cross = computeLedger(grokEvents(true), grokInputs(), ASOF);
    rel(cross.totals.realizedUsd, 18554.424999);
    const g = cross.perToken.get(GROK);
    rel((g?.qty ?? 0) * (g?.avgCostUsd ?? 0), 2733.599102);
  });

  it("has fees unknown and no biggest loss when nothing lost", () => {
    expect(ledger.coverage.feesUnknown).toBe(true);
    expect(ledger.biggest.lossToken).toBeNull();
    expect(ledger.biggest.winToken).toBe(GROK);
    expect(ledger.biggest.winEvidence).toHaveLength(3);
  });

  it("the table row 1 realization matches 1,106.2127", () => {
    const first = ledger.realizations[0];
    expect(first?.pnlUsd).toBeCloseTo(1106.212672, 5);
  });
});

describe("moving average cost basis", () => {
  it("re-averages on each buy and keeps avg unchanged on sells", () => {
    const events = [
      buy("T", 100, 100, "2026-02-01T00:00:00Z", "a"),
      buy("T", 100, 300, "2026-02-02T00:00:00Z", "b"),
      sell("T", 50, 250, "2026-02-03T00:00:00Z", "c"),
    ];
    const l = computeLedger(events, inputs(), ASOF);
    const t = l.perToken.get("T");
    expect(t?.avgCostUsd).toBe(2);
    expect(t?.qty).toBe(150);
    expect(l.totals.realizedUsd).toBe(150); // 50 * (5 - 2)
  });

  it("resets avgCost to 0 when qty reaches 0", () => {
    const l = computeLedger([buy("T", 10, 10, "2026-02-01T00:00:00Z", "a"), sell("T", 10, 30, "2026-02-02T00:00:00Z", "b")], inputs(), ASOF);
    expect(l.perToken.get("T")).toMatchObject({ qty: 0, avgCostUsd: 0, realizedUsd: 20 });
  });

  it("sells beyond held qty use the Jan 1 close as opening basis (WIF)", () => {
    const wif = fixtureSeries(WIF, ["ohlcv-day-WIF-page1.json", "ohlcv-day-WIF-page2.json"]);
    const pA = wif.candles.get("2026-09-01")?.close ?? 0;
    const pB = wif.candles.get("2026-11-10")?.close ?? 0;
    expect(pA).toBe(0.19458649647057474);
    const events = [
      sell(WIF, 4000, 4000 * pA, "2026-09-01T12:00:00Z", "A"),
      sell(WIF, 6000, 6000 * pB, "2026-11-10T12:00:00Z", "B"),
    ];
    const l = computeLedger(events, inputs({ series: new Map([[WIF, wif]]) }), ASOF);
    const [ra, rb] = l.realizations;
    rel(ra?.pnlUsd ?? 0, -424.354803);
    rel(rb?.pnlUsd ?? 0, -862.554726);
    rel(l.totals.realizedUsd, -1286.909529);
    expect(ra?.basisKind).toBe("opening");
    expect(ra?.openingPrice?.kind).toBe("exact");
    expect(l.perToken.get(WIF)).toMatchObject({ qty: 0, openingOnly: true });
    expect(l.provenance.realizedPnl.notes).toContain("opening balance valued at Jan 1");
  });

  it("a window that starts late (a cut that kept the newest transactions) values the opening balance on its first day", () => {
    // Bought in March, before the window; the window reads from Oct 2. The basis is the Oct 2 close, not Jan 1's.
    const series = makeSeries(WIF, [["2026-01-01", 3, 1e6], ["2026-03-10", 2, 1e6], ["2026-10-02", 0.5, 1e6], ["2026-10-20", 0.8, 1e6]]);
    const events = [sell(WIF, 100, 80, "2026-10-20T12:00:00Z", "late")];
    const late = computeLedger(events, inputs({ series: new Map([[WIF, series]]), openingDay: "2026-10-02" }), ASOF);
    expect(late.realizations[0]).toMatchObject({ basisKind: "opening", basisUsd: 50, pnlUsd: 30 });
    expect(late.realizations[0]?.openingPrice).toMatchObject({ kind: "exact", day: "2026-10-02" });
    expect(late.provenance.realizedPnl.notes).toContain("opening balance valued at 2026-10-02");
    expect(late.provenance.realizedPnl.notes).not.toContain("opening balance valued at Jan 1");
    // Without openingDay (every uncut report, and every cut stored oldest first) nothing changes: Jan 1, a 220 loss.
    const year = computeLedger(events, inputs({ series: new Map([[WIF, series]]) }), ASOF);
    expect(year.realizations[0]).toMatchObject({ basisUsd: 300, pnlUsd: -220 });
    expect(year.provenance.realizedPnl.notes).toContain("opening balance valued at Jan 1");
  });

  it("a late window with no candle on its first day takes the next one within 30 days and names it", () => {
    const series = makeSeries(WIF, [["2026-01-01", 3, 1e6], ["2026-10-05", 0.4, 1e6]]);
    const l = computeLedger([sell(WIF, 10, 8, "2026-10-20T12:00:00Z", "s")], inputs({ series: new Map([[WIF, series]]), openingDay: "2026-10-02" }), ASOF);
    expect(l.realizations[0]?.openingPrice).toMatchObject({ kind: "substitute", substituteDay: "2026-10-05" });
    expect(l.provenance.realizedPnl.notes).toContain("opening price taken from the first available candle (2026-10-05) where 2026-10-02 had none");
  });

  it("uses the first candle after Jan 1 and says so when Jan 1 has no candle (HOMELESS)", () => {
    const h = fixtureSeries(HOMELESS, ["ohlcv-day-dead-HOMELESS.json"]);
    const l = computeLedger([sell(HOMELESS, 1_000_000, 4, "2026-01-17T12:00:00Z", "H")], inputs({ series: new Map([[HOMELESS, h]]) }), ASOF);
    const r = l.realizations[0];
    expect(r?.openingPrice).toMatchObject({ kind: "substitute", substituteDay: "2026-01-11" });
    expect(r?.basisUsd).toBeCloseTo(1_000_000 * 3.6991401118085148e-6, 9);
  });

  it("excludes an unpriced opening remainder and counts it in notCounted no-basis", () => {
    const l = computeLedger([sell("T", 10, 50, "2026-03-01T00:00:00Z", "a")], inputs(), ASOF);
    expect(l.totals.realizedUsd).toBe(0);
    expect(l.realizations).toHaveLength(0);
    expect(l.coverage.counts.noBasis).toBe(1);
    expect(l.coverage.notCounted.find((e) => e.kind === "no-basis")).toMatchObject({ mint: "T", qty: 10, proceedsUsd: 50, reason: "no-series" });
  });

  it("values an airdrop at the receipt-day close", () => {
    const s = makeSeries("T", [["2026-04-01", 2, 1000]]);
    const events: PnlEvent[] = [
      { kind: "transfer_in", signature: "x", blockTime: unix("2026-04-01T08:00:00Z"), feeLamports: 0, leg: { mint: "T", amount: 100, decimals: 6 }, isAirdrop: true },
      sell("T", 100, 500, "2026-04-02T00:00:00Z", "y"),
    ];
    const l = computeLedger(events, inputs({ series: new Map([["T", s]]) }), ASOF);
    expect(l.totals.realizedUsd).toBe(300); // 500 - 100 * 2
    expect(l.provenance.realizedPnl.notes).toContain("airdrop valued at receipt");
  });

  it("keeps an unpriced airdrop out of realized, never zero basis, with a notCounted reason", () => {
    const events: PnlEvent[] = [
      { kind: "transfer_in", signature: "x", blockTime: unix("2026-04-01T08:00:00Z"), feeLamports: 0, leg: { mint: "T", amount: 100, decimals: 6 }, isAirdrop: true },
      sell("T", 100, 500, "2026-04-02T00:00:00Z", "y"),
    ];
    const l = computeLedger(events, inputs(), ASOF);
    expect(l.totals.realizedUsd).toBe(0);
    const entries = l.coverage.notCounted;
    expect(entries.find((e) => e.signature === "x")).toMatchObject({ kind: "no-basis", reason: "no-series", qty: 100, day: "2026-04-01" });
    expect(l.perToken.get("T")?.unknownQty).toBe(0); // sold units consumed the unknown first
  });

  it("transfer_out moves basis without realizing", () => {
    const events: PnlEvent[] = [
      buy("T", 100, 200, "2026-04-01T00:00:00Z", "a"),
      { kind: "transfer_out", signature: "t", blockTime: unix("2026-04-02T00:00:00Z"), feeLamports: 0, leg: { mint: "T", amount: 40, decimals: 6 } },
    ];
    const l = computeLedger(events, inputs(), ASOF);
    const t = l.perToken.get("T");
    expect(t).toMatchObject({ qty: 60, avgCostUsd: 2, realizedUsd: 0 });
    expect(l.totals.realizedUsd).toBe(0);
  });

  it("sums fees separately and leaves cost basis untouched", () => {
    const sol = solSeries([["2026-04-01", 100]]);
    const events = [buy("T", 100, 200, "2026-04-01T00:00:00Z", "a")];
    const l = computeLedger([{ ...events[0]!, feeLamports: 5_000_000 }], inputs({ sol }), ASOF);
    expect(l.totals.feesPaidSol).toBeCloseTo(0.005, 12);
    expect(l.totals.feesPaidUsd).toBeCloseTo(0.5, 9);
    expect(l.perToken.get("T")?.avgCostUsd).toBe(2);
    expect(l.coverage.feesUnknown).toBe(false);
  });

  it("sorts by blockTime then signature, so input order does not matter", () => {
    const e1 = buy("T", 10, 10, "2026-04-01T00:00:00Z", "a");
    const e2 = sell("T", 10, 30, "2026-04-02T00:00:00Z", "b");
    const forward = computeLedger([e1, e2], inputs(), ASOF);
    const reversed = computeLedger([e2, e1], inputs(), ASOF);
    expect(reversed.totals.realizedUsd).toBe(forward.totals.realizedUsd);
    expect(forward.totals.realizedUsd).toBe(20);
    const tie1 = { ...buy("T", 10, 10, "2026-04-01T00:00:00Z", "zz") };
    const tie2 = { ...sell("T", 10, 30, "2026-04-01T00:00:00Z", "aa") };
    // "aa" (sell) sorts first: sells before any buy, so it hits the opening rule (no series -> not counted).
    expect(computeLedger([tie1, tie2], inputs(), ASOF).coverage.counts.noBasis).toBe(1);
  });

  it("drops a duplicate signature and counts it", () => {
    const e = buy("T", 10, 10, "2026-04-01T00:00:00Z", "a");
    const l = computeLedger([e, e], inputs(), ASOF);
    expect(l.perToken.get("T")?.qty).toBe(10);
    expect(l.coverage.counts.duplicates).toBe(1);
  });
});

describe("unrealized and totals", () => {
  it("missing current price is unpriced, not zero, and listed in coverage", () => {
    const l = computeLedger([buy("T", 100, 200, "2026-04-01T00:00:00Z", "a")], inputs(), ASOF);
    expect(l.perToken.get("T")).toMatchObject({ valuedAt: "unpriced", unrealizedUsd: null });
    expect(l.totals.unrealizedUsd).toBe(0);
    expect(l.coverage.counts.unpricedHoldings).toBe(1);
  });

  it("falls back to the latest candle and flags valuedAt candle when the current price is missing", () => {
    const s = makeSeries("T", [["2026-11-30", 3, 1000]]);
    const l = computeLedger([buy("T", 100, 200, "2026-04-01T00:00:00Z", "a")], inputs({ series: new Map([["T", s]]) }), ASOF);
    expect(l.perToken.get("T")).toMatchObject({ valuedAt: "candle", unrealizedUsd: 100 });
  });

  it("marks positions under 1 USD as dust but keeps their realized PnL", () => {
    const events = [buy("T", 100, 100, "2026-04-01T00:00:00Z", "a"), sell("T", 99, 200, "2026-04-02T00:00:00Z", "b")];
    const l = computeLedger(events, inputs({ currentPrices: new Map([["T", 0.5]]) }), ASOF);
    const t = l.perToken.get("T");
    expect(t?.dust).toBe(true);
    expect(t?.realizedUsd).toBeCloseTo(101, 9);
    expect(l.totals.stillHolding).toBe(0);
    expect(l.totals.unrealizedUsd).toBe(0);
    expect(l.totals.realizedUsd).toBeCloseTo(101, 9);
  });

  it("picks biggest win and loss per token with their trades", () => {
    const events = [
      buy("W", 10, 10, "2026-04-01T00:00:00Z", "w1"),
      sell("W", 10, 100, "2026-04-02T00:00:00Z", "w2"),
      buy("L", 10, 100, "2026-04-01T00:00:00Z", "l1"),
      sell("L", 5, 10, "2026-04-03T00:00:00Z", "l2"),
      sell("L", 5, 20, "2026-04-04T00:00:00Z", "l3"),
    ];
    const l = computeLedger(events, inputs(), ASOF);
    expect(l.biggest.winToken).toBe("W");
    expect(l.biggest.lossToken).toBe("L");
    expect(l.biggest.lossEvidence.map((r) => r.signature)).toEqual(["l2", "l3"]);
    expect(l.biggest.bestRealization?.signature).toBe("w2");
    expect(l.biggest.worstRealization?.signature).toBe("l2");
  });
});

describe("edge cases", () => {
  it("token with no candles falls back to the swap implied price and is listed under no price history (R1)", () => {
    const l = computeLedger([buy("T", 10, 10, "2026-04-01T00:00:00Z", "a")], inputs(), ASOF);
    expect(l.perToken.get("T")?.avgCostUsd).toBe(1);
    expect(l.coverage.notCounted.some((e) => e.kind === "no-price-history" && e.mint === "T")).toBe(true);
  });

  it("rejects the native SOL mint (R3)", () => {
    const bad = { ...buy("T", 10, 10, "2026-04-01T00:00:00Z", "a"), legOut: { mint: "11111111111111111111111111111111", amount: 1, decimals: 9 } };
    const l = computeLedger([bad], inputs(), ASOF);
    expect(l.coverage.counts.invalid).toBe(1);
    expect(l.perToken.size).toBe(0);
  });

  it("USDC and USDT are cash legs with no PnL line, and SOL swaps produce no token PnL (R4, R5)", () => {
    const sol = solSeries([["2026-04-01", 100]]);
    const swap: SwapEvent = {
      kind: "swap",
      signature: "s",
      blockTime: unix("2026-04-01T00:00:00Z"),
      feeLamports: 0,
      legOut: { mint: WSOL_MINT, amount: 1, decimals: 9 },
      legIn: { mint: USDC_MINT, amount: 100, decimals: 6 },
    };
    const l = computeLedger([swap], inputs({ sol }), ASOF);
    expect(l.perToken.size).toBe(0);
    expect(l.totals.realizedUsd).toBe(0);
  });

  it("accepts decimals 0, 6, 9 and rejects 13 or fractional decimals (R9)", () => {
    const withDecimals = (d: number): SwapEvent => ({ ...buy("T", 1, 1, "2026-04-01T00:00:00Z", `s${d}`), legIn: { mint: "T", amount: 1, decimals: d } });
    const l = computeLedger([withDecimals(0), withDecimals(6), withDecimals(9), withDecimals(13), withDecimals(1.5)], inputs(), ASOF);
    expect(l.perToken.get("T")?.qty).toBe(3);
    expect(l.coverage.counts.invalid).toBe(2);
  });

  it("rejects negative, zero, NaN and Infinity amounts without aborting the run (R10)", () => {
    const amounts = [-1, 0, Number.NaN, Number.POSITIVE_INFINITY];
    const bad = amounts.map((a, i) => ({ ...buy("T", a, 1, "2026-04-01T00:00:00Z", `bad${i}`) }));
    const l = computeLedger([...bad, buy("T", 5, 5, "2026-04-02T00:00:00Z", "ok")], inputs(), ASOF);
    expect(l.coverage.counts.invalid).toBe(4);
    expect(l.perToken.get("T")?.qty).toBe(5);
  });

  it("rejects events outside 2026 or after asOf", () => {
    const early = buy("T", 1, 1, "2025-12-31T23:59:59Z", "e");
    const late = buy("T", 1, 1, "2026-12-02T00:00:00Z", "l");
    expect(computeLedger([early, late], inputs(), ASOF).coverage.counts.invalid).toBe(2);
  });

  it("an unpriced swap moves units into unknownQty without basis (pre-graduation shape aside)", () => {
    const swap: SwapEvent = {
      kind: "swap",
      signature: "u",
      blockTime: unix("2026-04-01T00:00:00Z"),
      feeLamports: 0,
      legOut: { mint: "A", amount: 1, decimals: 6 },
      legIn: { mint: "B", amount: 7, decimals: 6 },
    };
    const l = computeLedger([swap], inputs(), ASOF);
    expect(l.perToken.get("B")?.unknownQty).toBe(7);
    expect(l.coverage.counts.unpricedSwaps).toBe(1);
  });

  it("uses the as-of candle instead of the current price when asOf is before the previous day of the request", () => {
    const s = makeSeries("T", [["2026-12-31", 4, 1000]]);
    const l = computeLedger(
      [buy("T", 10, 10, "2026-04-01T00:00:00Z", "a")],
      inputs({ series: new Map([["T", s]]), currentPrices: new Map([["T", 9]]), requestTime: new Date("2027-01-05T00:00:00Z") }),
      new Date("2026-12-31T23:59:59Z"),
    );
    expect(l.perToken.get("T")).toMatchObject({ valuedAt: "candle", currentPriceUsd: 4 });
  });
});

describe("a buy records what paid for it (the SOL comparison leaves dollar-to-dollar moves out)", () => {
  it("paidMint is the leg the wallet gave", () => {
    const l = computeLedger([buy(WIF, 100, 50, "2026-03-01T12:00:00Z", "b1")], inputs(), ASOF);
    expect(l.buys[0]?.paidMint).toBe(USDC_MINT);
  });
});

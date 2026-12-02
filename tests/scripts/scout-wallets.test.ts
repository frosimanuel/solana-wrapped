import { describe, expect, it } from "vitest";
import {
  aggregateAnchored,
  anchoredMiss,
  bestMissedAny,
  dayFloor,
  findCover,
  isSeedToken,
  parsePoolListing,
  profileToken,
  rankCandidates,
  scoreMoments,
  selectForHelius,
  proxyCandidates,
  sellFromTradeAttributes,
  txBand,
} from "../../scripts/scout-wallets";

describe("txBand", () => {
  it("bands by transaction count", () => {
    expect(txBand(5)).toBe("thin");
    expect(txBand(20)).toBe("preferred");
    expect(txBand(200)).toBe("preferred");
    expect(txBand(201)).toBe("ok");
    expect(txBand(400)).toBe("ok");
    expect(txBand(401)).toBe("skip");
  });
});

describe("rankCandidates", () => {
  it("drops above 400 and orders preferred, ok, thin, then by closeness to 80", () => {
    const ranked = rankCandidates([
      { address: "a", txCount: 450 },
      { address: "b", txCount: 300 },
      { address: "c", txCount: 10 },
      { address: "d", txCount: 150 },
      { address: "e", txCount: 85 },
    ]);
    expect(ranked.map((r) => r.address)).toEqual(["e", "d", "b", "c"]);
  });
});

describe("selectForHelius", () => {
  it("skips full pages and idle wallets", () => {
    const out = selectForHelius(
      [
        { address: "a", recentTx: 1, hasMore: false },
        { address: "b", recentTx: 40, hasMore: true },
        { address: "c", recentTx: 14, hasMore: false },
      ],
      5,
    );
    expect(out.map((p) => p.address)).toEqual(["c"]);
  });
});

describe("scoreMoments", () => {
  const token = { symbol: "AAA" };
  const base = { sections: [{ kind: "graveyard", tokens: [{ symbol: "X" }, { symbol: "Y" }, { symbol: "Z" }] }] };
  it("finds the five moments", () => {
    const report = {
      ...base,
      extras: {
        counterfactuals: [
          { kind: "missed", token, soldAt: "2026-03-01", peakAt: "2026-03-05", daysBetween: 4, multiple: 10, missedUsd: 900, priced: true },
          { kind: "dodged", token: { symbol: "BBB" }, soldAt: "2026-04-01", dropPct: 80, savedUsd: 300, priced: true },
        ],
        win: { token, multiple: 2.5, profitUsd: 100, holdDays: 3 },
        loss: { token, lossUsd: 60, holdDays: 1 },
      },
    };
    expect(scoreMoments(report as never).moments).toEqual(["missed", "dodged", "graveyard", "best", "bad"]);
  });
  it("rejects a 2x miss, an unpriced miss and a late peak", () => {
    const report = {
      sections: [],
      extras: {
        counterfactuals: [
          { kind: "missed", token, soldAt: "d", daysBetween: 4, multiple: 2, priced: true },
          { kind: "missed", token, soldAt: "d", daysBetween: 4, multiple: 9, priced: false },
          { kind: "missed", token, soldAt: "d", daysBetween: 31, multiple: 9, priced: true },
        ],
      },
    };
    expect(scoreMoments(report as never).moments).toEqual([]);
  });
});

describe("findCover", () => {
  it("finds the smallest covering set of at most 3", () => {
    const wallets = [
      { address: "a", moments: ["missed", "best"] as const },
      { address: "b", moments: ["dodged", "graveyard"] as const },
      { address: "c", moments: ["bad"] as const },
      { address: "d", moments: ["bad", "best"] as const },
    ];
    const cover = findCover(wallets.map((w) => ({ ...w, moments: [...w.moments] })));
    expect(cover?.map((w) => w.address)).toEqual(["a", "b", "c"]);
    expect(findCover([{ address: "a", moments: ["missed"] }])).toBeNull();
  });
});

describe("dayFloor", () => {
  it("is stable within a UTC day so cached probe URLs repeat", () => {
    const start = Date.UTC(2026, 11, 1) / 1000;
    expect(dayFloor(start + 5)).toBe(start);
    expect(dayFloor(start + 86399)).toBe(start);
    expect(dayFloor(start + 86400)).toBe(start + 86400);
  });
});

describe("token profile helpers", () => {
  const day = 86400;
  const t0 = 1_780_000_000 - (1_780_000_000 % day);
  // [ts, o, h, l, c, volume]
  const pump = [
    [t0 + 4 * day, 5, 6, 4, 0.3, 9000],
    [t0, 1, 1.2, 0.9, 1, 500],
    [t0 + 1 * day, 1, 1.5, 0.8, 1.4, 900],
    [t0 + 2 * day, 1.4, 10, 1.3, 9, 90000],
    [t0 + 3 * day, 9, 9.5, 2, 5, 40000],
  ];

  it("parses a pool listing", () => {
    const json = { data: [{ attributes: { name: "A / SOL", pool_created_at: "2026-02-01T00:00:00Z" }, relationships: { base_token: { data: { id: "solana_MintA" } } } }, { attributes: {}, relationships: {} }] };
    expect(parsePoolListing(json)).toEqual([{ mint: "MintA", name: "A / SOL", createdAt: "2026-02-01T00:00:00Z" }]);
    expect(parsePoolListing(null)).toEqual([]);
  });

  it("profiles a pump and a flat token", () => {
    const p = profileToken(pump, t0);
    expect(p?.peakHigh).toBe(10);
    expect(p?.lowBeforePeak).toBe(0.8);
    expect(p?.riseMultiple).toBeCloseTo(12.5);
    expect(p?.dropFromPeak).toBeCloseTo(0.97);
    expect(isSeedToken(p ?? null)).toBe(true);
    const flat = [0, 1, 2].map((i) => [t0 + i * day, 1, 1.1, 0.9, 1, 500]);
    expect(isSeedToken(profileToken(flat, t0))).toBe(false);
    expect(profileToken(flat.slice(0, 2), t0)).toBeNull();
  });
});

const ASOF = new Date("2026-12-01T12:00:00Z");
function ts(day: string): number {
  return Date.parse(`${day}T00:00:00Z`) / 1000;
}
// [ts, open, high, low, close, volumeUsd]; high and low are wild on purpose so any use of them would show.
function candle(day: string, close: number, volume = 5000, high = close * 50, low = close / 50): number[] {
  return [ts(day), close, high, low, close, volume];
}
function sellOf(day: string, price: number, extra: Partial<{ qty: number; proceedsUsd: number; mint: string }> = {}) {
  const qty = extra.qty ?? 1000;
  return { wallet: "W", mint: extra.mint ?? "MINT", signature: `sig-${day}`, blockTime: ts(day) + 3600, qty, unitPriceUsd: price, proceedsUsd: extra.proceedsUsd ?? qty * price };
}

describe("anchoredMiss (the engine's own window)", () => {
  it("qualifies a sell followed by a 4x close inside 30 days, with the evidence to audit it", () => {
    const candles = [candle("2026-10-01", 1), candle("2026-10-05", 4), candle("2026-10-10", 2)];
    const v = anchoredMiss(sellOf("2026-10-01", 1), candles, ASOF, "AAA");
    expect(v.qualifies).toBe(true);
    if (!v.qualifies) return;
    expect(v.evidence).toMatchObject({
      wallet: "W",
      mint: "MINT",
      symbol: "AAA",
      sellDay: "2026-10-01",
      sellPriceUsd: 1,
      qty: 1000,
      proceedsUsd: 1000,
      peakCloseDay: "2026-10-05",
      peakCloseUsd: 4,
      windowStart: "2026-10-02",
      windowEnd: "2026-10-31",
      windowDays: 2,
      partialWindow: false,
    });
    expect(v.evidence.ratio).toBeCloseTo(4);
    expect(v.evidence.missedUsd).toBeCloseTo(3000);
  });

  it("does not qualify a sell under 7 days old", () => {
    const candles = [candle("2026-11-28", 1), candle("2026-11-30", 9)];
    const v = anchoredMiss(sellOf("2026-11-28", 1), candles, ASOF);
    expect(v).toMatchObject({ qualifies: false, reason: "too-recent" });
  });

  it("qualifies a sell exactly 7 days old and caps the window at asOf", () => {
    const candles = [candle("2026-11-24", 1), candle("2026-11-27", 5)];
    const v = anchoredMiss(sellOf("2026-11-24", 1), candles, ASOF);
    expect(v.qualifies).toBe(true);
    if (v.qualifies) {
      expect(v.evidence.partialWindow).toBe(true);
      expect(v.evidence.windowEnd).toBe("2026-11-30");
    }
  });

  it("ignores a peak before the sell", () => {
    const candles = [candle("2026-10-01", 10), candle("2026-10-10", 1), candle("2026-10-12", 1.5)];
    expect(anchoredMiss(sellOf("2026-10-10", 1), candles, ASOF).qualifies).toBe(false);
  });

  it("ignores a peak 31 or more days after the sell, accepts day 30", () => {
    const late = [candle("2026-09-01", 1), candle("2026-10-02", 9)];
    expect(anchoredMiss(sellOf("2026-09-01", 1), late, ASOF).qualifies).toBe(false);
    const edge = [candle("2026-09-01", 1), candle("2026-10-01", 9)];
    expect(anchoredMiss(sellOf("2026-09-01", 1), edge, ASOF).qualifies).toBe(true);
  });

  it("uses closes, not highs", () => {
    const candles = [candle("2026-10-01", 1), candle("2026-10-03", 1.5, 5000, 20, 0.5)];
    expect(anchoredMiss(sellOf("2026-10-01", 1), candles, ASOF)).toMatchObject({ qualifies: false, reason: "below-threshold" });
  });

  it("judges each sell by its own price, not an average", () => {
    const candles = [candle("2026-10-01", 1), candle("2026-10-05", 4)];
    // Same token and window: a cheap sell at 1 (4x) qualifies, one at 2.5 (1.6x) does not.
    expect(anchoredMiss(sellOf("2026-10-01", 1), candles, ASOF).qualifies).toBe(true);
    expect(anchoredMiss(sellOf("2026-10-01", 2.5), candles, ASOF).qualifies).toBe(false);
  });

  it("needs at least the missed USD floor and a 3x ratio", () => {
    const candles = [candle("2026-10-01", 1), candle("2026-10-05", 4)];
    expect(anchoredMiss(sellOf("2026-10-01", 1, { qty: 10 }), candles, ASOF).qualifies).toBe(false);
    const twoX = [candle("2026-10-01", 1), candle("2026-10-05", 2.9)];
    expect(anchoredMiss(sellOf("2026-10-01", 1), twoX, ASOF).qualifies).toBe(false);
  });

  it("skips days under the volume floor like the engine", () => {
    const candles = [candle("2026-10-01", 1), candle("2026-10-05", 9, 20)];
    expect(anchoredMiss(sellOf("2026-10-01", 1), candles, ASOF).qualifies).toBe(false);
  });
});

describe("aggregateAnchored", () => {
  it("ranks wallets by total missed USD and keeps the best sell", () => {
    const base = { mint: "M", symbol: null, sellDay: "2026-10-01", sellPriceUsd: 1, qty: 1, proceedsUsd: 1, peakCloseDay: "2026-10-05", peakCloseUsd: 4, ratio: 4, windowDays: 3, windowStart: "2026-10-02", windowEnd: "2026-10-31", partialWindow: false };
    const out = aggregateAnchored([
      { ...base, wallet: "a", signature: "1", missedUsd: 100 },
      { ...base, wallet: "b", signature: "2", missedUsd: 90 },
      { ...base, wallet: "b", signature: "3", missedUsd: 80 },
    ]);
    expect(out.map((w) => w.wallet)).toEqual(["b", "a"]);
    expect(out[0]?.totalMissedUsd).toBe(170);
    expect(out[0]?.best.signature).toBe("2");
  });
});

describe("sellFromTradeAttributes", () => {
  const attrs = { kind: "sell", from_token_address: "M", tx_hash: "h", block_timestamp: "2026-10-01T10:00:00Z", from_token_amount: "50", price_from_in_usd: "2", volume_in_usd: "100" };
  it("reads the sell's own amount, price and USD", () => {
    expect(sellFromTradeAttributes("W", attrs)).toMatchObject({ wallet: "W", mint: "M", signature: "h", qty: 50, unitPriceUsd: 2, proceedsUsd: 100 });
  });
  it("rejects buys and rows without a price", () => {
    expect(sellFromTradeAttributes("W", { ...attrs, kind: "buy" })).toBeNull();
    expect(sellFromTradeAttributes("W", { ...attrs, price_from_in_usd: null })).toBeNull();
  });
});

describe("proxyCandidates (stage A, zero calls)", () => {
  const candles = [candle("2026-10-01", 1, 5000, 1.2, 0.8), candle("2026-10-05", 4)];
  const row = (over: Partial<{ id: string; kind: string; timestamp: number; volumeUsd: number; fromToken: string }>) => ({ id: "r1", txHash: "h1", timestamp: ts("2026-10-01") + 100, kind: "sell", fromToken: "M", volumeUsd: 200, ...over });
  const map = new Map([["M", candles]]);
  it("keeps a sell that clears the line at the day's low, dedupes by id, and skips buys, small sells and unknown tokens", () => {
    const rows = [row({}), row({}), row({ id: "r2", kind: "buy" }), row({ id: "r3", volumeUsd: 10 }), row({ id: "r4", fromToken: "X" })];
    const hits = proxyCandidates("W", rows, map, ASOF);
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ wallet: "W", mint: "M", signature: "h1" });
  });
  it("drops a sell under 7 days old", () => {
    const young = [candle("2026-11-29", 1, 5000, 1.2, 0.8), candle("2026-11-30", 9)];
    expect(proxyCandidates("W", [row({ timestamp: ts("2026-11-29") + 5 })], new Map([["M", young]]), ASOF)).toHaveLength(0);
  });
});

describe("bestMissedAny", () => {
  const token = { symbol: "AAA" };
  it("reports the biggest priced miss whatever its ratio, and null without one", () => {
    const report = {
      extras: {
        counterfactuals: [
          { kind: "missed", token, soldAt: "2026-03-01", daysBetween: 9, multiple: 1.5, missedUsd: 80, priced: true },
          { kind: "missed", token: { symbol: "BBB" }, soldAt: "2026-04-01", daysBetween: 3, multiple: 2.2, missedUsd: 60, priced: true },
          { kind: "missed", token, soldAt: "d", multiple: 9, missedUsd: 999, priced: false },
          { kind: "dodged", token, soldAt: "d", priced: true },
        ],
      },
    };
    expect(bestMissedAny(report as never)).toBe("BBB: sold 2026-04-01, 2.2x within 3 days, $60 missed");
    expect(bestMissedAny({ extras: { counterfactuals: [] } } as never)).toBeNull();
  });
});

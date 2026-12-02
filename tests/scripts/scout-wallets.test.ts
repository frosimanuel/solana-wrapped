import { describe, expect, it } from "vitest";
import {
  aggregateSellers,
  bestMissedAny,
  dayFloor,
  findCover,
  isSeedToken,
  parsePoolListing,
  parseTopTraders,
  profileToken,
  rankCandidates,
  scoreMoments,
  selectForHelius,
  sellerRatio,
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

describe("token-seeded discovery", () => {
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

  const body = (over: Record<string, unknown>): Record<string, unknown> => ({
    address: "W1",
    total_buy_usd: "100",
    total_sell_usd: "120",
    total_buy_count: 2,
    total_sell_count: 2,
    average_sell_price_usd: "1",
    token_balance: "0",
    label: null,
    name: null,
    ...over,
  });

  it("parses traders and flags a small early exit", () => {
    const rows = parseTopTraders({ data: { attributes: { traders: [body({}), body({ address: "W2", label: "Exchange" }), body({ address: "W3", total_sell_count: 40 })] } } });
    expect(rows.map((r) => r.address)).toEqual(["W1", "W2", "W3"]);
    expect(sellerRatio(rows[0]!, 10)).toBeCloseTo(10);
    expect(sellerRatio(rows[0]!, 2)).toBeNull();
    expect(sellerRatio(rows[1]!, 10)).toBeNull();
    expect(sellerRatio(rows[2]!, 10)).toBeNull();
  });

  it("ignores a wallet that still holds most of the token", () => {
    const [row] = parseTopTraders({ data: { attributes: { traders: [body({ token_balance: "1000" })] } } });
    expect(sellerRatio(row!, 10)).toBeNull();
  });

  it("ranks wallets by how many rising tokens they exited first", () => {
    const mk = (address: string, avg: string): Record<string, unknown> => body({ address, average_sell_price_usd: avg });
    const traders = (list: Record<string, unknown>[]) => parseTopTraders({ data: { attributes: { traders: list } } });
    const hits = aggregateSellers([
      { mint: "A", peakHigh: 10, traders: traders([mk("one", "1"), mk("two", "2")]) },
      { mint: "B", peakHigh: 10, traders: traders([mk("two", "1.5")]) },
    ]);
    expect(hits.map((h) => h.address)).toEqual(["two", "one"]);
    expect(hits[0]?.mints).toEqual(["A", "B"]);
    expect(hits[0]?.bestRatio).toBeCloseTo(6.67, 1);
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

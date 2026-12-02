import { describe, expect, it } from "vitest";
import { dayFloor, findCover, rankCandidates, scoreMoments, selectForHelius, txBand } from "../../scripts/scout-wallets";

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

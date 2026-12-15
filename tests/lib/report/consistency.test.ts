import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clipSolYear, isTradedAfterDeath, mostTradedToken, reconcileReport, walletTradeDays } from "@/lib/report/consistency";
import { computeSolYear } from "@/lib/report/stages/wave-extras";
import { reportSchema, type Report } from "@/lib/report/types";

const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const F5 = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const K28 = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const HFZG = "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS";

function fixture(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")) as unknown);
}

function graveyardOf(r: Report): readonly { readonly mint: string; readonly symbol: string; readonly deathDate: string }[] {
  const g = r.sections.find((s) => s.kind === "graveyard");
  return g?.kind === "graveyard" ? g.tokens : [];
}

describe("most traded means most swaps (one ranking)", () => {
  it("is the strict leader of topTokens, none on a tie", () => {
    const a = { symbol: "A", mint: "a" };
    const b = { symbol: "B", mint: "b" };
    expect(mostTradedToken([{ token: a, swaps: 5 }, { token: b, swaps: 3 }])).toEqual(a);
    expect(mostTradedToken([{ token: a, swaps: 3 }, { token: b, swaps: 3 }])).toBeUndefined();
    expect(mostTradedToken([{ token: a, swaps: 1 }])).toEqual(a);
    expect(mostTradedToken(undefined)).toBeUndefined();
  });

  it("28K7: the top token is SI (9 swaps), the Top five leader, not TARD (top by dollars)", () => {
    const r = reconcileReport(fixture(K28));
    expect(r.extras?.totals.topToken?.symbol).toBe("SI");
    expect(r.extras?.totals.topToken?.mint).toBe(r.extras?.topTokens?.[0]?.token.mint);
  });

  it("FKey: four tokens tie at 3 swaps, so there is no top token (ART is not in the Top five)", () => {
    const r = reconcileReport(fixture(FKEY));
    expect(r.extras?.totals.topToken).toBeUndefined();
  });

  it("the legacy busiest.topToken (the year's top by dollars) is never carried on", () => {
    for (const a of [FKEY, F5, K28, HFZG]) {
      const r = reconcileReport(fixture(a));
      expect(r.extras?.busiest?.topToken).toBeUndefined();
    }
  });
});

describe("a token the wallet traded after its death date is not dead for this wallet", () => {
  // Judge pass Dec 15: the deck used to move DOOD's death to May 5; /autopsy excludes it ("death-date-before-a-wallet-trade").
  it("5FZf DOOD: candle death May 3, but the wallet bought May 4 and sold May 5, so it leaves the graveyard", () => {
    const raw = fixture(F5);
    const dood = "4pzuXZwn4N2oGzrjnTv57FkD31eSqwnhx4w96uH1pump";
    if (raw.extras === undefined) throw new Error("no extras");
    expect(isTradedAfterDeath(raw.extras, dood, "2026-05-03")).toBe(true);
    expect(isTradedAfterDeath(raw.extras, dood, "2026-05-05")).toBe(false);
    const r = reconcileReport(raw);
    expect(graveyardOf(r).some((t) => t.mint === dood)).toBe(false);
    expect(r.extras?.graveyardDetails.some((d) => d.mint === dood)).toBe(false);
    // The other three stones keep their candle dates.
    expect(graveyardOf(r).map((t) => [t.symbol, t.deathDate])).toEqual([
      ["CHIMP", "2026-10-01"],
      ["PLTR", "2026-09-10"],
      ["MANDO", "2026-11-04"],
    ]);
    // The dodged row still never dies before its sale.
    const dodged = r.extras?.counterfactuals.find((c) => c.token.mint === dood);
    expect(dodged?.diedAt).toBe("2026-05-05");
  });

  it("every death date is on or after every trade day the report proves, on all four wallets", () => {
    for (const a of [FKEY, F5, K28, HFZG]) {
      const r = reconcileReport(fixture(a));
      const extras = r.extras;
      if (extras === undefined) continue;
      for (const t of graveyardOf(r)) {
        expect(isTradedAfterDeath(extras, t.mint, t.deathDate)).toBe(false);
        expect(walletTradeDays(extras, t.mint).every((d) => d <= t.deathDate)).toBe(true);
        const d = extras.graveyardDetails.find((g) => g.mint === t.mint);
        expect(d === undefined || d.firstTradedAt <= t.deathDate).toBe(true);
      }
      for (const c of extras.counterfactuals) {
        if (c.diedAt !== undefined) expect(c.diedAt >= c.soldAt).toBe(true);
      }
    }
  });

  it("a token the wallet traded within 30 days of the report date leaves the graveyard", () => {
    const raw = fixture(FKEY);
    if (raw.extras === undefined) throw new Error("no extras");
    const art = "J1cnn2hiyNiPLwxUeNe64AZb5prG62W1gyv85nv9zvMM";
    const lastSwap = { date: raw.generatedAt.slice(0, 10), token: { symbol: "Art", mint: art } };
    const r = reconcileReport({ ...raw, extras: { ...raw.extras, lastSwap } });
    expect(graveyardOf(r).some((t) => t.mint === art)).toBe(false);
    expect(r.extras?.graveyardDetails.some((d) => d.mint === art)).toBe(false);
  });

  it("is idempotent", () => {
    for (const a of [FKEY, F5, K28, HFZG]) {
      const once = reconcileReport(fixture(a));
      expect(reconcileReport(once)).toEqual(once);
    }
  });
});

describe("3. SOL's year starts on January 1, never on a lookback candle (R1: the chart began Dec 24, 2025)", () => {
  it("a stored report's SOL year moves its start to the first drawn point in the window; nothing else moves", () => {
    const raw = fixture(FKEY).extras?.solYear;
    expect(raw?.first.date).toBe("2025-12-24");
    const year = reconcileReport(fixture(FKEY)).extras?.solYear;
    expect((year?.first.date ?? "") >= "2026-01-01").toBe(true);
    expect(year?.points.every(([d]) => d >= "2026-01-01")).toBe(true);
    expect(year?.first).toEqual({ date: year?.points[0]?.[0], usd: year?.points[0]?.[1] });
    expect(year?.last).toEqual(raw?.last);
    expect(year?.high).toEqual(raw?.high);
    expect(clipSolYear(year!)).toBe(year);
  });
  it("new reports clip at the source: computeSolYear drops days before January 1", () => {
    const y = computeSolYear([["2025-12-30", 120], ["2025-12-31", 130], ["2026-01-01", 100], ["2026-01-02", 90]], "2026-12-01");
    expect(y?.first).toEqual({ date: "2026-01-01", usd: 100 });
    expect(y?.high).toEqual({ date: "2026-01-01", usd: 100 });
  });
});

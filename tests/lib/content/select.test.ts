import { describe, expect, it } from "vitest";
import type { Catalog, PunchlineContext } from "@/lib/content/types";
import {
  bestMoment,
  hashAddress,
  interpolate,
  selectDeck,
  selectForSlide,
} from "@/lib/content/select";

const catalog: Catalog = {
  templates: [
    { id: "t-low", pool: "totals", when: "totals.swaps >= 1", text: "Low {swaps}", priority: 1, tone: "warm" },
    { id: "t-high", pool: "totals", when: "totals.swaps >= 1", text: "High {swaps}", priority: 3, tone: "warm" },
    { id: "t-roast", pool: "totals", when: "totals.swaps >= 1", text: "Roast {swaps}", priority: 2, tone: "roast" },
    { id: "w-a", pool: "biggest-win", when: "win.usd >= 10", text: "A {profit}", priority: 2, tone: "roast" },
    { id: "w-b", pool: "biggest-win", when: "win.usd >= 10", text: "B {profit}", priority: 2, tone: "warm" },
    { id: "w-needs", pool: "biggest-win", when: "win.usd >= 10", text: "Needs {multiple}", priority: 3, tone: "warm" },
    { id: "l-none", pool: "biggest-loss", when: "!loss.exists", text: "No loss", priority: 3, tone: "roast" },
    { id: "g-big", pool: "graveyard", when: "graveyard.deadCount >= 1", text: "G {deadCount}", priority: 2, tone: "neutral" },
  ],
  fallbacks: [
    ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: `fb-totals-${i}`, pool: "totals", text: `FB totals ${i} {period}` })),
    ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: `fb-biggest-win-${i}`, pool: "biggest-win", text: `FB win ${i}` })),
    ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: `fb-biggest-loss-${i}`, pool: "biggest-loss", text: `FB loss ${i}` })),
    ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: `fb-graveyard-${i}`, pool: "graveyard", text: `FB gy ${i}` })),
  ],
};

function ctx(overrides: Partial<PunchlineContext> = {}): PunchlineContext {
  return {
    address: "Hq48aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaacR3e",
    period: "2026",
    metrics: { "totals.swaps": 12, "win.usd": 400, "loss.exists": true, "graveyard.deadCount": 2 },
    fields: { swaps: 12, profit: 400, deadCount: 2, token: "BONK" },
    ...overrides,
  };
}

describe("interpolate", () => {
  it("fills placeholders with the formats from the copy doc", () => {
    const out = interpolate("{swaps} trades, {profit} up on {token} in {period}", {
      address: "x", period: "2026", metrics: {}, fields: { swaps: 1284, profit: 1400, token: "BONK" },
    });
    expect(out).toBe("1,284 trades, $1,400 up on BONK in 2026");
  });
  it("truncates token names for display (12 chars incl. dots)", () => {
    const out = interpolate("Sold {token}", { address: "x", period: "2026", metrics: {}, fields: { token: "ABCDEFGHIJKLMNOPQRSTUVWX" } });
    expect(out).toBe("Sold ABCDEFGHI...");
  });
  it("returns null when a placeholder cannot be filled (suppress, never soften)", () => {
    expect(interpolate("Up {multiple}", ctx())).toBeNull();
  });
  it("formats dates relative to the period and durations", () => {
    const out = interpolate("{saleDate} then {gapDays}", {
      address: "x", period: "2026", metrics: {}, fields: { saleDate: "2026-03-14T10:00:00Z", gapDays: 150 },
    });
    expect(out).toBe("March 14 then 5 months");
  });
});

describe("selectForSlide", () => {
  it("picks the highest priority eligible template", () => {
    const r = selectForSlide("totals", ctx(), { catalog });
    expect(r[0]?.id).toBe("t-high");
    expect(r[0]?.text).toBe("High 12");
    expect(r[0]?.isFallback).toBe(false);
  });

  it("breaks priority ties by hash(address), deterministically", () => {
    const a = selectForSlide("trades", ctx(), { catalog });
    const b = selectForSlide("trades", ctx(), { catalog });
    expect(a[0]?.id).toBe(b[0]?.id);
    const other = selectForSlide("trades", ctx({ address: "ZZ9xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb" }), { catalog });
    expect(["w-a", "w-b"]).toContain(other[0]?.id);
  });

  it("breaks priority ties by larger magnitude of the first metric when there are several", () => {
    const cat: Catalog = {
      templates: [
        { id: "m-small", pool: "counterfactual", when: "counterfactual.missedUsd >= 500", text: "S", priority: 2, tone: "warm" },
        { id: "m-big", pool: "counterfactual", when: "counterfactual.missedUsd >= 100", text: "B", priority: 2, tone: "warm" },
      ],
      fallbacks: [1, 2, 3, 4, 5, 6].map((i) => ({ id: `fb-counterfactual-${i}`, pool: "counterfactual", text: "FB" })),
    };
    // both read the same metric, equal magnitude: falls to hash; give different metrics instead
    const cat2: Catalog = {
      ...cat,
      templates: [
        { id: "m-a", pool: "counterfactual", when: "counterfactual.missedUsd >= 1", text: "A", priority: 2, tone: "warm" },
        { id: "m-b", pool: "counterfactual", when: "counterfactual.multiple >= 1", text: "B", priority: 2, tone: "warm" },
      ],
    };
    const r = selectForSlide("what-if", ctx({ metrics: { "counterfactual.missedUsd": 900, "counterfactual.multiple": 4 }, fields: {} }), { catalog: cat2 });
    expect(r[0]?.id).toBe("m-a");
  });

  it("drops a template whose placeholder is not filled and falls to the next one", () => {
    const r = selectForSlide("trades", ctx(), { catalog });
    expect(r[0]?.id).not.toBe("w-needs");
  });

  it("drops a template whose metric is missing instead of softening it", () => {
    // D-023: the trades slide has no generic filler (screens.md section 1, a slide without data is skipped).
    const r = selectForSlide("trades", ctx({ metrics: { "totals.swaps": 12 } }), { catalog });
    expect(r).toEqual([]);
    // A slide that does keep a fallback shows the neutral fallback, never a softened template.
    const t = selectForSlide("totals", ctx({ metrics: {} }), { catalog });
    expect(t).toHaveLength(1);
    expect(t[0]?.isFallback).toBe(true);
    expect(t[0]?.id.startsWith("fb-totals-")).toBe(true);
  });

  it("falls back by hash(address) mod 6, stable per wallet, with only {period} as placeholder", () => {
    const c = ctx({ metrics: {} });
    const r = selectForSlide("totals", c, { catalog });
    const idx = (hashAddress(c.address) % 6) + 1;
    expect(r[0]?.id).toBe(`fb-totals-${idx}`);
    expect(r[0]?.text).toBe(`FB totals ${idx} 2026`);
    expect(r[0]?.tone).toBe("neutral");
  });

  it("avoidTone skips a same-tone template for a different one", () => {
    const r = selectForSlide("totals", ctx(), { catalog, avoidTone: "warm" });
    expect(r[0]?.id).toBe("t-roast");
  });

  it("avoidTone with nothing else eligible gives a neutral fallback", () => {
    const warmOnly: Catalog = { ...catalog, templates: catalog.templates.filter((t) => t.pool !== "totals" || t.tone === "warm") };
    const r = selectForSlide("totals", ctx(), { catalog: warmOnly, avoidTone: "warm" });
    expect(r).toHaveLength(1);
    expect(r[0]?.isFallback).toBe(true);
    expect(r[0]?.tone).toBe("neutral");
    // Slides without a fallback render nothing instead (D-023, skipped not filled).
    expect(selectForSlide("graveyard", ctx(), { catalog, avoidTone: "neutral" })).toEqual([]);
  });

  it("no slide selects airdrops or sol-fees templates (cut to lines on the numbers slide, D-023, screens.md section 2)", () => {
    const cat: Catalog = {
      templates: [
        { id: "a1", pool: "airdrops", when: "airdrops.count >= 1", text: "Air {airdropCount}", priority: 3, tone: "neutral" },
        { id: "f1", pool: "sol-fees", when: "fees.usd < 10", text: "Fee {fees}", priority: 3, tone: "warm" },
      ],
      fallbacks: [
        ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: `fb-totals-${i}`, pool: "totals", text: "FBT" })),
      ],
    };
    const c = ctx({ metrics: { "airdrops.count": 3, "fees.usd": 5 }, fields: { airdropCount: 3, fees: 5 } });
    for (const slide of ["intro", "totals", "trades", "graveyard", "what-if", "percentile", "card"] as const) {
      const ids = selectForSlide(slide, c, { catalog: cat }).map((x) => x.id);
      expect(ids).not.toContain("a1");
      expect(ids).not.toContain("f1");
    }
  });

  it("has no punchline for intro and card without a pool match", () => {
    expect(selectForSlide("intro", ctx(), { catalog })).toEqual([]);
    expect(selectForSlide("card", ctx(), { catalog })).toEqual([]);
  });
});

describe("selectDeck (tone rule)", () => {
  it("never repeats a tone on consecutive slides", () => {
    const deck = selectDeck(ctx(), { catalog });
    const order = ["totals", "trades", "graveyard", "what-if", "percentile", "card"] as const;
    let prev: string | null = null;
    let prevWasFallback = false;
    for (const slide of order) {
      const first = deck[slide]?.[0];
      if (!first) continue;
      const clash = prev !== null && first.tone === prev && !(first.tone === "neutral" && prevWasFallback);
      expect(clash).toBe(false);
      prev = first.tone;
      prevWasFallback = first.isFallback;
    }
  });

  it("zero-activity wallets get only totals and closing punchlines (rule 11)", () => {
    const deck = selectDeck(
      ctx({ metrics: { "totals.swaps": 0 }, fields: {} }),
      {},
    );
    expect(deck.totals?.[0]?.id.startsWith("totals-zero-")).toBe(true);
    expect(deck.card?.[0]?.id).toBe("close-quiet");
    expect(deck.trades).toBeUndefined();
    expect(deck.graveyard).toBeUndefined();
  });
});

describe("bestMoment (share card, rules 2 and 3)", () => {
  it("picks the warm eligible template with the highest priority among the allowed ids", () => {
    const m = bestMoment(
      ctx({
        metrics: { "totals.swaps": 40, "win.usd": 6000, "win.multiple": 12, "loss.exists": true, "loss.usd": 9000, "pnl.totalUsd": 300 },
        fields: { profit: 6000, multiple: 12, loss: 9000 },
      }),
    );
    expect(m?.id).toBe("win-big-usd");
  });

  it("returns null when no allowed warm template is eligible", () => {
    expect(bestMoment(ctx({ metrics: { "totals.swaps": 3 }, fields: {} }))).toBeNull();
  });
});

describe("a punchline never contradicts its slide (rule 12)", () => {
  const noMissCatalog: Catalog = {
    templates: [
      { id: "cf-none", pool: "counterfactual", when: "counterfactual.sellCount >= 1 && counterfactual.missedUsd < 50", text: "Nothing missed", priority: 1, tone: "warm" },
    ],
    fallbacks: [],
  };
  const base = { "counterfactual.sellCount": 3, "counterfactual.missedUsd": 0 } as const;

  it("cf-none is dropped when holding SOL would have earned more, even by a little", () => {
    for (const vsSol of [-0.01, -50, -237.66, -5000]) {
      const lines = selectForSlide("what-if", ctx({ metrics: { ...base, "pnl.vsSolUsd": vsSol }, fields: {} }), { catalog: noMissCatalog });
      expect(lines.map((l) => l.id), `vsSol ${vsSol}`).toEqual([]);
    }
  });

  it("cf-none stays when the wallet beat or tied SOL, or has no SOL comparison", () => {
    for (const metrics of [{ ...base, "pnl.vsSolUsd": 0 }, { ...base, "pnl.vsSolUsd": 303 }, { ...base }] as const) {
      const lines = selectForSlide("what-if", ctx({ metrics, fields: {} }), { catalog: noMissCatalog });
      expect(lines.map((l) => l.id)).toEqual(["cf-none"]);
    }
  });
});

describe("real catalog smoke", () => {
  it("renders every eligible line without leftover braces", () => {
    const c = ctx({
      metrics: {
        "totals.swaps": 1284, "totals.volumeUsd": 1_200_000, "totals.activeDays": 120, "busiest.swaps": 63,
        "pnl.totalUsd": 15000, "pnl.vsSolUsd": 400, "win.usd": 6000, "win.multiple": 12, "win.holdDays": 3,
        "loss.exists": true, "loss.usd": 700, "graveyard.deadCount": 6, "graveyard.touched": 9,
        "percentile.bestTopPct": 8, "airdrops.count": 14, "airdrops.valueUsd": 320, "fees.usd": 84,
      },
      fields: {
        swaps: 1284, volume: 1_200_000, token: "BONK", topToken: "WIF", busiestDate: "2026-03-14T00:00:00Z", busiestSwaps: 63,
        profit: 6000, loss: 700, multiple: 12, vsSol: 400, deadCount: 6, touched: 9, topPct: 8, metricLabel: "trading volume",
        sampleSize: 1000, airdropCount: 14, airdropValue: 320, fees: 84, activeDays: 120,
      },
    });
    const deck = selectDeck(c);
    for (const lines of Object.values(deck)) {
      for (const l of lines ?? []) expect(l.text).not.toMatch(/[{}]/);
    }
    expect(deck.totals?.length).toBe(1);
  });
});

describe("cf-none wording (lane F5, m3)", () => {
  it("fires only when a sale exists, so it never says the wallet held", async () => {
    const { TEMPLATES } = await import("@/lib/content/templates.generated");
    const t = TEMPLATES.find((x) => x.id === "cf-none");
    expect(t?.when).toContain("counterfactual.sellCount >= 1");
    expect(t?.text).not.toMatch(/either you held/i);
    expect(t?.text).toBe('No "if only I had waited" moments for you. Your timing was clean.');
  });
});

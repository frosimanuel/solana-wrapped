import { clipSolYear } from "@/lib/report/consistency";
import { describe, expect, it } from "vitest";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import { buildCountPlan, countTextAt } from "@/lib/motion/count-curve";
import { COUNT_DURATION_MS } from "@/lib/motion/count-curve";
import { reportSchema, type Report } from "@/lib/report/types";
import { SETUP_LINES } from "@/lib/slides/copy";
import { heroFormatter, toSlideViewModel, type Hero, type SlideView } from "@/lib/slides/view-model";
import { splitLabel } from "@/lib/content/token-label";

// Expected strings are derived by hand from the committed fixtures (see the probe of extras in the lane report),
// never copied from the code's output.
function vm(json: unknown, patch?: (r: Report) => Report) {
  const base = reportSchema.parse(json);
  return toSlideViewModel(patch ? patch(base) : base);
}
function slide<K extends SlideView["key"]>(model: ReturnType<typeof vm>, key: K): Extract<SlideView, { key: K }> {
  const found = model.slides.find((s) => s.key === key);
  if (found === undefined) throw new Error(`no ${key} slide`);
  return found as Extract<SlideView, { key: K }>;
}
function withExtras(r: Report, patch: (e: NonNullable<Report["extras"]>) => void): Report {
  const copy = structuredClone(r);
  if (copy.extras === undefined) throw new Error("fixture has no extras");
  patch(copy.extras);
  return copy;
}

const WALLETS = [
  { name: "28K", json: wallet28Json },
  { name: "5Fz", json: mihaoJson },
  { name: "FKey", json: fkeyJson },
] as const;

describe("setup lines", () => {
  it("every slide of every baked wallet carries its section 8 line", () => {
    for (const w of WALLETS) {
      const model = vm(w.json);
      // 5FZf is cut at the transaction cap: its opener names the stretch it covers, never the year (R4b).
      expect(slide(model, "intro").setup).toBe(w.name === "5Fz" ? "Part of your 2026" : "Your year");
      // Wave 2: What if and the graveyard open the deck, so the receipt opens the rest of it ("stretch" on a cut report, R4b).
      expect(slide(model, "totals").setup).toBe(w.name === "5Fz" ? "The rest of your stretch." : "The rest of your year.");
      expect(slide(model, "card").setup).toBe("Here is your card.");
      for (const s of model.slides) expect(s.setup.length, `${w.name} ${s.key}`).toBeGreaterThan(0);
    }
    expect(slide(vm(wallet28Json), "graveyard").setup).toBe("The graveyard");
    expect(slide(vm(wallet28Json), "what-if").setup).toBe("One sale, looked at again.");
  });
  it("trades: two halves, win only, loss only", () => {
    expect(slide(vm(wallet28Json), "trades").setup).toBe("Two trades stood out.");
    expect(slide(vm(fkeyJson), "trades").setup).toBe("One trade stood out."); // loss only: thin
    const winOnly = vm(wallet28Json, (r) => withExtras(r, (e) => { delete e.loss; }));
    expect(slide(winOnly, "trades").setup).toBe("One trade went right.");
  });
  it("SETUP_LINES holds no banned words", () => {
    for (const line of Object.values(SETUP_LINES)) expect(line).not.toMatch(/spotify/i);
  });
});

describe("hero, per slide, on the three baked wallets", () => {
  it("28K", () => {
    const m = vm(wallet28Json);
    // D-058: no number another screen owns. 28K has no missed sale, so the best win's ticker leads; 28K holds two TARD
    // mints, so it carries its mint suffix (R4-07).
    expect(slide(m, "intro").hero).toMatchObject({ text: "T*RD EB8y", chars: 9, countTo: null });
    expect(slide(m, "totals").hero).toMatchObject({ text: "$2,085", chars: 6 });
    expect(slide(m, "trades").hero).toMatchObject({ text: "3.6x", countTo: 3.5513898153801677 });
    expect(slide(m, "trades").data?.loss?.hero).toMatchObject({ text: "-$102" });
    expect(slide(m, "graveyard").hero).toMatchObject({ text: "5 of 12", chars: 7, countTo: 5 });
    // R3-02: the dollars are the hero; the fall (78%) is said in the sentence under it.
    expect(slide(m, "what-if").hero).toMatchObject({ text: "$339", countTo: null });
    expect(slide(m, "card").hero).toBeNull();
  });
  it("5Fz", () => {
    const m = vm(mihaoJson);
    expect(slide(m, "intro").hero).toMatchObject({ text: "MIHAO", countTo: null }); // the lead sale's ticker; What if owns the 12x
    expect(slide(m, "totals").hero).toMatchObject({ text: "$68,315" });
    expect(slide(m, "trades").hero).toMatchObject({ text: "14x" });
    expect(slide(m, "trades").data?.loss?.hero).toMatchObject({ text: "-$1,752" });
    // DOOD left the graveyard (judge pass Dec 15: the wallet sold it after its candle death date).
    expect(slide(m, "graveyard").hero).toMatchObject({ text: "3 of 25", countTo: 3 });
    expect(slide(m, "what-if").hero).toMatchObject({ text: "$9,672", countTo: null });
  });
  it("FKey (thin)", () => {
    const m = vm(fkeyJson);
    // No missed sale and no big win: the sale What if pays off leads, number-free (narrative lane).
    expect(slide(m, "intro").hero).toMatchObject({ text: "ÜBERCAT", tag: "your best-timed sale" });
    // volume $915 is under $1,000: the hero is the trade count
    expect(slide(m, "totals").hero).toMatchObject({ text: "$1,199" });
    expect(slide(m, "trades").hero).toMatchObject({ text: "-$59" });
    expect(slide(m, "graveyard").hero).toMatchObject({ text: "3 of 10", countTo: 3 });
    // R3-02: the first what-if row stopped trading (no drop number), but the dollars it saved are the hero
    expect(slide(m, "what-if").hero).toMatchObject({ text: "$77.53", tag: "saved by selling before the fall" });
  });
  it("totals hero flips to volume at exactly $1,000", () => {
    const at = (usd: number) => slide(vm(fkeyJson, (r) => withExtras(r, (e) => { e.totals.volumeUsd = usd; })), "totals").hero;
    expect(at(999.99)).toMatchObject({ unit: "trades" });
    expect(at(1000)).toMatchObject({ text: "$1,000" });
  });
});

describe("thin variants", () => {
  it("flags", () => {
    expect(slide(vm(fkeyJson), "trades").thin).toBe(true);
    expect(slide(vm(wallet28Json), "trades").thin).toBe(false);
    // FKey's volume is $1,199 after the Dec 4 re-bake, past the $1,000 volume hero: its totals slide is no longer thin.
    expect(slide(vm(fkeyJson), "totals").thin).toBe(false);
    expect(slide(vm(wallet28Json), "totals").thin).toBe(false);
    expect(slide(vm(mihaoJson), "intro").thin).toBe(false);
    expect(slide(vm(fkeyJson), "intro").thin).toBe(false);
  });
  it("totals is thin when volume is under the volume hero (derived: FKey with volumeUsd 999)", () => {
    const low = vm(fkeyJson, (r) => withExtras(r, (e) => { e.totals.volumeUsd = 999; }));
    expect(slide(low, "totals").thin).toBe(true);
  });
  it("graveyard: one dead token is thin", () => {
    const one = vm(fkeyJson, (r) => {
      const copy = structuredClone(r);
      const g = copy.sections.find((s) => s.kind === "graveyard");
      if (g?.kind === "graveyard") g.tokens = g.tokens.slice(0, 1);
      return copy;
    });
    const g = slide(one, "graveyard");
    expect(g.thin).toBe(true);
    expect(g.hero).toMatchObject({ text: "1 of 10", countTo: 1 });
    expect(slide(vm(wallet28Json), "graveyard").thin).toBe(false);
  });
  it("totals fees: 'not counted' when unknown, never $0; failed row only when known", () => {
    expect(slide(vm(wallet28Json), "totals").data?.feesText).toBe("$0.35");
    const noFees = slide(vm(wallet28Json, (r) => withExtras(r, (e) => { delete e.fees; })), "totals").data;
    expect(noFees?.feesText).toBe("not counted");
    expect(noFees?.failedText).toBeNull();
    expect(slide(vm(wallet28Json), "totals").data?.failedText).toBe("11");
  });
});

describe("the count lands byte-equal on hero.text", () => {
  for (const w of WALLETS) {
    it(`${w.name}: every hero`, () => {
      const m = vm(w.json);
      const heroes: Hero[] = [];
      for (const s of m.slides) {
        if (s.hero !== null) heroes.push(s.hero);
        if (s.key === "trades" && s.data !== null) {
          for (const half of [s.data.win, s.data.loss]) if (half?.hero) heroes.push(half.hero);
        }
      }
      expect(heroes.length).toBeGreaterThanOrEqual(4);
      for (const h of heroes) {
        expect(h.chars).toBe(h.text.length);
        if (h.countTo === null) continue;
        // 1. the hook's own formatter reproduces the final frame
        expect(heroFormatter(h)(h.countTo)).toBe(h.text);
        // 2. and the count plan built from that final frame ends on the same bytes
        expect(countTextAt(buildCountPlan(heroFormatter(h)(h.countTo)), COUNT_DURATION_MS)).toBe(h.text);
      }
    });
  }
});

describe("no hero shows a number the report does not hold", () => {
  for (const w of WALLETS) {
    it(`${w.name}`, () => {
      const report = reportSchema.parse(w.json);
      const e = report.extras;
      const totals = report.sections.find((s) => s.kind === "totals");
      const graveyard = report.sections.find((s) => s.kind === "graveyard");
      const held: number[] = [2026]; // the year hero (D-058)
      if (totals?.kind === "totals") held.push(totals.tradeCount);
      if (graveyard?.kind === "graveyard") held.push(graveyard.tokens.length);
      if (e) {
        held.push(e.totals.tokenCount, e.totals.volumeUsd, e.totals.activeDays, Math.min(e.totals.tokenCount, 25));
        if (e.win) held.push(e.win.multiple, e.win.profitUsd);
        if (e.loss) held.push(e.loss.lossUsd);
        for (const c of e.counterfactuals) held.push(c.multiple ?? 0, c.dropPct ?? 0, c.missedUsd ?? 0, c.savedUsd ?? 0);
        // Wave C heroes: each number below is a field of the report, or the percent move between two of its prices.
        if (e.firstSwap) held.push(Number(e.firstSwap.date.slice(8, 10)));
        if (e.busiest) held.push(e.busiest.swaps, e.busiest.volumeUsd);
        if (e.rhythm) held.push(e.rhythm.activeDays.length);
        if (e.fees) held.push(e.fees.failedCount, e.fees.usd);
        if (e.holdings) held.push(e.holdings.totalValueUsd);
        for (const t of e.topTokens ?? []) held.push(t.swaps);
        if (e.holds) held.push(e.holds.longest.days);
        // SOL's year as the slides read it: from January 1 (consistency rule 3, a real close the report carries).
        const clipped = e.solYear === undefined ? undefined : clipSolYear(e.solYear);
        if (clipped) {
          const y = clipped;
          held.push(Math.round((Math.abs(y.last.usd - y.first.usd) / y.first.usd) * 100), y.high.usd, Math.abs(y.worstDay.pct));
        }
        for (const d of e.graveyardDetails) held.push(d.livedDays);
      }
      const m = toSlideViewModel(report);
      const heroes: Hero[] = [];
      for (const s of m.slides) {
        if (s.hero !== null) heroes.push(s.hero);
        if (s.key === "trades" && s.data !== null) for (const half of [s.data.win, s.data.loss]) if (half?.hero) heroes.push(half.hero);
      }
      for (const h of heroes) {
        // A mint suffix ("T*RD EB8y", R4-07) is part of a name, not a number.
        for (const match of splitLabel(h.text).ticker.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
          const raw = match[0];
          const decimals = raw.includes(".") ? raw.split(".")[1]?.length ?? 0 : 0;
          const n = Number(raw.replaceAll(",", ""));
          const tolerance = 0.5 * 10 ** -decimals + 1e-9;
          const scale = /K$/.test(h.text) ? 1e3 : /M$/.test(h.text) ? 1e6 : 1;
          const ok = held.some((v) => Math.abs(v / scale - n) <= tolerance);
          expect(ok, `${w.name}: "${h.text}" has ${raw} which no report field holds`).toBe(true);
        }
      }
    });
  }
});

describe("archetype on the card, from the baked wallets", () => {
  it("28K is a Sniper (3.6x on TARD, sold the same day)", () => {
    const a = slide(vm(wallet28Json), "card").data?.archetype;
    expect(a).toEqual({ id: "sniper", title: "The Sniper", why: "Why: you made 3.6x on T*RD EB8y and sold it the same day you bought it." });
  });
  it("5Fz is The One That Got Away (mihao, 5 days before a 12x)", () => {
    const a = slide(vm(mihaoJson), "card").data?.archetype;
    expect(a).toEqual({ id: "got-away", title: "The One That Got Away", why: "Why: MIHAO, the one you let go too early." });
  });
  it("FKey is The Token Tourist (10 different tokens in 24 trades)", () => {
    const a = slide(vm(fkeyJson), "card").data?.archetype;
    expect(a).toEqual({ id: "token-tourist", title: "The Token Tourist", why: "Why: 10 different tokens in 24 trades." });
  });
  // No baked wallet is a Gravedigger any more. Derived: FKey with a 4th tombstone (4 of 10 tokens dead, 40%).
  it("a wallet with 4 of 10 tokens dead is The Gravedigger (derived from FKey: one more tombstone)", () => {
    const derived = vm(fkeyJson, (r) => {
      const copy = structuredClone(r);
      const g = copy.sections.find((s) => s.kind === "graveyard");
      if (g?.kind !== "graveyard") throw new Error("no graveyard section");
      g.tokens.push({ mint: "DerivedDeadMint1111111111111111111111111111111", symbol: "DEAD4", deathDate: "2026-10-03" });
      return copy;
    });
    const a = slide(derived, "card").data?.archetype;
    expect(a?.id).toBe("gravedigger");
    // R2-07: the graveyard's hero already says "4 of 10"; the reason names three of its stones and the rest.
    expect(a?.why).toMatch(/^Why: [^,]+, [^,]+, [^,]+ and 1 more of your tokens stopped trading\.$/);
    const stones = slide(derived, "graveyard").data?.tombstones.map((t) => t.token.symbol) ?? [];
    for (const name of stones.slice(0, 3)) expect(a?.why).toContain(name);
  });
});

describe("profit labels name which figure they are", () => {
  it("three distinct labels, each with a Method sentence", () => {
    const labels = vm(wallet28Json).profitLabels;
    expect(new Set([labels.bestTrade.label, labels.solComparison.label, labels.total.label]).size).toBe(3);
    for (const l of Object.values(labels)) expect(l.method.length).toBeGreaterThan(20);
  });
  it("a trade half names its own amount", () => {
    const t = slide(vm(wallet28Json), "trades").data;
    expect(t?.win?.amountLabel).toBe("Profit on this trade");
    expect(t?.loss?.amountLabel).toBe("Loss on this trade");
  });
});

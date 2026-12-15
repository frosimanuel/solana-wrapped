import { describe, expect, it } from "vitest";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { reportSchema, type Report } from "@/lib/report/types";
import { INTRO_CUT, INTRO_HOOKS, SLIDE_COPY, TRUNCATED_NOTICE } from "@/lib/slides/copy";
import { toSlideViewModel, type SlideViewModel } from "@/lib/slides/view-model";

// Lane 23 (freeze-copy): freeze-review must-fix 3, 5, 7, 8, 9, 10 plus D-037 and the hidden percentile (D-036).
const mihao: Report = reportSchema.parse(mihaoJson);
const fkey: Report = reportSchema.parse(fkeyJson);
const wallet28: Report = reportSchema.parse(wallet28Json);

function slide<K extends SlideViewModel["slides"][number]["key"]>(vm: SlideViewModel, key: K): Extract<SlideViewModel["slides"][number], { key: K }> {
  const found = vm.slides.find((s) => s.key === key);
  if (found === undefined) throw new Error(`no ${key} slide`);
  return found as Extract<SlideViewModel["slides"][number], { key: K }>;
}

/** The same report with the percentile hidden, as production serves it while the sample is under 100 (D-036). */
function withHiddenPercentile(report: Report): Report {
  return {
    ...report,
    sections: report.sections.map((s) => (s.kind === "percentile" ? { ...s, hidden: true } : s)),
  } as Report;
}

describe("must-fix 3: no false sentence on screen", () => {
  it("slide 1 does not say every token was priced", () => {
    expect(SLIDE_COPY.intro.subline).toBe("We read your public Solana trades and priced them with CoinGecko. Tap to see how it went.");
  });
  it("slide 6 drawer says where the sample numbers come from and that they miss some swaps", () => {
    const drawer = SLIDE_COPY.percentile.drawer;
    expect(drawer).not.toMatch(/measured each one the same way as yours/);
    expect(drawer).not.toMatch(/full list/);
    expect(drawer).toContain("We counted their trades with CoinGecko's wallet trades, which miss some bonding-curve swaps that yours include.");
    expect(drawer).toContain("The sorted numbers and the method are in the open-source repo.");
  });
});

describe("must-fix 5: the card names the period the report covers", () => {
  it("mihao card slide and result label say January 1 to November 13, never 2026 so far or Your 2026 result", () => {
    const card = slide(toSlideViewModel(mihao), "card").data;
    expect(card?.period).toBe("Jan 1 to Nov 13");
    expect(card?.result?.label).not.toMatch(/2026/);
    expect(card?.result?.label).toBe("Result to Nov 13, sold plus still held");
    expect(slide(toSlideViewModel(mihao), "intro").data?.period).toBe("January 1 to November 13");
  });
  it("the slide 2 notice uses one date form, the same as slide 1", () => {
    expect(TRUNCATED_NOTICE.replace("{from}", "January 1").replace("{date}", "November 13")).toBe("This report covers January 1 to November 13 only, because the wallet has a very long history.");
  });
  it("a complete report keeps the year wording", () => {
    const card = slide(toSlideViewModel(fkey), "card").data;
    expect(card?.period).toBe("2026 so far");
    expect(card?.result?.label).toBe("Your 2026 result, sold plus still held");
  });
  it("what-if window line says sales from January 1 to November 13 with prices up to 30 days after", () => {
    const view = slide(toSlideViewModel(mihao), "what-if");
    expect(view.source).toContain("Sales from January 1 to November 13. Prices up to 30 days after each sale.");
  });
});

describe("must-fix 7 and D-037: slide 1, slide 5 and the card name the same missed sale", () => {
  it("mihao: the sale with the most dollars left behind, labelled as one part of a split sale", () => {
    const vm = toSlideViewModel(mihao);
    const whatIf = slide(vm, "what-if").data;
    expect(whatIf?.items[0]?.soldOn).toBe("November 10");
    expect(whatIf?.items[0]?.rise).toBe("12x");
    expect(whatIf?.items[0]?.leftOnTable).toBe("$9,672");
    expect(whatIf?.items[0]?.soldFor).toBe("$864");
    // R1-06: the sentence says how much was sold (missedUsd / (multiple - 1)), which also says it was only part of the position.
    // R2-03: MIHAO is also the best trade the trades screen showed, so What if says so.
    expect(whatIf?.hero).toBe("Even your best trade kept running after one sale: you sold $864 of MIHAO on November 10, 5 days before it rose another 12x.");
    expect(slide(vm, "intro").data?.teaser).toBe("That one ran after you sold it. We'll get to what it cost.");
    expect(slide(vm, "card").data?.moment).toBe("You sold part of MIHAO 5 days before it went 12x. That left $9,672 behind.");
  });
  it("a wallet with no missed sale keeps the D-027 order (teaser and best moment)", () => {
    for (const report of [fkey, wallet28]) {
      const vm = toSlideViewModel(report);
      expect(slide(vm, "intro").data?.teaser).not.toMatch(/what it cost/);
      expect(slide(vm, "card").data?.moment).not.toMatch(/That left/);
    }
    expect(slide(toSlideViewModel(wallet28), "card").data?.moment.length).toBeGreaterThan(0);
  });
  it("a single unsplit sale reads plainly on slide 1 and on the card (no date, it is on slides 1 and 5)", () => {
    const one: Report = {
      ...mihao,
      extras: {
        ...mihao.extras!,
        counterfactuals: [
          { kind: "missed", token: { symbol: "WIF", mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" }, soldAt: "2026-11-10", peakAt: "2026-11-15", daysBetween: 5, multiple: 12.2, missedUsd: 9671, priced: true },
        ],
        win: undefined,
      },
    } as Report;
    const vm = toSlideViewModel(one);
    expect(slide(vm, "intro").data?.teaser).toBe("That one ran after you sold it. We'll get to what it cost.");
    expect(slide(vm, "card").data?.moment).toBe("You sold WIF 5 days before it went 12x. That left $9,671 behind.");
    expect(slide(vm, "what-if").data?.hero).toBe("You sold $863 of WIF 5 days before it went 12x.");
  });
  // R1-05: the next tap opens the quiz, and the payoff is screens later, so no hook line promises the next tap.
  it("no Intro hook line promises the next tap, for every hook variant, full year or cut", () => {
    const ctas = [...Object.values(INTRO_HOOKS), ...Object.values(INTRO_CUT.hooks)].map((hook) => hook.cta);
    expect(ctas).toHaveLength(6);
    for (const cta of ctas) {
      expect(cta).not.toMatch(/\btap\b/i);
      expect(cta).toMatch(/^We'll get to /);
    }
  });
  it("a split sale with no multiple (so no sold amount) still says it was part of the position (R1-06 keeps the old wording there)", () => {
    const cfs = mihao.extras!.counterfactuals.map((c) => (c.kind === "missed" ? { ...c, multiple: undefined } : c));
    const vm = toSlideViewModel({ ...mihao, extras: { ...mihao.extras!, counterfactuals: cfs } } as Report);
    const item = slide(vm, "what-if").data?.items[0];
    expect(item?.soldFor ?? null).toBeNull();
    expect(slide(vm, "what-if").data?.hero).toMatch(/^Even your best trade kept running after one sale: you sold part of /);
  });
  it("a missed sale under 2x is not a hero", () => {
    const weak: Report = {
      ...mihao,
      extras: {
        ...mihao.extras!,
        counterfactuals: [{ kind: "missed", token: { symbol: "WIF", mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" }, soldAt: "2026-11-10", daysBetween: 5, multiple: 1.4, missedUsd: 900, priced: true }],
      },
    } as Report;
    expect(slide(toSlideViewModel(weak), "intro").data?.teaser).not.toMatch(/what it cost/);
  });
});

describe("must-fix 8: the method drawer credits CoinGecko wherever dollars are shown", () => {
  it("slides 1, 2 and 7 list a CoinGecko OHLCV entry next to Helius", () => {
    const vm = toSlideViewModel(mihao);
    for (const key of ["intro", "totals", "card"] as const) {
      const entries = slide(vm, key).provenance.entries;
      expect(entries.some((e) => e.source === "helius")).toBe(true);
      const cg = entries.filter((e) => e.source === "coingecko");
      expect(cg.length).toBe(1);
      expect(cg[0]?.endpoint).toContain("ohlcv");
    }
  });
});

describe("must-fix 9: held SOL says what the code computes", () => {
  it("the row label says it plainly: the SOL you would have kept (the method, each buy until its sale, is in the drawer)", () => {
    const sol = slide(toSlideViewModel(fkey), "what-if").data?.sol;
    expect(sol?.holdLabel).toBe("If you had kept the SOL instead");
  });
  it("the what-if drawer does not say from the buy day", () => {
    expect(SLIDE_COPY["what-if"].drawer).not.toMatch(/from the buy day/);
    expect(SLIDE_COPY["what-if"].drawer).toContain("until its sale");
  });
});

describe("must-fix 10: grammar", () => {
  it("mihao has no same-day token once DOOD's death is moved to its sale (May 5, 1 day after the first trade)", () => {
    const notes = slide(toSlideViewModel(mihao), "graveyard").provenance.notes ?? [];
    expect(notes.join(" ")).not.toMatch(/1 of them were|the day you first traded/);
  });
  it("a single same-day token among several reads '1 of them stopped trading ... it'", () => {
    const base = slide(toSlideViewModel(mihao), "graveyard").data;
    expect(base).not.toBeNull();
    const dead = mihao.sections.find((s) => s.kind === "graveyard");
    if (dead === undefined || dead.kind !== "graveyard") throw new Error("no graveyard");
    // Lives are recomputed from dates (lib/report/consistency.ts), so the first token's first trade moves to its death day.
    const deathOf = new Map(dead.tokens.map((t) => [t.mint, t.deathDate]));
    const details = mihao.extras!.graveyardDetails.map((d, i) => (i === 0 ? { ...d, firstTradedAt: deathOf.get(d.mint) ?? d.firstTradedAt } : d));
    const r: Report = { ...mihao, extras: { ...mihao.extras!, graveyardDetails: details } } as Report;
    const notes = slide(toSlideViewModel(r), "graveyard").provenance.notes ?? [];
    expect(notes).toContain("1 of them had no $100 day after the day you first traded it.");
  });
});

describe("D-036: the deck without a percentile", () => {
  it("keeps the 7 old slides (persona, no percentile) and no word about ranks for all three baked wallets", () => {
    for (const report of [mihao, fkey, wallet28]) {
      const vm = toSlideViewModel(withHiddenPercentile(report));
      // The 7 D-023 screens without a percentile; the Wave C screens sit between them (deck-real.test.ts pins the full lists).
      const oldScreens = ["intro", "totals", "trades", "graveyard", "what-if", "persona", "card"];
      expect(vm.slides.map((s) => s.key).filter((k) => oldScreens.includes(k))).toEqual(oldScreens);
      expect(vm.slides.map((s) => s.key)).not.toContain("percentile");
      const text = JSON.stringify(vm.slides);
      expect(text).not.toMatch(/\bTop \d+%|Ahead of \d+%|sampled wallets|How you compare|percentile/i);
      expect(vm.bestMoment?.text ?? "").not.toMatch(/Top \d+%|sampled/);
    }
  });
});

describe("fold fix: slide 2 and the card fit at 375x812", () => {
  it("slide 2 hero keeps the active days, the row that repeated them is gone from the component", () => {
    const t = slide(toSlideViewModel(mihao), "totals").data;
    expect(t?.hero).toMatch(/trades on \d+ days/);
  });
  it("busiest line is dropped when a punchline on the same slide already states the busiest day", () => {
    const t = slide(toSlideViewModel(mihao), "totals");
    expect(t.punchlines.map((p) => p.id)).toContain("totals-busiest-day");
    expect(t.data?.busiestLine).toBeNull();
  });
  it("busiest line is kept when the punchline is about something else", () => {
    for (const report of [fkey, wallet28]) {
      const t = slide(toSlideViewModel(report), "totals");
      expect(t.punchlines.map((p) => p.id)).not.toContain("totals-busiest-day");
      expect(t.data?.busiestLine).toMatch(/^Busiest day: /);
    }
  });
});

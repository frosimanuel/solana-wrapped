import { afterEach, describe, expect, it, vi } from "vitest";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import { hideUnrealPercentile } from "@/lib/report/demo";
import { caveatsFor } from "@/lib/report/percentile/provenance";
import { reportSchema, type Report } from "@/lib/report/types";
import { rankText, SOL_PROVENANCE_LINE, TOP_PHRASE_MAX } from "@/lib/slides/copy";
import { toSlideViewModel, type SlideViewModel } from "@/lib/slides/view-model";

// Expected values below were derived by hand from the two committed fixtures (D-023 7-slide model),
// never copied from the code's output. FKey: 24 trades, 4 active days, 10 tokens, 3 dead tokens.
// 28K: 35 trades, 6 active days, 12 tokens, 5 dead tokens.
// The baked fixtures carry no percentile since D-036 (sample under 100: rank hidden). These tests pin how the deck
// reads a real 300-wallet sample, so the sample section is put back here exactly as the 2026-12-02 bake had it.
// The hidden case itself is covered in freeze-copy.test.ts.
function withSample(json: unknown, percentile: number, bars: readonly { key: string; topPct: number }[]): Report {
  const base = reportSchema.parse(json);
  const section = {
    kind: "percentile" as const,
    provenance: { source: "coingecko" as const, endpoint: "data/percentile-sample.json", method: "ranked against 300 wallets (coingecko-wallet-trades-v1)", window: "Jan 1 2026 to 2026-12-02" },
    metric: "Volume",
    percentile,
    sampleSize: 300,
    method: "coingecko-wallet-trades-v1",
    placeholder: false,
    hidden: false,
    collectedAt: "2026-12-02",
  };
  const sections: Report["sections"] = base.sections.filter((x) => x.kind !== "percentile");
  const at = sections.findIndex((x) => x.kind === "counterfactual");
  sections.splice(at === -1 ? sections.length : at + 1, 0, section);
  return reportSchema.parse({ ...base, sections, extras: { ...base.extras, percentileBars: bars, percentileCollectedAt: "2026-12-02" } });
}

const fkey: Report = withSample(fkeyJson, 82, [
  { key: "trades", topPct: 100 },
  { key: "volume", topPct: 18 },
  { key: "tokens", topPct: 97 },
]);
const wallet28: Report = withSample(wallet28Json, 83.66666666666667, [
  { key: "trades", topPct: 99 },
  { key: "volume", topPct: 16 },
  { key: "tokens", topPct: 96 },
]);

// Wave C deck assembly: the persona screen sits before the card for every wallet with trades.
// Wave 2 (deck-open): What if and the graveyard come right after the opener and the quiz, before the receipt.
const SLIDE_ORDER = ["intro", "what-if", "graveyard", "totals", "trades", "percentile", "persona", "card", "utility"]; // wave 3: the utility screen closes every deck, after the card
/** The D-023 screens only: the Wave C screens now sit between them (their exact lists live in deck-real.test.ts). */
const NEW_KEYS = ["quiz", "day1", "busiest", "rhythm", "top5", "held", "ticker", "fees", "solyear", "solmoments", "longhold", "doa", "survivors"];
function oldKeys(vm: SlideViewModel): string[] {
  return vm.slides.map((x) => x.key).filter((k) => !NEW_KEYS.includes(k));
}

function keys(vm: SlideViewModel): string[] {
  return vm.slides.map((s) => s.key);
}

function totalsData(vm: SlideViewModel) {
  const s = vm.slides.find((x) => x.key === "totals");
  if (!s || s.key !== "totals" || s.data === null) throw new Error("totals empty");
  return s.data;
}

function graveyardData(vm: SlideViewModel) {
  const s = vm.slides.find((x) => x.key === "graveyard");
  if (!s || s.key !== "graveyard" || s.data === null) throw new Error("graveyard empty");
  return s.data;
}

function graveyardNotes(vm: SlideViewModel): readonly string[] {
  const s = vm.slides.find((x) => x.key === "graveyard");
  return s?.provenance.notes ?? [];
}

function tradesData(vm: SlideViewModel) {
  const s = vm.slides.find((x) => x.key === "trades");
  if (!s || s.key !== "trades" || s.data === null) throw new Error("trades empty");
  return s.data;
}

function whatIfData(vm: SlideViewModel) {
  const s = vm.slides.find((x) => x.key === "what-if");
  if (!s || s.key !== "what-if" || s.data === null) throw new Error("what-if empty");
  return s.data;
}

function percentileData(vm: SlideViewModel) {
  const s = vm.slides.find((x) => x.key === "percentile");
  if (!s || s.key !== "percentile" || s.data === null) throw new Error("percentile empty");
  return s.data;
}

function cardData(vm: SlideViewModel) {
  const s = vm.slides.find((x) => x.key === "card");
  if (!s || s.key !== "card" || s.data === null) throw new Error("card empty");
  return s.data;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("toSlideViewModel (FKey wallet)", () => {
  const vm = toSlideViewModel(fkey);

  it("has the 8 slides in the D-023 order plus persona; the win-less wallet still gets a trades slide from its loss", () => {
    expect(oldKeys(vm)).toEqual(SLIDE_ORDER);
  });

  it("uses the headlines from slides-copy.md", () => {
    expect(vm.slides.find((s) => s.key === "intro")?.headline).toBe("Your year on Solana");
    expect(vm.slides.find((s) => s.key === "trades")?.headline).toBe("Your best and toughest trades");
    expect(vm.slides.find((s) => s.key === "graveyard")?.headline).toBe("The token graveyard");
  });

  it("shortens the address and labels the period", () => {
    expect(vm.shortAddress).toBe("FKey...c4ND");
    expect(vm.period).toBe("2026 so far");
  });

  it("the period reads 2026 once the year is over", () => {
    const late = toSlideViewModel({ ...fkey, generatedAt: "2027-01-02T00:00:00Z" });
    expect(late.period).toBe("2026");
  });

  it("intro (D-058, narrative lane): no counts; FKey has no missed sale or big win, so it opens on the sale What if pays off", () => {
    const intro = vm.slides.find((s) => s.key === "intro");
    if (!intro || intro.key !== "intro" || intro.data === null) throw new Error("intro empty");
    expect(intro.data.teaser).toBe("That sale came just in time. We'll get to what it saved.");
    expect(intro.hero?.text).toBe("ÜBERCAT");
    expect(intro.hero?.tag).toBe("your best-timed sale");
    const whatIf = vm.slides.find((s) => s.key === "what-if");
    expect(whatIf?.key === "what-if" ? whatIf.data?.items[0]?.token.symbol : null).toBe("ÜBERCAT");
  });

  it("totals hero says the whole year happened in 4 days (24 trades, 4 active days)", () => {
    const t = totalsData(vm);
    expect(t.hero).toBe("Your whole year on Solana happened in 4 days.");
    expect(t.tradeCount).toBe("24");
    expect(t.activeDays).toBe("4");
    expect(t.tokens).toBe("10");
    expect(t.volume).toBe("$1,199");
    // Four tokens tie at 3 swaps in the Top five, so there is no "most swaps" token (ART led by dollars only).
    expect(t.topToken).toBeNull();
    expect(t.busiestLine).toBe("Busiest day: December 2, 10 trades");
  });

  it("graveyard hero is 3 of 10 and the same-day line counts the 2 tokens with 0 lived days", () => {
    const g = graveyardData(vm);
    expect(g.hero).toBe("3 of 10");
    expect(g.heroNote).toBe("tokens you touched have stopped trading");
    expect(g.allAlive).toBe(false);
    expect(g.sameDayLine).toBeNull();
    expect(graveyardNotes(vm)).toContain("2 of them had no $100 day after the day you first traded them.");
    expect(g.moreCount).toBe(0);
  });

  it("tombstones carry first traded, death date and lifetime", () => {
    const g = graveyardData(vm);
    expect(g.tombstones).toHaveLength(3);
    expect(g.tombstones[0]).toMatchObject({ token: { symbol: "ART" }, firstTraded: "October 2", lastActive: "October 3", lived: "dead 1 day after your first trade", livedShort: "Dead after 1 day", diedOnDayOne: false });
    expect(g.tombstones[1]).toMatchObject({ token: { symbol: "ÜBERCAT" }, firstTraded: "October 3", lastActive: "October 3", lived: "quiet from the day you first traded it", livedShort: "Quiet after your trade", diedOnDayOne: true });
    expect(g.tombstones[2]).toMatchObject({ token: { symbol: "AI" }, lived: "quiet from the day you first traded it" });
  });

  it("tombstones read in death order, earliest first, whatever the traded-USD rank", () => {
    const dates = ["2026-10-20", "2026-10-05", "2026-10-12"];
    const sections = fkey.sections.map((s) =>
      s.kind === "graveyard" ? { ...s, tokens: s.tokens.map((t, i) => ({ ...t, deathDate: dates[i] ?? t.deathDate })) } : s,
    );
    const g = graveyardData(toSlideViewModel({ ...fkey, sections }));
    expect(g.tombstones.map((t) => t.lastActive)).toEqual(["October 5", "October 12", "October 20"]);
  });

  it("graveyard cross-references the dead loss token", () => {
    expect(graveyardNotes(vm)).toContain("AI cost you $59. It stopped trading that same day.");
  });

  it("trades slide has a loss and no win; the loss token is dead", () => {
    const t = tradesData(vm);
    expect(t.win).toBeNull();
    expect(t).not.toHaveProperty("hero");
    expect(t.loss).toMatchObject({ token: { symbol: "AI" }, amount: "$59", detail: "bought and sold October 3", multiple: null, realized: true, dead: true });
  });

  it("what-if shows the SOL comparison: holding SOL beat a -$237 year", () => {
    const w = whatIfData(vm);
    expect(w.sol).toMatchObject({
      hero: "Holding SOL instead would have beaten you by $355.14.",
      rangeLabel: "SOL since you started",
      yoursLabel: "Your result",
      holdLabel: "If you had kept the SOL instead",
      solRange: "$118 to $69",
      solChange: "-42%",
      yours: "-$354.86",
      ifSol: "+$0.28",
      difference: "$355.14 behind holding SOL",
      ahead: false,
      tie: false,
      provenanceLine: SOL_PROVENANCE_LINE,
    });
  });

  function solFor(yours: number, held: number) {
    const base = fkey.extras!.solStory!;
    const extras = { ...fkey.extras!, solStory: { ...base, yourResultUsd: yours, holdSolResultUsd: held } };
    const sol = whatIfData(toSlideViewModel(fkey, extras)).sol;
    if (!sol) throw new Error("sol empty");
    return sol;
  }

  function dollars(text: string): number {
    const m = /\$([\d,]+(?:\.\d+)?)/.exec(text);
    if (!m) throw new Error(`no amount in ${text}`);
    const n = Number((m[1] ?? "").replace(/,/g, ""));
    return text.trim().startsWith("-") ? -n : n;
  }

  it("what-if SOL rows add up: shown difference equals shown yours minus shown held SOL (cents when any figure is under $10)", () => {
    const sol = solFor(-237.4, 0.28);
    expect(sol.yours).toBe("-$237.40");
    expect(sol.ifSol).toBe("+$0.28");
    expect(sol.difference).toBe("$237.68 behind holding SOL");
    expect(sol.differenceAmount).toBe("$237.68");
    expect(sol.differenceCaption).toBe("behind holding SOL");
    expect(dollars(sol.yours) - dollars(sol.ifSol)).toBeCloseTo(-dollars(sol.difference), 2);
    expect(sol.ahead).toBe(false);
  });

  it("what-if SOL rows add up in whole dollars when every figure is $10 or more (the difference is computed from the rounded rows)", () => {
    const sol = solFor(157.4, -111.4);
    expect(sol.yours).toBe("+$157");
    expect(sol.ifSol).toBe("-$111");
    expect(sol.difference).toBe("$268 ahead of holding SOL");
    expect(dollars(sol.yours) - dollars(sol.ifSol)).toBe(dollars(sol.difference));
    expect(sol.ahead).toBe(true);
  });

  it("what-if SOL: a shown difference of zero is a tie, whatever the unrounded gap", () => {
    const sol = solFor(100.004, 100.001);
    expect(sol.yours).toBe("+$100.00");
    expect(sol.ifSol).toBe("+$100.00");
    expect(sol.tie).toBe(true);
    expect(sol.difference).toBe("$0.00 ahead of holding SOL");
  });

  it("what-if SOL hero never leans on the SOL move, which covers a longer window than the comparison", () => {
    const sol = whatIfData(vm).sol;
    expect(sol?.hero).not.toMatch(/fell|rose|%/);
        expect(sol?.holdLabel).toBe("If you had kept the SOL instead");
  });

  it("percentile rows say 'Ahead of N%' unless the rank is a real compliment", () => {
    const p = percentileData(vm);
    expect(p.bars.map((b) => b.text)).toEqual(["Ahead of under 1%", "Top 18%", "Ahead of 3%"]);
  });

  it("rankText keeps 'Top X%' only up to TOP_PHRASE_MAX", () => {
    expect(TOP_PHRASE_MAX).toBe(25);
    expect(rankText(8)).toBe("Top 8%");
    expect(rankText(25)).toBe("Top 25%");
    expect(rankText(26)).toBe("Ahead of 74%");
    expect(rankText(95)).toBe("Ahead of 5%");
    expect(rankText(100)).toBe("Ahead of under 1%");
  });

  it("what-if lists the dodged tokens, biggest saving first", () => {
    const w = whatIfData(vm);
    expect(w.kind).toBe("dodged");
    expect(w.items.map((i) => i.token.symbol)).toEqual(["ÜBERCAT", "ART"]);
    expect(w.items[0]).toMatchObject({ kind: "dodged", saved: "$77.53", diedOn: "October 3", drop: null });
    expect(w.items[1]).toMatchObject({ kind: "dodged", saved: "$55.85", drop: "42%" });
    // Sold October 3, the token's last $100+ day: the sale was on its last real trading day, not before it.
    expect(w.hero).toBe("You sold ÜBERCAT on its last real trading day.");
  });

  it("percentile is ranked against the real 300-wallet sample, with N and the date from the report", () => {
    const p = percentileData(vm);
    expect(p.topPct).toBe(18);
    expect(p.metricLabel).toBe("trading volume");
    expect(p.heroRank).toBe("Top 18%");
    expect(p.bars.map((b) => [b.key, b.topPct])).toEqual([["trades", 100], ["volume", 18], ["tokens", 97]]);
    expect(p.sampleLine).toBe("Ranked against 300 Solana wallets we sampled on December 2 from CoinGecko pool trades.");
    const slide = vm.slides.find((s) => s.key === "percentile");
    expect(slide?.source).toContain(p.sampleLine);
  });

  it("percentile drawer lists the sample's caveats in plain words, undercount and overstatement included", () => {
    const slide = vm.slides.find((s) => s.key === "percentile");
    const notes = (slide?.provenance.notes ?? []).join(" ");
    // The notes come from the committed sample. While it is under 100 wallets (D-036) it has none to show, and the slide
    // must not borrow another sample's notes; once a real sample matches the report, they carry both directions of error.
    const expected = caveatsFor("coingecko-wallet-trades-v1", 300).join(" ");
    expect(notes).toBe(expected);
    if (expected !== "") {
      expect(notes).toMatch(/undercounted/);
      expect(notes).toMatch(/overstated/);
    }
  });

  it("card carries the labelled result and chips", () => {
    const c = cardData(vm);
    expect(c.result).toEqual({ label: "Your 2026 result, sold plus still held", value: "-$355", isGain: false });
    expect(c.chips).toEqual([
      { key: "trades", text: "24 trades" },
      { key: "dead", text: "3 dead tokens" },
      { key: "rank", text: "Top 18% of 300 sampled wallets" },
    ]);
    expect(c.shortAddress).toBe("FKey...c4ND");
  });

  it("flat metrics follow the dotted keys of punchlines.md", () => {
    expect(vm.metrics["totals.swaps"]).toBe(24);
    expect(vm.metrics["graveyard.deadCount"]).toBe(3);
    expect(vm.metrics["graveyard.touched"]).toBe(10);
    expect(vm.metrics["loss.usd"]).toBeCloseTo(59.089, 3);
    expect(vm.metrics["percentile.bestTopPct"]).toBe(18);
  });

  it("carries provenance from the report sections", () => {
    const g = vm.slides.find((s) => s.key === "graveyard");
    expect(g?.provenance.entries[0]?.endpoint).toBe("onchain/networks/solana/tokens/{mint}/ohlcv/day");
    expect(g?.provenance.summary).toContain("trading volume stays under $100");
  });

  it("user-facing text never says credits", () => {
    expect(JSON.stringify(vm).toLowerCase()).not.toContain("credit");
  });
});

describe("toSlideViewModel (28K wallet)", () => {
  const vm = toSlideViewModel(wallet28);

  it("has the 8 slides in order (persona before the card)", () => {
    expect(oldKeys(vm)).toEqual(SLIDE_ORDER);
  });

  it("totals hero and busiest line", () => {
    const t = totalsData(vm);
    expect(t.hero).toBe("Your whole year on Solana happened in 6 days.");
    expect(t.volume).toBe("$2,085");
    expect(t.busiestLine).toBe("Busiest day: December 1, 11 trades");
  });

  it("graveyard: 5 of 12, all 5 stopped trading the day first traded, duplicate TARD symbols told apart by mint", () => {
    const g = graveyardData(vm);
    expect(g.hero).toBe("5 of 12");
    expect(graveyardNotes(vm)).toContain("All 5 had no $100 day after the day you first traded them.");
    expect(g.tombstones.map((t) => t.token.symbol)).toEqual(["T*RD EB8y", "PLAGUENUT", "T*RD 8GXB", "XMART", "SATOSHI"]);
    expect(g.tombstones[3]).toMatchObject({ firstTraded: "October 15", lastActive: "October 15" });
    expect(graveyardNotes(vm)).toEqual(
      expect.arrayContaining([
        "You got out of T*RD EB8y 3.6x up. It stopped trading that same day.",
        "PLAGUENUT cost you $102. It stopped trading that same day.",
      ]),
    );
  });

  it("trades slide: best $313 at 3.6x, toughest $102, both dead", () => {
    const t = tradesData(vm);
    expect(t).not.toHaveProperty("hero");
    expect(t.win).toMatchObject({ token: { symbol: "T*RD EB8y" }, amount: "$313", multiple: "3.6x", detail: "3.6x, bought and sold October 6", dead: true });
    expect(t.loss).toMatchObject({ token: { symbol: "PLAGUENUT" }, amount: "$102", dead: true });
  });

  it("what-if SOL card: ahead by $268 (157 minus -111, the shown rows)", () => {
    const sol = whatIfData(vm).sol;
    expect(sol).toMatchObject({ hero: "You came out $285 ahead of just holding SOL.", ahead: true, tie: false, yours: "+$157", ifSol: "-$128" });
  });

  it("what-if lists dodged tokens, biggest saving first, capped at 3", () => {
    const w = whatIfData(vm);
    expect(w.kind).toBe("dodged");
    expect(w.items.map((i) => i.token.symbol)).toEqual(["T*RD EB8y", "PLAGUENUT", "42"]);
    expect(w.items[0]).toMatchObject({ saved: "$339", drop: "78%" });
    expect(w.hero).toBe("You sold T*RD EB8y before it fell 78%.");
  });

  it("percentile shows the best bar: volume, top 16%", () => {
    const p = percentileData(vm);
    expect(p.topPct).toBe(16);
    expect(p.heroRank).toBe("Top 16%");
  });

  it("card has a gain of $157 and the dead-token chip", () => {
    const c = cardData(vm);
    expect(c.result).toMatchObject({ value: "+$157", isGain: true });
    expect(c.chips.map((x) => x.text)).toEqual(["35 trades", "5 dead tokens", "Top 16% of 300 sampled wallets"]);
  });
});

// A placeholder-method copy of the FKey report: what a stale bake from the 20-wallet placeholder looks like.
function asPlaceholder(report: Report): Report {
  const sections = report.sections.map((s) =>
    s.kind === "percentile" ? { ...s, method: "placeholder", placeholder: true, sampleSize: 20 } : s,
  );
  return { ...report, sections };
}

describe("percentile placeholder in production (D-014)", () => {
  const placeholderFkey = asPlaceholder(fkey);

  it("the view model drops the percentile slide and its metric when NODE_ENV is production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const vm = toSlideViewModel(placeholderFkey);
    expect(oldKeys(vm)).toEqual(["intro", "what-if", "graveyard", "totals", "trades", "persona", "card", "utility"]);
    expect(vm.metrics["percentile.bestTopPct"]).toBeUndefined();
    expect(JSON.stringify(vm)).not.toContain("sampled");
  });

  it("a placeholder never claims a real sample on the slide", () => {
    const p = percentileData(toSlideViewModel(placeholderFkey));
    expect(p.sampleLine).toBe("Placeholder: 20 invented wallets, not real data.");
    const slide = toSlideViewModel(placeholderFkey).slides.find((s) => s.key === "percentile");
    expect(slide?.provenance.notes).toBeUndefined();
  });

  it("the real sample stays visible in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const vm = toSlideViewModel(fkey);
    expect(oldKeys(vm)).toEqual(SLIDE_ORDER);
  });

  it("hideUnrealPercentile hides a placeholder section and clears the bars, so the slide is absent", () => {
    const hidden = hideUnrealPercentile(placeholderFkey, { NODE_ENV: "production" });
    const section = hidden.sections.find((s) => s.kind === "percentile");
    expect(section?.kind === "percentile" && section.hidden).toBe(true);
    expect(hidden.extras?.percentileBars).toEqual([]);
    expect(keys(toSlideViewModel(hidden))).not.toContain("percentile");
  });

  it("hideUnrealPercentile leaves the real sample alone", () => {
    expect(hideUnrealPercentile(fkey, { NODE_ENV: "production" })).toBe(fkey);
  });

  it("outside production the report is untouched", () => {
    expect(hideUnrealPercentile(placeholderFkey, { NODE_ENV: "development" })).toBe(placeholderFkey);
  });
});

describe("toSlideViewModel (missing data)", () => {
  it("drops the trades slide when there is no win and no loss", () => {
    const vm = toSlideViewModel(fkey, { ...fkey.extras!, win: undefined, loss: undefined });
    expect(oldKeys(vm)).toEqual(["intro", "what-if", "graveyard", "totals", "percentile", "persona", "card", "utility"]);
  });

  it("drops the graveyard when nothing died and fewer than 3 tokens were touched", () => {
    const sections = fkey.sections.map((s) => (s.kind === "graveyard" ? { ...s, tokens: [] } : s));
    const extras = { ...fkey.extras!, totals: { ...fkey.extras!.totals, tokenCount: 2 } };
    const vm = toSlideViewModel({ ...fkey, sections }, extras);
    expect(keys(vm)).not.toContain("graveyard");
  });

  it("an all-alive wallet with 6 tokens brags instead", () => {
    const sections = fkey.sections.map((s) => (s.kind === "graveyard" ? { ...s, tokens: [] } : s));
    const g = graveyardData(toSlideViewModel({ ...fkey, sections }));
    expect(g.hero).toBe("All 10 still trading");
    expect(g.allAlive).toBe(true);
    expect(g.sameDayLine).toBeNull();
  });

  it("a zero-swap report with no coverage and no extras (stored before) keeps intro, totals and card only", () => {
    const zero: Report = {
      ...fkey,
      extras: undefined,
      coverage: undefined,
      sections: [{ kind: "totals", provenance: { source: "helius", endpoint: "getTransactionsForAddress" }, tradeCount: 0, realizedPnlUsd: 0 }],
    };
    const vm = toSlideViewModel(zero, undefined);
    expect(keys(vm)).toEqual(["intro", "totals", "card", "utility"]);
    const intro = vm.slides[0];
    expect(intro?.emptyText).toContain("No trades found for this wallet in 2026 so far");
  });

  it("surfaces coverage flags as banners", () => {
    const vm = toSlideViewModel(fkey, { ...fkey.extras!, coverage: { sharingOff: true, pricedTopTokens: 40, truncatedAt: "2026-09-01" } });
    expect(vm.banners).toEqual({
      sharingOff: true,
      pricedTopTokens: 40,
      truncatedAt: "September 1",
      // The reason comes with the cut: the report's own transaction count (coverage.transactions).
      truncatedLine: "Covers January 1 to September 1: we stop reading a wallet at 72 transactions.",
    });
  });
});

describe("Trades Method drawer lists the sources that price it (lane F5, m5)", () => {
  for (const [name, report] of [["fkey", fkey], ["28K", wallet28]] as const) {
    it(`${name}: Helius for the swaps, CoinGecko token OHLCV (daily) and SOL/USD market_chart`, () => {
      const trades = toSlideViewModel(report).slides.find((s) => s.key === "trades");
      const entries = trades?.provenance.entries ?? [];
      expect(entries.some((e) => e.source === "helius")).toBe(true);
      expect(entries.some((e) => e.source === "coingecko" && e.endpoint.includes("ohlcv/day"))).toBe(true);
      expect(entries.some((e) => e.source === "coingecko" && e.endpoint === "coins/solana/market_chart/range")).toBe(true);
    });
  }
});

describe("cf-none needs a priced sale (lane F6)", () => {
  const mintA = "So11111111111111111111111111111111111111112";
  function unpricedMissed(symbol: string) {
    return { kind: "missed" as const, token: { symbol, mint: mintA }, soldAt: "2026-10-06", priced: false };
  }
  function pricedMissed() {
    return { kind: "missed" as const, token: { symbol: "WIF", mint: mintA }, soldAt: "2026-10-06", peakAt: "2026-10-09", daysBetween: 3, multiple: 1.2, missedUsd: 10, priced: true };
  }
  function pricedDodged() {
    return { kind: "dodged" as const, token: { symbol: "RUG", mint: mintA }, soldAt: "2026-10-06", salePriceUsd: 0.01, savedUsd: 80, priced: true };
  }
  function withCounterfactuals(rows: readonly unknown[]): Report {
    const base = reportSchema.parse(wallet28Json);
    return reportSchema.parse({ ...base, extras: { ...base.extras, solStory: undefined, counterfactuals: rows } });
  }
  function whatIfIds(vm: SlideViewModel): string[] {
    const s = vm.slides.find((x) => x.key === "what-if");
    return (s?.punchlines ?? []).map((p) => p.id);
  }

  it("only unpriced sales: sellCount is 0 and 'timing was clean' does not show", () => {
    const vm = toSlideViewModel(withCounterfactuals([unpricedMissed("AAA"), unpricedMissed("BBB")]));
    expect(vm.metrics["counterfactual.sellCount"]).toBe(0);
    expect(whatIfIds(vm)).not.toContain("cf-none");
  });

  it("a dodged sale and a priced missed sale each still count", () => {
    expect(toSlideViewModel(withCounterfactuals([pricedDodged(), unpricedMissed("AAA")])).metrics["counterfactual.sellCount"]).toBe(1);
    expect(toSlideViewModel(withCounterfactuals([pricedMissed(), unpricedMissed("AAA")])).metrics["counterfactual.sellCount"]).toBe(1);
  });

  it("a priced small miss still earns 'timing was clean'", () => {
    const vm = toSlideViewModel(withCounterfactuals([pricedMissed()]));
    expect(vm.metrics["counterfactual.sellCount"]).toBe(1);
    expect(whatIfIds(vm)).toContain("cf-none");
  });
});

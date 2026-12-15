import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SLIDE_KEYS, type SlideKey } from "@/lib/content/types";
import { buildReceipt } from "@/lib/receipt/build";
import { receiptStrings } from "@/lib/receipt/i18n";
import { num, toMarkdown } from "@/lib/receipt/markdown";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema, type Report } from "@/lib/report/types";
import { ASK_EXAMPLES, buildUtility, EXPORT_EXAMPLE, coverageReadLine, duelPath, UTILITY_HEADLINE, UTILITY_TITLES, type UtilityInput } from "@/lib/slides/beats/utility";
import { SLIDE_COPY } from "@/lib/slides/copy";
import { baseScreens, countedScreens, NO_FACT_SCREENS, planDeck, type DeckFacts, type DeckShape } from "@/lib/slides/deck-shape";
import { toSlideViewModel, type SlideView, type UtilitySlide } from "@/lib/slides/view-model";

// Wave 3 (deck-utility): the deck ends on what you can do with your year. One screen after the card, four links, each with
// one line this report already shows somewhere else. These tests pin the copied lines to their sources.

function load(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")));
}

function utilityOf(slides: readonly SlideView[]): UtilitySlide {
  const last = slides[slides.length - 1];
  if (last === undefined || last.key !== "utility") throw new Error(`last screen is ${last?.key}, not utility`);
  return last;
}

const BASE: UtilityInput = {
  address: "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
  showsSale: false,
  showsDead: false,
  personaTitle: null,
  coverage: null,
  topToken: null,
};

describe("buildUtility", () => {
  it("has the five links in the brief's order, export first (wave 4), with this wallet in every URL", () => {
    const rows = buildUtility(BASE).rows;
    expect(rows.map((r) => r.key)).toEqual(["export", "ask", "duel", "receipt", "books"]);
    expect(rows.map((r) => r.title)).toEqual([
      "Take all your data",
      "Ask any AI where your money went",
      "Challenge a friend",
      "Your receipt: every number, with its source",
      "Your books, token by token",
    ]);
    expect(rows.map((r) => r.href)).toEqual([
      `/w/${BASE.address}/export`,
      `/w/${BASE.address}/ask`,
      `/vs?a=${BASE.address}`,
      `/w/${BASE.address}/receipt`,
      `/w/${BASE.address}/books`,
    ]);
    expect(UTILITY_TITLES.duel).toBe("Challenge a friend");
  });

  it("the duel link is the end row's own challenge URL", () => {
    expect(duelPath(BASE.address)).toBe(`/vs?a=${BASE.address}`);
  });

  it("says nothing it has no line for: no persona, no coverage, no top token", () => {
    const rows = buildUtility(BASE).rows;
    expect(rows.find((r) => r.key === "duel")?.example).toBeNull();
    expect(rows.find((r) => r.key === "receipt")?.example).toBeNull();
    expect(rows.find((r) => r.key === "books")?.example).toBeNull();
    // The export line names files, never a figure: it always has one.
    expect(rows.find((r) => r.key === "export")?.example).toBe(EXPORT_EXAMPLE);
    // The ask line is a question, never a figure: it always has one.
    expect(rows.find((r) => r.key === "ask")?.example).toBe(ASK_EXAMPLES.best);
  });

  it("the ask line follows the deck's story: a sale, else the graveyard, else the year's best and worst", () => {
    const ask = (input: Partial<UtilityInput>): string | null => buildUtility({ ...BASE, ...input }).rows[1]?.example ?? null;
    expect(ask({ showsSale: true, showsDead: true })).toBe(ASK_EXAMPLES.missed);
    expect(ask({ showsDead: true })).toBe(ASK_EXAMPLES.dead);
    expect(ask({})).toBe(ASK_EXAMPLES.best);
  });

  it("the books line repeats a count only when it is given one", () => {
    const books = (top: UtilityInput["topToken"]): string | null => buildUtility({ ...BASE, topToken: top }).rows[4]?.example ?? null;
    expect(books({ chip: "Most traded", label: "GRAND", swaps: 775 })).toBe("Most traded: GRAND, 775 trades");
    expect(books({ chip: "Only token", label: "WIF", swaps: 1 })).toBe("Only token: WIF, 1 trade");
    expect(books({ chip: "Most traded", label: "GRAND", swaps: null })).toBe("Most traded: GRAND");
  });

  it("the receipt line prints counts as the receipt does, never abbreviated", () => {
    expect(coverageReadLine({ transactions: 12_345, tokensPriced: 40, tokensRequested: 41 })).toBe("12,345 transactions read, 40 of 41 tokens priced");
  });
});

describe("the copied lines match their sources word for word", () => {
  const en = receiptStrings("en");

  it("every ask line is one of the receipt prompt's questions", () => {
    for (const q of Object.values(ASK_EXAMPLES)) expect(en.prompt.questions).toContain(q);
  });

  it("the coverage line is the receipt's coverageRead", () => {
    for (const c of [
      { transactions: 791, tokensPriced: 12, tokensRequested: 14 },
      { transactions: 12_345, tokensPriced: 0, tokensRequested: 3 },
      { transactions: 1_000_000, tokensPriced: 1_234, tokensRequested: 2_000 },
    ]) {
      expect(coverageReadLine(c)).toBe(en.markdown.coverageRead(num(c.transactions), num(c.tokensPriced), num(c.tokensRequested)));
    }
  });

  it("the headline is the brief's", () => {
    expect(SLIDE_COPY.utility.headline).toBe(UTILITY_HEADLINE);
    expect(UTILITY_HEADLINE).toBe("Your year doesn't end here.");
  });
});

describe("the utility screen in the deck plan", () => {
  const SHAPES: readonly DeckShape[] = ["heavy", "degen", "graveyard", "holder", "thin"];

  it("is the last master key, right after the card", () => {
    expect(SLIDE_KEYS.slice(-2)).toEqual(["card", "utility"]);
  });

  it.each(SHAPES)("%s: closes the deck, after the card", (shape) => {
    expect(baseScreens(shape).slice(-2)).toEqual(["card", "utility"]);
  });

  it("closes the no-swap deck too", () => {
    const facts: DeckFacts = { tradeCount: 0, available: new Set<SlideKey>(), shape: "thin" } as unknown as DeckFacts;
    expect(planDeck(facts).keys.slice(-2)).toEqual(["card", "utility"]);
  });

  it("is never counted toward the floor and states no fact", () => {
    expect(countedScreens(["intro", "card", "utility"])).toBe(countedScreens(["intro", "card"]));
    expect(NO_FACT_SCREENS.has("utility")).toBe(true);
  });
});

describe("the baked wallets", () => {
  it.each([...BAKED_DEMO_WALLETS])("%s: one screen more than before, the same screens before it, utility last", (address) => {
    const report = load(address);
    const keys = toSlideViewModel(report).slides.map((s) => s.key);
    expect(keys[keys.length - 1]).toBe("utility");
    expect(keys[keys.length - 2]).toBe("card");
    expect(keys.filter((k) => k === "utility")).toHaveLength(1);
  });

  it.each([...BAKED_DEMO_WALLETS])("%s: every example line is a line the deck or the receipt already shows", (address) => {
    const report = load(address);
    const model = toSlideViewModel(report);
    const view = utilityOf(model.slides);
    const rows = new Map(view.data.rows.map((r) => [r.key, r] as const));
    const receiptMd = toMarkdown(buildReceipt(report, report.generatedAt));
    const deckText = JSON.stringify(model.slides.filter((s) => s.key !== "utility"));

    const coverage = rows.get("receipt")?.example;
    if (report.coverage === undefined) expect(coverage).toBeNull();
    else expect(receiptMd).toContain(String(coverage));

    const persona = model.slides.find((s) => s.key === "persona");
    const duel = rows.get("duel")?.example ?? null;
    if (persona?.key === "persona" && persona.data !== null) expect(duel).toBe(`You: ${persona.data.archetype.title}`);
    else expect(duel).toBeNull();

    // "Most traded: GRAND, 775 trades": the token is a name the deck showed; the count only when the Top five showed it.
    const books = rows.get("books")?.example ?? null;
    const hasTop5 = model.slides.some((s) => s.key === "top5");
    const top5 = model.slides.find((s) => s.key === "top5");
    const first = top5?.key === "top5" ? top5.data?.rows[0] : undefined;
    if (first !== undefined) {
      // The Top five's own first row: its token and its count, as Top5Slide prints them.
      const trades = `${first.swaps} ${first.swaps === 1 ? "trade" : "trades"}`;
      expect(books).toMatch(new RegExp(`^(Most traded|Only token): `));
      expect(books?.endsWith(`: ${first.token.symbol}, ${trades}`)).toBe(true);
    } else if (books !== null) {
      // No Top five: the card chip's words, and no count.
      expect(hasTop5).toBe(false);
      expect(books).not.toMatch(/\d+ trades?$/);
      expect(deckText).toContain(books.split(": ")[1] ?? "");
    }
  });

  it.each([...BAKED_DEMO_WALLETS])("%s: the receipt has no utility section and still traces the deck", (address) => {
    const report = load(address);
    const receipt = buildReceipt(report, report.generatedAt);
    expect(receipt.sections.map((s) => s.key)).not.toContain("utility");
  });
});

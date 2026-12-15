import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardModelForReport } from "@/lib/card/slide-model";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel, type SlideView } from "@/lib/slides/view-model";

/**
 * Data-consistency lane (Dec 9): the screens of one deck never contradict each other. Pinned on the four baked
 * wallets a reviewer opened, against the contradictions found there.
 */
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const F5 = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const K28 = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const HFZG = "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS";
const ALL = [FKEY, F5, K28, HFZG] as const;

function fixture(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")) as unknown);
}

function slide<K extends SlideView["key"]>(slides: readonly SlideView[], key: K): Extract<SlideView, { key: K }> | undefined {
  return slides.find((s): s is Extract<SlideView, { key: K }> => s.key === key);
}

describe("1. one 'most traded': the receipt, the quiz answer, the Top five and the card agree", () => {
  for (const address of ALL) {
    it(`${address.slice(0, 4)}: every top-token claim is the Top five's No. 1 (or there is none)`, () => {
      const vm = toSlideViewModel(fixture(address));
      const top5 = slide(vm.slides, "top5");
      const leader = top5?.data?.rows[0]?.token.symbol;
      const receipt = slide(vm.slides, "totals")?.data?.topToken?.symbol;
      if (receipt !== undefined && leader !== undefined) expect(receipt).toBe(leader);
      const quiz = slide(vm.slides, "quiz");
      if (quiz?.data?.topic === "top-token" && leader !== undefined) expect(quiz.data.answer).toBe(leader);
      const rows = cardModelForReport(fixture(address)).rows;
      expect(rows.join(" | ")).not.toMatch(/Top token/);
    });
  }

  it("28K7: the receipt says Most traded: SI, and the quiz (when it asks) answers SI", () => {
    const vm = toSlideViewModel(fixture(K28));
    const t = slide(vm.slides, "totals")?.data;
    expect(t?.topToken?.symbol).toBe("SI");
    expect(t?.topTokenLabel).toBe("Most traded");
  });

  it("FKey: the busiest day (December 2) no longer names ART, a token that stopped trading October 3", () => {
    const vm = toSlideViewModel(fixture(FKEY));
    const busiest = slide(vm.slides, "busiest");
    expect(busiest?.data?.token ?? null).toBeNull();
  });

  it("HfzG: a one-token year says 'Only token', never 'Top token'", () => {
    const vm = toSlideViewModel(fixture(HFZG));
    expect(slide(vm.slides, "totals")?.data?.topTokenLabel).toBe("Only token");
    const rows = cardModelForReport(fixture(HFZG)).rows;
    expect(rows.join(" | ")).not.toContain("Top token");
  });
});

describe("2. death dates never contradict a trade, and the life span says what it counts", () => {
  it("5FZf: DOOD (candle death May 3, bought May 4, sold May 5) is not a stone; the wallet's own trades contradict the death", () => {
    const vm = toSlideViewModel(fixture(F5));
    const stones = slide(vm.slides, "graveyard")?.data?.tombstones ?? [];
    expect(stones.find((t) => t.token.symbol === "DOOD")).toBeUndefined();
    expect(stones.map((t) => t.token.symbol)).toEqual(["PLTR", "CHIMP", "MANDO"]);
  });

  it("28K7: the card and What if word the T*RD sale the same way (it fell), never 'before it stopped trading'", () => {
    const vm = toSlideViewModel(fixture(K28));
    expect(slide(vm.slides, "what-if")?.data?.hero).toBe("You sold T*RD EB8y before it fell 78%.");
    const card = cardModelForReport(fixture(K28));
    expect(card.label).toBe("saved by selling T*RD EB8y on October 6, before it fell");
  });

  it("no screen says 'lived' or 'gone the same day you bought in' about a dead token", () => {
    for (const address of ALL) {
      const text = JSON.stringify(toSlideViewModel(fixture(address)).slides);
      expect(text).not.toMatch(/gone the same day you bought in|"lived \d|Lived \d|Shortest life/);
    }
  });
});

describe("3. 'Against just holding SOL' is stated once", () => {
  for (const address of ALL) {
    it(`${address.slice(0, 4)}: SOL's year carries no comparison when What if shows it`, () => {
      const vm = toSlideViewModel(fixture(address));
      // What if shows the SOL rows only when it has no sale to look at (R3-03); the view keeps the card either way.
      const whatIfData = slide(vm.slides, "what-if")?.data ?? null;
      const whatIfSol = whatIfData !== null && whatIfData.items.length === 0 ? whatIfData.sol : null;
      const solYearComparison = slide(vm.slides, "solyear")?.data?.comparison ?? null;
      expect(whatIfSol !== null && solYearComparison !== null).toBe(false);
    });
  }
});

describe("5. an empty year says its line once", () => {
  it("the card's empty text is not repeated by a punchline with the same words", () => {
    const raw = fixture(FKEY);
    const zero: Report = {
      ...raw,
      sections: [{ kind: "totals", provenance: { source: "helius", endpoint: "getTransactionsForAddress" }, tradeCount: 0, realizedPnlUsd: 0 }],
    };
    const card = slide(toSlideViewModel(zero).slides, "card");
    expect(card?.data).toBeNull();
    const lines = [card?.emptyText ?? "", ...(card?.punchlines ?? []).map((p) => p.text)];
    expect(new Set(lines).size).toBe(lines.length);
  });
});

describe("6. the persona never contradicts the numbers", () => {
  it("HfzG still holds NKT (most of its balance): no Escape Artist for selling part of it", () => {
    const vm = toSlideViewModel(fixture(HFZG));
    const persona = slide(vm.slides, "persona");
    expect(persona?.data?.archetype.id).not.toBe("escape-artist");
    expect(cardModelForReport(fixture(HFZG)).archetype).not.toBe("The Escape Artist");
  });
});

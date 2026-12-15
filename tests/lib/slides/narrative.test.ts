import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCardModel, shareDescription } from "@/lib/card/model";
import { buildSharePayload } from "@/lib/card/share-payload";
import { cardModelForReport } from "@/lib/card/slide-model";
import { reportSchema, type Report } from "@/lib/report/types";
import { INTRO_TEASERS, NO_SWAP_COPY } from "@/lib/slides/copy";
import { toSlideViewModel, type SlideView, type SlideViewModel } from "@/lib/slides/view-model";

/**
 * Narrative lane (Dec 9, reviewer reports R1 and R3): every wallet type gets a story whose opener, persona and card
 * point at something a screen of the same deck showed, with swap-only counts labelled as such and an honest short deck
 * for wallets that made no swap.
 */
const F5 = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const K28 = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const HFZG = "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS";
const ALL = [F5, FKEY, K28, HFZG] as const;

function fixture(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")) as unknown);
}

function slide<K extends SlideView["key"]>(vm: SlideViewModel, key: K): Extract<SlideView, { key: K }> | undefined {
  return vm.slides.find((s): s is Extract<SlideView, { key: K }> => s.key === key);
}

function patchExtras(report: Report, patch: (e: NonNullable<Report["extras"]>) => void): Report {
  const copy = structuredClone(report);
  if (copy.extras === undefined) throw new Error("fixture has no extras");
  patch(copy.extras);
  return copy;
}

/** Everything the screens before `key` say, as one string (their data and heroes). */
function textBefore(vm: SlideViewModel, key: SlideView["key"]): string {
  const at = vm.slides.findIndex((s) => s.key === key);
  return JSON.stringify(vm.slides.slice(0, at === -1 ? vm.slides.length : at).map((s) => ({ data: s.data, hero: s.hero })));
}

/** A farmer-like year (R3): What if leads with a small missed sale, a big dodged one sits unshown behind it. */
function farmerLike(): Report {
  return patchExtras(fixture(K28), (e) => {
    e.win = { ...e.win!, token: { symbol: "MOBY", mint: "MOBYmint" }, multiple: 1.02, profitUsd: 0.53 };
    e.counterfactuals = [
      { kind: "missed", token: { symbol: "SLX", mint: "SLXmint" }, soldAt: "2026-05-25", peakAt: "2026-06-01", daysBetween: 7, multiple: 1.6, missedUsd: 259, priced: true },
      { kind: "dodged", token: { symbol: "SKR", mint: "SKRmint" }, soldAt: "2026-01-22", dropPct: 70, savedUsd: 121, priced: true },
    ];
  });
}

describe("the opener names only a token the deck pays off, and never a crumb", () => {
  it("R3 KMNO: a 1x best trade worth $0.20 never 'carries the year'; the shape's line opens instead", () => {
    const report = patchExtras(fixture(K28), (e) => {
      e.win = { ...e.win!, token: { symbol: "KMNO", mint: "KMNOmint" }, multiple: 1.01, profitUsd: 0.2 };
      e.counterfactuals = [];
    });
    const vm = toSlideViewModel(report);
    const intro = slide(vm, "intro");
    expect(intro?.hero?.text).toBe("2026");
    expect(intro?.data?.teaser).toBe(INTRO_TEASERS[vm.shape]);
    expect(JSON.stringify(intro)).not.toMatch(/KMNO|carried your year/);
  });

  it("28K7: a 3.6x, $313 best trade opens, and Best and toughest shows that trade", () => {
    const vm = toSlideViewModel(fixture(K28));
    const intro = slide(vm, "intro");
    expect(intro?.hero).toMatchObject({ text: "T*RD EB8y", tag: "your best trade" });
    expect(intro?.data?.teaser).toBe("That trade went right. We'll get to how well it paid.");
    expect(slide(vm, "trades")?.data?.win?.token.symbol).toBe("T*RD EB8y");
  });

  it("5FZf: the missed sale opens (a cut report says 'in this stretch', R4b), without punctuation glued to the token slab", () => {
    const intro = slide(toSlideViewModel(fixture(F5)), "intro");
    // Wave 2: the regret quiz is the next tap, so the line invites the guess.
    expect(intro?.data?.hook).toEqual({ before: "That one ran after you sold it.", after: "", cta: "First, guess what it cost." });
  });

  it("HfzG: nothing to open on, so the year opens with the holder line and the tag does not repeat the address", () => {
    const vm = toSlideViewModel(fixture(HFZG));
    const intro = slide(vm, "intro");
    expect(vm.shape).toBe("holder");
    expect(intro?.hero).toMatchObject({ text: "2026", tag: "on Solana" });
    expect(intro?.data?.teaser).toBe("You bought and mostly held on. Here is how that went.");
  });

  it("every baked opener token appears again on a later screen", () => {
    for (const address of ALL) {
      const vm = toSlideViewModel(fixture(address));
      const token = slide(vm, "intro")?.data?.token?.symbol;
      if (token === undefined) continue;
      const later = JSON.stringify(vm.slides.slice(1).map((s) => s.data));
      expect(later, address).toContain(token);
    }
  });
});

describe("the persona and the card point at a fact a screen showed", () => {
  it("R3 farmer: no Escape Artist from a sale What if never shows; the card does not lead with it either", () => {
    const report = farmerLike();
    const vm = toSlideViewModel(report);
    expect(slide(vm, "what-if")?.data?.kind).toBe("missed");
    expect(slide(vm, "persona")?.data?.archetype.id).not.toBe("escape-artist");
    expect(JSON.stringify(slide(vm, "persona"))).not.toContain("SKR");
    const payload = buildSharePayload(report, 0);
    expect(payload.moments?.dodged).toBeUndefined();
    const card = buildCardModel(payload);
    expect(card.rows.join(" | ")).not.toContain("SKR");
    expect(payload.archetype?.id).toBe(slide(vm, "persona")?.data?.archetype.id);
  });

  it("the What if lead decides: when it shows the dodged sale, the Escape Artist and the card may name it", () => {
    const report = patchExtras(farmerLike(), (e) => {
      e.counterfactuals = e.counterfactuals.filter((c) => c.kind === "dodged");
    });
    const vm = toSlideViewModel(report);
    expect(slide(vm, "persona")?.data?.archetype.id).toBe("escape-artist");
    expect(cardModelForReport(report).label).toContain("SKR");
  });

  it("HfzG: the Quiet One names the one token, and the card leads with what is still held (both on earlier screens)", () => {
    const report = fixture(HFZG);
    const vm = toSlideViewModel(report);
    expect(slide(vm, "persona")?.data?.why).toBe("Why: all 11 of your trades were NKT.");
    const rows = cardModelForReport(report).rows;
    expect(rows).toEqual(["11 trades", "Only token: NKT", "$115 of NKT still in your wallet"]);
    expect(rows.join(" ")).not.toMatch(/saved by selling/);
    expect(slide(vm, "held")?.data?.rows[0]).toMatchObject({ token: { symbol: "NKT" }, value: "$115" });
  });

  it("every baked persona token and every card lead token was on an earlier screen", () => {
    for (const address of ALL) {
      const report = fixture(address);
      const vm = toSlideViewModel(report);
      const why = slide(vm, "persona")?.data?.why ?? "";
      const before = textBefore(vm, "persona");
      for (const sym of why.match(/\b[A-Z*Ü][A-Z0-9*Ü]{1,11}\b/g) ?? []) expect(before, `${address} persona ${sym}`).toContain(sym);
      const lead = cardModelForReport(report);
      const cardBefore = textBefore(vm, "card");
      for (const sym of lead.label.match(/\b[A-Z*Ü][A-Z0-9*Ü]{1,11}\b/g) ?? []) {
        if (sym === "SOL") continue;
        expect(cardBefore, `${address} card ${sym}`).toContain(sym);
      }
    }
  });
});

describe("swap-only counts say they are swaps", () => {
  it("the rhythm screen says 'traded', not 'showed up'", () => {
    const vm = toSlideViewModel(fixture(K28));
    const rhythm = slide(vm, "rhythm");
    expect(rhythm?.setup).toBe("Here is when you traded.");
    expect(rhythm?.hero?.tag).toBe("days you traded");
    expect(rhythm?.data?.sentence).toMatch(/^Your busiest was /);
    expect(rhythm?.provenance.summary).toContain("Transfers, staking and other activity are not counted here.");
    expect(slide(vm, "day1")?.setup).toBe("Your first trade came on...");
  });
});

describe("R1 copy items, on the baked decks", () => {
  it("a list of three says 'Top three', not 'Top five'", () => {
    const three = patchExtras(fixture(K28), (e) => {
      e.topTokens = (e.topTokens ?? []).slice(0, 4);
    });
    const top5 = slide(toSlideViewModel(three), "top5");
    expect(top5?.data?.rows).toHaveLength(3);
    expect(top5?.data?.basis).toBe("Top three");
    expect(slide(toSlideViewModel(fixture(K28)), "top5")?.data?.basis).toBe("Top five");
  });

  it("5FZf: the cut says why, the graveyard says what its 25 is, the Top five names its window", () => {
    const vm = toSlideViewModel(fixture(F5));
    expect(vm.banners.truncatedLine).toBe("Covers January 1 to November 13: we stop reading a wallet at 5,000 transactions.");
    expect(slide(vm, "graveyard")?.hero).toMatchObject({ text: "3 of 25", tag: "stopped trading, of your 25 most traded" });
    expect(slide(vm, "top5")?.data?.basis).toBe("Top five to Nov 13");
    expect(slide(vm, "top5")?.setup).toBe("The tokens you traded most often.");
  });

  it("5FZf: the trades and What if drawers say how many amounts had no purchase price (coverage.noBasis)", () => {
    const vm = toSlideViewModel(fixture(F5));
    const note = "282 times we could not see what you paid: the tokens arrived without a swap, or we had no price for them. Those amounts are left out of profit.";
    expect(slide(vm, "trades")?.provenance.notes).toContain(note);
    expect(slide(vm, "what-if")?.provenance.notes).toContain(note);
  });

  it("the split sale reads as a sentence with the token, and the link preview says the multiple once", () => {
    const report = fixture(F5);
    // R2-03: MIHAO is also the best trade the trades screen showed (14x), so What if acknowledges it.
    expect(slide(toSlideViewModel(report), "what-if")?.data?.hero).toBe("Even your best trade kept running after one sale: you sold $864 of MIHAO on November 10, 5 days before it rose another 12x.");
    const model = cardModelForReport(report);
    expect(shareDescription(model).match(/12x/g)).toHaveLength(1);
    expect(model.period).toBe("Jan 1 to Nov 13");
  });

  it("R2-03: 'toughest' belongs to the trades screen only; the cover's missed-sale label never says it", () => {
    for (const address of ALL) {
      const intro = slide(toSlideViewModel(fixture(address)), "intro");
      expect(`${intro?.hero?.tag ?? ""} ${intro?.data?.teaser ?? ""}`, address).not.toMatch(/toughest|stings/i);
    }
    const intro = slide(toSlideViewModel(fixture(F5)), "intro");
    expect(intro?.hero?.tag).toBe("the one you let go too early");
  });

  it("R2-03: a missed sale of a token that is not the shown best trade keeps the plain sentence", () => {
    const report = fixture(F5);
    const other: Report = { ...report, extras: { ...report.extras!, win: undefined } };
    expect(slide(toSlideViewModel(other), "what-if")?.data?.hero).toBe("You sold $864 of MIHAO on November 10, 5 days before it went 12x.");
  });

  it("SOL's year never starts before January 1 on any baked deck", () => {
    for (const address of ALL) {
      const sol = slide(toSlideViewModel(fixture(address)), "solyear")?.data;
      if (sol === undefined || sol === null) continue;
      expect(sol.from, address).not.toMatch(/2025/);
      for (const [d] of sol.points) expect(d >= "2026-01-01", `${address} ${d}`).toBe(true);
    }
  });

  it("28K7: Dead on arrival does not repeat the graveyard's count one screen later", () => {
    const vm = toSlideViewModel(fixture(K28));
    expect(slide(vm, "graveyard")?.hero?.text).toBe("5 of 12");
    // R2-07: DOA's tokens are the graveyard's stones, so the screen folds into the graveyard and its fact is not said again.
    expect(slide(vm, "doa")).toBeUndefined();
  });

  it("the held-SOL row is plain words", () => {
    expect(slide(toSlideViewModel(fixture(FKEY)), "what-if")?.data?.sol?.holdLabel).toBe("If you had kept the SOL instead");
  });
});

describe("a wallet with no swaps gets a short, true deck (R3: staker, dormant)", () => {
  function noSwap(transactions: number, untouched: number): Report {
    const base = fixture(FKEY);
    return {
      ...base,
      sections: [{ kind: "totals", provenance: { source: "helius", endpoint: "getTransactionsForAddress" }, tradeCount: 0, realizedPnlUsd: 0 }],
      coverage: { ...base.coverage!, transactions, droppedUntouched: untouched, droppedDust: 0, truncated: false },
      extras: {
        ...base.extras!,
        totals: { tokenCount: 0, volumeUsd: 0, activeDays: 0 },
        win: undefined,
        loss: undefined,
        counterfactuals: [],
        graveyardDetails: [],
        busiest: undefined,
        firstSwap: undefined,
        lastSwap: undefined,
        rhythm: undefined,
        topTokens: undefined,
        holdings: undefined,
        fees: { usd: 0.01, sol: 0.0001, failedCount: 0, tipsUsd: 0 },
      },
    };
  }

  it("staker-like (36 transactions, no swap): what we read, SOL's year, and an honest no-card line", () => {
    const vm = toSlideViewModel(noSwap(36, 0));
    expect(vm.slides.map((s) => s.key)).toEqual(["intro", "totals", "solyear", "card", "utility"]);
    expect(slide(vm, "intro")?.data?.teaser).toBe(NO_SWAP_COPY.introActive.replace("{period}", "2026 so far"));
    const totals = slide(vm, "totals");
    expect(totals?.hero).toMatchObject({ text: "36", unit: "transactions", tag: "transactions, none of them a swap" });
    expect(totals?.data?.noSwapReceipt).toEqual({
      rows: [
        { label: "Transactions", value: "36" },
        { label: "Fees", value: "$0.01" },
      ], // R3 minor: a zero "Failed, fee paid" row is left out
      total: { label: "Swaps", value: "0" },
    });
    expect(totals?.provenance.notes?.[0]).toContain("Staking, lending, NFTs and transfers are in that count");
    expect(slide(vm, "solyear")?.data?.comparison).toBeNull();
    const card = slide(vm, "card");
    expect(card?.data).toBeNull();
    expect(card?.emptyText).toContain("this wallet made none in 2026 so far");
    expect(JSON.stringify(vm.slides)).not.toMatch(/clean slate|No trades found/);
  });

  // R4a: the zero-swap deck never said what the wallet did. The free tokens it received are the one kind we count apart.
  it("a no-swap wallet that received free tokens says so on the receipt and in its sentence", () => {
    const base = noSwap(36, 0);
    const withDrops = { ...base, extras: { ...base.extras!, airdrops: { count: 12, valueUsd: 4 } } } as Report;
    const totals = slide(toSlideViewModel(withDrops), "totals");
    expect(totals?.data?.noSwapReceipt?.rows).toContainEqual({ label: "Free tokens in", value: "12" });
    expect(totals?.data?.hero).toBe("36 transactions, and not one swap. 12 of them brought in free tokens.");
  });

  it("dormant (only transactions that never touched it): says nothing moved, no invented activity", () => {
    const vm = toSlideViewModel(noSwap(3, 3));
    expect(slide(vm, "intro")?.data?.teaser).toBe("Nothing moved on this wallet in 2026 so far. Here is what we can see.");
    const totals = slide(vm, "totals");
    expect(totals?.data).toBeNull();
    expect(totals?.emptyText).toBe("No transactions on this wallet in 2026 so far: no swaps, no transfers, nothing that moved it.");
  });
});

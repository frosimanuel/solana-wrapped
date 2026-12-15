// One report, one story across every surface (judge simulation v2, Dec 15): /w/<mihao>/books listed DOOD as dead with a
// death date before its first trade, and /vs said mihao had 4 dead tokens plus a vs-SOL figure while the deck and the
// receipt said 3 of 25 and showed no SOL comparison. Every surface now reads the reconciled report
// (lib/report/consistency.ts); this test pins that they agree on all four baked wallets.
import { describe, expect, it } from "vitest";
import { buildLedger } from "@/lib/ledger/build";
import { bookGroups } from "@/lib/ledger/books";
import { buildReceipt } from "@/lib/receipt/build";
import { reconcileReport } from "@/lib/report/consistency";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { compareReports } from "@/lib/versus/compare";
import { loadReport, MIHAO, WALLETS } from "../receipt/fixtures";

const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const DOOD_SYMBOL = "dood";
/** The deck draws at most this many tombstones (lib/slides/view-model.ts MAX_TOMBSTONES). */
const MAX_TOMBSTONES = 5;

function sorted(values: Iterable<string>): string[] {
  return [...values].sort();
}

interface Surfaces {
  readonly deckCount: number | undefined;
  readonly deckStones: readonly string[];
  readonly receiptDead: readonly string[];
  /** Dead mints the receipt has a lifespan row for: all but a token that died the day it was first traded (0 days). */
  readonly expectedReceiptRows: readonly string[];
  readonly deckHero: string | null;
  readonly receiptHero: string | null;
  readonly receiptHasVsSol: boolean;
  readonly booksDead: readonly string[];
  readonly booksGraveyardRows: readonly string[];
  readonly vsDeadCount: number | null | undefined;
  readonly vsHasVsSol: boolean;
}

function surfaces(address: string, opponent: string): Surfaces {
  const report = loadReport(address);
  const deck = toSlideViewModel(report);
  const graveSlide = deck.slides.find((s) => s.key === "graveyard");
  const stones = graveSlide?.key === "graveyard" ? (graveSlide.data?.tombstones ?? []) : [];
  const receipt = buildReceipt(report, report.generatedAt);
  const ledger = buildLedger(report);
  const graveGroup = bookGroups(ledger).find((g) => g.id === "graveyard");
  const versus = compareReports(report, loadReport(opponent));
  const zeroDay = new Set((reconcileReport(report).extras?.graveyardDetails ?? []).filter((g) => Math.round(g.livedDays) === 0).map((g) => g.mint));
  const booksDead = sorted(ledger.positions.filter((p) => p.status === "dead").map((p) => p.mint));
  const receiptSection = receipt.sections.find((sec) => sec.key === "graveyard");
  const deadCount = deck.metrics["graveyard.deadCount"];
  return {
    deckCount: typeof deadCount === "number" ? deadCount : undefined,
    deckStones: sorted(stones.flatMap((t) => (t.token.mint === undefined ? [] : [t.token.mint]))),
    receiptDead: sorted(receipt.amounts.filter((a) => a.section === "graveyard" && a.mint !== undefined).map((a) => a.mint as string)),
    receiptHasVsSol: receipt.amounts.some((a) => a.path === "extras.solStory.holdSolResultUsd"),
    expectedReceiptRows: booksDead.filter((m) => !zeroDay.has(m)),
    deckHero: graveSlide?.hero?.text ?? null,
    receiptHero: receiptSection?.hero?.text ?? null,
    booksDead,
    booksGraveyardRows: sorted((graveGroup?.rows ?? []).map((r) => r.mint)),
    vsDeadCount: versus.rounds.find((r) => r.id === "graveyard")?.a.value,
    vsHasVsSol: versus.rounds.some((r) => r.id === "vs-sol"),
  };
}

describe("graveyard and vs-SOL agree across deck, receipt, books and /vs", () => {
  it.each(WALLETS.map((w) => [w]))("%s", (address) => {
    // Played against itself, every round both sides can answer is played, so a missing vs-SOL round means this wallet has none.
    const s = surfaces(address, address);
    expect(s.booksDead).toHaveLength(s.deckCount ?? 0);
    expect(s.booksGraveyardRows).toEqual(s.booksDead);
    expect(s.vsDeadCount ?? 0).toBe(s.deckCount ?? 0);
    // The receipt prints the deck's graveyard screen and one lifespan row per dead token that lived at least a day.
    expect(s.receiptHero).toBe(s.deckHero);
    expect(s.receiptDead).toEqual(s.expectedReceiptRows);
    // The deck draws the most-traded dead tokens up to its cap; every stone is in the books graveyard, and below the cap all are.
    for (const mint of s.deckStones) expect(s.booksDead).toContain(mint);
    if (s.booksDead.length <= MAX_TOMBSTONES) expect(s.deckStones).toEqual(s.booksDead);
    expect(s.vsHasVsSol).toBe(s.receiptHasVsSol);
    expect(s.vsHasVsSol).toBe(deckHasVsSol(address));
  });

  it("mihao: 3 dead everywhere, DOOD out of the books graveyard, no vs-SOL round", () => {
    const s = surfaces(MIHAO, FKEY);
    expect(s.deckCount).toBe(3);
    expect(s.booksDead).toHaveLength(3);
    expect(s.vsDeadCount).toBe(3);
    expect(s.receiptHasVsSol).toBe(false);
    expect(s.vsHasVsSol).toBe(false);
    const dood = buildLedger(loadReport(MIHAO)).positions.find((p) => p.symbol.toLowerCase() === DOOD_SYMBOL);
    expect(dood?.status ?? "not listed").not.toBe("dead");
    expect(dood?.deathDate ?? null).toBeNull();
  });
});

function deckHasVsSol(address: string): boolean {
  return toSlideViewModel(loadReport(address)).metrics["pnl.vsSolUsd"] !== undefined;
}

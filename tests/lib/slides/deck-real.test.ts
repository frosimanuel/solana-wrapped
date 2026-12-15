// The real deck for each baked wallet (docs/plans/wave-c.md 2.3, D-053 floor of 10, D-060). Pins the exact key order the
// view model emits from the committed reports, so a beat that stops reaching the deck fails here.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { walletTradeDays } from "@/lib/report/consistency";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema } from "@/lib/report/types";
import { DECK_FLOOR } from "@/lib/slides/deck-shape";
import { toSlideViewModel, type SlideViewModel } from "@/lib/slides/view-model";

function bakedModel(address: string): SlideViewModel {
  const file = path.resolve(process.cwd(), "fixtures/report", `${address}.json`);
  return toSlideViewModel(reportSchema.parse(JSON.parse(readFileSync(file, "utf8"))));
}

const [HEAVY, FKEY, DEGEN, THIN] = ["5FZf", "FKey", "28K7", "HfzG"].map((prefix) => {
  const address = BAKED_DEMO_WALLETS.find((a) => a.startsWith(prefix));
  if (address === undefined) throw new Error(`no baked wallet starts with ${prefix}`);
  return address;
}) as [string, string, string, string];

const [HEAVY_6RQ8, HEAVY_3YNC, HEAVY_HEHU, HEAVY_5ANM] = ["6rq8", "3YNc", "HEHu", "5anm"].map((prefix) => {
  const address = BAKED_DEMO_WALLETS.find((a) => a.startsWith(prefix));
  if (address === undefined) throw new Error(`no baked wallet starts with ${prefix}`);
  return address;
}) as [string, string, string, string];

// R1-07 (D-070): the small print shows only facts no earlier screen showed. The receipt owns the fees and the failed
// count, and on 5FZf the busiest screen owns its day: 5FZf, FKey and 28K7 keep under two new facts, so no ticker.
const KEYS: Readonly<Record<string, readonly string[]>> = {
  heavy: ["intro", "quiz", "what-if", "graveyard", "totals", "busiest", "rhythm", "top5", "solyear", "trades", "persona", "card", "utility"],
  degen: ["intro", "quiz", "what-if", "graveyard", "totals", "day1", "rhythm", "top5", "solyear", "trades", "persona", "card", "utility"],
  // R2-07: 28K7's dead-on-arrival tokens are the graveyard's own stones ("Quiet after your trade"), so DOA folds into the graveyard.
  graveyard: ["intro", "quiz", "what-if", "graveyard", "totals", "day1", "rhythm", "top5", "solyear", "trades", "persona", "card", "utility"],
};

describe("the real deck, from the baked reports", () => {
  it.each([
    ["5FZf (heavy)", HEAVY, "heavy"],
    ["FKey (degen)", FKEY, "degen"],
    ["28K7 (graveyard)", DEGEN, "graveyard"],
  ] as const)("%s: 13 or 14 screens (utility included) in the planned order", (_name, address, shape) => {
    const model = bakedModel(address);
    expect(model.shape).toBe(shape);
    expect(model.slides.map((s) => s.key)).toEqual(KEYS[shape]);
  });

  it("HfzG (holder, 10 counted screens plus utility) reaches the floor without padding", () => {
    const model = bakedModel(THIN);
    expect(model.shape).toBe("holder");
    // R2-07: the rhythm screen names the busiest day, so the small print loses "N trades in one day", falls under two
    // facts and gives its slot to a reserve.
    expect(model.slides.map((s) => s.key)).toEqual(["intro", "quiz", "totals", "day1", "rhythm", "held", "solyear", "solmoments", "persona", "card", "utility"]);
    expect(model.slides.filter((s) => s.key !== "percentile" && s.key !== "utility").length).toBeGreaterThanOrEqual(DECK_FLOOR);
  });

  it.each([HEAVY, DEGEN, FKEY, THIN])("%s: every emitted view has data, no key repeats, no two neighbors share a field", (address) => {
    const model = bakedModel(address);
    const keys = model.slides.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const view of model.slides) expect(view.data, view.key).not.toBeNull();
    expect(model.fields).toHaveLength(model.slides.length);
    for (let i = 1; i < model.fields.length; i += 1) expect(model.fields[i], `${keys[i - 1]} to ${keys[i]}`).not.toBe(model.fields[i - 1]);
  });

  // The baked fixtures carry no extras.nfts (the field is newer than the bakes), so the NFT screen never joins their decks.
  it.each([HEAVY, FKEY, DEGEN, THIN])("%s: no NFT screen in a baked deck", (address) => {
    expect(bakedModel(address).slides.map((s) => s.key)).not.toContain("nfts");
  });

  // The four heavy wallets baked 2026-12-15 (BUSY_WALLET_TX_CAP=15000, whole year, not cut). Newer bakes carry
  // extras.nfts, so their decks show the NFT screen; 6rq8 also keeps two new small-print facts, so it gets the ticker.
  // deck-open arc (#40): intro, quiz, What if, graveyard, then the rest of the year in master order, persona, card.
  it.each([
    [HEAVY_6RQ8, ["intro", "quiz", "what-if", "graveyard", "totals", "busiest", "rhythm", "top5", "nfts", "ticker", "solyear", "trades", "persona", "card", "utility"]],
    [HEAVY_3YNC, ["intro", "quiz", "what-if", "totals", "busiest", "rhythm", "top5", "nfts", "solyear", "trades", "persona", "card", "utility"]],
    [HEAVY_HEHU, ["intro", "quiz", "what-if", "graveyard", "totals", "busiest", "rhythm", "top5", "nfts", "solyear", "trades", "persona", "card", "utility"]],
    [HEAVY_5ANM, ["intro", "quiz", "what-if", "totals", "busiest", "rhythm", "top5", "nfts", "solyear", "trades", "persona", "card", "utility"]],
  ] as const)("%s (heavy, 2026-12-15 bake): screens in the planned order", (address, keys) => {
    const model = bakedModel(address);
    expect(model.shape).toBe("heavy");
    expect(model.slides.map((s) => s.key)).toEqual(keys);
  });

  it.each([HEAVY_6RQ8, HEAVY_3YNC, HEAVY_HEHU, HEAVY_5ANM])("%s: every emitted view has data, no key repeats, no two neighbors share a field", (address) => {
    const model = bakedModel(address);
    const keys = model.slides.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const view of model.slides) expect(view.data, view.key).not.toBeNull();
    expect(model.fields).toHaveLength(model.slides.length);
    for (let i = 1; i < model.fields.length; i += 1) expect(model.fields[i], `${keys[i - 1]} to ${keys[i]}`).not.toBe(model.fields[i - 1]);
  });

  it("narr and when stay out until Phase 5", () => {
    for (const address of BAKED_DEMO_WALLETS) {
      const keys: string[] = bakedModel(address).slides.map((s) => s.key);
      expect(keys).not.toContain("narr");
      expect(keys).not.toContain("when");
    }
  });
});

describe("RHYTHM carries the calendar (N1)", () => {
  it.each([HEAVY, DEGEN, FKEY, THIN])("%s: the lit days are exactly the report's active days, on the right dates", (address) => {
    const file = path.resolve(process.cwd(), "fixtures/report", `${address}.json`);
    const report = reportSchema.parse(JSON.parse(readFileSync(file, "utf8")));
    const rhythm = toSlideViewModel(report).slides.find((s) => s.key === "rhythm");
    expect(rhythm).toBeDefined();
    if (rhythm === undefined || rhythm.key !== "rhythm" || rhythm.data === null) throw new Error("no rhythm data");
    const expected = report.extras?.rhythm?.activeDays ?? [];
    expect(rhythm.data.days.length).toBe(rhythm.data.activeDays);
    expect(rhythm.data.days).toEqual(expected);
    for (const day of rhythm.data.days) {
      expect(day.date >= rhythm.data.windowStart).toBe(true);
      expect(day.date <= rhythm.data.windowEnd).toBe(true);
    }
    expect(rhythm.data.windowStart).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(rhythm.data.windowEnd).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("28K7: DOA folds into the graveyard (R2-07), its fact said once, in the graveyard's Method notes", () => {
    const file = "fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
    const model = toSlideViewModel(reportSchema.parse(JSON.parse(readFileSync(file, "utf8"))));
    expect(model.slides.find((s) => s.key === "doa")).toBeUndefined();
    const graveyard = model.slides.find((s) => s.key === "graveyard");
    // Counted from the first trade (lib/report/consistency.ts): all five stopped trading the day 28K7 first traded them.
    const notes = graveyard?.provenance.notes ?? [];
    expect(notes.filter((n) => n === "All 5 had no $100 day after the day you first traded them.")).toHaveLength(1);
  });
});

// Judge pass, Dec 15: the mihao (5FZf) graveyard listed DOOD as "stopped trading" on May 3 (moved to May 5), yet the
// wallet bought it May 4 and sold ~$3.3K of it May 5. /autopsy (lib/autopsy/derive.ts) excludes a token whose death
// date precedes a trade the wallet made in it ("death-date-before-a-wallet-trade"); the deck applies the same rule.
describe("the graveyard never buries a token the wallet traded after its death date", () => {
  const DOOD = "4pzuXZwn4N2oGzrjnTv57FkD31eSqwnhx4w96uH1pump";

  it("5FZf (mihao): DOOD is not a stone, the other three stay as they were, the count reads 3 of 25", () => {
    const grave = bakedModel(HEAVY).slides.find((s) => s.key === "graveyard");
    const data = grave?.key === "graveyard" ? grave.data : null;
    const stones = data?.tombstones ?? [];
    expect(stones.some((t) => t.token.mint === DOOD)).toBe(false);
    expect(stones.map((t) => [t.token.symbol, t.firstTraded, t.lastActive, t.livedShort])).toEqual([
      ["PLTR", "March 4", "September 10", "Dead after 190 days"],
      ["CHIMP", "May 5", "October 1", "Dead after 149 days"],
      ["MANDO", "November 2", "November 4", "Dead after 2 days"],
    ]);
    expect(data?.hero).toBe("3 of 25");
    expect(grave?.hero).toMatchObject({ text: "3 of 25", countTo: 3 });
  });

  it("6rq8 and HEHu (2026-12-15 bakes): the graveyard reads as baked", () => {
    const stonesOf = (address: string): unknown[] => {
      const grave = bakedModel(address).slides.find((s) => s.key === "graveyard");
      return (grave?.key === "graveyard" ? (grave.data?.tombstones ?? []) : []).map((t) => [t.token.symbol, t.livedShort]);
    };
    expect(stonesOf(HEAVY_6RQ8)).toEqual([
      ["PIGEONS", "Dead after 30 days"],
      ["BAG", "Dead after 55 days"],
    ]);
    expect(stonesOf(HEAVY_HEHU)).toEqual([
      ["PMPR", "Dead after 23 days"],
      ["LOLA", "Dead after 210 days"],
      ["ADHD", "Dead after 192 days"],
      ["CRASHOUT", "Dead after 207 days"],
    ]);
  });

  it.each([HEAVY, FKEY, DEGEN, HEAVY_6RQ8, HEAVY_HEHU])("%s: every stone died on or after the last day the report proves the wallet traded it", (address) => {
    const report = reportSchema.parse(JSON.parse(readFileSync(path.resolve(process.cwd(), "fixtures/report", `${address}.json`), "utf8")));
    const raw = report.sections.find((s) => s.kind === "graveyard");
    const candleDeath = new Map((raw?.kind === "graveyard" ? raw.tokens : []).map((t) => [t.mint, t.deathDate.slice(0, 10)]));
    const grave = bakedModel(address).slides.find((s) => s.key === "graveyard");
    for (const stone of grave?.key === "graveyard" ? (grave.data?.tombstones ?? []) : []) {
      const death = candleDeath.get(stone.token.mint ?? "");
      expect(death).toBeDefined();
      expect(walletTradeDays(report.extras!, stone.token.mint!).filter((d) => d > death!)).toEqual([]);
    }
  });
});

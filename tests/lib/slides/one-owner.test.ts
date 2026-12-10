import { splitLabel } from "@/lib/content/token-label";
import { INTRO_TEASERS } from "@/lib/slides/copy";
import { describe, expect, it } from "vitest";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { reportSchema, type Report } from "@/lib/report/types";
import { extrasRich } from "@/tests/fixtures/extras-rich";
import { toSlideViewModel, type SlideView } from "@/lib/slides/view-model";

// D-058: one owner per fact. The Intro shows no number that another screen owns (multiple, days early, trade count,
// token count, dead count, PnL). What if owns the multiple.
const mihao: Report = reportSchema.parse(mihaoJson);
const fkey: Report = reportSchema.parse(fkeyJson);
const wallet28: Report = reportSchema.parse(wallet28Json);

const WALLETS: ReadonlyArray<readonly [string, Report]> = [
  ["5FZf (missed sale)", mihao],
  ["FKey", fkey],
  ["28K7", wallet28],
  ["extras-rich heavy", { ...mihao, extras: extrasRich.heavy } as Report],
  ["extras-rich degen", { ...mihao, extras: extrasRich.degen } as Report],
  ["extras-rich thin", { ...mihao, extras: extrasRich.thin } as Report],
];

function find(views: readonly SlideView[], key: SlideView["key"]): SlideView | undefined {
  return views.find((v) => v.key === key);
}

function digitRuns(text: string): string[] {
  return text.match(/\d[\d,.]*\d|\d/g) ?? [];
}

function ownedNumbers(views: readonly SlideView[]): Set<string> {
  const owned = new Set<string>();
  for (const key of ["what-if", "totals", "graveyard"] as const) {
    const view = find(views, key);
    if (view === undefined) continue;
    const texts = [view.hero?.text ?? "", ...view.punchlines.map((p) => p.text)];
    if (view.key === "what-if" && view.data !== null) {
      texts.push(view.data.hero);
      for (const item of view.data.items) texts.push(item.rise ?? "", item.daysBefore ?? "", item.drop ?? "");
    }
    for (const text of texts) for (const run of digitRuns(text)) owned.add(run);
  }
  owned.delete("2026");
  return owned;
}

describe("D-058: the Intro hero and hook carry no number another screen owns", () => {
  for (const [name, report] of WALLETS) {
    it(`${name}: hero, teaser and hook share no digit run with What if, Totals or Graveyard`, () => {
      const vm = toSlideViewModel(report);
      const intro = find(vm.slides, "intro");
      if (intro === undefined || intro.key !== "intro") throw new Error("no intro");
      // A mint suffix ("T*RD EB8y", R4-07) is part of a name, not a number another screen owns.
      const shown = [splitLabel(intro.hero?.text ?? "").ticker, intro.hero?.tag ?? "", intro.data?.teaser ?? "", intro.data?.hook?.before ?? "", intro.data?.hook?.after ?? ""].join(" ");
      const owned = ownedNumbers(vm.slides);
      const clash = digitRuns(shown).filter((run) => run !== "2026" && owned.has(run));
      expect(clash).toEqual([]);
      expect(shown).not.toMatch(/\d+(\.\d+)?x\b/);
    });
    it(`${name}: a ticker hero is uppercase; a year hero's tag does not repeat the period and address the setup line shows`, () => {
      const vm = toSlideViewModel(report);
      const intro = find(vm.slides, "intro");
      if (intro === undefined || intro.key !== "intro" || intro.hero === null) return;
      const isYear = /^\d{4}$/.test(intro.hero.text);
      if (isYear) {
        expect(intro.hero.tag).toBe("on Solana");
        expect(intro.hero.tag).not.toContain(intro.data?.shortAddress ?? "@@");
      } else {
        // The ticker is uppercase; a mint suffix keeps its own case (R4-07: "EB8y" is not "EB8Y").
        const { ticker } = splitLabel(intro.hero.text);
        expect(ticker).toBe(ticker.toUpperCase());
      }
    });
    it(`${name}: the persona why-line does not restate a multiple`, () => {
      const vm = toSlideViewModel(report);
      const persona = find(vm.slides, "persona");
      if (persona === undefined || persona.key !== "persona" || persona.data === null) return;
      expect(persona.data.why).not.toMatch(/\d+(\.\d+)?x\b/);
    });
  }

  it("5FZf: the lead sale's ticker is the hero and the hook names the sale without a number", () => {
    const intro = find(toSlideViewModel(mihao).slides, "intro");
    if (intro === undefined || intro.key !== "intro") throw new Error("no intro");
    expect(intro.hero?.text).toBe("MIHAO");
    expect(intro.data?.hook?.after).not.toMatch(/\d/);
    expect(intro.data?.teaser).toContain("That one ran after you sold it.");
  });
  it("a wallet with no lead sale but a best win leads with that ticker", () => {
    const stripped = { ...mihao, extras: { ...extrasRich.degen, counterfactuals: [] } } as Report;
    const intro = find(toSlideViewModel(stripped).slides, "intro");
    if (intro === undefined || intro.key !== "intro") throw new Error("no intro");
    const win = extrasRich.degen.win;
    expect(win).toBeDefined();
    expect(intro.hero?.text).toBe(win?.token.symbol.toUpperCase());
    expect(intro.data?.teaser).toBe("That trade went right. We'll get to how well it paid.");
    expect(intro.hero?.tag).toBe("your best trade");
  });
  it("a thin wallet leads with the year", () => {
    const stripped = { ...mihao, extras: { ...extrasRich.thin, counterfactuals: [], win: undefined } } as Report;
    const intro = find(toSlideViewModel(stripped).slides, "intro");
    if (intro === undefined || intro.key !== "intro") throw new Error("no intro");
    expect(intro.hero?.text).toBe("2026");
    // One line per deck shape, true by the shape's own rule (copy.ts INTRO_TEASERS), never the old generic line.
    expect(intro.data?.teaser).toBe(INTRO_TEASERS[toSlideViewModel(stripped).shape]);
    expect(intro.data?.teaser).not.toBe("Your year on Solana, in short.");
  });
});

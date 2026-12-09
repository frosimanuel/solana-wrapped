// D-067: every token label a person sees is uppercase, at the display boundary that applies the slur mask (D-061):
// uppercase first, mask second. Raw fixture fields and mints keep their source casing.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildCardModel } from "@/lib/card/model";
import { buildSharePayload } from "@/lib/card/share-payload";
import { containsUnmaskedSlur, displayTicker } from "@/lib/content/ticker-guard";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema, type Report } from "@/lib/report/types";
import { labelTokens } from "@/lib/slides/beats/shared";
import { toSlideViewModel } from "@/lib/slides/view-model";

function load(address: string): Report {
  const file = path.resolve(process.cwd(), "fixtures/report", `${address}.json`);
  return reportSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

/** Every `symbol` string the stored report carries (raw, source casing). */
function rawSymbols(node: unknown, out: Set<string> = new Set()): Set<string> {
  if (Array.isArray(node)) {
    for (const item of node) rawSymbols(item, out);
  } else if (node !== null && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      if (key === "symbol" && typeof value === "string") out.add(value);
      else rawSymbols(value, out);
    }
  }
  return out;
}

function hasLower(text: string): boolean {
  return /[a-z]/.test(text);
}

describe("displayTicker (D-067)", () => {
  it("uppercases a token label", () => {
    expect(displayTicker("mihao")).toBe("MIHAO");
    expect(displayTicker("Hypurr")).toBe("HYPURR");
    expect(displayTicker("WIF")).toBe("WIF");
  });

  it("uppercases first, then masks: tard and TARD both come out T*RD", () => {
    expect(displayTicker("tard")).toBe("T*RD");
    expect(displayTicker("TARD")).toBe("T*RD");
    expect(containsUnmaskedSlur(displayTicker("Faggot"))).toBe(false);
  });

  it("labelTokens uppercases the symbol and leaves the mint suffix in its source casing", () => {
    const labels = labelTokens([
      { symbol: "tard", mint: "EB8ydYC1NEML9UvYEBygkoCYi7nHxtjZMghU3e2Rpump" },
      { symbol: "tard", mint: "8GXBqD2nmJzXnTVJA6UiMjHSBsU5hRXiuyMzEEespump" },
    ]);
    expect(labels).toEqual(["T*RD EB8y", "T*RD 8GXB"]);
  });
});

describe("no shown token label has a lowercase letter (per baked wallet)", () => {
  for (const address of BAKED_DEMO_WALLETS) {
    it(`${address.slice(0, 4)}: view model, punchlines and card carry only uppercase symbols`, () => {
      const report = load(address);
      const vm = toSlideViewModel(report);
      const shown = JSON.stringify([vm.slides, vm.bestMoment ?? null]);
      const cardText = JSON.stringify(buildCardModel(buildSharePayload(report, 1_764_590_400_000)));
      const storedPunchlines = JSON.stringify(report.punchlines ?? {});
      for (const symbol of rawSymbols(report)) {
        if (!hasLower(symbol)) continue;
        const exact = new RegExp(`(?<![A-Za-z0-9])${symbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9])`);
        expect(shown, `view model shows ${symbol} in source casing`).not.toMatch(exact);
        expect(cardText, `card shows ${symbol} in source casing`).not.toMatch(exact);
        expect(storedPunchlines, `stored punchlines show ${symbol} in source casing`).not.toMatch(exact);
      }
    });

    it(`${address.slice(0, 4)}: the mask still holds after uppercasing`, () => {
      const report = load(address);
      const vm = toSlideViewModel(report);
      expect(containsUnmaskedSlur(JSON.stringify(vm.slides))).toBe(false);
      expect(containsUnmaskedSlur(JSON.stringify(buildCardModel(buildSharePayload(report, 1_764_590_400_000))))).toBe(false);
    });
  }

  it("the scan covers the Wave C screens, not only the old eight (they carry token labels too)", () => {
    const keys = new Set(BAKED_DEMO_WALLETS.flatMap((address) => toSlideViewModel(load(address)).slides.map((s) => s.key)));
    // DOA left the baked decks in R2-07 (it folds into the graveyard); its labels are the graveyard's, scanned there.
    for (const key of ["quiz", "day1", "rhythm", "top5", "held", "graveyard", "busiest"]) expect(keys.has(key as never), key).toBe(true);
  });

  it("the data stays whole: raw symbols in the stored report keep their source casing", () => {
    const symbols = rawSymbols(load(BAKED_DEMO_WALLETS[0] ?? ""));
    expect(symbols.has("Hypurr")).toBe(true);
    expect(symbols.has("mihao")).toBe(true);
  });
});

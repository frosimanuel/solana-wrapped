// R4-07/08 and R4-12: one labelling rule for token names on every screen and on the card (lib/content/token-label.ts).
// The reports are the real 5FZf bake with token symbols renamed (SYNTHETIC names, real mints): "mihao" (4Cxj…) and
// "Jimothy" (Ge87…) both become MUMU, the critic's case of two mints sharing one ticker.
import { describe, expect, it } from "vitest";
import wallet5Json from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { buildCardModel } from "@/lib/card/model";
import { buildSharePayload } from "@/lib/card/share-payload";
import { CANONICAL_MINTS, isCopycat } from "@/lib/content/canonical-mints";
import { displayLabel, fitLabel, makeLabeler, sourceLabel } from "@/lib/content/token-label";
import { reportSchema, type Report } from "@/lib/report/types";
import { labelIn, labelTokens } from "@/lib/slides/beats/shared";
import { buildTop5, TOP5_ROW_MAX_CHARS } from "@/lib/slides/beats/top5";
import { toSlideViewModel, type SlideView, type SlideViewModel } from "@/lib/slides/view-model";

const MUMU_A = "4CxjZyMNoF1p6eXHXHv1TWpS2X47CuUmLwtGe18spump";
const MUMU_B = "Ge87EtsjwRQbHaqQmKRno69RFTwh9bfSsm99XNxTpump";
const WIF_REAL = "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm";
const WIF_FAKE = "FakeW1fMintxxxxxxxxxxxxxxxxxxxxxxxxxxxxpump";

function renamed(from: Readonly<Record<string, string>>): Report {
  let text = JSON.stringify(wallet5Json);
  for (const [oldSymbol, newSymbol] of Object.entries(from)) text = text.replaceAll(`"symbol":"${oldSymbol}"`, `"symbol":"${newSymbol}"`);
  return reportSchema.parse(JSON.parse(text));
}

function slide<K extends SlideView["key"]>(vm: SlideViewModel, key: K): Extract<SlideView, { key: K }> {
  const found = vm.slides.find((s): s is Extract<SlideView, { key: K }> => s.key === key);
  if (found === undefined) throw new Error(`no ${key} slide`);
  return found;
}

describe("R4-07: two mints with one ticker are told apart on every screen", () => {
  const report = renamed({ mihao: "MUMU", Jimothy: "MUMU" });
  const vm = toSlideViewModel(report);

  it("the cover hero names the lead token with its suffix", () => {
    const intro = slide(vm, "intro");
    expect(intro.data?.token?.symbol).toBe("MUMU 4Cxj");
    expect(intro.hero?.text).toBe("MUMU 4Cxj");
  });

  it("best trade, receipt and What if carry the same label per mint", () => {
    expect(slide(vm, "trades").data?.win?.token.symbol).toBe("MUMU 4Cxj");
    expect(slide(vm, "totals").data?.topToken?.symbol).toBe("MUMU 4Cxj");
    const items = slide(vm, "what-if").data?.items ?? [];
    expect(items.length).toBeGreaterThan(0);
    // Every What if row names its own mint: the label is a function of the mint, the same on every row and screen.
    for (const item of items) {
      const isMumu = item.token.mint === MUMU_A || item.token.mint === MUMU_B;
      if (isMumu) expect(item.token.symbol).toBe(`MUMU ${(item.token.mint ?? "").slice(0, 4)}`);
    }
    expect(items.some((i) => i.token.mint === MUMU_A)).toBe(true);
    expect(slide(vm, "what-if").data?.hero).toContain("MUMU 4Cxj");
  });

  it("no screen shows a bare MUMU", () => {
    const text = JSON.stringify(vm.slides);
    expect(text).not.toMatch(/MUMU(?! (4Cxj|Ge87))/);
  });

  it("the share payload and the card rows name the same mints the same way", () => {
    const payload = buildSharePayload(report, 0);
    expect(payload.topToken?.symbol).toBe("MUMU 4Cxj");
    const named = [payload.moments?.missed?.symbol, payload.moments?.win?.symbol].filter((s) => s !== undefined);
    expect(named.length).toBeGreaterThan(0);
    for (const name of named) expect(name).toMatch(/^MUMU (4Cxj|Ge87)$/);
    const model = buildCardModel(payload);
    const rows = model.rows.join(" | ");
    expect(rows).toMatch(/MUMU (4Cxj|Ge87)/);
    expect(rows).not.toMatch(/MUMU(?! (4Cxj|Ge87))/);
  });
});

describe("R4-08: a copycat of a well-known ticker carries its mint", () => {
  it("a lone copycat WIF is suffixed; the real WIF is plain", () => {
    expect(isCopycat("WIF", WIF_FAKE)).toBe(true);
    expect(isCopycat("wif", WIF_REAL)).toBe(false);
    expect(labelTokens([{ symbol: "WIF", mint: WIF_FAKE }])).toEqual(["WIF Fake"]);
    expect(labelTokens([{ symbol: "WIF", mint: WIF_REAL }])).toEqual(["WIF"]);
  });

  it("the copycat is suffixed on the cover, the trades screen and the card", () => {
    const vm = toSlideViewModel(renamed({ mihao: "WIF" }));
    // The renamed token keeps mihao's mint, which is not WIF's: a copycat.
    expect(slide(vm, "intro").data?.token?.symbol).toBe("WIF 4Cxj");
    expect(slide(vm, "trades").data?.win?.token.symbol).toBe("WIF 4Cxj");
    const payload = buildSharePayload(renamed({ mihao: "WIF" }), 0);
    expect(payload.topToken?.symbol).toBe("WIF 4Cxj");
  });

  it("the critic's copycat ORCA is suffixed; the real ORCA is plain; unproven tickers are never called copycats", () => {
    expect(labelTokens([{ symbol: "ORCA", mint: MUMU_A }])).toEqual([`ORCA ${MUMU_A.slice(0, 4)}`]);
    expect(labelTokens([{ symbol: "ORCA", mint: "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kktZE" }])).toEqual(["ORCA"]);
    // RAY, PYTH, JTO, POPCAT, USDT stay out of the table until a CoinGecko response proves their mint.
    expect(isCopycat("RAY", MUMU_A)).toBe(false);
    expect(Object.keys(CANONICAL_MINTS).sort()).toEqual(["BONK", "JUP", "ORCA", "PIPPIN", "SOL", "USDC", "WIF", "WSOL"]);
  });

  it("a token without a mint is never suffixed", () => {
    expect(labelTokens([{ symbol: "WIF" }])).toEqual(["WIF"]);
  });
});

describe("a lone ordinary long-tail ticker stays plain", () => {
  it("labels, screens and card", () => {
    expect(labelTokens([{ symbol: "mihao", mint: MUMU_A }])).toEqual(["MIHAO"]);
    const report = reportSchema.parse(wallet5Json);
    const vm = toSlideViewModel(report);
    expect(slide(vm, "trades").data?.win?.token.symbol).toBe("MIHAO");
    expect(buildSharePayload(report, 0).topToken?.symbol).toBe("mihao");
  });
});

describe("label format and caps", () => {
  it("a suffixed label keeps its suffix whole under any cap, and its source case", () => {
    expect(fitLabel("COMMUNITYCOIN 5Laf", 12)).toBe("COMM... 5Laf");
    expect(fitLabel("COMMUNITYCOIN 5Laf", 10)).toBe("CO... 5Laf");
    expect(fitLabel("MUMU 5Laf", 10)).toBe("MUMU 5Laf");
    expect(displayLabel("tard EB8y")).toBe("T*RD EB8y");
    expect(displayLabel("mumu")).toBe("MUMU");
  });

  it("the stored label is unmasked (D-061) and shows as the screen label", () => {
    const pool = [
      { symbol: "TARD", mint: "EB8ydYC1NEML9UvYEBygkoCYi7nHxtjZMghU3e2Rpump" },
      { symbol: "TARD", mint: "8GXBqD2nmJzXnTVJA6UiMjHSBsU5hRXiuyMzEEespump" },
    ];
    const [first] = pool;
    if (first === undefined) throw new Error("pool");
    expect(sourceLabel(first, pool)).toBe("TARD EB8y");
    expect(displayLabel(sourceLabel(first, pool))).toBe(makeLabeler(pool)(first));
  });

  it("tickers that differ only in case are one ticker", () => {
    expect(labelTokens([{ symbol: "mumu", mint: MUMU_A }, { symbol: "MUMU", mint: MUMU_B }])).toEqual(["MUMU 4Cxj", "MUMU Ge87"]);
  });

  it("labelIn judges a token against every token the report names, counterfactuals included", () => {
    const report = renamed({ Jimothy: "mihao" });
    if (report.extras === undefined) throw new Error("extras");
    // Ge87 only appears in the counterfactuals; the top token 4Cxj still needs its suffix.
    expect(labelIn(report.extras, { symbol: "mihao", mint: MUMU_A })).toBe("MIHAO 4Cxj");
  });
});

describe("R4-12: the top five rows read a long name whole", () => {
  it("a 13-character ticker is not cut in its row; the hero keeps the hero cap", () => {
    const report = renamed({ Anakin: "COMMUNITYCOIN" });
    const beat = buildTop5(report.extras);
    const row = beat?.rows.find((r) => r.rank === 2);
    expect(row?.label).toBe("COMMUNITYCOIN");
    expect(TOP5_ROW_MAX_CHARS).toBeGreaterThanOrEqual(13);
    expect(beat?.hero).toBe("MIHAO");
  });
});

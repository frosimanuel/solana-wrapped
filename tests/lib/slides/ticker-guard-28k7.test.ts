// D-061 point 3: the 28K7 demo wallet (top token TARD, two mints) never shows the unmasked word on screen.
import { describe, expect, it } from "vitest";
import { buildCardModel } from "@/lib/card/model";
import { buildSharePayload } from "@/lib/card/share-payload";
import { containsUnmaskedSlur } from "@/lib/content/ticker-guard";
import { labelIn, labelTokens } from "@/lib/slides/beats/shared";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { buildQuiz } from "@/lib/slides/beats/quiz";
import { extrasOf, TARD_A, TARD_B, tradeCountOf, W28K } from "./beats/beat-fixtures";

const A28K = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";

describe("28K7 never shows the unmasked slur", () => {
  it("labelTokens masks it and still tells the two mints apart", () => {
    const labels = labelTokens([TARD_A, TARD_B]);
    expect(labels).toEqual(["T*RD EB8y", "T*RD 8GXB"]);
  });

  it("labelIn masks it", () => {
    expect(labelIn(extrasOf(W28K), TARD_A)).toBe("T*RD EB8y");
  });

  it("the quiz chip carries the masked label", () => {
    const beat = buildQuiz({ address: A28K, tradeCount: tradeCountOf(W28K), extras: extrasOf(W28K) }, ["top-token"]);
    // The answer is SI (most swaps, lib/report/consistency.ts); TARD still shows as a decoy chip, masked.
    const labels = beat?.chips.map((c) => c.label) ?? [];
    expect(labels).toContain("T*RD EB8y");
    expect(containsUnmaskedSlur(JSON.stringify(beat))).toBe(false);
  });

  it("no slide, hero, chip or punchline of the view model carries it", () => {
    const vm = toSlideViewModel(W28K);
    expect(containsUnmaskedSlur(JSON.stringify(vm.slides))).toBe(false);
    expect(containsUnmaskedSlur(JSON.stringify(vm.bestMoment ?? ""))).toBe(false);
  });

  it("the stored punchlines of the baked fixture carry no unmasked slur", () => {
    expect(containsUnmaskedSlur(JSON.stringify(W28K.punchlines ?? {}))).toBe(false);
  });

  it("the card model (card text and share image text path) carries no unmasked slur", () => {
    const payload = buildSharePayload(W28K, 1_764_590_400_000);
    expect(payload.moments?.dodged?.symbol).toBe("TARD EB8y"); // the data stays whole, plus the mint suffix (two TARD mints, R4-07)
    const model = buildCardModel(payload);
    expect(containsUnmaskedSlur(JSON.stringify(model))).toBe(false);
  });

  it("the data stays whole: the report still names TARD with its mint", () => {
    expect(extrasOf(W28K).totals.topToken).toEqual({ symbol: "TARD", mint: TARD_A.mint });
  });
});

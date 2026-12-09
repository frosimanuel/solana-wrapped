import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildSharePayload, type SharePayload } from "@/lib/api/share-card";
import { buildCardModel } from "@/lib/card/model";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

// Lane 23: D-037 (the card hero is the what-if slide's sale) and freeze-review must-fix 5 (the card period).
const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
function load(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")));
}
const NOW = 1_764_590_400_000;

describe("D-037: the share image leads with the what-if slide's sale", () => {
  const report = load(MIHAO);
  const payload = buildSharePayload(report, NOW);
  it("the payload picks the sale with the most dollars left behind (12x, November 10, $9.7K), not the biggest multiple (38x)", () => {
    expect(payload.moments?.missed?.soldAt).toBe("2026-11-10");
    expect(payload.moments?.missed?.missedUsd).toBeCloseTo(9671.54, 1);
    expect(payload.moments?.missed?.split).toBe(true);
  });
  it("the card model says the same multiple, date and dollars as slide 5, and labels the part", () => {
    const m = buildCardModel(payload);
    expect(m.moment).toBe("missed");
    expect(m.headline).toBe("12x");
    expect(m.label).toBe("MIHAO: the part you sold on November 10 rose 12x afterwards, about $9,672 more");
    const slide = toSlideViewModel(report).slides.find((s) => s.key === "what-if");
    if (slide === undefined || slide.key !== "what-if") throw new Error("no what-if");
    expect(slide.data?.items[0]?.rise).toBe("12x");
    expect(slide.data?.items[0]?.soldOn).toBe("November 10");
    expect(slide.data?.items[0]?.leftOnTable).toBe("$9,672");
  });
  it("an unsplit sale keeps the plain wording", () => {
    const p: SharePayload = { ...payload, moments: { missed: { symbol: "WIF", multiple: 3.4, soldAt: "2026-03-14", missedUsd: 520 } } };
    expect(buildCardModel(p).label).toBe("WIF rose 3.4x after you sold it on March 14, about $520 more");
  });
  it("hideAmounts drops the dollars from the split label too", () => {
    expect(buildCardModel(payload, { hideAmounts: true }).label).toBe("MIHAO: the part you sold on November 10 rose 12x afterwards");
  });
});

describe("must-fix 5: the card period matches the slides on a truncated wallet", () => {
  it("mihao: the payload carries the cut-off and the card says Jan 1 to Nov 13 (short, so the footer stays on one line)", () => {
    const payload = buildSharePayload(load(MIHAO), NOW);
    expect(payload.truncatedAt).toBe("2026-11-13");
    const m = buildCardModel(payload);
    expect(m.period).toBe("Jan 1 to Nov 13");
  });
  it("a complete report keeps 2026 so far", () => {
    const payload = buildSharePayload(load("FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND"), NOW);
    expect(payload.truncatedAt).toBeUndefined();
    expect(buildCardModel(payload).period).toBe("2026 so far");
  });
});

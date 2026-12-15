import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { missedHeroLine, missedWhenClause, xIntentHref, xPostText, X_MISSED_TAIL, X_OTHER_TAIL } from "@/lib/card/copy";
import { buildCardModel, genericCardModel } from "@/lib/card/model";
import { buildSharePayload } from "@/lib/card/share-payload";
import { cardModelForReport } from "@/lib/card/slide-model";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel, type WhatIfSlide } from "@/lib/slides/view-model";

const WALLETS = [
  "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
  "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
  "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
  "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS",
] as const;

function reportOf(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")) as unknown);
}

const FIRST_PERSON = /\b(I|I'm|I've|me|my|mine|we|our)\b/i;

describe("the missed-sale line under the dollars", () => {
  it("reads like the what-if slide", () => {
    expect(missedWhenClause("12x", 5)).toBe("5 days before it went 12x");
    expect(missedWhenClause("12x", 1)).toBe("1 day before it went 12x");
    expect(missedWhenClause("12x", 0)).toBe("the same day it went 12x");
    expect(missedWhenClause("12x", undefined)).toBe("before it went 12x");
    expect(missedHeroLine("MIHAO", "12x", 5, false)).toBe("Sold MIHAO 5 days before it went 12x.");
    expect(missedHeroLine("MIHAO", "12x", 5, true)).toBe("Sold part of MIHAO 5 days before it went 12x.");
  });
});

describe("Post on X text", () => {
  it("a missed sale: its line, the dollars left behind, the question", () => {
    const base = buildSharePayload(reportOf(WALLETS[0]), 0);
    const model = buildCardModel({
      ...base,
      tradeCount: 40,
      graveyard: { count: 0, symbols: [] },
      moments: { missed: { symbol: "MIHAO", multiple: 12, soldAt: "2026-10-03T00:00:00Z", missedUsd: 9672, daysBetween: 5 } },
    });
    expect(xPostText(model)).toBe("Sold MIHAO 5 days before it went 12x. $9,672 left behind. What did you leave?");
  });

  it("any other card: its big line, then the wallet question", () => {
    const base = buildSharePayload(reportOf(WALLETS[0]), 0);
    const won = buildCardModel({ ...base, moments: { win: { symbol: "BONK", multiple: 3, profitUsd: 339 } } });
    expect(xPostText(won).endsWith(` ${X_OTHER_TAIL}`)).toBe(true);
    expect(xPostText(won).startsWith("$339 ")).toBe(true);
    expect(xPostText(genericCardModel())).toBe(`${genericCardModel().headline}. ${X_OTHER_TAIL}`);
  });

  for (const address of WALLETS) {
    it(`${address.slice(0, 4)}: every digit run in the text is on the card, and no first person`, () => {
      const model = cardModelForReport(reportOf(address));
      const text = xPostText(model);
      const onCard = JSON.stringify(model);
      for (const run of text.match(/\d+/g) ?? []) expect(onCard).toContain(run);
      expect(text).not.toMatch(FIRST_PERSON);
      const tail = model.hero?.line === undefined ? X_OTHER_TAIL : X_MISSED_TAIL;
      expect(text.endsWith(tail)).toBe(true);
    });
  }

  it("mihao (5FZf): the dollars match the what-if slide's left-behind figure, and 12x appears once", () => {
    const report = reportOf(WALLETS[0]);
    const model = cardModelForReport(report);
    expect(model.moment).toBe("missed");
    const whatIf = toSlideViewModel(report).slides.find((s): s is WhatIfSlide => s.key === "what-if");
    const shown = JSON.stringify(whatIf);
    expect(model.hero?.figure).toMatch(/^\$/);
    expect(shown).toContain(model.hero?.figure ?? "<none>");
    expect(xPostText(model).match(/\d+x/g)).toHaveLength(1);
  });

  it("the intent URL carries the text and the link as separate params", () => {
    const href = xIntentHref("Sold A 5 days before it went 12x. $9,672 left behind. What did you leave?", "https://x.test/s/abc");
    const url = new URL(href);
    expect(url.origin + url.pathname).toBe("https://x.com/intent/post");
    expect(url.searchParams.get("text")).toBe("Sold A 5 days before it went 12x. $9,672 left behind. What did you leave?");
    expect(url.searchParams.get("url")).toBe("https://x.test/s/abc");
  });
});

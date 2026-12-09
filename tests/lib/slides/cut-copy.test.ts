import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { CUT_COPY } from "@/lib/slides/copy";

// R4b, fourth lead: a report cut at the transaction cap covers January 1 to the cut day. Slide 1 and the receipt already
// said so; the "In numbers" headline, its hero tag and several sublines still said "year".
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";

function load(id: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${id}.json`, "utf8")));
}

function cut(report: Report): Report {
  if (report.extras === undefined) throw new Error("fixture without extras");
  return { ...report, extras: { ...report.extras, coverage: { ...report.extras.coverage, truncatedAt: "2026-01-03" } } } as Report;
}

/** Every user-facing line of a slide's frame: label, headline, subline, setup, hero tag. Punchlines are tested elsewhere. */
function frameLines(report: Report): readonly { readonly key: string; readonly text: string }[] {
  const out: { key: string; text: string }[] = [];
  for (const s of toSlideViewModel(report).slides) {
    const hero = s.hero as { readonly tag?: string } | null;
    for (const text of [s.label, s.headline, s.subline, s.setup, hero?.tag ?? ""]) {
      if (text) out.push({ key: s.key, text });
    }
  }
  return out;
}

// SOL's own year is a fact about SOL, not about this wallet's window.
const SOL_SLIDES = new Set(["solyear", "solmoments"]);

describe("a cut report's slide frames never say 'year'", () => {
  const whole = load(FKEY);
  it("an uncut report does (so the sweep can see the word)", () => {
    expect(frameLines(whole).some((l) => /\byear\b/i.test(l.text))).toBe(true);
  });
  it("a cut report does not, outside SOL's own slides", () => {
    const hits = frameLines(cut(whole)).filter((l) => !SOL_SLIDES.has(l.key) && /\byear\b/i.test(l.text));
    expect(hits).toEqual([]);
  });
  it("the In numbers headline names the stretch", () => {
    const totals = toSlideViewModel(cut(whole)).slides.find((s) => s.key === "totals");
    expect(totals?.headline).toBe(CUT_COPY.totalsHeadline);
  });
});

describe("CUT_COPY", () => {
  it("never says year", () => {
    const strings = [CUT_COPY.sharePill, CUT_COPY.totalsHeadline, CUT_COPY.totalsTrades, CUT_COPY.day1Tag, ...Object.values(CUT_COPY.sublines)];
    for (const s of strings) expect(s).not.toMatch(/\byear\b/i);
  });
});

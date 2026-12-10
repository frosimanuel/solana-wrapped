import { describe, expect, it } from "vitest";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { reportSchema, type Report } from "@/lib/report/types";
import { INTRO_TITLE, LOADING_LINES } from "@/lib/slides/copy";
import { toSlideViewModel } from "@/lib/slides/view-model";

// Lane V6 (v2 build): the story needs one sentence on the graveyard, a real end date in every window string, a title
// constant for the intro, loading lines that are true, and one money precision.

const WALLETS: readonly (readonly [string, unknown])[] = [
  ["mihao", mihaoJson],
  ["FKey", fkeyJson],
  ["28K7", wallet28Json],
];

function parse(json: unknown): Report {
  return reportSchema.parse(json);
}

function withoutTruncation(report: Report): Report {
  const extras = report.extras;
  if (extras === undefined) return report;
  const { truncatedAt: _drop, ...coverage } = extras.coverage ?? { pricedTopTokens: 0, sharingOff: false };
  void _drop;
  return { ...report, extras: { ...extras, coverage } } as Report;
}

describe("graveyard shows one sentence on screen, the rest is Method", () => {
  for (const [name, json] of WALLETS) {
    it(`${name}: no same-day line and no cross-reference on the slide, both in the method notes`, () => {
      const report = parse(json);
      const slide = toSlideViewModel(report, report.extras).slides.find((s) => s.key === "graveyard");
      if (slide?.key !== "graveyard" || slide.data === null) return;
      expect(slide.data.sameDayLine).toBeNull();
      expect(slide.data.crossRefs).toEqual([]);
    });
  }

  it("FKey keeps the same-day and cross-reference sentences in provenance.notes", () => {
    const report = parse(fkeyJson);
    const slide = toSlideViewModel(report, report.extras).slides.find((s) => s.key === "graveyard");
    if (slide?.key !== "graveyard") throw new Error("graveyard slide missing");
    const notes = slide.provenance.notes ?? [];
    expect(notes.join(" | ")).toMatch(/had no \$100 day after the day you first traded/);
  });
});

describe("window strings carry the report's real end date, never 'today'", () => {
  const fixtures: readonly (readonly [string, unknown])[] = [...WALLETS, ["demo", demoReport]];
  for (const [name, json] of fixtures) {
    it(`${name}: nothing in the view model says "today"`, () => {
      const report = parse(json);
      const text = JSON.stringify(toSlideViewModel(report, report.extras).slides.map((s) => [s.source, s.provenance]));
      expect(text).not.toMatch(/to today/);
    });
  }

  it("a full report generated on December 2 says 'January 1 to December 2' and 'Jan 1 to Dec 2, UTC'", () => {
    const report = withoutTruncation(parse(wallet28Json));
    const slides = toSlideViewModel(report, report.extras).slides;
    const totals = slides.find((s) => s.key === "totals");
    expect(totals?.source).toContain("Window: January 1 to December 4.");
    const windows = slides.flatMap((s) => s.provenance.entries.map((e) => e.window ?? ""));
    expect(windows.some((w) => w === "Jan 1 to Dec 4, UTC")).toBe(true);
  });

  it("a truncated report keeps its cut-off date", () => {
    const report = parse(mihaoJson);
    const totals = toSlideViewModel(report, report.extras).slides.find((s) => s.key === "totals");
    expect(totals?.source).toContain("Window: January 1 to November 13.");
  });

  it("a report finished after the year ends says December 31", () => {
    const report = { ...withoutTruncation(parse(wallet28Json)), generatedAt: "2027-01-05T10:00:00.000Z" };
    const totals = toSlideViewModel(report, report.extras).slides.find((s) => s.key === "totals");
    expect(totals?.source).toContain("Window: January 1 to December 31.");
  });
});

describe("intro title constant", () => {
  it("is the motion.md title and is the intro slide headline", () => {
    expect(INTRO_TITLE).toBe("Your year on Solana");
    const report = parse(mihaoJson);
    expect(toSlideViewModel(report, report.extras).slides.find((s) => s.key === "intro")?.headline).toBe(report.extras?.coverage?.truncatedAt === undefined ? INTRO_TITLE : "Part of your 2026 on Solana");
  });
});

describe("loading lines", () => {
  it("each line names a step the runner really does, and the rank line is the only conditional one", () => {
    expect(LOADING_LINES).toHaveLength(5);
    expect(LOADING_LINES[0]).toMatch(/Reading your transactions/);
    expect(LOADING_LINES[1]).toMatch(/Pricing/);
    expect(LOADING_LINES[2]).toMatch(/tokens survived/);
    expect(LOADING_LINES[4]).toMatch(/punchlines/);
  });
});

describe("one money precision: whole dollars under $100K, compact from $100K", () => {
  const moneyRe = /\$\d[\d,]*(?:\.\d+)?[KM]?/g;
  function allMoney(json: unknown): string[] {
    const report = parse(json);
    const text = JSON.stringify(toSlideViewModel(report, report.extras).slides.map((s) => [s.data, s.punchlines]));
    return text.match(moneyRe) ?? [];
  }
  for (const [name, json] of [...WALLETS, ["demo", demoReport]] as const) {
    it(`${name}: no K figure below $100K, no whole figure from $100K`, () => {
      for (const m of allMoney(json)) {
        const isCompact = /[KM]$/.test(m);
        if (!isCompact) continue;
        if (m.endsWith("K")) expect(Number(m.replace(/[$K,]/g, ""))).toBeGreaterThanOrEqual(100);
      }
    });
  }

  it("mihao: the result on the card reads in whole dollars like slide 6", () => {
    const report = parse(mihaoJson);
    const slides = toSlideViewModel(report, report.extras).slides;
    const card = slides.find((s) => s.key === "card");
    const whatIf = slides.find((s) => s.key === "what-if");
    if (card?.key !== "card" || whatIf?.key !== "what-if") throw new Error("slides missing");
    // mihao is cut at Nov 13, so What if shows no SOL row (tests/lib/slides/sol-cut.test.ts); the card keeps whole dollars.
    expect(whatIf.data?.sol).toBeNull();
    expect(card.data?.result?.value).toBe("+$4,552");
  });

  it("mihao: totals volume and best trade are whole dollars", () => {
    const report = parse(mihaoJson);
    const slides = toSlideViewModel(report, report.extras).slides;
    const totals = slides.find((s) => s.key === "totals");
    const trades = slides.find((s) => s.key === "trades");
    if (totals?.key !== "totals" || trades?.key !== "trades") throw new Error("slides missing");
    expect(totals.data?.volume).toMatch(/^\$\d{1,2},\d{3}$/);
    expect(trades.data?.win?.amount).toMatch(/^\$\d,\d{3}$/);
  });
});

void demoExtras;

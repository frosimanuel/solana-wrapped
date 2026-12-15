import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildCardModel } from "@/lib/card/model";
import { buildSharePayload } from "@/lib/card/share-payload";
import { footerFacts } from "@/lib/ledger/books";
import { buildLedger } from "@/lib/ledger/build";
import { buildReceipt } from "@/lib/receipt/build";
import { checkJsonSchema, checkLimitSentences, checkMarkdownNumbers, checkTraceability, localReceiptJsonSchema } from "@/lib/receipt/honesty";
import { LOCALES } from "@/lib/receipt/i18n";
import { toMarkdown } from "@/lib/receipt/markdown";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

// What a report cut at the 5,000-transaction cap says once the cut keeps the newest transactions. The 5FZf fixture is a
// real bake cut the old way (January 1 to November 13); the variant below is the same report as a newest-first cut would
// store it: the window ends on the report day and starts where the newest 5,000 reach back to (October 2, 03:14 UTC).

const F5 = path.join(process.cwd(), "fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json");
const CUT_START = 1790910840; // 2026-10-02T03:14:00Z, the oldest kept transaction

function oldestCut(): Report {
  return reportSchema.parse(JSON.parse(readFileSync(F5, "utf8")));
}

function newestCut(): Report {
  const base = oldestCut();
  const coverage = base.coverage;
  const extras = base.extras;
  if (coverage === undefined || extras === undefined) throw new Error("5FZf fixture lost its coverage");
  return reportSchema.parse({
    ...base,
    coverage: { ...coverage, truncated: true, windowStart: CUT_START, windowEnd: coverage.to },
    extras: { ...extras, coverage: { ...extras.coverage, truncatedAt: "2026-12-04", windowStart: "2026-10-02" } },
  });
}

describe("a report cut newest first", () => {
  it("the deck names where history begins, that the cap cut it, and that it runs to the report day", () => {
    const vm = toSlideViewModel(newestCut());
    expect(vm.banners.truncatedLine).toBe("Covers October 2 to December 4: we stop reading a wallet at 5,000 transactions.");
    const top5 = vm.slides.find((s) => s.key === "top5");
    expect(top5?.data?.basis).toBe("Top five since Oct 2");
    expect(vm.period).not.toMatch(/January 1/);
    const intro = vm.slides.find((s) => s.key === "intro");
    expect(intro?.data?.period).toBe("October 2 to December 4");
    const card = vm.slides.find((s) => s.key === "card");
    expect(card?.data?.period).toBe("Oct 2 to Dec 4");
    expect(card?.data?.result?.label).toBe("Result Oct 2 to Dec 4, sold plus still held");
  });

  it("the receipt window starts on the cut, ends on the report day, and says the cap cut it", () => {
    const report = newestCut();
    const receipt = buildReceipt(report, report.generatedAt, "en");
    expect(receipt.window.from).toBe("2026-10-02");
    expect(receipt.window.to).toBe("2026-12-04");
    expect(receipt.window.truncatedAt).toBe("2026-10-02");
    expect(receipt.coverage?.truncated).toBe(true);
    expect(receipt.coverage?.windowStart).toBe(CUT_START);
    const limit = receipt.limits.find((l) => l.code === "truncated");
    expect(limit?.text).toBe("Covers October 2 to December 4: we stop reading a wallet at 5,000 transactions.");
    const sol = receipt.limits.find((l) => l.code === "extras.solStory");
    expect(sol?.text).toBe("The comparison with simply holding SOL is left out. This report starts on 2026-10-02, so what you bought before then is not in it.");
  });

  it("the Spanish receipt says the same window", () => {
    const report = newestCut();
    const receipt = buildReceipt(report, report.generatedAt, "es");
    // esCount groups thousands with a space, as every Spanish receipt already does.
    expect(receipt.limits.find((l) => l.code === "truncated")?.text).toMatch(
      /^Cubre del 2 de octubre al 4 de diciembre: dejamos de leer una billetera al llegar a 5\s000 transacciones\.$/u,
    );
  });

  it.each(LOCALES)("passes every receipt honesty check (%s)", (locale) => {
    const report = newestCut();
    const receipt = buildReceipt(report, report.generatedAt, locale);
    const md = toMarkdown(receipt, locale);
    expect(checkMarkdownNumbers(md, report)).toEqual([]);
    expect(checkLimitSentences(receipt, md)).toEqual([]);
    expect(checkJsonSchema(JSON.parse(JSON.stringify(receipt)), localReceiptJsonSchema())).toEqual([]);
    expect(checkTraceability(receipt, report)).toEqual([]);
  });

  it("the share card says the stretch, not January 1", () => {
    const report = newestCut();
    const payload = buildSharePayload(report, Date.parse(report.generatedAt));
    expect(payload.truncatedAt).toBe("2026-12-04");
    expect(payload.truncatedFrom).toBe("2026-10-02");
    expect(buildCardModel(payload).period).toBe("Oct 2 to Dec 4");
  });

  it("the books footer starts at the cut, traced to coverage.windowStart", () => {
    const facts = footerFacts(buildLedger(newestCut()));
    expect(facts).toContainEqual({ path: "coverage.windowStart", value: CUT_START, text: "from 2026-10-02" });
    expect(facts).toContainEqual({ path: "coverage.truncated", value: true, text: "history cut at the transaction cap" });
  });
});

describe("a report cut oldest first (stored before the change) reads as it always did", () => {
  it("5FZf: January 1 to November 13 on the deck, the receipt, the card and the books", () => {
    const report = oldestCut();
    expect(toSlideViewModel(report).banners.truncatedLine).toBe("Covers January 1 to November 13: we stop reading a wallet at 5,000 transactions.");
    const receipt = buildReceipt(report, report.generatedAt, "en");
    expect(receipt.window).toMatchObject({ from: "2026-01-01", to: "2026-11-13", truncatedAt: "2026-11-13" });
    const payload = buildSharePayload(report, Date.parse(report.generatedAt));
    expect(payload.truncatedFrom).toBeUndefined();
    expect(buildCardModel(payload).period).toBe("Jan 1 to Nov 13");
    const facts = footerFacts(buildLedger(report));
    expect(facts).toContainEqual(expect.objectContaining({ path: "coverage.from", text: "from 2026-01-01" }));
  });
});

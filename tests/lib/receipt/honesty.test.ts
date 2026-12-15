import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "@/lib/receipt/build";
import {
  checkJsonSchema,
  checkLimitSentences,
  checkMarkdownNumbers,
  checkTraceability,
  localReceiptJsonSchema,
  tokensOf,
  validateJsonSchema,
} from "@/lib/receipt/honesty";
import { toMarkdown } from "@/lib/receipt/markdown";
import type { Report } from "@/lib/report/types";
import { loadReport, MIHAO, WALLETS } from "./fixtures";

const SCHEMA_FILE = path.resolve(process.cwd(), "public/schema/receipt.v1.json");

function withCoverage(report: Report, patch: Partial<NonNullable<Report["coverage"]>>): Report {
  if (report.coverage === undefined) throw new Error("fixture has no coverage");
  return { ...report, coverage: { ...report.coverage, ...patch } };
}

function rendered(report: Report): { receipt: ReturnType<typeof buildReceipt>; md: string } {
  const receipt = buildReceipt(report, report.generatedAt);
  return { receipt, md: toMarkdown(receipt) };
}

describe("(a) every number in receipt.md is a Report or view-model value", () => {
  it.each(WALLETS)("%s", (address) => {
    const report = loadReport(address);
    expect(checkMarkdownNumbers(rendered(report).md, report)).toEqual([]);
  });

  it("catches an invented figure", () => {
    const report = loadReport(MIHAO);
    const problems = checkMarkdownNumbers(`${rendered(report).md}\nYou would have made $987,654.32 more.\n`, report);
    expect(problems).toEqual([expect.stringContaining('"987654.32"')]);
  });

  it("catches an invented date", () => {
    const report = loadReport(MIHAO);
    expect(checkMarkdownNumbers("Sold on 2026-02-30.", report)).toEqual([expect.stringContaining("2026-02-30")]);
  });

  it("reads thousands separators, and leaves field-path indices and the format tag alone", () => {
    expect(tokensOf("$1,234.50 at `extras.counterfactuals[3].missedUsd`, receipt v1").numbers).toEqual(["1234.50"]);
  });
});

describe("(b) a cut history and a spent pricing budget are plain sentences", () => {
  it.each(WALLETS)("%s, flags as recorded", (address) => {
    const { receipt, md } = rendered(loadReport(address));
    expect(checkLimitSentences(receipt, md)).toEqual([]);
  });

  it.each(WALLETS)("%s, both flags forced on", (address) => {
    const report = withCoverage(loadReport(address), { truncated: true, pricingBudgetHit: true });
    const { receipt, md } = rendered(report);
    expect(checkLimitSentences(receipt, md)).toEqual([]);
    expect(checkMarkdownNumbers(md, report)).toEqual([]);
    expect(receipt.limits.map((l) => l.code)).toEqual(expect.arrayContaining(["truncated", "pricingBudgetHit"]));
  });

  it("mihao: both sentences are in the markdown, in words", () => {
    const { md } = rendered(loadReport(MIHAO));
    expect(md).toMatch(/- [A-Z][^\n]*\. \(`truncated`\)/);
    expect(md).toMatch(/- We reached our limit of CoinGecko price lookups[^\n]*\. \(`pricingBudgetHit`\)/);
  });

  it("neither sentence appears when the flags are off", () => {
    const { receipt, md } = rendered(withCoverage(loadReport(MIHAO), { truncated: false, pricingBudgetHit: false }));
    expect(receipt.limits.some((l) => l.code === "truncated" || l.code === "pricingBudgetHit")).toBe(false);
    expect(checkLimitSentences(receipt, md)).toEqual([]);
  });

  it("flags a set flag with no sentence", () => {
    const { receipt, md } = rendered(loadReport(MIHAO));
    const stripped = { ...receipt, limits: receipt.limits.filter((l) => l.code !== "truncated") };
    expect(checkLimitSentences(stripped, md)).toEqual([expect.stringContaining("coverage.truncated is set")]);
  });
});

describe("(c) receipt.json validates against the v1 JSON Schema", () => {
  const schemaSource = existsSync(SCHEMA_FILE) ? "public/schema/receipt.v1.json" : "local copy generated from ReceiptSchema";
  const schema = existsSync(SCHEMA_FILE) ? (JSON.parse(readFileSync(SCHEMA_FILE, "utf8")) as Record<string, unknown>) : localReceiptJsonSchema();

  it.each(WALLETS)(`%s against the ${schemaSource}`, (address) => {
    const report = loadReport(address);
    const json: unknown = JSON.parse(JSON.stringify(buildReceipt(report, report.generatedAt)));
    expect(checkJsonSchema(json, schema)).toEqual([]);
  });

  it("the validator rejects a wrong version, a missing field and an extra one", () => {
    const report = loadReport(MIHAO);
    const json = JSON.parse(JSON.stringify(buildReceipt(report, report.generatedAt))) as Record<string, unknown>;
    const local = localReceiptJsonSchema();
    expect(validateJsonSchema(local, { ...json, receipt: 2 })).not.toEqual([]);
    const missing = { ...json };
    delete missing.limits;
    expect(validateJsonSchema(local, missing)).toEqual([expect.stringContaining("limits: required")]);
    const window = { ...(json.window as object), extra: 1 };
    expect(validateJsonSchema(local, { ...json, window })).toEqual([expect.stringContaining("window.extra")]);
  });

  it("a JSON Schema that drifts from ReceiptSchema fails", () => {
    const local = localReceiptJsonSchema() as { properties: Record<string, unknown>; required: string[] };
    const props = { ...local.properties };
    delete props.limits;
    const drifted = { ...local, properties: props, required: local.required.filter((r) => r !== "limits") };
    const report = loadReport(MIHAO);
    const json: unknown = JSON.parse(JSON.stringify(buildReceipt(report, report.generatedAt)));
    expect(checkJsonSchema(json, drifted)).toEqual(expect.arrayContaining([expect.stringContaining('schema drift: ReceiptSchema has "limits"')]));
  });
});

describe("(d) no field in receipt.json is absent from the Report", () => {
  it.each(WALLETS)("%s", (address) => {
    const report = loadReport(address);
    expect(checkTraceability(buildReceipt(report, report.generatedAt), report)).toEqual([]);
  });

  it("catches a changed amount, an amount with no Report path, and a field outside the contract", () => {
    const report = loadReport(MIHAO);
    const receipt = buildReceipt(report, report.generatedAt);
    const first = receipt.amounts[0];
    if (first === undefined) throw new Error("mihao has amounts");
    const nudged = { ...receipt, amounts: [{ ...first, value: first.value + 1 }, ...receipt.amounts.slice(1)] };
    expect(checkTraceability(nudged, report)).toEqual([expect.stringContaining(`amount ${first.path}`)]);
    const invented = { ...receipt, amounts: [...receipt.amounts, { ...first, path: "extras.invented.usd" }] };
    expect(checkTraceability(invented, report)).toEqual([expect.stringContaining("extras.invented.usd")]);
    const extra = { ...receipt, mood: "bullish" } as typeof receipt;
    expect(checkTraceability(extra, report)).toEqual([expect.stringContaining("outside the v1 contract")]);
  });

  it("catches a limit whose flag is not set", () => {
    const report = withCoverage(loadReport(MIHAO), { parserOutage: false });
    const receipt = buildReceipt(report, report.generatedAt);
    const forged = { ...receipt, limits: [...receipt.limits, { code: "parserOutage", text: "The parser was down for part of the year." }] };
    expect(checkTraceability(forged, report)).toEqual([expect.stringContaining("parserOutage")]);
  });
});

describe("review findings on PR #6: the receipt states only what we measured, inside the window", () => {
  function withExtras(report: Report, patch: Partial<NonNullable<Report["extras"]>>): Report {
    if (report.extras === undefined) throw new Error("fixture has no extras");
    return { ...report, extras: { ...report.extras, ...patch } };
  }

  it("(1) a cut report drops the SOL comparison and says why; an uncut one keeps it", () => {
    const cut = loadReport(MIHAO);
    const { receipt, md } = rendered(cut);
    expect(receipt.amounts.filter((a) => a.path.startsWith("extras.solStory."))).toEqual([]);
    const limit = receipt.limits.find((l) => l.code === "extras.solStory");
    expect(limit?.text).toContain("2026-11-13");
    expect(md).toContain(limit?.text);
    expect(checkTraceability(receipt, cut)).toEqual([]);
    const story = cut.extras?.solStory;
    if (story === undefined) throw new Error("mihao has a solStory");
    const leaked = { ...receipt, amounts: [...receipt.amounts, { path: "extras.solStory.yourResultUsd", label: "x", unit: "usd" as const, value: story.yourResultUsd, section: null }] };
    expect(checkTraceability(leaked, cut)).toEqual([expect.stringContaining("past the cut window")]);

    const raw = cut.extras;
    if (raw === undefined) throw new Error("mihao has extras");
    const uncut = withExtras(cut, { coverage: { ...raw.coverage, truncatedAt: undefined } });
    const whole = buildReceipt(uncut, uncut.generatedAt);
    expect(whole.amounts.filter((a) => a.path.startsWith("extras.solStory.")).length).toBe(4);
    expect(whole.limits.map((l) => l.code)).not.toContain("extras.solStory");
  });

  it("(2) graveyard rows follow the deck: no token the wallet traded after its death date, never a zero-day life", () => {
    const report = loadReport(MIHAO);
    const { receipt, md } = rendered(report);
    // Judge pass Dec 15: DOOD (candle death May 3, sold May 5) is not dead for this wallet, as on the deck and /autopsy.
    expect(receipt.amounts.find((a) => a.section === "graveyard" && a.token === "dood")).toBeUndefined();
    // DOOD's only row left is the dodged sale (a fact about the sale, not a death claim).
    expect(md.split("\n").filter((l) => l.includes("| dood |")).every((l) => l.includes("`extras.counterfactuals["))).toBe(true);
    expect(md).not.toMatch(/\| dood \| 2026-05-0[35] \| [0-9]+ days?/);
    const mando = receipt.amounts.find((a) => a.section === "graveyard" && a.token === "MANDO");
    expect(mando?.date).toBe("2026-11-04");
    expect(mando?.value).toBeGreaterThan(0);
    const lifespans = receipt.amounts.filter((a) => a.path.endsWith(".livedDays"));
    expect(lifespans.length).toBeGreaterThan(0);
    expect(lifespans.every((a) => Math.round(a.value) > 0)).toBe(true);
    expect(checkTraceability(receipt, report)).toEqual([]);

    // First traded on the day it died: the life is 0 days, so the row is left out.
    const details = report.extras?.graveyardDetails ?? [];
    const mandoMint = "FAqiaGmrSdx2Z5qZmSRUkbyYCF2dFCUTfYVwP4Mypump";
    expect(details.some((g) => g.mint === mandoMint)).toBe(true);
    const sameDay = withExtras(report, { graveyardDetails: details.map((g) => (g.mint === mandoMint ? { ...g, firstTradedAt: "2026-11-04" } : g)) });
    expect(buildReceipt(sameDay, sameDay.generatedAt).amounts.find((a) => a.section === "graveyard" && a.token === "MANDO")).toBeUndefined();
    const zero = { ...receipt, amounts: receipt.amounts.map((a) => (a === mando ? { ...a, value: 0 } : a)) };
    expect(checkTraceability(zero, report)).toEqual(expect.arrayContaining([expect.stringContaining("zero-day lifespan")]));
  });

  it("(3) tips are 'not measured' in the limits, never $0; a measured tip is an amount", () => {
    const report = loadReport(MIHAO);
    const { receipt, md } = rendered(report);
    expect(receipt.amounts.find((a) => a.path === "extras.fees.tipsUsd")).toBeUndefined();
    expect(receipt.limits.find((l) => l.code === "extras.fees.tipsUsd")?.text).toContain("not measured");
    expect(md).toContain("Tips paid to Jito validators were not measured");
    const fees = report.extras?.fees;
    if (fees === undefined) throw new Error("mihao has fees");
    const zero = { ...receipt, amounts: [...receipt.amounts, { path: "extras.fees.tipsUsd", label: "x", unit: "usd" as const, value: 0, section: null }] };
    expect(checkTraceability(zero, report)).toEqual([expect.stringContaining("not measured")]);

    const tipped = withExtras(report, { fees: { ...fees, tipsUsd: 1.25 } });
    const withTips = buildReceipt(tipped, tipped.generatedAt);
    expect(withTips.amounts.find((a) => a.path === "extras.fees.tipsUsd")?.value).toBe(1.25);
    expect(withTips.limits.map((l) => l.code)).not.toContain("extras.fees.tipsUsd");
    expect(checkTraceability(withTips, tipped)).toEqual([]);
  });
});

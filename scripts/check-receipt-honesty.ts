// pnpm check:receipt: the receipt honesty gate (W1.2) over every committed report fixture. Zero provider calls.
// For each fixture: build twice (byte-stable), then (a) numbers in receipt.md, (b) limit sentences (also with the cut and
// budget flags forced on), (c) JSON Schema, (d) traceability. Validates against public/schema/receipt.v1.json when it
// exists, else against the JSON Schema generated from ReceiptSchema, and says which. Exit 1 on any violation.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { buildReceipt } from "@/lib/receipt/build";
import { checkJsonSchema, checkLimitSentences, checkMarkdownNumbers, checkTraceability, localReceiptJsonSchema } from "@/lib/receipt/honesty";
import { toMarkdown } from "@/lib/receipt/markdown";
import { reportSchema, type Report } from "@/lib/report/types";

const ROOT = process.cwd();
const FIXTURES = path.join(ROOT, "fixtures/report");
const SCHEMA_FILE = path.join(ROOT, "public/schema/receipt.v1.json");

function fixtureReports(): Array<{ name: string; report: Report }> {
  const out: Array<{ name: string; report: Report }> = [];
  for (const file of readdirSync(FIXTURES).sort()) {
    if (!file.endsWith(".json") || file.endsWith(".meta.json")) continue;
    const parsed = reportSchema.safeParse(JSON.parse(readFileSync(path.join(FIXTURES, file), "utf8")));
    if (parsed.success) out.push({ name: file, report: parsed.data });
  }
  return out;
}

function withFlagsForced(report: Report): Report {
  if (report.coverage === undefined) return report;
  return { ...report, coverage: { ...report.coverage, truncated: true, pricingBudgetHit: true } };
}

function checkOne(report: Report): string[] {
  const problems: string[] = [];
  const receipt = buildReceipt(report, report.generatedAt);
  const json = JSON.stringify(receipt, null, 2);
  const md = toMarkdown(receipt);
  const again = buildReceipt(structuredClone(report), report.generatedAt);
  if (JSON.stringify(again, null, 2) !== json) problems.push("receipt.json is not byte-stable");
  if (toMarkdown(again) !== md) problems.push("receipt.md is not byte-stable");

  problems.push(...checkMarkdownNumbers(md, report).map((p) => `(a) ${p}`));
  problems.push(...checkLimitSentences(receipt, md).map((p) => `(b) ${p}`));
  const forced = withFlagsForced(report);
  const forcedReceipt = buildReceipt(forced, forced.generatedAt);
  const forcedMd = toMarkdown(forcedReceipt);
  problems.push(...checkLimitSentences(forcedReceipt, forcedMd).map((p) => `(b, flags forced) ${p}`));
  problems.push(...checkMarkdownNumbers(forcedMd, forced).map((p) => `(a, flags forced) ${p}`));

  const schema = existsSync(SCHEMA_FILE) ? (JSON.parse(readFileSync(SCHEMA_FILE, "utf8")) as Record<string, unknown>) : localReceiptJsonSchema();
  problems.push(...checkJsonSchema(JSON.parse(json), schema).map((p) => `(c) ${p}`));
  problems.push(...checkTraceability(receipt, report).map((p) => `(d) ${p}`));
  return problems;
}

function main(): void {
  const reports = fixtureReports();
  const schemaSource = existsSync(SCHEMA_FILE) ? "public/schema/receipt.v1.json" : "local copy (z.toJSONSchema(ReceiptSchema)); public/schema/receipt.v1.json not present yet";
  console.log(`check:receipt: ${reports.length} fixtures, schema from ${schemaSource}`);
  let failures = 0;
  for (const { name, report } of reports) {
    const problems = checkOne(report);
    failures += problems.length;
    console.log(`${problems.length === 0 ? "PASS" : "FAIL"} ${name}`);
    for (const p of problems.slice(0, 20)) console.log(`  - ${p}`);
    if (problems.length > 20) console.log(`  ... and ${problems.length - 20} more`);
  }
  if (reports.length === 0) {
    console.log("FAIL no report fixtures parsed");
    process.exit(1);
  }
  process.exit(failures === 0 ? 0 : 1);
}

main();

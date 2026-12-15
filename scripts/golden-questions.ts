// pnpm golden:questions (W2.6): can the receipt answer the twelve golden questions (docs/specs/golden-questions.md) from the
// file alone? Structural, offline: builds the receipt of each baked fixture (fixtures/report/*.json with a .meta.json) and
// checks, per question, that the fields an answer needs are present and non-empty, or that the limits block carries the
// refusal sentence. Fails when any cell differs from GOLDEN_EXPECTED (the score in docs/specs/golden-questions-score.md),
// whether worse or better, so the score doc stays true. `--what-if` adds, per proposed field, the cells it would move;
// `--assume=id,id` prints the tally with those proposals together.
// Zero model calls, zero provider calls: fetch is replaced by a thrower before anything runs.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { GOLDEN_EXPECTED } from "@/lib/golden/expected";
import { evaluateQuestion, proposalsOf, statusRank, type Status } from "@/lib/golden/evaluate";
import { GOLDEN_QUESTIONS, PROPOSALS } from "@/lib/golden/questions";
import { buildReceipt } from "@/lib/receipt/build";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import type { Receipt } from "@/lib/receipt/types";
import { reportSchema } from "@/lib/report/types";

globalThis.fetch = (() => {
  throw new Error("golden:questions makes no network calls");
}) as typeof fetch;

const FIXTURES = path.join(process.cwd(), "fixtures/report");
const EXPECTED_FIXTURES = 8;
const QUESTION_COUNT = 12;

interface Fixture {
  readonly short: string;
  readonly address: string;
  readonly receipt: Receipt;
}

function bakedFixtures(problems: string[]): Fixture[] {
  const out: Fixture[] = [];
  for (const file of readdirSync(FIXTURES).sort()) {
    if (!file.endsWith(".meta.json")) continue;
    const address = file.slice(0, -".meta.json".length);
    const reportFile = path.join(FIXTURES, `${address}.json`);
    if (!existsSync(reportFile)) {
      problems.push(`${address}: .meta.json without a report`);
      continue;
    }
    const parsed = reportSchema.safeParse(JSON.parse(readFileSync(reportFile, "utf8")));
    if (!parsed.success) {
      problems.push(`${address}: report does not parse`);
      continue;
    }
    out.push({ short: address.slice(0, 4), address, receipt: buildReceipt(parsed.data, parsed.data.generatedAt) });
  }
  return out;
}

function checkQuestionSet(problems: string[]): void {
  if (GOLDEN_QUESTIONS.length !== QUESTION_COUNT) problems.push(`expected ${QUESTION_COUNT} questions, found ${GOLDEN_QUESTIONS.length}`);
  const ids = new Set(GOLDEN_QUESTIONS.map((q) => q.id));
  if (ids.size !== GOLDEN_QUESTIONS.length) problems.push("question ids are not unique");
  const proposalIds = new Set(PROPOSALS.map((p) => p.id));
  for (const q of GOLDEN_QUESTIONS) {
    if (q.screens.length === 0) problems.push(`${q.id}: names no deck screen`);
    if (q.core.length === 0) problems.push(`${q.id}: has no core need`);
    if (q.refusal.codes.length === 0 || q.refusal.text.trim().length === 0) problems.push(`${q.id}: has no refusal`);
    for (const p of proposalsOf(q, proposalIds)) if (!proposalIds.has(p)) problems.push(`${q.id}: unknown proposal ${p}`);
  }
}

const MARK: Record<Status, string> = { answerable: "answerable", partial: "partial", refuses: "refuses ok", missing: "MISSING" };

function main(): void {
  const problems: string[] = [];
  checkQuestionSet(problems);
  const fixtures = bakedFixtures(problems);
  if (fixtures.length !== EXPECTED_FIXTURES) problems.push(`expected ${EXPECTED_FIXTURES} baked fixtures, found ${fixtures.length}`);
  const missingWallets = BAKED_DEMO_WALLETS.filter((w) => !fixtures.some((f) => f.address === w));
  if (missingWallets.length > 0) problems.push(`baked wallets without a fixture: ${missingWallets.join(", ")}`);

  console.log(`golden:questions: ${GOLDEN_QUESTIONS.length} questions x ${fixtures.length} baked fixtures (${fixtures.map((f) => f.short).join(", ")})\n`);
  const tally: Record<Status, number> = { answerable: 0, partial: 0, refuses: 0, missing: 0 };
  for (const q of GOLDEN_QUESTIONS) {
    console.log(`${q.id}  "${q.text}"`);
    for (const f of fixtures) {
      const e = evaluateQuestion(f.receipt, q);
      tally[e.status] += 1;
      const expected = GOLDEN_EXPECTED[q.id]?.[f.address];
      const verdict = expected === e.status ? "ok" : `EXPECTED ${expected ?? "none"}`;
      const detail = e.status === "refuses" ? `via limit ${e.refusalCode}` : [...e.unmetCore, ...e.unmetFull].join("; ");
      console.log(`  ${f.short}  ${MARK[e.status].padEnd(10)}  ${verdict.padEnd(22)}  ${detail}`);
      if (expected !== e.status) {
        const direction = expected !== undefined && statusRank(e.status) < statusRank(expected) ? "improved" : "regressed";
        problems.push(`${q.id} on ${f.short}: ${direction} to ${e.status} (expected ${expected ?? "none"}); update lib/golden/expected.ts and docs/specs/golden-questions-score.md`);
      }
    }
  }
  console.log(`\ncells: ${tally.answerable} answerable, ${tally.partial} partial, ${tally.refuses} refuse correctly, ${tally.missing} missing`);

  if (process.argv.includes("--what-if")) whatIf(fixtures);
  const assumeArg = process.argv.find((a) => a.startsWith("--assume="));
  if (assumeArg !== undefined) combined(fixtures, assumeArg.slice("--assume=".length).split(","), problems);

  if (problems.length > 0) {
    console.log(`\nFAIL ${problems.length}`);
    for (const p of problems) console.log(`  - ${p}`);
    process.exit(1);
  }
  console.log("\nPASS every cell matches the committed score");
}

/** For each proposal alone: the cells whose status would improve if receipt v1 carried it. */
function whatIf(fixtures: readonly Fixture[]): void {
  console.log("\n--what-if: cells each proposed field would move on its own");
  for (const p of PROPOSALS) {
    const assume = new Set([p.id]);
    const moves: string[] = [];
    for (const q of GOLDEN_QUESTIONS) {
      for (const f of fixtures) {
        const before = evaluateQuestion(f.receipt, q).status;
        const after = evaluateQuestion(f.receipt, q, { assume }).status;
        if (after !== before) moves.push(`${q.id}/${f.short} ${before}->${after}`);
      }
    }
    console.log(`  ${p.id.padEnd(22)} ${p.cost.padEnd(8)} ${String(moves.length).padStart(2)} cells  ${moves.join(", ")}`);
  }
}

/** All the named proposals at once: the tally the receipt would reach if it carried them together. */
function combined(fixtures: readonly Fixture[], ids: readonly string[], problems: string[]): void {
  const known = new Set(PROPOSALS.map((p) => p.id));
  for (const id of ids) if (!known.has(id)) problems.push(`--assume: unknown proposal ${id}`);
  const assume = new Set(ids);
  const tally: Record<Status, number> = { answerable: 0, partial: 0, refuses: 0, missing: 0 };
  for (const q of GOLDEN_QUESTIONS) for (const f of fixtures) tally[evaluateQuestion(f.receipt, q, { assume }).status] += 1;
  console.log(`\n--assume=${ids.join(",")}: ${tally.answerable} answerable, ${tally.partial} partial, ${tally.refuses} refuse correctly, ${tally.missing} missing`);
}

main();

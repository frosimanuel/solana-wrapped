import { describe, expect, it } from "vitest";
import { GOLDEN_EXPECTED } from "@/lib/golden/expected";
import { evaluateQuestion, isNeedMet, proposalsOf, statusRank } from "@/lib/golden/evaluate";
import { GOLDEN_QUESTIONS, PROPOSALS, type GoldenQuestion } from "@/lib/golden/questions";
import { buildReceipt } from "@/lib/receipt/build";
import type { Receipt } from "@/lib/receipt/types";
import { loadReport, MIHAO, WALLETS } from "../receipt/fixtures";

const A28 = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";

function receiptOf(address: string): Receipt {
  const report = loadReport(address);
  return buildReceipt(report, report.generatedAt);
}

function question(id: string): GoldenQuestion {
  const q = GOLDEN_QUESTIONS.find((x) => x.id === id);
  if (q === undefined) throw new Error(`no question ${id}`);
  return q;
}

function withoutAmounts(receipt: Receipt, prefix: string): Receipt {
  return { ...receipt, amounts: receipt.amounts.filter((a) => !a.path.startsWith(prefix)) };
}

function withoutLimit(receipt: Receipt, code: string): Receipt {
  return { ...receipt, limits: receipt.limits.filter((l) => l.code !== code) };
}

describe("golden question set", () => {
  it("has exactly twelve questions with unique ids, in the four groups", () => {
    expect(GOLDEN_QUESTIONS).toHaveLength(12);
    expect(new Set(GOLDEN_QUESTIONS.map((q) => q.id)).size).toBe(12);
    expect(new Set(GOLDEN_QUESTIONS.map((q) => q.group))).toEqual(new Set(["money", "behaviour", "honesty", "forward"]));
  });

  it("references only known proposals, and every proposal is referenced", () => {
    const ids = new Set(PROPOSALS.map((p) => p.id));
    const used = new Set(GOLDEN_QUESTIONS.flatMap((q) => proposalsOf(q, ids)));
    for (const id of used) expect(ids.has(id), id).toBe(true);
    for (const id of ids) expect(used.has(id), id).toBe(true);
  });

  it("has an expected status for every question on every baked wallet", () => {
    for (const q of GOLDEN_QUESTIONS) for (const w of WALLETS) expect(GOLDEN_EXPECTED[q.id]?.[w], `${q.id} ${w}`).toBeDefined();
  });
});

describe("evaluateQuestion on the baked receipts", () => {
  it.each(WALLETS)("never scores below the committed score on %s", (address) => {
    const receipt = receiptOf(address);
    for (const q of GOLDEN_QUESTIONS) {
      const expected = GOLDEN_EXPECTED[q.id]?.[address];
      if (expected === undefined) throw new Error(`no expected status for ${q.id}`);
      expect(statusRank(evaluateQuestion(receipt, q).status), q.id).toBeLessThanOrEqual(statusRank(expected));
    }
  });

  it("answers the biggest win when the receipt names one", () => {
    expect(evaluateQuestion(receiptOf(A28), question("money.win")).status).toBe("answerable");
  });

  it("drops to missing when the win is gone and no limit explains it", () => {
    const receipt = withoutAmounts(receiptOf(A28), "extras.win.");
    expect(receipt.limits.some((l) => l.code === "noBasis")).toBe(false);
    expect(evaluateQuestion(receipt, question("money.win")).status).toBe("missing");
  });

  it("refuses correctly when the win is gone and the noBasis sentence is there", () => {
    const base = withoutAmounts(receiptOf(A28), "extras.win.");
    const receipt = { ...base, limits: [...base.limits, { code: "noBasis", text: "We could not see what you paid." }] };
    const e = evaluateQuestion(receipt, question("money.win"));
    expect(e.status).toBe("refuses");
    expect(e.refusalCode).toBe("noBasis");
  });

  it("does not count a refusal whose sentence is empty", () => {
    const base = withoutAmounts(receiptOf(A28), "extras.win.");
    const receipt = { ...base, limits: [...base.limits, { code: "noBasis", text: "   " }] };
    expect(evaluateQuestion(receipt, question("money.win")).status).toBe("missing");
  });

  it("uses the SOL refusal on the cut report", () => {
    const e = evaluateQuestion(receiptOf(MIHAO), question("money.vsSol"));
    expect(e).toMatchObject({ status: "refuses", refusalCode: "extras.solStory" });
  });

  it("needs a limit sentence for every set coverage flag", () => {
    const receipt = receiptOf(MIHAO);
    expect(evaluateQuestion(receipt, question("honesty.unpriced")).status).toBe("partial");
    expect(evaluateQuestion(withoutLimit(receipt, "pricingBudgetHit"), question("honesty.unpriced")).status).toBe("missing");
    expect(evaluateQuestion(withoutLimit(receipt, "truncated"), question("honesty.historyEnds")).status).toBe("partial");
  });

  it("treats a non-finite amount as absent", () => {
    const receipt = receiptOf(A28);
    const broken = { ...receipt, amounts: receipt.amounts.map((a) => (a.path === "extras.fees.usd" ? { ...a, value: Number.NaN } : a)) };
    expect(isNeedMet(broken, { kind: "amount", path: "extras.fees.usd" })).toBe(false);
  });

  it("matches indexed paths with [] and checks token and date", () => {
    const receipt = receiptOf(MIHAO);
    expect(isNeedMet(receipt, { kind: "amount", path: "extras.counterfactuals[].missedUsd", token: true, date: true })).toBe(true);
    expect(isNeedMet(receipt, { kind: "amount", path: "extras.totals.volumeUsd", token: true })).toBe(false);
  });

  it("meets a proposed need only under --what-if", () => {
    const receipt = receiptOf(A28);
    const q = question("behaviour.worstWeek");
    expect(evaluateQuestion(receipt, q).status).toBe("refuses");
    expect(evaluateQuestion(receipt, q, { assume: new Set(["dailyResult"]) }).status).toBe("answerable");
  });

  it("counts an unmeasured field only with its sentence", () => {
    const receipt = receiptOf(A28);
    const bare: Receipt = { ...receipt, unmeasured: [] };
    expect(evaluateQuestion(bare, question("behaviour.worstWeek")).status).toBe("missing");
    expect(evaluateQuestion(bare, question("money.fees")).status).toBe("partial");
    const blank: Receipt = { ...receipt, unmeasured: (receipt.unmeasured ?? []).map((u) => ({ ...u, text: " " })) };
    expect(evaluateQuestion(blank, question("behaviour.worstWeek")).status).toBe("missing");
    expect(evaluateQuestion(blank, question("money.fees")).status).toBe("partial");
  });

  it.each(WALLETS)("%s: fees answerable, worst week a correct refusal", (address) => {
    const receipt = receiptOf(address);
    expect(evaluateQuestion(receipt, question("money.fees")).status).toBe("answerable");
    const worst = evaluateQuestion(receipt, question("behaviour.worstWeek"));
    expect(worst.status).toBe("refuses");
    expect(worst.refusalCode).toBe("extras.rhythm.dailyResultUsd");
  });

  it("drops forward.change to partial without the median hold", () => {
    const receipt = receiptOf(A28);
    expect(evaluateQuestion(receipt, question("forward.change")).status).toBe("answerable");
    expect(evaluateQuestion(withoutAmounts(receipt, "extras.holds."), question("forward.change")).status).toBe("partial");
  });
});

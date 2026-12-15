import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ASK_FIGURES, figuresFor, findFigure, type AskFigure } from "@/lib/ask/figures";
import {
  ASK_ADDRESSES,
  askTranscriptsSchema,
  loadAskTranscripts,
  toolCallSummary,
  toolCalls,
  usedMcp,
} from "@/lib/ask/transcripts";
import { buildReceipt } from "@/lib/receipt/build";
import type { Receipt, ReceiptAmount } from "@/lib/receipt/types";
import { RECEIPT_VERSION } from "@/lib/receipt/types";
import { readLimits } from "@/lib/report/constants";
import { loadDemoReport } from "@/lib/report/demo";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const ZCAT = "6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe";
const QUESTIONS = [
  "Where did my money go in 2026?",
  "Which sale cost me the most, and how do you know?",
  "Which of my tokens died, and when?",
] as const;

/** The receipt the repo builds today from the baked report, exactly as /api/receipt and the MCP server build it. */
function receiptOf(address: string): Receipt {
  const report = loadDemoReport(address, readLimits(process.env));
  if (report === null) throw new Error(`no baked report for ${address}`);
  return buildReceipt(report, report.generatedAt, "en");
}

interface AutopsyToken {
  readonly mint: string;
  readonly firstSeenDay: string;
  readonly lastTradingDay: string;
}
const AUTOPSY = JSON.parse(readFileSync("public/data/token-deaths.v1.json", "utf8")) as {
  readonly tokens: readonly AutopsyToken[];
};

/** The number written in a figure ("$1,066.81×" → 1066.81) and how many decimals it shows. */
function writtenNumber(text: string): { readonly value: number; readonly decimals: number } {
  const m = /\d[\d,]*(?:\.(\d+))?/.exec(text);
  if (m === null) throw new Error(`no number in ${text}`);
  return { value: Number(m[0].replace(/,/g, "")), decimals: m[1]?.length ?? 0 };
}

/** The amount as the answer would write it: shares as percents, signs dropped (the answer words the sign: "lost", "−"). */
function shownValue(amount: ReceiptAmount, decimals: number): number {
  const scaled = amount.unit === "share" ? amount.value * 100 : amount.value;
  return Number(Math.abs(scaled).toFixed(decimals));
}

describe("ask transcripts loader", () => {
  it("loads both captured wallets and returns null for any other", () => {
    expect([...ASK_ADDRESSES].sort()).toEqual([MIHAO, ZCAT].sort());
    expect(loadAskTranscripts(MIHAO)?.address).toBe(MIHAO);
    expect(loadAskTranscripts("28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K")).toBeNull();
  });

  it.each([MIHAO, ZCAT])("%s: the fixture file parses and states how it was captured", (address) => {
    const raw: unknown = JSON.parse(readFileSync(`fixtures/ask/${address}.json`, "utf8"));
    const file = askTranscriptsSchema.parse(raw);
    expect(file.receiptFormatVersion).toBe(RECEIPT_VERSION);
    expect(file.capturedOn).toBe("2026-12-15");
    expect(file.mcpServer).toBe("https://solana-wrapped-rosy.vercel.app/api/mcp");
    expect(file.transcripts.map((t) => t.question)).toEqual([...QUESTIONS]);
  });

  it.each([MIHAO, ZCAT])("%s: every answer came through our MCP server", (address) => {
    const file = loadAskTranscripts(address);
    if (file === null) throw new Error("missing");
    for (const t of file.transcripts) {
      expect(t.prompt).toBe(`My Solana wallet is ${address}. ${t.question}`);
      expect(usedMcp(t)).toBe(true);
      const first = toolCalls(t)[0];
      expect(first?.name).toBe("mcp__solana-wrapped__get_receipt");
      expect(first?.input.address).toBe(address);
      expect(t.answer.trim().length).toBeGreaterThan(200);
    }
  });

  it("summarises a tool call without the machine's file paths", () => {
    const file = loadAskTranscripts(ZCAT);
    const calls = file?.transcripts.flatMap(toolCalls) ?? [];
    const summaries = calls.map(toolCallSummary);
    expect(summaries[0]).toBe("get_receipt · address: 6rq8…cMhe");
    expect(summaries.some((s) => s.startsWith("Read · the saved receipt, lines "))).toBe(true);
    expect(summaries.join("\n")).not.toMatch(/\/tmp|\/home/);
  });
});

describe("ask transcript figures match the receipt", () => {
  it("annotates every captured transcript", () => {
    for (const address of ASK_ADDRESSES) {
      for (const t of loadAskTranscripts(address)?.transcripts ?? []) {
        expect(figuresFor(address, t.id).length, `${address} ${t.id}`).toBeGreaterThan(0);
      }
    }
  });

  const cases: [string, string, AskFigure][] = Object.entries(ASK_FIGURES).flatMap(([address, byId]) =>
    Object.entries(byId).flatMap(([id, figures]) => figures.map((f): [string, string, AskFigure] => [address, id, f])),
  );

  it.each(cases)("%s %s: %j", (address, id, figure) => {
    const transcript = loadAskTranscripts(address)?.transcripts.find((t) => t.id === id);
    if (transcript === undefined) throw new Error(`no transcript ${id}`);
    expect(findFigure(transcript.answer, figure.text), "the figure is in the verbatim answer").not.toBe(-1);

    if (figure.kind === "autopsy") {
      const token = AUTOPSY.tokens.find((t) => t.mint === figure.mint);
      expect(token, "the token is in the autopsy dataset").toBeDefined();
      expect(figure.text.startsWith(token?.[figure.field] ?? "?")).toBe(true);
      return;
    }

    const receipt = receiptOf(address);
    if (figure.kind === "limit") {
      const line = receipt.limits.find((l) => l.code === figure.code);
      expect(line, `limit ${figure.code}`).toBeDefined();
      for (const n of figure.text.match(/\d[\d,]*/g) ?? []) expect(line?.text).toContain(n);
      return;
    }

    const amount = receipt.amounts.find((a) => a.path === figure.path);
    expect(amount, `amount ${figure.path}`).toBeDefined();
    if (amount === undefined) return;
    if (figure.field === "date") {
      expect(amount.date).toBe(figure.text);
      return;
    }
    const written = writtenNumber(figure.text);
    expect(shownValue(amount, written.decimals)).toBe(written.value);
  });
});

describe("findFigure", () => {
  it("matches whole figures only", () => {
    expect(findFigure("held for 30 days", "0 days")).toBe(-1);
    expect(findFigure("median 0 days", "0 days")).toBe(7);
    expect(findFigure("$14,407.08 lost", "$14,407")).toBe(-1);
    expect(findFigure("−$1,751.96 on", "$1,751.96")).toBe(1);
    expect(findFigure("5 days. Then", "5 days")).toBe(0);
    expect(findFigure("absent", "$1")).toBe(-1);
  });
});

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { reportSchema, type Report } from "@/lib/report/types";
import { compareReports, type VersusResult, type VersusRound } from "@/lib/versus/compare";
import { duelLabel, duelScore, duelShareText, postOnXHref } from "@/lib/versus/share-text";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const SNIPER = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const QUIET = "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS";

function load(address: string): Report {
  const raw: unknown = JSON.parse(readFileSync(path.join(process.cwd(), "fixtures/report", `${address}.json`), "utf8"));
  return reportSchema.parse(raw);
}

function round(over: Partial<VersusRound>): VersusRound {
  return {
    id: "trades",
    title: "Who traded more",
    a: { value: 1, text: "1 swap" },
    b: { value: 1, text: "1 swap" },
    winner: "tie",
    line: "",
    award: null,
    roast: null,
    sources: ["helius"],
    ...over,
  };
}

describe("duel share text (built from the page's own strings)", () => {
  it("reads mihao vs FKey exactly as the brief and the books have it", () => {
    const result = compareReports(load(MIHAO), load(FKEY));
    expect(duelShareText(result)).toBe("5 : 1. BUTTON MASHER vs WEEKEND TOURIST. Who had the worse 2026 on Solana?");
  });

  it("reads the Sniper vs the Quiet One from their own rounds", () => {
    const result = compareReports(load(SNIPER), load(QUIET));
    expect(duelShareText(result)).toBe("5 : 0. BUTTON MASHER vs EXIT LIQUIDITY. Who had the worse 2026 on Solana?");
  });

  it("takes each side's first label in round order: an award it won or a roast it took", () => {
    const result = compareReports(load(FKEY), load(QUIET));
    // FKey wins trades (Button Masher); the Quiet One wins active days (Never Logs Off) before any roast lands on it.
    expect(duelLabel(result, "a")).toBe("BUTTON MASHER");
    expect(duelLabel(result, "b")).toBe("NEVER LOGS OFF");
    expect(duelScore(result)).toBe("4 : 1");
  });

  it("falls back to the handle when no round labels a side", () => {
    const base = compareReports(load(MIHAO), load(FKEY));
    const result: VersusResult = {
      ...base,
      rounds: [round({ winner: "tie" }), round({ id: "volume", winner: "a", award: "Whale Energy", roast: null })],
      score: { a: 1, b: 0 },
    };
    expect(duelLabel(result, "a")).toBe("WHALE ENERGY");
    expect(duelLabel(result, "b")).toBe(base.b.handle);
  });

  it("speaks in no first person", () => {
    for (const [x, y] of [[MIHAO, FKEY], [SNIPER, QUIET], [FKEY, SNIPER]] as const) {
      expect(duelShareText(compareReports(load(x), load(y)))).not.toMatch(/\b(I|me|my|mine|we|our)\b/i);
    }
  });

  it("builds an X compose link carrying the same text and URL", () => {
    const href = postOnXHref("5 : 1. A vs B. Who?", "https://example.test/vs/a/b");
    const url = new URL(href);
    expect(url.origin + url.pathname).toBe("https://x.com/intent/post");
    expect(url.searchParams.get("text")).toBe("5 : 1. A vs B. Who?");
    expect(url.searchParams.get("url")).toBe("https://example.test/vs/a/b");
  });
});

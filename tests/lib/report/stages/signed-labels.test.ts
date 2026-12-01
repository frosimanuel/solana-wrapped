import { describe, expect, it } from "vitest";
import balanceChanged from "@/fixtures/helius/hq48-balancechanged-airdrops-full.json";
import pumpswap from "@/fixtures/helius/hq48-pumpswap-full.json";
import pumpswapParsed from "@/fixtures/helius/hq48-pumpswap-parsed-events.json";
import { createMemoryCache } from "@/lib/cache/memory";
import type { FullPage, FullRequest, HeliusFullTransaction, ParseResult, ParsedEventEntry } from "@/lib/clients/helius";
import { fetchWalletTransactions, isSignedByWallet, type FetchClient } from "@/lib/report/stages/helius-fetch";
import { normalizeTransactions } from "@/lib/report/stages/normalize";

// D-014: only wallet-signed transactions go to Parsed Events. Measured on the densest committed fixtures.
const WALLET = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";
const txs = [...pumpswap.result.data, ...balanceChanged.result.data] as unknown as HeliusFullTransaction[];
const parsedAll = pumpswapParsed as unknown as ParsedEventEntry[];

function clientFor(all: readonly HeliusFullTransaction[], sent: string[][]): FetchClient {
  return {
    async getTransactionsForAddress(request: FullRequest): Promise<FullPage> {
      const data = all.filter((t) => t.blockTime >= (request.startTime ?? 0) && t.blockTime <= (request.endTime ?? Infinity));
      return { data, paginationToken: null, credits: 1, malformed: 0 };
    },
    async parseTransactions(signatures: readonly string[]): Promise<ParseResult> {
      sent.push([...signatures]);
      const entries = parsedAll.filter((p) => signatures.includes(p.signature));
      return { entries, calls: Math.ceil(signatures.length / 60), credits: null };
    },
  };
}

describe("isSignedByWallet", () => {
  it("is true for the pumpswap fixture's swaps and false for third-party transactions", () => {
    const signed = txs.filter((t) => isSignedByWallet(t, WALLET));
    expect(pumpswap.result.data.length).toBe(8);
    expect(signed.length).toBe(5);
    expect(balanceChanged.result.data.every((t) => !isSignedByWallet(t as unknown as HeliusFullTransaction, WALLET))).toBe(true);
  });
});

describe("labels for signed transactions only", () => {
  it("sends only signed signatures to the parser", async () => {
    const sent: string[][] = [];
    const blockTimes = txs.map((t) => t.blockTime);
    await fetchWalletTransactions(
      WALLET,
      { client: clientFor(txs, sent), cache: createMemoryCache(), now: () => (Math.max(...blockTimes) + 10) * 1000 },
      { from: Math.min(...blockTimes), to: Math.max(...blockTimes) },
    );
    const sentFlat = sent.flat();
    expect(sentFlat.length).toBe(5);
    expect(sentFlat.length).toBeLessThan(txs.length);
  });

  it("loses no swap label: normalized swaps equal the all-labeled run", () => {
    const signedSet = new Set(txs.filter((t) => isSignedByWallet(t, WALLET)).map((t) => t.transaction.signatures[0]));
    const labeledAll = txs.map((tx) => ({ tx, parsed: parsedAll.find((p) => p.signature === tx.transaction.signatures[0]) ?? null }));
    const labeledSigned = labeledAll.map((i) => ({ tx: i.tx, parsed: signedSet.has(i.tx.transaction.signatures[0] as string) ? i.parsed : null }));
    const swapsOf = (inputs: typeof labeledAll) => normalizeTransactions(inputs, WALLET).events.filter((e) => e.kind === "swap");
    expect(swapsOf(labeledSigned)).toEqual(swapsOf(labeledAll));
    expect(swapsOf(labeledAll).length).toBeGreaterThan(0);
  });
});

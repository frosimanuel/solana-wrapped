import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fullTransactionSchema, type HeliusFullTransaction, type ParsedEventEntry } from "@/lib/clients/helius";
import { isSignedByWallet, slimParsedEntry, slimTransaction } from "@/lib/report/stages/helius-fetch";
import { normalizeTransactions, type NormalizeInput } from "@/lib/report/stages/normalize";

// Busy-wallet lane: the month cache and the job blobs keep a slim projection of each transaction (only what normalize
// reads), never the full jsonParsed transaction. The projection must normalize to exactly the same events.

const HQ48 = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";
const GXDC = "GxDC9e7SP9mzhDo4re5HbpLa2RW7gB9DtmThx4i4pXSq";
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";

function load(name: string): unknown {
  return JSON.parse(readFileSync(`fixtures/helius/${name}`, "utf8"));
}

function inputsFor(full: string, parsedName: string | null): NormalizeInput[] {
  const parsed = (parsedName === null ? [] : load(parsedName)) as ParsedEventEntry[];
  const envelope = load(full) as { result: { data: unknown[] } };
  return envelope.result.data.map((raw: unknown) => {
    const tx = fullTransactionSchema.parse(raw);
    const signature = tx.transaction.signatures[0];
    return { tx, parsed: parsed.find((e) => e.signature === signature) ?? null };
  });
}

function slimmed(inputs: readonly NormalizeInput[], wallet: string): NormalizeInput[] {
  // Through JSON, as the cache stores it.
  return inputs.map((i) =>
    JSON.parse(JSON.stringify({ tx: slimTransaction(i.tx, wallet), parsed: i.parsed === null ? null : slimParsedEntry(i.parsed) })) as NormalizeInput,
  );
}

const CASES: readonly (readonly [string, string, string | null, string])[] = [
  ["hq48 pumpswap", "hq48-pumpswap-full.json", "hq48-pumpswap-parsed-events.json", HQ48],
  ["hq48 airdrops", "hq48-balancechanged-airdrops-full.json", null, HQ48],
  ["gxdc jupiter 4-hop", "gxdc-jupiter-4hop-full.json", "gxdc-jupiter-4hop-parsed-events.json", GXDC],
  ["gxdc failed swap", "gxdc-failed-swap-full.json", null, GXDC],
  ["fkey pump.fun", "fkey-pumpfun-full.json", "fkey-pumpfun-parsed-events.json", FKEY],
  // A wallet that is not in these transactions at all: nothing of its own survives, and nothing changes.
  ["hq48 txs seen from fkey", "hq48-pumpswap-full.json", "hq48-pumpswap-parsed-events.json", FKEY],
];

describe("slim transaction projection", () => {
  it.each(CASES)("%s normalizes to the same events and drop counts", (_name, full, parsed, wallet) => {
    const inputs = inputsFor(full, parsed);
    expect(normalizeTransactions(slimmed(inputs, wallet), wallet)).toEqual(normalizeTransactions(inputs, wallet));
  });

  it.each(CASES)("%s keeps the signer test and the version", (_name, full, parsed, wallet) => {
    const inputs = inputsFor(full, parsed);
    const slim = slimmed(inputs, wallet);
    expect(slim.map((i) => isSignedByWallet(i.tx, wallet))).toEqual(inputs.map((i) => isSignedByWallet(i.tx, wallet)));
    expect(slim.map((i) => i.tx.version)).toEqual(inputs.map((i) => i.tx.version));
    expect(slim.map((i) => i.tx.blockTime)).toEqual(inputs.map((i) => i.tx.blockTime));
  });

  it("still parses as a full transaction (the month cache is read back through the same type)", () => {
    for (const input of inputsFor("gxdc-jupiter-4hop-full.json", null)) {
      expect(fullTransactionSchema.safeParse(slimTransaction(input.tx, GXDC)).success).toBe(true);
    }
  });

  it("is at least 10 times smaller than the full transaction plus its Parsed Events entry", () => {
    const all = [
      ...inputsFor("hq48-pumpswap-full.json", "hq48-pumpswap-parsed-events.json").map((i) => [i, HQ48] as const),
      ...inputsFor("gxdc-jupiter-4hop-full.json", "gxdc-jupiter-4hop-parsed-events.json").map((i) => [i, GXDC] as const),
      ...inputsFor("fkey-pumpfun-full.json", "fkey-pumpfun-parsed-events.json").map((i) => [i, FKEY] as const),
    ];
    let fullBytes = 0;
    let slimBytes = 0;
    for (const [input, wallet] of all) {
      fullBytes += JSON.stringify(input).length;
      slimBytes += JSON.stringify({ tx: slimTransaction(input.tx, wallet), parsed: input.parsed === null ? null : slimParsedEntry(input.parsed) }).length;
    }
    console.info(`[slim] ${all.length} fixture transactions: full ${fullBytes} bytes, slim ${slimBytes} bytes`);
    expect(slimBytes * 10).toBeLessThan(fullBytes);
  });

  it("keeps an inner-swap count, not the inner swaps", () => {
    const [input] = inputsFor("gxdc-jupiter-4hop-full.json", "gxdc-jupiter-4hop-parsed-events.json");
    const parsed = input?.parsed as ParsedEventEntry;
    const slim = slimParsedEntry(parsed);
    expect(slim.parsed?.summary?.parsedData?.inner_swaps?.length).toBe(parsed.parsed?.summary?.parsedData?.inner_swaps?.length);
    expect(JSON.stringify(slim).length).toBeLessThan(1000);
  });

  it("type-checks as a HeliusFullTransaction", () => {
    const [input] = inputsFor("fkey-pumpfun-full.json", null);
    const slim: HeliusFullTransaction = slimTransaction((input as NormalizeInput).tx, FKEY);
    expect(slim.transaction.signatures).toHaveLength(1);
  });
});

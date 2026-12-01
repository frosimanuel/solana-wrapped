import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fullTransactionSchema, type ParsedEventEntry } from "@/lib/clients/helius";
import { normalizeTransactions, type NormalizeInput } from "@/lib/report/stages/normalize";
import { formatUnits, type WalletEvent } from "@/lib/report/stages/events";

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

function bySig(events: readonly WalletEvent[], prefix: string): WalletEvent {
  const found = events.find((e) => e.signature.startsWith(prefix));
  if (found === undefined) throw new Error(`no event ${prefix}`);
  return found;
}

describe("formatUnits", () => {
  it("trims zeros and keeps sign", () => {
    expect(formatUnits(BigInt(1500000000), 9)).toBe("1.5");
    expect(formatUnits(BigInt(-5), 9)).toBe("-0.000000005");
    expect(formatUnits(BigInt(2000000000), 9)).toBe("2");
  });
});

describe("normalizeTransactions on fixtures", () => {
  it("pumpswap sells and buy for Hq48 use wallet deltas", () => {
    const result = normalizeTransactions(inputsFor("hq48-pumpswap-full.json", "hq48-pumpswap-parsed-events.json"), HQ48);
    const buy = bySig(result.events, "4zq78ukh");
    expect(buy.kind).toBe("swap");
    if (buy.kind === "swap") {
      expect(buy.tokenIn?.amount).toBe("80.7045069");
      expect(buy.tokenIn?.mint).toBe("So11111111111111111111111111111111111111112");
      expect(buy.tokenOut?.amount).toBe("32216508.929771");
      expect(buy.protocol).toBe("pump_fun_amm");
      expect(buy.attribution).toBe("summary");
      expect(buy.feeLamports).toBe(15000);
    }
    const sell1 = bySig(result.events, "UHihPi9u");
    if (sell1.kind !== "swap") throw new Error("expected swap");
    expect(sell1.tokenIn?.amount).toBe("1280419.565225");
    expect(sell1.tokenOut?.amount).toBe("18.677665365");
    const sell2 = bySig(result.events, "3uu6xd5J");
    if (sell2.kind !== "swap") throw new Error("expected swap");
    expect(sell2.tokenIn?.amount).toBe("1192873.186514");
    expect(sell2.tokenOut?.amount).toBe("18.879266317");
    expect(sell2.attribution).toBe("none");
  });

  it("classifies SOL transfers and drops dust", () => {
    const result = normalizeTransactions(inputsFor("hq48-pumpswap-full.json", "hq48-pumpswap-parsed-events.json"), HQ48);
    const incoming = bySig(result.events, "JCs2viYb");
    expect(incoming.kind).toBe("transfer_in");
    if (incoming.kind === "transfer_in") expect(incoming.asset.amount).toBe("100");
    expect(bySig(result.events, "3DVvpDgg").kind).toBe("transfer_out");
    expect(result.dropped.dust).toBe(2);
    expect(result.events).toHaveLength(6);
  });

  it("flags unsolicited token receipts as heuristic airdrops", () => {
    const result = normalizeTransactions(inputsFor("hq48-balancechanged-airdrops-full.json", null), HQ48);
    const airdrop = bySig(result.events, "2cd2sbUF");
    expect(airdrop.kind).toBe("airdrop");
    if (airdrop.kind === "airdrop") {
      expect(airdrop.heuristic).toBe(true);
      expect(airdrop.asset.amount).toBe("1000");
      expect(airdrop.feeLamports).toBe(0);
    }
  });

  it("collapses a circular Jupiter route to its net result", () => {
    const result = normalizeTransactions(inputsFor("gxdc-jupiter-4hop-full.json", "gxdc-jupiter-4hop-parsed-events.json"), GXDC);
    const swap = result.events[0];
    if (swap?.kind !== "swap") throw new Error("expected swap");
    expect(swap.circular).toBe(true);
    expect(swap.tokenIn?.amount).toBe("0");
    expect(swap.tokenOut?.amount).toBe("0.000012185");
    expect(swap.protocol).toBe("jupiter");
    expect(swap.feeLamports).toBe(5073);
  });

  it("keeps failed swaps with null legs and the fee", () => {
    const result = normalizeTransactions(inputsFor("gxdc-failed-swap-full.json", null), GXDC);
    expect(result.events).toHaveLength(2);
    for (const event of result.events) {
      expect(event.failed).toBe(true);
      if (event.kind !== "swap") throw new Error("expected swap");
      expect(event.tokenIn).toBeNull();
      expect(event.tokenOut).toBeNull();
    }
    expect(result.events[0]?.feeLamports).toBe(5039);
  });

  it("pump.fun buy and sell for FKey exclude the fee, failed row kept", () => {
    const result = normalizeTransactions(inputsFor("fkey-pumpfun-full.json", "fkey-pumpfun-parsed-events.json"), FKEY);
    const buy = bySig(result.events, "3YwqVRnE");
    if (buy.kind !== "swap") throw new Error("expected swap");
    expect(buy.tokenIn?.amount).toBe("1.49634848");
    expect(buy.tokenOut?.amount).toBe("24702214.937114");
    const sell = bySig(result.events, "5imGWXqu");
    if (sell.kind !== "swap") throw new Error("expected swap");
    expect(sell.tokenIn?.amount).toBe("24702214.937114");
    expect(sell.tokenOut?.amount).toBe("1.115264817");
    expect(bySig(result.events, "KQFPxy6B").failed).toBe(true);
  });

  it("marks attribution delta when the summary names another actor", () => {
    const inputs = inputsFor("fkey-pumpfun-full.json", "fkey-pumpfun-parsed-events.json");
    const patched = inputs.map((input) => {
      if (input.parsed?.parsed?.summary === undefined || input.parsed.parsed.summary === null) return input;
      const summary = { ...input.parsed.parsed.summary, description: `${HQ48} swapped something` };
      return { ...input, parsed: { ...input.parsed, parsed: { ...input.parsed.parsed, summary } } };
    });
    const result = normalizeTransactions(patched, FKEY);
    const buy = bySig(result.events, "3YwqVRnE");
    if (buy.kind !== "swap") throw new Error("expected swap");
    expect(buy.attribution).toBe("delta");
    expect(buy.tokenIn?.amount).toBe("1.49634848");
  });
});

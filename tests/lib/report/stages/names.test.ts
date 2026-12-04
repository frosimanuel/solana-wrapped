// D-062: every mint shown on screen carries a real name. Pure helpers plus the Helius naming pass.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { HeliusClient } from "@/lib/clients/helius";
import { NATIVE_SOL_MINT, WSOL_MINT, applyNames, nameUnnamed, shortMint, unnamedMints } from "@/lib/report/stages/names";

const M1 = "353bt7pHmW4mUXzaPvq3WGCpfaJMNoSHRtpKsqdbpump";
const M2 = "2DNCgyXQEEgKLBqPtaAjb4cyQiYFhsMqTzhcmzhbpump";

function sample(): Record<string, unknown> {
  return {
    extras: {
      lastSwap: { date: "2026-12-01", token: { symbol: shortMint(M1), mint: M1 } },
      topTokens: [
        { token: { symbol: "WIF", mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" }, swaps: 5 },
        { token: { symbol: shortMint(M2), mint: M2 }, swaps: 3 },
        { token: { symbol: shortMint(M1), mint: M1 }, swaps: 3 },
      ],
      holdings: { top: [{ token: { symbol: shortMint(NATIVE_SOL_MINT), mint: NATIVE_SOL_MINT }, valueUsd: 4 }] },
    },
    sections: [{ kind: "graveyard", tokens: [{ mint: M2, symbol: shortMint(M2), deathDate: "2026-10-06" }] }],
  };
}

describe("unnamedMints", () => {
  it("lists each mint whose symbol is its own truncated form, once, in first-seen order, and skips native SOL and wSOL", () => {
    const r = sample();
    expect(unnamedMints(r)).toEqual([M1, M2]);
    (r.extras as { topTokens: unknown[] }).topTokens.push({ token: { symbol: shortMint(WSOL_MINT), mint: WSOL_MINT }, swaps: 1 });
    expect(unnamedMints(r)).toEqual([M1, M2]);
  });

  it("does not list a mint that already has a real name, even a short one", () => {
    expect(unnamedMints({ token: { symbol: "SI", mint: M1 } })).toEqual([]);
  });
});

describe("applyNames", () => {
  it("patches every token ref and graveyard row of a named mint, and maps native SOL and wSOL to SOL with no lookup", () => {
    const patched = applyNames(sample(), { [M1]: "Thalie", [M2]: "CI" }) as ReturnType<typeof sample>;
    expect(JSON.stringify(patched)).not.toContain("…");
    const extras = patched.extras as { lastSwap: { token: { symbol: string } }; holdings: { top: { token: { symbol: string } }[] } };
    expect(extras.lastSwap.token.symbol).toBe("Thalie");
    expect(extras.holdings.top[0]?.token.symbol).toBe("SOL");
    expect((patched.sections as { tokens: { symbol: string }[] }[])[0]?.tokens[0]?.symbol).toBe("CI");
  });

  it("changes only symbol fields (a structural diff of the two JSON trees)", () => {
    const before = sample();
    const after = applyNames(before, { [M1]: "Thalie", [M2]: "CI" });
    const strip = (o: unknown): unknown => JSON.parse(JSON.stringify(o, (k, v: unknown) => (k === "symbol" ? "_" : v)));
    expect(strip(after)).toEqual(strip(before));
  });

  it("leaves a mint with no name as it was, and does not mutate its input", () => {
    const before = sample();
    const copy = structuredClone(before);
    const after = applyNames(before, {});
    expect(before).toEqual(copy);
    expect(unnamedMints(after)).toEqual([M1, M2]);
  });
});

function fakeHelius(names: Record<string, { symbol: string; name: string }>, fail = false): { client: Pick<HeliusClient, "getAssetBatch">; asked: string[][] } {
  const asked: string[][] = [];
  return {
    asked,
    client: {
      async getAssetBatch(mints: readonly string[]) {
        asked.push([...mints]);
        if (fail) throw new Error("helius down");
        return names;
      },
    },
  };
}

describe("nameUnnamed", () => {
  it("asks Helius once for all unnamed mints, never for native SOL, and returns the patched report", async () => {
    const { client, asked } = fakeHelius({ [M1]: { symbol: "Thalie", name: "Thalie Mae" }, [M2]: { symbol: "CI", name: "Charity Inu" } });
    const out = await nameUnnamed(sample(), client);
    expect(asked).toEqual([[M1, M2]]);
    expect(unnamedMints(out.report)).toEqual([]);
    expect(out.named).toBe(2);
  });

  it("makes no call when every mint is named", async () => {
    const { client, asked } = fakeHelius({});
    await nameUnnamed({ token: { symbol: "SI", mint: M1 } }, client);
    expect(asked).toEqual([]);
  });

  it("a lookup failure keeps the short mint and never throws", async () => {
    const { client } = fakeHelius({}, true);
    const out = await nameUnnamed(sample(), client);
    expect(unnamedMints(out.report)).toEqual([M1, M2]);
    expect(out.named).toBe(0);
  });

  it("sanitizes what the chain says (an airdrop can name itself anything)", async () => {
    const { client } = fakeHelius({ [M1]: { symbol: "visit scam.xyz now", name: "x" }, [M2]: { symbol: "CI", name: "Charity Inu" } });
    const out = await nameUnnamed(sample(), client);
    expect(JSON.stringify(out.report)).not.toContain("scam.xyz");
  });
});

describe("the baked fixtures after the names pass (D-062)", () => {
  const files = readdirSync("fixtures/report").filter((f) => f.endsWith(".json") && !f.endsWith(".meta.json"));

  it("covers all four baked wallets", () => {
    expect(files.length).toBeGreaterThanOrEqual(4);
  });

  it.each(files)("%s shows no truncated mint as a name", (file) => {
    const report = JSON.parse(readFileSync(`fixtures/report/${file}`, "utf8")) as unknown;
    expect(unnamedMints(report)).toEqual([]);
  });
});

// demo:bake --nfts-only: patches one baked fixture with extras.nfts, offline (injected fake client, no network).
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AssetsByOwnerPage, HeliusClient } from "@/lib/clients/helius";
import { BudgetExceededError } from "@/lib/clients/fetch-with-budget";
import { NFTS_PATCH_CALLS_PER_WALLET, NftsPatchError, patchNftsFixture, patchNftsTargets } from "@/lib/report/demo-bake";
import { reportSchema } from "@/lib/report/types";

const ADDRESS = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const NOW = Date.UTC(2026, 11, 14, 10);
const FIXTURES = path.resolve(process.cwd(), "fixtures/report");

let from: string;
let out: string;
beforeEach(() => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "nfts-patch-"));
  from = path.join(dir, "from");
  out = path.join(dir, "out");
  mkdirSync(from);
  for (const name of [`${ADDRESS}.json`, `${ADDRESS}.meta.json`]) copyFileSync(path.join(FIXTURES, name), path.join(from, name));
});
afterEach(() => rmSync(path.dirname(from), { recursive: true, force: true }));

function client(result: AssetsByOwnerPage | Error): Pick<HeliusClient, "getAssetsByOwner" | "usage"> {
  let calls = 0;
  return {
    async getAssetsByOwner() {
      calls += 1;
      if (result instanceof Error) throw result;
      return result;
    },
    usage: () => ({ calls, credits: 0, parsedEventsCalls: 0 }),
  };
}

const PAGE: AssetsByOwnerPage = {
  items: [
    { id: "n1", interface: "V1_NFT", grouping: [{ group_key: "collection", group_value: "C1", verified: true, collection_metadata: { name: "Apes" } }] },
    { id: "n2", interface: "V1_NFT", grouping: [{ group_key: "collection", group_value: "C1", verified: true }] },
  ],
  malformed: 0,
  limit: 1000,
  full: false,
};

function read(dir: string, name: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path.join(dir, name), "utf8")) as Record<string, unknown>;
}

function without(obj: Record<string, unknown>, keys: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([key]) => !keys.includes(key)));
}

describe("patchNftsFixture", () => {
  it("sets extras.nfts and changes nothing else but extras.nfts, punchlines and metrics", async () => {
    const before = read(from, `${ADDRESS}.json`);
    const result = await patchNftsFixture(ADDRESS, { fromDir: from, outDir: out, client: client(PAGE), now: () => NOW });
    expect(result).toMatchObject({ patched: true, calls: 1 });
    const after = read(out, `${ADDRESS}.json`);
    const nfts = (after.extras as Record<string, unknown>).nfts;
    expect(nfts).toEqual({ count: 2, compressed: 0, topCollection: { id: "C1", name: "Apes", count: 2 }, collections: 1, largestCollection: 2, asOf: new Date(NOW).toISOString() });
    const extrasBefore = before.extras as Record<string, unknown>;
    const extrasAfter = without(after.extras as Record<string, unknown>, ["nfts"]);
    expect(extrasAfter).toEqual(extrasBefore);
    expect(without(after, ["extras", "punchlines", "metrics", "bestMoment"])).toEqual(without(before, ["extras", "punchlines", "metrics", "bestMoment"]));
    expect(reportSchema.safeParse(after).success).toBe(true);
    const meta = read(out, `${ADDRESS}.meta.json`);
    expect(meta).toMatchObject({ address: ADDRESS, nftsPatchedAt: new Date(NOW).toISOString(), nftsCalls: 1 });
    expect(without(meta, ["nftsPatchedAt", "nftsCalls"])).toEqual(read(from, `${ADDRESS}.meta.json`));
  });

  it("writes the fixture without extras.nfts, and says why, when the page cannot be trusted", async () => {
    const cases: ReadonlyArray<readonly [AssetsByOwnerPage, string]> = [
      [{ ...PAGE, full: true }, "page full"],
      [{ ...PAGE, malformed: 1 }, "malformed items"],
    ];
    for (const [page, reason] of cases) {
      const result = await patchNftsFixture(ADDRESS, { fromDir: from, outDir: out, client: client(page), now: () => NOW });
      expect(result).toMatchObject({ patched: false, reason });
      const after = read(out, `${ADDRESS}.json`);
      expect((after.extras as Record<string, unknown>).nfts).toBeUndefined();
      const before = read(from, `${ADDRESS}.json`);
      expect(without(after, ["punchlines", "metrics", "bestMoment"])).toEqual(without(before, ["punchlines", "metrics", "bestMoment"]));
    }
  });

  it("throws and writes nothing when the DAS call fails (budget, HTTP, key): never a silent fixture without NFT data", async () => {
    for (const error of [new BudgetExceededError("helius", 3), new Error("down")]) {
      await expect(patchNftsFixture(ADDRESS, { fromDir: from, outDir: out, client: client(error), now: () => NOW })).rejects.toThrow(NftsPatchError);
      expect(existsSync(path.join(out, `${ADDRESS}.json`))).toBe(false);
      expect(existsSync(path.join(out, `${ADDRESS}.meta.json`))).toBe(false);
    }
  });
});

describe("patchNftsTargets", () => {
  const ALL = [
    "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
    "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
    "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
    "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS",
  ];
  beforeEach(() => {
    for (const address of ALL) for (const name of [`${address}.json`, `${address}.meta.json`]) copyFileSync(path.join(FIXTURES, name), path.join(from, name));
  });

  /** A client whose call budget works like BudgetedFetch: past `maxCalls` it throws BudgetExceededError. */
  function budgeted(maxCalls: number, shared?: { calls: number }): Pick<HeliusClient, "getAssetsByOwner" | "usage"> {
    const state = shared ?? { calls: 0 };
    return {
      async getAssetsByOwner() {
        if (state.calls >= maxCalls) throw new BudgetExceededError("helius", maxCalls);
        state.calls += 1;
        return PAGE;
      },
      usage: () => ({ calls: state.calls, credits: 0, parsedEventsCalls: 0 }),
    };
  }

  it("gives every wallet its own budget: all four demo wallets are patched with one call each", async () => {
    const results = await patchNftsTargets(ALL, { fromDir: from, outDir: out, makeClient: () => budgeted(NFTS_PATCH_CALLS_PER_WALLET), now: () => NOW });
    expect(results.map((r) => r.outcome)).toEqual(["patched", "patched", "patched", "patched"]);
    expect(results.map((r) => r.calls)).toEqual([1, 1, 1, 1]);
    for (const address of ALL) expect((read(out, `${address}.json`).extras as Record<string, unknown>).nfts).toBeDefined();
  });

  it("reports a wallet whose call fails as failed, writes nothing for it, and keeps going", async () => {
    const shared = { calls: 0 };
    // One budget of three shared by four wallets: the old bug. The fourth must come back failed, not silently unpatched.
    const results = await patchNftsTargets(ALL, { fromDir: from, outDir: out, makeClient: () => budgeted(3, shared), now: () => NOW });
    expect(results.map((r) => r.outcome)).toEqual(["patched", "patched", "patched", "failed"]);
    expect(results[3]?.error).toMatch(/budget/i);
    expect(existsSync(path.join(out, `${ALL[3]}.json`))).toBe(false);
  });
});

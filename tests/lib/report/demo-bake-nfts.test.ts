// demo:bake --nfts-only: patches one baked fixture with extras.nfts, offline (injected fake client, no network).
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AssetsByOwnerPage, HeliusClient } from "@/lib/clients/helius";
import { patchNftsFixture } from "@/lib/report/demo-bake";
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

  it("leaves extras.nfts absent when the summary is null (DAS error or full page)", async () => {
    for (const result of [new Error("down"), { ...PAGE, full: true }]) {
      await patchNftsFixture(ADDRESS, { fromDir: from, outDir: out, client: client(result), now: () => NOW });
      const after = read(out, `${ADDRESS}.json`);
      expect((after.extras as Record<string, unknown>).nfts).toBeUndefined();
      const before = read(from, `${ADDRESS}.json`);
      expect(without(after, ["punchlines", "metrics", "bestMoment"])).toEqual(without(before, ["punchlines", "metrics", "bestMoment"]));
    }
  });
});

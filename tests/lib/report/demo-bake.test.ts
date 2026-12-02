import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { bakeGuard, bakeWallet, type PipelineRunner } from "@/lib/report/demo-bake";
import { emptyDiagnostics } from "@/lib/report/diagnostics";

const ADDRESS = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const LIVE = { SMOKE_LIVE: "1", HELIUS_API_KEY: "h-placeholder", COINGECKO_API_KEY: "c-placeholder" };
const report = {
  address: ADDRESS,
  year: 2026,
  generatedAt: "2026-12-01T12:00:00Z",
  sections: [{ kind: "totals", provenance: { source: "helius", endpoint: "getTransactionsForAddress" }, tradeCount: 3, realizedPnlUsd: 10 }],
};

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), "bake-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("bakeGuard", () => {
  it("refuses without SMOKE_LIVE=1", () => {
    const r = bakeGuard({ HELIUS_API_KEY: "x", COINGECKO_API_KEY: "y" });
    expect(r.ok).toBe(false);
  });
  it("names the missing keys and never their values", () => {
    const r = bakeGuard({ SMOKE_LIVE: "1", HELIUS_API_KEY: "secret-value" });
    expect(r).toEqual({ ok: false, reason: "missing keys: COINGECKO_API_KEY" });
  });
  it("passes with the flag and both keys", () => {
    expect(bakeGuard(LIVE).ok).toBe(true);
  });
});

describe("bakeWallet", () => {
  const fake: PipelineRunner = async () => ({
    report: report as never,
    diagnostics: { ...emptyDiagnostics(), calls: { coingecko: 7, helius: 3 }, credits: { coingecko: 7, helius: 30 }, byStage: { price: { "coingecko:ohlcv": 7 } } },
    cacheMode: "memory",
  });

  it("writes the report and a meta file with calls, credits and cache mode", async () => {
    const file = await bakeWallet(ADDRESS, { env: LIVE, outDir: dir, run: fake, now: () => Date.UTC(2026, 11, 1) });
    expect(file).toBe(path.join(dir, `${ADDRESS}.json`));
    expect((JSON.parse(readFileSync(file, "utf8")) as { address: string }).address).toBe(ADDRESS);
    const meta = JSON.parse(readFileSync(path.join(dir, `${ADDRESS}.meta.json`), "utf8")) as Record<string, unknown>;
    expect(meta).toEqual({
      address: ADDRESS,
      bakedAt: "2026-12-01T00:00:00.000Z",
      calls: { coingecko: 7, helius: 3 },
      byStage: { price: { "coingecko:ohlcv": 7 } },
      credits: { coingecko: 7, helius: 30 },
      cacheMode: "memory",
    });
  });

  it("refuses and writes nothing when the guard fails", async () => {
    await expect(bakeWallet(ADDRESS, { env: {}, outDir: dir, run: fake })).rejects.toThrow(/SMOKE_LIVE/);
    expect(existsSync(path.join(dir, `${ADDRESS}.json`))).toBe(false);
  });

  it("rejects a report that does not validate", async () => {
    const bad: PipelineRunner = async () => ({ report: { address: "" } as never, diagnostics: emptyDiagnostics(), cacheMode: "memory" });
    await expect(bakeWallet(ADDRESS, { env: LIVE, outDir: dir, run: bad })).rejects.toThrow();
    expect(existsSync(path.join(dir, `${ADDRESS}.json`))).toBe(false);
  });
});

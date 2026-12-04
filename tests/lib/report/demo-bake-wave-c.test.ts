// Wave C (D2): per-wallet call cap and the validated-pair promotion (docs/plans/wave-c.md 3.4 steps 2 and 3).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cappedFetch, promotePair, type CallLimit } from "@/lib/report/demo-bake";

const ADDRESS = "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS";

let dir: string;
let from: string;
let to: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), "promote-"));
  from = path.join(dir, "scratch");
  to = path.join(dir, "fixtures");
  mkdirSync(from);
  mkdirSync(to);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("cappedFetch", () => {
  it("counts every attempt and throws once the cap is spent, without calling through", async () => {
    let real = 0;
    const limit: CallLimit = { max: 2, spent: 0 };
    const f = cappedFetch(async () => {
      real += 1;
      return new Response("{}");
    }, limit);
    await f("https://x/1");
    await f("https://x/2");
    await expect(f("https://x/3")).rejects.toThrow(/cap of 2/);
    expect(real).toBe(2);
    expect(limit.spent).toBe(2);
  });

  it("one limit shared by several fetchers is one wallet's budget", async () => {
    const limit: CallLimit = { max: 3, spent: 0 };
    const a = cappedFetch(async () => new Response("{}"), limit);
    const b = cappedFetch(async () => new Response("{}"), limit);
    await a("https://x/1");
    await b("https://x/2");
    await a("https://x/3");
    await expect(b("https://x/4")).rejects.toThrow(/cap/);
  });
});

function writePair(opts: { report?: unknown; meta?: unknown | null }): void {
  if (opts.report !== undefined) writeFileSync(path.join(from, `${ADDRESS}.json`), JSON.stringify(opts.report));
  if (opts.meta !== null) writeFileSync(path.join(from, `${ADDRESS}.meta.json`), JSON.stringify(opts.meta ?? { address: ADDRESS, bakedAt: "2026-12-04T10:00:00.000Z", calls: { coingecko: 5, helius: 3 }, byStage: {}, credits: { coingecko: 5, helius: 30 }, cacheMode: "memory" }));
}

// A real, schema-valid report (the FKey fixture) re-addressed, so the test does not hand-build a whole report.
const BASE = JSON.parse(readFileSync(path.join(process.cwd(), "fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json"), "utf8")) as { extras: Record<string, unknown>; coverage: object };
const GOOD_REPORT = { ...BASE, address: ADDRESS, extras: { ...BASE.extras, firstSwap: { date: "2026-03-01", token: { symbol: "M" } } } };

describe("promotePair: only a validated pair reaches the fixture directory", () => {
  it("copies report and meta together when both validate and the new fields are present", () => {
    writePair({ report: GOOD_REPORT });
    expect(promotePair(from, to, ADDRESS)).toEqual({ ok: true });
    expect(existsSync(path.join(to, `${ADDRESS}.json`))).toBe(true);
    expect(JSON.parse(readFileSync(path.join(to, `${ADDRESS}.meta.json`), "utf8")).address).toBe(ADDRESS);
  });

  it("never copies a lone report", () => {
    writePair({ report: GOOD_REPORT, meta: null });
    const r = promotePair(from, to, ADDRESS);
    expect(r.ok).toBe(false);
    expect(existsSync(path.join(to, `${ADDRESS}.json`))).toBe(false);
  });

  it("never copies a meta for another wallet", () => {
    writePair({ report: GOOD_REPORT, meta: { address: "Other", bakedAt: "x", calls: { coingecko: 1, helius: 1 } } });
    expect(promotePair(from, to, ADDRESS).ok).toBe(false);
    expect(existsSync(path.join(to, `${ADDRESS}.json`))).toBe(false);
  });

  it("never copies a report that fails the schema", () => {
    writePair({ report: { address: "" } });
    expect(promotePair(from, to, ADDRESS).ok).toBe(false);
  });

  it("never copies a report without the Wave C fields (firstSwap)", () => {
    const { firstSwap: _gone, ...noFirst } = BASE.extras;
    writePair({ report: { ...GOOD_REPORT, extras: noFirst } });
    const r = promotePair(from, to, ADDRESS);
    expect(r).toEqual({ ok: false, reason: expect.stringContaining("firstSwap") });
    expect(existsSync(path.join(to, `${ADDRESS}.json`))).toBe(false);
  });

  it("copies a truncated-window report that has lastSwap but no firstSwap", () => {
    const { firstSwap: _dropped, ...rest } = GOOD_REPORT.extras as Record<string, unknown>;
    writePair({ report: { ...GOOD_REPORT, extras: { ...rest, lastSwap: { date: "2026-03-02", token: { symbol: "M" } } }, coverage: { ...BASE.coverage, truncated: true } } });
    expect(promotePair(from, to, ADDRESS).ok).toBe(true);
  });

  it("a failed promotion leaves the old fixture untouched", () => {
    writeFileSync(path.join(to, `${ADDRESS}.json`), "OLD");
    writePair({ report: { address: "" } });
    promotePair(from, to, ADDRESS);
    expect(readFileSync(path.join(to, `${ADDRESS}.json`), "utf8")).toBe("OLD");
  });
});

import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseSample } from "@/lib/report/percentile";
import { main } from "../../scripts/sample-wallets";

const throwingFetch = async (): Promise<Response> => {
  throw new Error("network must not be touched in dry-run");
};

describe("sample-wallets CLI", () => {
  it("dry-run prints the call plan, budget per stage, and makes zero fetches", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sample-"));
    const out = path.join(dir, "artifact.json");
    const lines: string[] = [];
    const code = await main(["--out", out], { env: {}, fetchImpl: throwingFetch, write: (s) => lines.push(s) });
    expect(code).toBe(0);
    const text = lines.join("\n");
    expect(text).toContain("DRY RUN");
    expect(text).toContain("Pool listings");
    expect(text).toContain("Bot probe");
    expect(text).toContain("Kept wallets");
    expect(text).toContain("Token death");
    expect(text).toMatch(/33,?230/);
    expect(text).toContain("0 network calls");
    expect(existsSync(out)).toBe(true);
    const parsed = parseSample(JSON.parse(readFileSync(out, "utf8")));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.sample.method).toBe("dry-run-fixtures");
    const log = JSON.parse(readFileSync(`${out}.log.json`, "utf8"));
    expect(log.mode).toBe("dry-run");
    expect(log.networkCalls).toBe(0);
    expect(log.stages.length).toBeGreaterThan(0);
  });

  it("--offline labels the artifact as a replay of the live run, not as dry-run fixtures (D-036 rebuild)", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sample-"));
    const out = path.join(dir, "o.json");
    const code = await main(["--offline", "--cache-dir", path.join(dir, "empty"), "--out", out], { env: {}, fetchImpl: throwingFetch, write: () => undefined });
    expect(code).toBe(0);
    expect(JSON.parse(readFileSync(out, "utf8")).method).toBe("coingecko-wallet-trades-v1");
  });

  it("honours --max-calls as a hard cap in dry-run too", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sample-"));
    const out = path.join(dir, "a.json");
    const code = await main(["--out", out, "--max-calls", "20"], { env: {}, fetchImpl: throwingFetch, write: () => undefined });
    expect(code).toBe(0);
    const log = JSON.parse(readFileSync(`${out}.log.json`, "utf8"));
    expect(log.simulatedCalls).toBeLessThanOrEqual(20);
    expect(log.stoppedByCap).toBe(true);
  });

  it("SAMPLE_LIVE=1 without a key fails before any fetch", async () => {
    const lines: string[] = [];
    const code = await main([], { env: { SAMPLE_LIVE: "1" }, fetchImpl: throwingFetch, write: (s) => lines.push(s) });
    expect(code).toBe(1);
    expect(lines.join("\n")).toContain("COINGECKO_API_KEY");
  });

  it("dry-run --target keeps stopping at the target and --wallet-log writes one JSON line per probed wallet", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sample-"));
    const out = path.join(dir, "a.json");
    const walletLog = path.join(dir, "wallets.jsonl");
    const lines: string[] = [];
    const code = await main(["--out", out, "--target", "5", "--wallet-log", walletLog], {
      env: {},
      fetchImpl: throwingFetch,
      write: (l) => lines.push(l),
    });
    expect(code).toBe(0);
    const parsedLines = readFileSync(walletLog, "utf8").trim().split("\n").map((l) => JSON.parse(l));
    expect(parsedLines.length).toBeGreaterThanOrEqual(5);
    expect(parsedLines.filter((l) => l.kept)).toHaveLength(5);
    expect(parsedLines[0]).toHaveProperty("wallet");
    expect(parsedLines[0]).toHaveProperty("calls");
    const log = JSON.parse(readFileSync(`${out}.log.json`, "utf8"));
    expect(log.stopReason).toBe("kept-target");
    expect(log.targetKept).toBe(5);
  });

  it("rejects a non-positive or non-integer --target", async () => {
    const lines: string[] = [];
    const code = await main(["--target", "0"], { env: {}, fetchImpl: throwingFetch, write: (l) => lines.push(l) });
    expect(code).toBe(1);
    expect(lines.join("\n")).toContain("--target");
  });

  it("SAMPLE_LIVE=1 refuses to run without a daily cap (flag or SAMPLE_DAILY_CAP)", async () => {
    const lines: string[] = [];
    const code = await main([], { env: { SAMPLE_LIVE: "1", COINGECKO_API_KEY: "test-key" }, fetchImpl: throwingFetch, write: (l) => lines.push(l) });
    expect(code).toBe(1);
    expect(lines.join("\n")).toContain("SAMPLE_DAILY_CAP");
  });

  it("live run stops on the daily cap, then a restart over the same cache dir resumes without repeating a request", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sample-live-"));
    const cacheDir = path.join(dir, "cache");
    const out = path.join(dir, "a.json");
    const requested: string[] = [];
    const fakeFetch = async (input: string | URL | Request): Promise<Response> => {
      const url = String(input);
      requested.push(url);
      if (url.includes("/trending_pools") || url.includes("/new_pools") || url.includes("/pools?")) {
        return Response.json({ data: [{ attributes: { address: "PoolOne" } }, { attributes: { address: "PoolTwo" } }] });
      }
      if (url.includes("/pools/") && url.includes("/trades")) {
        return Response.json({ data: [{ attributes: { tx_from_address: "WalletAAA" } }, { attributes: { tx_from_address: "WalletBBB" } }], meta: { next_cursor: null } });
      }
      if (url.includes("/wallets/")) return Response.json({ data: [], meta: { next_cursor: null } });
      return Response.json({ data: { attributes: { ohlcv_list: [] } } });
    };
    const env = { SAMPLE_LIVE: "1", COINGECKO_API_KEY: "test-key" };
    const first = await main(["--out", out, "--cache-dir", cacheDir, "--daily-cap", "6", "--target", "1", "--rps", "1000"], { env, fetchImpl: fakeFetch, write: () => undefined });
    expect(first).toBe(0);
    const log1 = JSON.parse(readFileSync(`${out}.log.json`, "utf8"));
    expect(log1.stopReason).toBe("daily-cap");
    expect(requested).toHaveLength(6);
    expect(readdirSync(cacheDir).length).toBeGreaterThan(0);

    const before = requested.length;
    const second = await main(["--out", out, "--cache-dir", cacheDir, "--daily-cap", "9", "--target", "1", "--rps", "1000"], { env, fetchImpl: fakeFetch, write: () => undefined });
    expect(second).toBe(0);
    const fresh = requested.slice(before);
    expect(new Set(requested).size).toBe(requested.length);
    expect(fresh.length).toBeLessThanOrEqual(3);
    expect(JSON.stringify(requested)).not.toContain("test-key");
  });
});

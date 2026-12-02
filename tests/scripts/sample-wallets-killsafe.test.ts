import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { main } from "../../scripts/sample-wallets";

const throwingFetch = async (): Promise<Response> => {
  throw new Error("network must not be touched");
};

function tmp(): string {
  return mkdtempSync(path.join(tmpdir(), "sample-ks-"));
}

/** CoinGecko-shaped fake: every pool trade yields fresh wallets, every wallet is an active retail wallet in W1 only. */
function makeFakeFetch(requested: string[]): (input: string | URL | Request) => Promise<Response> {
  return async (input) => {
    const url = String(input);
    requested.push(url);
    if (url.includes("/trending_pools") || url.includes("/new_pools") || url.includes("/pools?")) {
      return Response.json({ data: [{ attributes: { address: "PoolOne" } }, { attributes: { address: "PoolTwo" } }] });
    }
    if (url.includes("/pools/") && url.includes("/trades")) {
      const pool = url.split("/pools/")[1]!.split("/")[0]!;
      const data = Array.from({ length: 6 }, (_, i) => ({ attributes: { tx_from_address: `W-${pool}-${i}` } }));
      return Response.json({ data, meta: { next_cursor: null } });
    }
    if (url.includes("/wallets/")) {
      const from = Number(new URL(url).searchParams.get("from"));
      const isNewest = from > Date.parse("2026-11-01T00:00:00Z") / 1000;
      const data = isNewest
        ? Array.from({ length: 12 }, (_, i) => ({
            id: `r${from}-${i}-${url.length}`,
            attributes: {
              tx_hash: `h${from}-${i}-${url}`,
              block_timestamp: new Date((from + i * 3600) * 1000).toISOString(),
              kind: "buy",
              from_token_address: "So11111111111111111111111111111111111111112",
              to_token_address: `Mint${i % 5}`,
              volume_in_usd: String(20 + i),
            },
          }))
        : [];
      return Response.json({ data, meta: { next_cursor: null } });
    }
    return Response.json({ data: { attributes: { ohlcv_list: [[Date.parse("2026-01-10T00:00:00Z") / 1000, 1, 1, 1, 1, 500]] } } });
  };
}

describe("sampler kill-safety", () => {
  it("never truncates an existing wallet log on start", async () => {
    const dir = tmp();
    const walletLog = path.join(dir, "wallets.jsonl");
    const old = [
      JSON.stringify({ wallet: "OldWalletOne", kept: false, droppedBy: "B1", calls: 1, totalCalls: 1 }),
      JSON.stringify({ wallet: "OldWalletTwo", kept: false, droppedBy: "B2", calls: 1, totalCalls: 2 }),
    ];
    writeFileSync(walletLog, `${old.join("\n")}\n`);
    const code = await main(["--out", path.join(dir, "a.json"), "--target", "3", "--wallet-log", walletLog], {
      env: {},
      fetchImpl: throwingFetch,
      write: () => undefined,
    });
    expect(code).toBe(0);
    const lines = readFileSync(walletLog, "utf8").trim().split("\n");
    expect(lines.slice(0, 2)).toEqual(old);
    expect(lines.length).toBeGreaterThan(2);
  });

  it("does not log a wallet twice when a rerun replays it", async () => {
    const dir = tmp();
    const walletLog = path.join(dir, "wallets.jsonl");
    const args = ["--out", path.join(dir, "a.json"), "--target", "3", "--wallet-log", walletLog];
    await main(args, { env: {}, fetchImpl: throwingFetch, write: () => undefined });
    const first = readFileSync(walletLog, "utf8").trim().split("\n").length;
    await main(args, { env: {}, fetchImpl: throwingFetch, write: () => undefined });
    expect(readFileSync(walletLog, "utf8").trim().split("\n")).toHaveLength(first);
  });

  it("rewrites the artifact atomically at the 10th kept wallet and writes it again when aborted", async () => {
    const dir = tmp();
    const out = path.join(dir, "a.json");
    const controller = new AbortController();
    const checkpoints: number[] = [];
    const lines: string[] = [];
    const code = await main(["--out", out, "--target", "40"], {
      env: {},
      fetchImpl: throwingFetch,
      signal: controller.signal,
      write: (l) => {
        lines.push(l);
        const m = /^checkpoint: kept (\d+)/.exec(l);
        if (m === null) return;
        const kept = Number(m[1]);
        checkpoints.push(kept);
        const onDisk = JSON.parse(readFileSync(out, "utf8")) as { sampleSize: number };
        expect(onDisk.sampleSize).toBe(kept);
        if (kept === 10) controller.abort();
      },
    });
    expect(code).toBe(0);
    expect(checkpoints).toEqual([10]);
    const final = JSON.parse(readFileSync(out, "utf8")) as { sampleSize: number };
    expect(final.sampleSize).toBeGreaterThanOrEqual(10);
    expect(final.sampleSize).toBeLessThan(20);
    const log = JSON.parse(readFileSync(`${out}.log.json`, "utf8"));
    expect(log.stopReason).toBe("aborted");
    expect(readdirSync(dir).filter((f) => f.includes(".tmp"))).toEqual([]);
  });

  it("a rerun over the same cache replays probed wallets with zero network calls", async () => {
    const dir = tmp();
    const cacheDir = path.join(dir, "cache");
    const env = { SAMPLE_LIVE: "1", COINGECKO_API_KEY: "test-key" };
    const args = ["--cache-dir", cacheDir, "--daily-cap", "5000", "--target", "4", "--rps", "1000"];
    const requested: string[] = [];
    const first = await main([...args, "--out", path.join(dir, "a.json")], { env, fetchImpl: makeFakeFetch(requested), write: () => undefined });
    expect(first).toBe(0);
    const a = JSON.parse(readFileSync(path.join(dir, "a.json"), "utf8")) as { sampleSize: number; sampleSetSha256: string };
    expect(a.sampleSize).toBe(4);
    expect(requested.length).toBeGreaterThan(0);

    const replayed: string[] = [];
    const second = await main([...args, "--out", path.join(dir, "b.json")], { env, fetchImpl: makeFakeFetch(replayed), write: () => undefined });
    expect(second).toBe(0);
    expect(replayed).toHaveLength(0);
    const b = JSON.parse(readFileSync(path.join(dir, "b.json"), "utf8")) as { sampleSetSha256: string };
    expect(b.sampleSetSha256).toBe(a.sampleSetSha256);
  });
});

describe("sampler --offline (rebuild from the cache only)", () => {
  it("rebuilds the same sample from the cache with no key, no ledger and zero fetches", async () => {
    const dir = tmp();
    const cacheDir = path.join(dir, "cache");
    const env = { SAMPLE_LIVE: "1", COINGECKO_API_KEY: "test-key" };
    const common = ["--cache-dir", cacheDir, "--target", "4"];
    await main([...common, "--daily-cap", "5000", "--rps", "1000", "--out", path.join(dir, "a.json")], { env, fetchImpl: makeFakeFetch([]), write: () => undefined });
    const a = JSON.parse(readFileSync(path.join(dir, "a.json"), "utf8")) as { sampleSetSha256: string };
    const code = await main([...common, "--offline", "--out", path.join(dir, "b.json")], { env: {}, fetchImpl: throwingFetch, write: () => undefined });
    expect(code).toBe(0);
    const b = JSON.parse(readFileSync(path.join(dir, "b.json"), "utf8")) as { sampleSetSha256: string; sampleSize: number };
    expect(b.sampleSetSha256).toBe(a.sampleSetSha256);
    const log = JSON.parse(readFileSync(path.join(dir, "b.json.log.json"), "utf8"));
    expect(log.mode).toBe("offline");
    expect(log.networkCalls).toBe(0);
    expect(existsSync(path.join(cacheDir, `calls-${new Date().toISOString().slice(0, 10)}.json`))).toBe(true);
  });

  it("stops with cache-miss on the first uncached request and still writes the artifact", async () => {
    const dir = tmp();
    const out = path.join(dir, "b.json");
    const code = await main(["--offline", "--cache-dir", path.join(dir, "empty"), "--target", "4", "--out", out], {
      env: {},
      fetchImpl: throwingFetch,
      write: () => undefined,
    });
    expect(code).toBe(0);
    const log = JSON.parse(readFileSync(`${out}.log.json`, "utf8"));
    expect(log.stopReason).toBe("cache-miss");
    expect(JSON.parse(readFileSync(out, "utf8")).sampleSize).toBe(0);
  });
});

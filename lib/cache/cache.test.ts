import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFileCache } from "./file";
import { createMemoryCache } from "./memory";
import type { Cache } from "./types";

// Spec: Cache stores JSON-serialisable values by string key, optional TTL in seconds.
// Expired entries read as null. The clock is injected so tests never sleep.

function suite(name: string, make: (now: () => number) => Promise<Cache>): void {
  describe(name, () => {
    let clock = 1_000_000;
    const now = (): number => clock;
    let cache: Cache;

    beforeEach(async () => {
      clock = 1_000_000;
      cache = await make(now);
    });

    it("roundtrips a value", async () => {
      await cache.set("a", { n: 1 });
      expect(await cache.get<{ n: number }>("a")).toEqual({ n: 1 });
    });

    it("returns null for a missing key", async () => {
      expect(await cache.get("nope")).toBeNull();
    });

    it("expires after the TTL", async () => {
      await cache.set("t", "v", 10);
      clock += 9_999;
      expect(await cache.get("t")).toBe("v");
      clock += 2;
      expect(await cache.get("t")).toBeNull();
    });

    it("never expires without a TTL", async () => {
      await cache.set("p", 5);
      clock += 10 ** 12;
      expect(await cache.get("p")).toBe(5);
    });

    it("deletes", async () => {
      await cache.set("d", 1);
      await cache.delete("d");
      expect(await cache.get("d")).toBeNull();
    });

    it("handles keys with slashes and colons", async () => {
      const key = "cg:ohlcv:day:So111/../x:2026-01";
      await cache.set(key, [1, 2]);
      expect(await cache.get(key)).toEqual([1, 2]);
    });
  });
}

suite("memory cache", async (now) => createMemoryCache({ now }));

const dirs: string[] = [];
suite("file cache", async (now) => {
  const dir = await mkdtemp(path.join(tmpdir(), "sw-cache-"));
  dirs.push(dir);
  return createFileCache({ dir, now });
});

describe("file cache on disk", () => {
  afterEach(async () => {
    while (dirs.length > 0) {
      const d = dirs.pop();
      if (d !== undefined) await rm(d, { recursive: true, force: true });
    }
  });

  it("writes a flat sha1-named file for an unsafe key", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "sw-cache-"));
    dirs.push(dir);
    const cache = createFileCache({ dir });
    await cache.set("a/b:c/../../etc", 1);
    const files = await readdir(dir);
    expect(files).toHaveLength(1);
    expect(files[0]).toMatch(/^[0-9a-f]{40}\.json$/);
  });

  it("survives a new instance over the same dir", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "sw-cache-"));
    dirs.push(dir);
    await createFileCache({ dir }).set("k", "v");
    expect(await createFileCache({ dir }).get("k")).toBe("v");
  });
});

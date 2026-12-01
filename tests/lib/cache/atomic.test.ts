import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createFileCache } from "@/lib/cache/file";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";

const dirs: string[] = [];
afterAll(async () => {
  for (const d of dirs) await rm(d, { recursive: true, force: true });
});

function suite(name: string, make: (now: () => number) => Promise<Cache>): void {
  describe(`${name}: setIfAbsent and increment`, () => {
    let clock = 1_000_000;
    let cache: Cache;
    beforeEach(async () => {
      clock = 1_000_000;
      cache = await make(() => clock);
    });

    it("setIfAbsent claims once, then refuses", async () => {
      expect(await cache.setIfAbsent("l", "a", 30)).toBe(true);
      expect(await cache.setIfAbsent("l", "b", 30)).toBe(false);
      expect(await cache.get("l")).toBe("a");
    });

    it("setIfAbsent succeeds again after the TTL", async () => {
      await cache.setIfAbsent("l", "a", 30);
      clock += 30_001;
      expect(await cache.setIfAbsent("l", "b", 30)).toBe(true);
      expect(await cache.get("l")).toBe("b");
    });

    it("setIfAbsent is atomic under concurrency", async () => {
      const results = await Promise.all([1, 2, 3, 4, 5].map((n) => cache.setIfAbsent("race", n, 30)));
      expect(results.filter(Boolean)).toHaveLength(1);
    });

    it("increment counts, and concurrent increments do not lose updates", async () => {
      await Promise.all([1, 2, 3, 4, 5].map(() => cache.increment("c", 60)));
      expect(await cache.increment("c", 60)).toBe(6);
    });

    it("increment by amount", async () => {
      expect(await cache.increment("c", 60, 5)).toBe(5);
      expect(await cache.increment("c", 60, 3)).toBe(8);
    });

    it("increment expiry is set on the first hit and not extended", async () => {
      await cache.increment("c", 10);
      clock += 6_000;
      await cache.increment("c", 10);
      clock += 5_000;
      expect(await cache.increment("c", 10)).toBe(1);
    });
  });
}

suite("memory cache", async (now) => createMemoryCache({ now }));
suite("file cache", async (now) => {
  const dir = await mkdtemp(path.join(tmpdir(), "sw-atomic-"));
  dirs.push(dir);
  return createFileCache({ dir, now });
});

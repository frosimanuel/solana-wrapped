import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Cache, CacheEnvelope, Clock } from "./types";

export interface FileCacheOptions {
  /** Directory for cache files. Default: `data/cache` under the cwd (gitignored). */
  readonly dir?: string;
  readonly now?: Clock;
}

export const DEFAULT_CACHE_DIR = path.join("data", "cache");

function fileNameForKey(key: string): string {
  return `${createHash("sha1").update(key).digest("hex")}.json`;
}

export function createFileCache(options: FileCacheOptions = {}): Cache {
  const dir = options.dir ?? path.resolve(process.cwd(), DEFAULT_CACHE_DIR);
  const now = options.now ?? Date.now;

  function pathFor(key: string): string {
    return path.join(dir, fileNameForKey(key));
  }

  return {
    async get<T>(key: string): Promise<T | null> {
      let raw: string;
      try {
        raw = await readFile(pathFor(key), "utf8");
      } catch {
        return null;
      }
      let envelope: CacheEnvelope<T>;
      try {
        envelope = JSON.parse(raw) as CacheEnvelope<T>;
      } catch {
        return null;
      }
      const isExpired = envelope.expiresAt !== null && envelope.expiresAt <= now();
      if (isExpired) {
        await rm(pathFor(key), { force: true });
        return null;
      }
      return envelope.value;
    },
    async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
      await mkdir(dir, { recursive: true });
      const expiresAt = ttlSeconds === undefined ? null : now() + ttlSeconds * 1000;
      const envelope: CacheEnvelope<T> = { value, expiresAt };
      const target = pathFor(key);
      const tmp = `${target}.${process.pid}.tmp`;
      await writeFile(tmp, JSON.stringify(envelope), "utf8");
      await rename(tmp, target);
    },
    async delete(key: string): Promise<void> {
      await rm(pathFor(key), { force: true });
    },
  };
}

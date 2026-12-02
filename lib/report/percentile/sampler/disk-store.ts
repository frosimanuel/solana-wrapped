import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { FetchImpl } from "../../../clients/fetch-with-budget";
import { SamplerCapReached } from "./wrappers";
import type { KvStore } from "./types";

interface Entry {
  readonly key: string;
  readonly value: string;
}

/**
 * Request-keyed cache on disk: one file per key under `dir/<2 hex>/<sha256>.json`, written atomically.
 * A restart reads the same files, so a killed run re-spends nothing. Keys are hashed, never used as paths.
 */
export function createDiskStore(dir: string): KvStore {
  function fileFor(key: string): string {
    const hash = createHash("sha256").update(key).digest("hex");
    return path.join(dir, hash.slice(0, 2), `${hash}.json`);
  }
  return {
    get(key) {
      const file = fileFor(key);
      if (!existsSync(file)) return undefined;
      try {
        const entry = JSON.parse(readFileSync(file, "utf8")) as Entry;
        return entry.key === key && typeof entry.value === "string" ? entry.value : undefined;
      } catch {
        return undefined;
      }
    },
    set(key, value) {
      const file = fileFor(key);
      mkdirSync(path.dirname(file), { recursive: true });
      const tmp = `${file}.${process.pid}.tmp`;
      writeFileSync(tmp, JSON.stringify({ key, value } satisfies Entry));
      renameSync(tmp, file);
    },
  };
}

export interface CallLedger {
  /** Counts one real HTTP request against today's (UTC) budget; throws `SamplerCapReached` at cap + 1. */
  take(): void;
  usedToday(): number;
  readonly dailyCap: number;
}

export interface CallLedgerOptions {
  readonly dir: string;
  readonly dailyCap: number;
  readonly now?: () => Date;
}

/** Persistent per-UTC-day call counter (the SAMPLE_DAILY_CAP stop rule). Survives restarts. */
export function createCallLedger(options: CallLedgerOptions): CallLedger {
  if (!Number.isInteger(options.dailyCap) || options.dailyCap <= 0) throw new Error("dailyCap must be a positive integer");
  const now = options.now ?? ((): Date => new Date());

  function fileToday(): string {
    return path.join(options.dir, `calls-${now().toISOString().slice(0, 10)}.json`);
  }
  function read(): number {
    const file = fileToday();
    if (!existsSync(file)) return 0;
    try {
      const n = (JSON.parse(readFileSync(file, "utf8")) as { count?: unknown }).count;
      return typeof n === "number" && Number.isInteger(n) && n >= 0 ? n : 0;
    } catch {
      return 0;
    }
  }
  return {
    dailyCap: options.dailyCap,
    usedToday: read,
    take() {
      const used = read();
      if (used >= options.dailyCap) throw new SamplerCapReached(options.dailyCap, "daily-cap");
      mkdirSync(options.dir, { recursive: true });
      writeFileSync(fileToday(), JSON.stringify({ count: used + 1 }));
    },
  };
}

/** Wraps a fetch so every HTTP attempt (retries too) is counted before it is sent. Sits below the budgeted fetch. */
export function createLedgerFetch(inner: FetchImpl, ledger: CallLedger): FetchImpl {
  return async (input, init) => {
    ledger.take();
    return inner(input, init);
  };
}

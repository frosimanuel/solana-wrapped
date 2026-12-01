import { existsSync, mkdtempSync, readFileSync } from "node:fs";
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
});

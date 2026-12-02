import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fixtureFiles, rerenderReport } from "../../scripts/rerender-punchlines";

const DIR = path.resolve(process.cwd(), "fixtures/report");
const files = fixtureFiles(DIR);

function load(file: string): Record<string, unknown> {
  return JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
}

function withoutPunchlines(report: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(report).filter(([key]) => key !== "punchlines"));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("rerenderReport", () => {
  it("finds the three baked wallets and not the demo or meta files", () => {
    expect(files).toHaveLength(3);
  });

  it.each(files)("is idempotent and changes only punchlines for %s", (file) => {
    const fixture = load(file);
    const once = rerenderReport(fixture);
    const twice = rerenderReport(once);
    expect(twice).toEqual(once);
    const restBefore = withoutPunchlines(fixture);
    const restAfter = withoutPunchlines(once);
    expect(restAfter).toEqual(restBefore);
  });

  it("matches the committed fixtures (a copy or rounding change needs `pnpm demo:rerender`)", () => {
    for (const file of files) {
      expect(rerenderReport(load(file))).toEqual(load(file));
    }
  });

  it("makes zero provider calls: any fetch throws", () => {
    const fetchMock = vi.fn(() => {
      throw new Error("network is off in this test");
    });
    vi.stubGlobal("fetch", fetchMock);
    for (const file of files) rerenderReport(load(file));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

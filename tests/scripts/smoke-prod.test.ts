import { describe, expect, it } from "vitest";
import { DEFAULT_ADDRESS, main, runSmoke, type SmokeOptions } from "../../scripts/smoke-prod";

const JOB = "32e97815-419d-4c19-ac00-c68ff8c18515";

function res(status: number, type: string, body: unknown): Response {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return new Response(text, { status, headers: { "content-type": type } });
}

interface Overrides {
  readonly steps?: readonly unknown[];
  readonly og?: Response;
  readonly home?: Response;
}

function makeOpts(overrides: Overrides = {}): { opts: SmokeOptions; calls: string[] } {
  const calls: string[] = [];
  const steps = [...(overrides.steps ?? [{ status: "running" }, { status: "done" }])];
  const fetchFn = async (input: string, init?: RequestInit): Promise<Response> => {
    const path = input.replace("https://x.test", "");
    calls.push(`${init?.method ?? "GET"} ${path}`);
    if (path === "/") return overrides.home ?? res(200, "text/html; charset=utf-8", "<html/>");
    if (path.startsWith("/w/")) return res(200, "text/html", "<html/>");
    if (path === "/api/report/start") return res(202, "application/json", { jobId: JOB });
    if (path.endsWith("/step")) return res(200, "application/json", steps.shift() ?? { status: "running" });
    if (path === `/api/report/${JOB}`) return res(200, "application/json", { status: "done", report: {} });
    if (path === "/api/share") return res(200, "application/json", { shareId: "abc12345" });
    if (path === "/s/abc12345") return res(200, "text/html", "<html/>");
    if (path === "/s/abc12345/opengraph-image") return overrides.og ?? res(200, "image/png", "png");
    return res(404, "text/plain", "no");
  };
  const opts: SmokeOptions = {
    baseUrl: "https://x.test/",
    address: DEFAULT_ADDRESS,
    fetchFn,
    maxSteps: 3,
    sleep: async () => undefined,
    now: Date.now,
    log: () => undefined,
  };
  return { opts, calls };
}

describe("smoke-prod", () => {
  it("passes every check on a healthy deployment", async () => {
    const { opts, calls } = makeOpts();
    const results = await runSmoke(opts);
    expect(results.every((r) => r.ok)).toBe(true);
    expect(results).toHaveLength(8);
    expect(calls[0]).toBe("GET /");
    expect(calls).toContain("POST /api/share");
  });

  it("fails and skips dependants when the step loop never finishes", async () => {
    const { opts } = makeOpts({ steps: [{ status: "running" }, { status: "running" }, { status: "running" }] });
    const results = await runSmoke(opts);
    const loop = results.find((r) => r.name.includes("step loop"));
    expect(loop?.ok).toBe(false);
    expect(results.some((r) => r.name === "POST /api/share")).toBe(false);
  });

  it("fails on a wrong content type for the OG image", async () => {
    const { opts } = makeOpts({ og: res(200, "text/html", "oops") });
    const results = await runSmoke(opts);
    expect(results.at(-1)?.ok).toBe(false);
  });

  it("reports a thrown fetch as a failed check, not a crash", async () => {
    const { opts } = makeOpts();
    const broken: SmokeOptions = {
      ...opts,
      fetchFn: async () => {
        throw new Error("offline");
      },
    };
    const results = await runSmoke(broken);
    expect(results[0]?.ok).toBe(false);
    expect(results[0]?.detail).toBe("offline");
  });

  it("main exits 2 without BASE_URL and touches no network", async () => {
    expect(await main({})).toBe(2);
  });
});

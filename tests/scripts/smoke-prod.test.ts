import { describe, expect, it } from "vitest";
import { demoJobId } from "../../lib/report/demo";
import {
  DEFAULT_ADDRESS,
  UNKNOWN_SHARE_ID,
  demoJobIdFor,
  hasSlideContent,
  isDemoStart,
  main,
  runSmoke,
  type SmokeOptions,
} from "../../scripts/smoke-prod";

const JOB = "32e97815-419d-4c19-ac00-c68ff8c18515";

function res(status: number, type: string, body: unknown): Response {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return new Response(text, { status, headers: { "content-type": type } });
}

interface Overrides {
  readonly steps?: readonly unknown[];
  readonly og?: Response;
  readonly home?: Response;
  readonly address?: string;
  readonly unknownCard?: Response;
  readonly textPlain?: Response;
  readonly demoReport?: Response;
}

const OTHER_ADDRESS = "11111111111111111111111111111112";

function makeOpts(overrides: Overrides = {}): { opts: SmokeOptions; calls: string[] } {
  const calls: string[] = [];
  const steps = [...(overrides.steps ?? [{ status: "running" }, { status: "done" }])];
  const fetchFn = async (input: string, init?: RequestInit): Promise<Response> => {
    const path = input.replace("https://x.test", "");
    calls.push(`${init?.method ?? "GET"} ${path}`);
    if (path === "/") return overrides.home ?? res(200, "text/html; charset=utf-8", "<html/>");
    if (path.startsWith("/w/")) return res(200, "text/html", "<html/>");
    if (path === "/api/report/start") {
      if (new Headers(init?.headers).get("content-type") === "text/plain") {
        return overrides.textPlain ?? res(400, "application/json", { error: { code: "INVALID_INPUT", message: "x" } });
      }
      const demo = (overrides.address ?? DEFAULT_ADDRESS) === DEFAULT_ADDRESS;
      return res(202, "application/json", { jobId: demo ? demoJobIdFor(DEFAULT_ADDRESS) : JOB });
    }
    if (path === `/api/report/${DEFAULT_ADDRESS}`) {
      return overrides.demoReport ?? res(200, "application/json", { status: "done", report: { sections: [{ kind: "totals" }] } });
    }
    if (path === `/s/${UNKNOWN_SHARE_ID}/opengraph-image`) {
      return (
        overrides.unknownCard ??
        new Response("png", { status: 200, headers: { "content-type": "image/png", "cache-control": "public, max-age=3600, s-maxage=86400" } })
      );
    }
    if (path === `/api/report/${demoJobIdFor(DEFAULT_ADDRESS)}`) return res(200, "application/json", { status: "done", report: {} });
    if (path.includes(demoJobIdFor(DEFAULT_ADDRESS)) && path.endsWith("/step")) return res(404, "application/json", { error: { code: "JOB_NOT_FOUND" } });
    if (path.endsWith("/step")) return res(200, "application/json", steps.shift() ?? { status: "running" });
    if (path === `/api/report/${JOB}`) return res(200, "application/json", { status: "done", report: {} });
    if (path === "/api/share") return res(200, "application/json", { shareId: "abc12345" });
    if (path === "/s/abc12345") return res(200, "text/html", "<html/>");
    if (path === "/s/abc12345/opengraph-image") return overrides.og ?? res(200, "image/png", "png");
    return res(404, "text/plain", "no");
  };
  const opts: SmokeOptions = {
    baseUrl: "https://x.test/",
    address: overrides.address ?? DEFAULT_ADDRESS,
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
    const { opts, calls } = makeOpts({ address: OTHER_ADDRESS });
    const results = await runSmoke(opts);
    expect(results.every((r) => r.ok)).toBe(true);
    expect(results).toHaveLength(10);
    expect(calls[0]).toBe("GET /");
    expect(calls).toContain("POST /api/share");
    expect(calls.some((c) => c.endsWith("/step"))).toBe(true);
  });

  it("fails and skips dependants when the step loop never finishes", async () => {
    const { opts } = makeOpts({ address: OTHER_ADDRESS, steps: [{ status: "running" }, { status: "running" }, { status: "running" }] });
    const results = await runSmoke(opts);
    const loop = results.find((r) => r.name.includes("step loop"));
    expect(loop?.ok).toBe(false);
    expect(results.some((r) => r.name === "POST /api/share")).toBe(false);
  });

  it("fails on a wrong content type for the OG image", async () => {
    const { opts } = makeOpts({ address: OTHER_ADDRESS, og: res(200, "text/html", "oops") });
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

  it("skips the step loop for a demo job and reads the report by address", async () => {
    const { opts, calls } = makeOpts();
    const results = await runSmoke(opts);
    expect(results.every((r) => r.ok)).toBe(true);
    expect(calls.some((c) => c.endsWith("/step"))).toBe(false);
    expect(calls).toContain(`GET /api/report/${DEFAULT_ADDRESS}`);
  });

  it("fails the demo read when the report has no sections or is not done", async () => {
    const empty = makeOpts({ demoReport: res(200, "application/json", { status: "done", report: { sections: [] } }) });
    expect((await runSmoke(empty.opts)).some((r) => !r.ok)).toBe(true);
    const running = makeOpts({ demoReport: res(200, "application/json", { status: "running" }) });
    expect((await runSmoke(running.opts)).some((r) => !r.ok)).toBe(true);
  });

  it("fails when the unknown share card is not the long-cache generic card", async () => {
    const wrongCache = new Response("png", { status: 200, headers: { "content-type": "image/png", "cache-control": "no-store" } });
    const { opts } = makeOpts({ unknownCard: wrongCache });
    const results = await runSmoke(opts);
    expect(results.find((r) => r.name.includes("generic card"))?.ok).toBe(false);
  });

  it("fails when text/plain start is not the INVALID_INPUT envelope", async () => {
    const { opts } = makeOpts({ textPlain: res(400, "application/json", { error: { code: "INVALID_ADDRESS" } }) });
    const results = await runSmoke(opts);
    expect(results.find((r) => r.name.includes("text/plain"))?.ok).toBe(false);
  });

  it("prints one PASS or FAIL line per check", async () => {
    const { opts } = makeOpts({ textPlain: res(200, "application/json", {}) });
    const lines: string[] = [];
    await runSmoke({ ...opts, log: (l) => lines.push(l) });
    expect(lines.every((l) => l.startsWith("PASS ") || l.startsWith("FAIL "))).toBe(true);
    expect(lines.some((l) => l.startsWith("FAIL "))).toBe(true);
  });
});

describe("smoke-prod pure decisions", () => {
  it("demoJobIdFor stays identical to the route module demoJobId", () => {
    expect(demoJobIdFor(DEFAULT_ADDRESS)).toBe(demoJobId(DEFAULT_ADDRESS));
    expect(demoJobIdFor(OTHER_ADDRESS)).toBe(demoJobId(OTHER_ADDRESS));
  });

  it("recognises the demo job id only for its own address", () => {
    expect(isDemoStart(DEFAULT_ADDRESS, { jobId: demoJobIdFor(DEFAULT_ADDRESS) })).toBe(true);
    expect(isDemoStart(OTHER_ADDRESS, { jobId: demoJobIdFor(DEFAULT_ADDRESS) })).toBe(false);
    expect(isDemoStart(DEFAULT_ADDRESS, { jobId: JOB })).toBe(false);
  });

  it("hasSlideContent needs a non-empty sections array", () => {
    expect(hasSlideContent({ report: { sections: [{}] } })).toBe(true);
    expect(hasSlideContent({ report: { sections: [] } })).toBe(false);
    expect(hasSlideContent({ report: null })).toBe(false);
    expect(hasSlideContent({})).toBe(false);
  });
});

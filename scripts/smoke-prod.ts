// Production smoke. Anonymous HTTP only: no keys, no cookies. Spends CoinGecko calls only when the wallet
// has no cached report (a first run of a long-tail wallet is about 17 calls).
//   BASE_URL=https://solana-wrapped-rosy.vercel.app pnpm smoke:prod
// Optional: SMOKE_ADDRESS (default: the 8-of-8 retail pump.fun wallet), SMOKE_MAX_STEPS (default 10).
import { pathToFileURL } from "node:url";

export const DEFAULT_ADDRESS = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const DEFAULT_MAX_STEPS = 10;

type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export interface SmokeOptions {
  readonly baseUrl: string;
  readonly address: string;
  readonly fetchFn: FetchFn;
  readonly maxSteps: number;
  readonly sleep: (ms: number) => Promise<void>;
  readonly now: () => number;
  readonly log: (line: string) => void;
}

export interface CheckResult {
  readonly name: string;
  readonly ok: boolean;
  readonly detail: string;
  readonly ms: number;
}

interface Ctx {
  readonly results: CheckResult[];
  readonly opts: SmokeOptions;
}

async function check(ctx: Ctx, name: string, run: () => Promise<string>): Promise<boolean> {
  const t0 = ctx.opts.now();
  let ok = true;
  let detail = "";
  try {
    detail = await run();
  } catch (err) {
    ok = false;
    detail = err instanceof Error ? err.message : String(err);
  }
  const ms = ctx.opts.now() - t0;
  ctx.results.push({ name, ok, detail, ms });
  ctx.opts.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail} ${ms}ms`);
  return ok;
}

function expectStatus(res: Response, want: number, contentType: string): string {
  const type = res.headers.get("content-type") ?? "";
  if (res.status !== want) throw new Error(`status ${res.status}, want ${want}`);
  if (!type.includes(contentType)) throw new Error(`content-type "${type}", want ${contentType}`);
  return `${res.status} ${contentType}`;
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  const body: unknown = await res.json();
  const isObject = typeof body === "object" && body !== null;
  if (!isObject) throw new Error("body is not a JSON object");
  return body as Record<string, unknown>;
}

export async function runSmoke(opts: SmokeOptions): Promise<readonly CheckResult[]> {
  const ctx: Ctx = { results: [], opts };
  const url = (p: string): string => `${opts.baseUrl.replace(/\/+$/, "")}${p}`;
  const f = opts.fetchFn;
  const json = { "content-type": "application/json" };

  await check(ctx, "GET /", async () => expectStatus(await f(url("/")), 200, "text/html"));
  await check(ctx, "GET /w/<address>?demo=1", async () =>
    expectStatus(await f(url(`/w/${opts.address}?demo=1`)), 200, "text/html"),
  );

  let jobId = "";
  const started = await check(ctx, "POST /api/report/start", async () => {
    const res = await f(url("/api/report/start"), { method: "POST", headers: json, body: JSON.stringify({ address: opts.address }) });
    const detail = expectStatus(res, 202, "application/json");
    const body = await readJson(res);
    if (typeof body.jobId !== "string") throw new Error("no jobId in body");
    jobId = body.jobId;
    return detail;
  });

  let done = false;
  if (started) {
    const stepped = await check(ctx, "POST /api/report/<id>/step loop", async () => {
      for (let i = 1; i <= opts.maxSteps; i += 1) {
        const res = await f(url(`/api/report/${jobId}/step`), { method: "POST" });
        if (res.status !== 200) throw new Error(`step ${i} status ${res.status}`);
        const body = await readJson(res);
        if (body.status === "failed") throw new Error(`step ${i} job failed`);
        if (body.status === "done") {
          done = true;
          return `done after ${i} steps`;
        }
        const wait = typeof body.retryAfterMs === "number" ? body.retryAfterMs : 0;
        if (wait > 0) await opts.sleep(wait);
      }
      throw new Error(`not done after ${opts.maxSteps} steps`);
    });
    if (!stepped) done = false;
  }

  if (done) {
    await check(ctx, "GET /api/report/<id>", async () => {
      const res = await f(url(`/api/report/${jobId}`));
      const detail = expectStatus(res, 200, "application/json");
      const body = await readJson(res);
      if (body.status !== "done" || typeof body.report !== "object") throw new Error("report missing in body");
      return detail;
    });

    let shareId = "";
    const shared = await check(ctx, "POST /api/share", async () => {
      const res = await f(url("/api/share"), { method: "POST", headers: json, body: JSON.stringify({ jobId }) });
      const detail = expectStatus(res, 200, "application/json");
      const body = await readJson(res);
      if (typeof body.shareId !== "string") throw new Error("no shareId in body");
      shareId = body.shareId;
      return detail;
    });

    if (shared) {
      await check(ctx, "GET /s/<shareId>", async () => expectStatus(await f(url(`/s/${shareId}`)), 200, "text/html"));
      await check(ctx, "GET /s/<shareId>/opengraph-image", async () =>
        expectStatus(await f(url(`/s/${shareId}/opengraph-image`)), 200, "image/png"),
      );
    }
  }
  return ctx.results;
}

export async function main(env: Readonly<Record<string, string | undefined>>): Promise<number> {
  const baseUrl = env.BASE_URL ?? "";
  if (baseUrl === "") {
    console.error("BASE_URL is required, for example https://solana-wrapped-rosy.vercel.app");
    return 2;
  }
  const address = env.SMOKE_ADDRESS === undefined || env.SMOKE_ADDRESS === "" ? DEFAULT_ADDRESS : env.SMOKE_ADDRESS;
  const maxSteps = Number(env.SMOKE_MAX_STEPS ?? DEFAULT_MAX_STEPS);
  const results = await runSmoke({
    baseUrl,
    address,
    fetchFn: (input, init) => fetch(input, init),
    maxSteps: Number.isFinite(maxSteps) && maxSteps > 0 ? maxSteps : DEFAULT_MAX_STEPS,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    now: Date.now,
    log: (line) => console.log(line),
  });
  const failed = results.filter((r) => !r.ok).length;
  console.log(`${results.length - failed}/${results.length} checks passed`);
  return failed === 0 ? 0 : 1;
}

const isEntry = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntry) {
  main(process.env).then((code) => process.exit(code));
}

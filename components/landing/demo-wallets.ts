import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { DEMO_REPORT_DIR } from "@/lib/report/demo";
import { readLimits } from "@/lib/report/constants";

type Env = Readonly<Record<string, string | undefined>>;

const SAFE_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/**
 * The sample chips on the landing: the effective served demo list (`readLimits(env).demoWallets`, the same list the
 * report route serves from) limited to addresses whose committed fixture exists. Any other address starts a paid live
 * job, so a chip must never outrun the env. Server side only: pass the result to the client form as a prop.
 */
export function servedDemoWallets(env: Env = process.env): readonly string[] {
  const override = env.DEMO_REPORT_DIR;
  const dir = path.resolve(process.cwd(), override !== undefined && override !== "" ? override : DEMO_REPORT_DIR);
  return readLimits(env).demoWallets.filter(
    (address) => SAFE_ADDRESS.test(address) && existsSync(path.join(dir, `${address}.json`)),
  );
}

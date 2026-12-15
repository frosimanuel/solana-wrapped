/**
 * Reads the committed fixtures the token-death dataset is derived from. Node only (scripts and tests); zero provider
 * calls. The file list is explicit so a new fixture never joins the public dataset unreviewed.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { reportSchema } from "@/lib/report/types";
import type { CandleFixture, DeriveInput, ReportFixture } from "./derive";

/**
 * Raw CoinGecko OHLCV day responses and the UTC day each was captured. Capture days come from fixtures/README.md
 * (probe of 2026-12-01) and from commit 7c25d6a (2026-12-01) for the Art and ÜBERCAT files.
 */
export const CANDLE_FIXTURES: readonly { readonly file: string; readonly capturedOn: string }[] = [
  { file: "fixtures/coingecko/ohlcv-day-dead-Art.json", capturedOn: "2026-12-01" },
  { file: "fixtures/coingecko/ohlcv-day-dead-UBERCAT.json", capturedOn: "2026-12-01" },
  { file: "fixtures/coingecko/ohlcv-day-dead-HOMELESS.json", capturedOn: "2026-12-01" },
  { file: "fixtures/coingecko/ohlcv-day-WIF-page1.json", capturedOn: "2026-12-01" },
  { file: "fixtures/coingecko/ohlcv-day-WIF-page2.json", capturedOn: "2026-12-01" },
];

/** The four real demo wallets baked on 2026-12-04 (commit 5b4932f), before the own-last-trade adjustment existed. */
export const REPORT_FIXTURES: readonly string[] = [
  "fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json",
  "fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json",
  "fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json",
  "fixtures/report/HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS.json",
];

/** The slide-deck demo report: a synthetic wallet with placeholder mints. Read only to count what is left out. */
export const SYNTHETIC_REPORT_FIXTURE = "fixtures/report/demo-report.json";

function readJson(root: string, file: string): unknown {
  return JSON.parse(readFileSync(path.join(root, file), "utf8"));
}

export function loadAutopsyInputs(root: string, generatedAt: string): DeriveInput {
  const candleFixtures: CandleFixture[] = CANDLE_FIXTURES.map(({ file, capturedOn }) => ({
    file,
    capturedOn,
    response: readJson(root, file) as CandleFixture["response"],
  }));
  const reportFixtures: ReportFixture[] = REPORT_FIXTURES.map((file) => ({ file, report: reportSchema.parse(readJson(root, file)) }));
  const synthetic = reportSchema.parse(readJson(root, SYNTHETIC_REPORT_FIXTURE));
  const syntheticDemoMints = synthetic.sections.flatMap((s) => (s.kind === "graveyard" ? s.tokens.map((t) => t.mint) : []));
  return { generatedAt, candleFixtures, reportFixtures, syntheticDemoMints };
}

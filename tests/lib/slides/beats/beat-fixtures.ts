// Test inputs for the beat builders. The Report fields are the real baked fixtures (read only). Wave C fields do not
// exist in the baked files yet, so each test adds them explicitly through `withWaveC`; those values are SYNTHETIC
// (marked in each test) except mints and symbols, which come from the real fixture they sit on.
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import wallet5Json from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { reportExtrasSchema, type ReportExtras } from "@/lib/report/extras-schema";
import { reportSchema, type Report } from "@/lib/report/types";

export const FKEY = reportSchema.parse(fkeyJson);
export const W28K = reportSchema.parse(wallet28Json);
export const W5FZF = reportSchema.parse(wallet5Json);

export const TARD_A = { symbol: "TARD", mint: "EB8ydYC1NEML9UvYEBygkoCYi7nHxtjZMghU3e2Rpump" };
export const TARD_B = { symbol: "TARD", mint: "8GXBqD2nmJzXnTVJA6UiMjHSBsU5hRXiuyMzEEespump" };
export const PLAGUE = { symbol: "PlagueNut", mint: "FDnHSGvksz3VMn6nvT5jFh1JWyiPrAZf4rRLwwKvpump" };
export const XMART = { symbol: "XMART", mint: "HdTAR2zQYrp4N1Eafhwtm4kreXAYQ3q3h1mRCFs3pump" };
export const SATOSHI = { symbol: "SATOSHI", mint: "HuC1W8tciWLAkgpdheexrorZF9dpSWF5u6taTGYKpump" };

export function withWaveC(report: Report, patch: Record<string, unknown>): ReportExtras {
  return reportExtrasSchema.parse({ ...report.extras, ...patch });
}

export function tradeCountOf(report: Report): number {
  const section = report.sections.find((s) => s.kind === "totals");
  if (section?.kind !== "totals") throw new Error("fixture has no totals section");
  return section.tradeCount;
}

export function deadTokensOf(report: Report): { mint: string; symbol: string; deathDate: string }[] {
  const section = report.sections.find((s) => s.kind === "graveyard");
  if (section?.kind !== "graveyard") return [];
  return [...section.tokens];
}

export function extrasOf(report: Report): ReportExtras {
  if (report.extras === undefined) throw new Error("fixture has no extras");
  return report.extras;
}

/** `count` consecutive UTC days from `start`, each with `swaps` swaps. Synthetic dates; used only for dot lists. */
export function consecutiveDays(start: string, count: number, swaps = 1): { date: string; swaps: number }[] {
  const out: { date: string; swaps: number }[] = [];
  const base = Date.parse(start);
  for (let i = 0; i < count; i++) out.push({ date: new Date(base + i * 86_400_000).toISOString().slice(0, 10), swaps });
  return out;
}

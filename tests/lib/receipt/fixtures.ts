// The four baked wallets' committed reports, for the receipt tests.
import { readFileSync } from "node:fs";
import path from "node:path";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema, type Report } from "@/lib/report/types";

export const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";

export function loadReport(address: string): Report {
  const file = path.resolve(process.cwd(), "fixtures/report", `${address}.json`);
  return reportSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

export const WALLETS: readonly string[] = BAKED_DEMO_WALLETS;

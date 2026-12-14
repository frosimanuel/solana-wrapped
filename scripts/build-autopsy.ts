// Builds the public token-death dataset from committed fixtures only (docs/specs/token-deaths-v1.md).
// Zero provider calls: no key is read, no network is touched.
//
//   pnpm autopsy:build
//
// Writes public/data/token-deaths.v1.json and public/data/token-deaths.v1.schema.json.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { deriveTokenDeaths } from "../lib/autopsy/derive";
import { loadAutopsyInputs } from "../lib/autopsy/load";
import { tokenDeathsSchema } from "../lib/autopsy/schema";

function main(): void {
  const root = process.cwd();
  const dataset = tokenDeathsSchema.parse(deriveTokenDeaths(loadAutopsyInputs(root, new Date().toISOString())));
  const outDir = path.join(root, "public", "data");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(path.join(outDir, "token-deaths.v1.json"), `${JSON.stringify(dataset, null, 2)}\n`);
  const jsonSchema = { $id: "token-deaths.v1.schema.json", title: "Solana Wrapped token deaths, v1", ...z.toJSONSchema(tokenDeathsSchema) };
  writeFileSync(path.join(outDir, "token-deaths.v1.schema.json"), `${JSON.stringify(jsonSchema, null, 2)}\n`);
  const left = dataset.excluded.reduce((n, e) => n + e.count, 0);
  console.log(`token-deaths.v1: ${dataset.tokens.length} published, ${left} left out (${dataset.excluded.map((e) => `${e.reason} ${e.count}`).join(", ")})`);
}

main();

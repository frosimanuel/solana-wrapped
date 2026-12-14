import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildReceipt } from "@/lib/receipt/build";
import { checkJsonSchema, schemaFieldPaths } from "@/lib/receipt/honesty";
import { PROMPT_PREAMBLE } from "@/lib/receipt/prompt";
import { RECEIPT_VERSION } from "@/lib/receipt/types";
import { reportSchema } from "@/lib/report/types";
import {
  FIELD_DESCRIPTIONS,
  RECEIPT_SCHEMA_ID,
  buildReceiptJsonSchema,
  forEachField,
  receiptJsonSchemaText,
} from "@/lib/schema/receipt-json-schema";

type JsonSchema = { readonly [key: string]: unknown };

const ROOT = process.cwd();
const SCHEMA_FILE = path.join(ROOT, "public/schema/receipt.v1.json");
const FIXTURES = path.join(ROOT, "fixtures/report");

function committed(): string {
  return readFileSync(SCHEMA_FILE, "utf8");
}

describe("public/schema/receipt.v1.json", () => {
  it("is exactly what ReceiptSchema builds (run `pnpm schema:receipt` after changing lib/receipt/types.ts)", () => {
    expect(committed()).toBe(receiptJsonSchemaText());
  });

  it("names itself, its draft and the receipt version", () => {
    const schema = JSON.parse(committed()) as Record<string, unknown>;
    expect(schema.$id).toBe(RECEIPT_SCHEMA_ID);
    expect(schema.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(schema.title).toBe(`Solana Wrapped receipt v${RECEIPT_VERSION}`);
    expect((schema.properties as Record<string, { const?: unknown }>).receipt?.const).toBe(RECEIPT_VERSION);
    expect(schema.additionalProperties).toBe(false);
  });

  it("describes every field, and describes no field that does not exist", () => {
    const schema = buildReceiptJsonSchema();
    const paths: string[] = [];
    const missing: string[] = [];
    forEachField(schema, (node, p) => {
      paths.push(p);
      if (typeof node.description !== "string" || node.description.length === 0) missing.push(p);
    });
    expect(missing).toEqual([]);
    expect(Object.keys(FIELD_DESCRIPTIONS).sort()).toEqual([...new Set(paths)].sort());
  });

  it("walks the same fields as the honesty check's schemaFieldPaths", () => {
    const schema = buildReceiptJsonSchema();
    const paths = new Set<string>();
    forEachField(schema, (_node, p) => paths.add(p));
    const honesty = new Set(schemaFieldPaths(schema as JsonSchema).map((p) => p.replace(/\?$/, "")));
    expect([...paths].sort()).toEqual([...honesty].sort());
  });

  it("makes the provenance object required on every section", () => {
    const schema = JSON.parse(committed()) as {
      properties: { sections: { items: { required: string[]; properties: { provenance: { required: string[] } } } } };
    };
    const section = schema.properties.sections.items;
    expect(section.required).toContain("provenance");
    expect(section.properties.provenance.required).toEqual(expect.arrayContaining(["summary", "entries", "notes"]));
  });

  const fixtures = readdirSync(FIXTURES).filter((f) => f.endsWith(".json") && !f.endsWith(".meta.json"));
  it.each(fixtures)("validates the receipt of %s with no schema drift", (file) => {
    const parsed = reportSchema.safeParse(JSON.parse(readFileSync(path.join(FIXTURES, file), "utf8")));
    if (!parsed.success) return; // not a report fixture (demo-extras.json)
    const receipt = buildReceipt(parsed.data, parsed.data.generatedAt);
    const asJson: unknown = JSON.parse(JSON.stringify(receipt));
    expect(checkJsonSchema(asJson, JSON.parse(committed()) as JsonSchema)).toEqual([]);
  });
});

describe("the published docs quote the prompt verbatim", () => {
  it.each(["README.md", "public/llms.txt", "docs/specs/receipt-v1.md"])("%s holds PROMPT_PREAMBLE", (file) => {
    expect(readFileSync(path.join(ROOT, file), "utf8")).toContain(PROMPT_PREAMBLE);
  });
});

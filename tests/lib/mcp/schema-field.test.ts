import { describe, expect, it } from "vitest";
import { explainField, splitPath } from "@/lib/mcp/schema-field";
import receiptSchema from "@/public/schema/receipt.v1.json";

describe("splitPath", () => {
  it("drops array markers and empty parts", () => {
    expect(splitPath("sections[0].provenance.entries[].endpoint")).toEqual(["sections", "provenance", "entries", "endpoint"]);
    expect(splitPath("  ")).toEqual([]);
  });
});

describe("explainField", () => {
  it("lists the top-level fields for an empty path", () => {
    const r = explainField("");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.field.fields.map((f) => f.name)).toEqual(Object.keys(receiptSchema.properties));
  });

  it("explains a nullable leaf with the schema's own description", () => {
    const r = explainField("window.truncatedAt");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.field.nullable).toBe(true);
    expect(r.field.required).toBe(true);
    expect(r.field.type).toBe("string");
    expect(r.field.description).toBe(receiptSchema.properties.window.properties.truncatedAt.description);
  });

  it("steps into arrays and reports enums", () => {
    const r = explainField("amounts[].unit");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.field.allowedValues).toEqual(["usd", "sol", "count", "days", "multiple", "share", "pct"]);
  });

  it("walks into a nested array of objects without the [] marker too", () => {
    const withMarker = explainField("sections[].provenance.entries[].source");
    const without = explainField("sections.provenance.entries.source");
    expect(withMarker.ok && without.ok).toBe(true);
    expect(withMarker).toEqual({ ...without, field: { ...(without.ok ? without.field : {}), path: "sections.provenance.entries.source" } });
  });

  it("names the fields that do exist when a path is wrong", () => {
    const r = explainField("window.start");
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.message).toContain("`start`");
    expect(r.validHere).toEqual(["from", "to", "label", "truncatedAt"]);
  });

  it("describes every top-level field (the schema promises a description on each)", () => {
    for (const name of Object.keys(receiptSchema.properties)) {
      const r = explainField(name);
      expect(r.ok, name).toBe(true);
      if (r.ok) expect(r.field.description, name).not.toBeNull();
    }
  });
});

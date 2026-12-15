import receiptSchema from "@/public/schema/receipt.v1.json";

/**
 * explain_field: walks public/schema/receipt.v1.json (JSON Schema draft 2020-12, no $ref) by a dotted path such as
 * `window.truncatedAt`, `amounts[].unit` or `sections[0].provenance.entries[].endpoint`. Pure: reads the committed schema only.
 */

interface SchemaNode {
  readonly type?: string | readonly string[];
  readonly description?: string;
  readonly properties?: Readonly<Record<string, SchemaNode>>;
  readonly required?: readonly string[];
  readonly items?: SchemaNode;
  readonly anyOf?: readonly SchemaNode[];
  readonly enum?: readonly unknown[];
  readonly const?: unknown;
  readonly pattern?: string;
}

export interface FieldExplanation {
  readonly path: string;
  readonly type: string;
  readonly nullable: boolean;
  readonly required: boolean;
  readonly description: string | null;
  readonly allowedValues: readonly unknown[] | null;
  readonly pattern: string | null;
  /** Child fields when the node is an object (or an array of objects), each with its own description. */
  readonly fields: readonly { readonly name: string; readonly description: string | null }[];
}

export type ExplainResult =
  | { readonly ok: true; readonly field: FieldExplanation }
  | { readonly ok: false; readonly message: string; readonly validHere: readonly string[] };

// The JSON import is typed by its literal shape; the walker only needs the generic schema shape above.
const ROOT = receiptSchema as unknown as SchemaNode;

/** `sections[0].provenance` → ["sections", "provenance"]; `[]` and `[n]` mean "an item of this array". */
export function splitPath(path: string): string[] {
  return path
    .trim()
    .replace(/\[\d*\]/g, "")
    .split(".")
    .map((part) => part.trim())
    .filter((part) => part !== "");
}

/** The non-null branch of an `anyOf: [X, {type: null}]`, so a nullable object can still be walked into. */
function concrete(node: SchemaNode): SchemaNode {
  if (node.anyOf === undefined) return node;
  const nonNull = node.anyOf.find((branch) => branch.type !== "null");
  if (nonNull === undefined) return node;
  return { ...nonNull, description: node.description ?? nonNull.description };
}

/** Steps through arrays to the object that holds named fields. */
function container(node: SchemaNode): SchemaNode {
  let current = concrete(node);
  while (current.items !== undefined) current = concrete(current.items);
  return current;
}

function isNullable(node: SchemaNode): boolean {
  const typeHasNull = Array.isArray(node.type) && node.type.includes("null");
  const anyOfHasNull = node.anyOf?.some((branch) => branch.type === "null") ?? false;
  return typeHasNull || anyOfHasNull;
}

function typeName(node: SchemaNode): string {
  const c = concrete(node);
  if (c.type === "array") {
    const inner = c.items === undefined ? "unknown" : typeName(c.items);
    return `array of ${inner}`;
  }
  if (Array.isArray(c.type)) return c.type.filter((t) => t !== "null").join(" | ");
  if (typeof c.type === "string") return c.type;
  if (c.const !== undefined) return typeof c.const;
  if (c.anyOf !== undefined) return c.anyOf.map((branch) => typeName(branch)).join(" | ");
  return "unknown";
}

function childList(node: SchemaNode): FieldExplanation["fields"] {
  const props = container(node).properties ?? {};
  return Object.entries(props).map(([name, child]) => ({ name, description: child.description ?? null }));
}

export function explainField(path: string): ExplainResult {
  const parts = splitPath(path);
  let node: SchemaNode = ROOT;
  let required = true;
  const walked: string[] = [];
  for (const part of parts) {
    const holder = container(node);
    const child = holder.properties?.[part];
    if (child === undefined) {
      const where = walked.length === 0 ? "the top level" : `\`${walked.join(".")}\``;
      const validHere = Object.keys(holder.properties ?? {});
      return { ok: false, message: `The receipt has no field \`${part}\` at ${where}.`, validHere };
    }
    required = holder.required?.includes(part) ?? false;
    node = child;
    walked.push(part);
  }
  const c = concrete(node);
  const itemNode = c.items === undefined ? c : concrete(c.items);
  const allowed = itemNode.enum ?? (itemNode.const === undefined ? null : [itemNode.const]);
  return {
    ok: true,
    field: {
      path: walked.length === 0 ? "(receipt)" : walked.join("."),
      type: typeName(node),
      nullable: isNullable(node),
      required,
      description: node.description ?? c.description ?? null,
      allowedValues: allowed,
      pattern: itemNode.pattern ?? null,
      fields: childList(node),
    },
  };
}

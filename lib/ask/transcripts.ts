import { z } from "zod";
import mihao from "@/fixtures/ask/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import zcat from "@/fixtures/ask/6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe.json";

/**
 * Real "ask any AI" transcripts (fixtures/ask/<address>.json): headless Claude Code sessions that answered three questions
 * through production's MCP server (/api/mcp). Prompts, tool calls and answers are verbatim from the session's stream-json
 * output; tool results are summarised (size, sha256, first 240 characters). Never edited: a wrong answer is a finding, not
 * something to fix in the file.
 */

const toolResultSchema = z.object({
  isError: z.boolean(),
  chars: z.number().int().nonnegative(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  head: z.string(),
});

const stepSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("text"), text: z.string() }),
  z.object({
    kind: z.literal("tool_call"),
    id: z.string(),
    name: z.string(),
    input: z.record(z.string(), z.unknown()),
    result: toolResultSchema.optional(),
  }),
]);

const transcriptSchema = z.object({
  id: z.enum(["money", "costliest-sale", "dead-tokens"]),
  question: z.string().min(1),
  prompt: z.string().min(1),
  startedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/),
  model: z.string().min(1),
  toolsAvailable: z.array(z.string()),
  steps: z.array(stepSchema),
  answer: z.string().min(1),
  numTurns: z.number().int().positive(),
  durationMs: z.number().nonnegative(),
});

export const askTranscriptsSchema = z.object({
  kind: z.literal("solana-wrapped/ask-transcripts"),
  version: z.literal(1),
  address: z.string().min(32),
  capturedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  receiptFormatVersion: z.literal(1),
  mcpServer: z.string().url(),
  client: z.object({ name: z.string(), version: z.string(), mode: z.string() }),
  editing: z.string(),
  transcripts: z.array(transcriptSchema).min(1),
});

export type AskTranscripts = z.infer<typeof askTranscriptsSchema>;
export type AskTranscript = AskTranscripts["transcripts"][number];
export type AskStep = AskTranscript["steps"][number];
export type AskToolCall = Extract<AskStep, { kind: "tool_call" }>;

/** Prefix Claude Code gives the tools of an MCP server named `solana-wrapped`. */
export const MCP_TOOL_PREFIX = "mcp__solana-wrapped__";

const BY_ADDRESS: ReadonlyMap<string, AskTranscripts> = new Map(
  [mihao, zcat].map((raw) => {
    const parsed = askTranscriptsSchema.parse(raw);
    return [parsed.address, parsed] as const;
  }),
);

/** The wallets that have a real transcript, in fixture order. */
export const ASK_ADDRESSES: readonly string[] = [...BY_ADDRESS.keys()];

/** The captured transcripts of a wallet, or null when nobody asked about it yet (the page then shows only the how-to). */
export function loadAskTranscripts(address: string): AskTranscripts | null {
  return BY_ADDRESS.get(address) ?? null;
}

/** Every tool call of a transcript, in order. */
export function toolCalls(transcript: AskTranscript): readonly AskToolCall[] {
  return transcript.steps.filter((s): s is AskToolCall => s.kind === "tool_call");
}

/** True when the model read the wallet through our MCP server at least once in this transcript. */
export function usedMcp(transcript: AskTranscript): boolean {
  return toolCalls(transcript).some((c) => c.name.startsWith(MCP_TOOL_PREFIX));
}

/** "get_receipt" for an MCP tool, the built-in name otherwise ("Read"). */
export function shortToolName(name: string): string {
  return name.startsWith(MCP_TOOL_PREFIX) ? name.slice(MCP_TOOL_PREFIX.length) : name;
}

/** One short human line for a tool call: what was asked, without the machine's local file paths. */
export function toolCallSummary(call: AskToolCall): string {
  const name = shortToolName(call.name);
  if (!call.name.startsWith(MCP_TOOL_PREFIX)) {
    const offset = typeof call.input.offset === "number" ? call.input.offset : 1;
    const limit = typeof call.input.limit === "number" ? call.input.limit : null;
    const range = limit === null ? `from line ${offset}` : `lines ${offset}–${offset + limit - 1}`;
    return `${name} · the saved receipt, ${range}`;
  }
  const args = Object.entries(call.input)
    .map(([k, v]) => `${k}: ${typeof v === "string" && v.length > 12 ? `${v.slice(0, 4)}…${v.slice(-4)}` : String(v)}`)
    .join(", ");
  return args === "" ? name : `${name} · ${args}`;
}

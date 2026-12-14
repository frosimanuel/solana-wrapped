import "server-only";
import { z } from "zod";
import { MissingApiKeyError, ProviderHttpError, ProviderShapeError } from "./errors";
import { createBudgetedFetch, type BudgetedFetch, type FetchImpl } from "./fetch-with-budget";

// Every option below was verified live by docs/research/helius-probe-2026-12-01.md (Q1, Q3, Q5).
export const HELIUS_RPC_URL = "https://mainnet.helius-rpc.com/";
export const HELIUS_PARSED_EVENTS_URL = "https://mainnet.helius-rpc.com/v1/parsed-events/transactions";
export const HELIUS_KEY_VAR = "HELIUS_API_KEY";

/** The probe sent 60 signatures in one Parsed Events call (1.07 s); no limit is documented. */
export const PARSED_EVENTS_BATCH_SIZE = 60;
/** Probe: limit 1000 works, 1001 returns -32602. */
export const MAX_TRANSACTIONS_PER_CALL = 1000;

/** JSON-RPC and Parsed Events errors arrive as HTTP 200 with an `error` body. */
export class HeliusError extends Error {
  readonly code: number;
  readonly method: string;
  constructor(method: string, code: number, message: string) {
    super(`helius ${method} error ${code}: ${message}`);
    this.name = "HeliusError";
    this.code = code;
    this.method = method;
  }
}

const errorBodySchema = z.object({ code: z.number().optional(), message: z.string().optional() });

const rpcEnvelopeSchema = z.object({
  result: z.unknown().optional(),
  error: errorBodySchema.optional(),
});

const signatureRowSchema = z.looseObject({
  signature: z.string(),
  slot: z.number(),
  err: z.unknown().nullable().optional(),
  blockTime: z.number().nullable().optional(),
});
export type HeliusSignatureRow = z.infer<typeof signatureRowSchema>;

const accountKeySchema = z.union([z.string(), z.looseObject({ pubkey: z.string(), signer: z.boolean().optional() })]);

const tokenBalanceSchema = z.looseObject({
  accountIndex: z.number(),
  mint: z.string(),
  owner: z.string().optional(),
  programId: z.string().optional(),
  uiTokenAmount: z.looseObject({ amount: z.string(), decimals: z.number() }),
});
export type HeliusTokenBalance = z.infer<typeof tokenBalanceSchema>;

const instructionSchema = z.looseObject({ programId: z.string().optional() });

export const fullTransactionSchema = z.looseObject({
  slot: z.number(),
  blockTime: z.number(),
  version: z.unknown().optional(),
  transaction: z.looseObject({
    signatures: z.array(z.string()).min(1),
    message: z.looseObject({
      accountKeys: z.array(accountKeySchema),
      instructions: z.array(instructionSchema).optional(),
    }),
  }),
  meta: z.looseObject({
    err: z.unknown().nullable().optional(),
    fee: z.number(),
    preBalances: z.array(z.number()),
    postBalances: z.array(z.number()),
    preTokenBalances: z.array(tokenBalanceSchema).nullish(),
    postTokenBalances: z.array(tokenBalanceSchema).nullish(),
    innerInstructions: z.array(z.looseObject({ instructions: z.array(instructionSchema) })).nullish(),
  }),
});
export type HeliusFullTransaction = z.infer<typeof fullTransactionSchema>;

const parsedEntrySchema = z.looseObject({
  signature: z.string(),
  parserStatus: z.string().optional(),
  parsed: z
    .looseObject({
      feePayer: z.string().nullish(),
      transactionStatus: z.string().nullish(),
      summary: z
        .looseObject({
          type: z.string().optional(),
          description: z.string().optional(),
          parsedData: z
            .looseObject({
              protocol: z.string().optional(),
              kind: z.string().optional(),
              input_mint: z.string().optional(),
              output_mint: z.string().optional(),
              inner_swaps: z.array(z.unknown()).optional(),
            })
            .nullish(),
        })
        .nullish(),
    })
    .nullish(),
});
export type ParsedEventEntry = z.infer<typeof parsedEntrySchema>;

const accountInfoSchema = z.object({
  value: z
    .object({ owner: z.string(), executable: z.boolean(), lamports: z.number() })
    .nullable(),
});

export type AccountInfo =
  | { readonly exists: false }
  | { readonly exists: true; readonly owner: string; readonly executable: boolean; readonly lamports: number };

interface RequestBase {
  readonly address: string;
  /** Unix seconds, inclusive (maps to filters.blockTime.gte). */
  readonly startTime?: number;
  /** Unix seconds, inclusive (maps to filters.blockTime.lte). */
  readonly endTime?: number;
  readonly limit: number;
  readonly paginationToken?: string;
  readonly sortOrder?: "asc" | "desc";
  /** Probe: values other than the numeric 1 break on version-1 transactions (-32015). */
  readonly maxSupportedTransactionVersion: 1;
  readonly tokenAccounts?: "balanceChanged";
}
export interface SignaturesRequest extends RequestBase {
  readonly transactionDetails: "signatures";
}
export interface FullRequest extends RequestBase {
  readonly transactionDetails: "full";
}

export interface SignaturesPage {
  readonly data: readonly HeliusSignatureRow[];
  readonly paginationToken: string | null;
  readonly credits: number;
}
export interface FullPage {
  readonly data: readonly HeliusFullTransaction[];
  readonly paginationToken: string | null;
  readonly credits: number;
  /** Items that did not match the expected shape and were skipped. */
  readonly malformed: number;
}

export interface ParseResult {
  readonly entries: readonly ParsedEventEntry[];
  readonly calls: number;
  /** Parsed Events cost is not observable (docs say 10 per request); never summed into credits. */
  readonly credits: null;
}

/** A token's own name as DAS reports it (D-062). */
export interface AssetName {
  readonly symbol: string;
  readonly name: string;
}

/** DAS getAssetBatch accepts up to 1000 ids per call. */
export const ASSET_BATCH_SIZE = 1000;

const assetSchema = z.looseObject({
  id: z.string().optional(),
  content: z.looseObject({ metadata: z.looseObject({ symbol: z.string().nullish(), name: z.string().nullish() }).nullish() }).nullish(),
  token_info: z.looseObject({ symbol: z.string().nullish() }).nullish(),
});

/** DAS getAssetsByOwner page size. One call reads one page: a wallet at or over this many assets is "full" and not counted. */
export const DAS_OWNER_PAGE_LIMIT = 1000;

// Live-probed (helius-probe-2026-12-01 Q6): top level `total, limit, page, items`; asset keys `interface, id, compression,
// grouping, burnt, content` (from getAsset). NOT probed live: `grouping[].collection_metadata.name` and the `options` param
// name (`showCollectionMetadata`, `showUnverifiedCollections`); both come from the Helius docs, so every field here is loose.
const ownerPageSchema = z.object({
  total: z.number().optional(),
  limit: z.number().optional(),
  page: z.number().optional(),
  items: z.array(z.unknown()),
});

const ownerItemSchema = z.looseObject({
  id: z.string(),
  interface: z.string().optional(),
  burnt: z.boolean().nullish(),
  compression: z.looseObject({ compressed: z.boolean().optional() }).nullish(),
  grouping: z
    .array(
      z.looseObject({
        group_key: z.string(),
        group_value: z.string(),
        verified: z.boolean().nullish(),
        collection_metadata: z.looseObject({ name: z.string().nullish() }).nullish(),
      }),
    )
    .nullish(),
});
export type OwnerAsset = z.infer<typeof ownerItemSchema>;

export interface AssetsByOwnerPage {
  readonly items: readonly OwnerAsset[];
  /** Items that did not match the expected shape and were skipped. */
  readonly malformed: number;
  readonly limit: number;
  /** The page came back at the limit: more assets may exist, so a count from it would be a floor. */
  readonly full: boolean;
}

export interface HeliusUsage {
  readonly calls: number;
  /** Credits counted for getTransactionsForAddress only. */
  readonly credits: number;
  readonly parsedEventsCalls: number;
}

export interface HeliusClientOptions {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly fetchImpl?: FetchImpl;
  readonly maxCalls?: number;
  readonly requestsPerSecond?: number;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
}

export interface HeliusClient {
  getTransactionsForAddress(request: SignaturesRequest): Promise<SignaturesPage>;
  getTransactionsForAddress(request: FullRequest): Promise<FullPage>;
  parseTransactions(signatures: readonly string[]): Promise<ParseResult>;
  getAccountInfo(address: string): Promise<AccountInfo>;
  /** DAS names for a list of mints, one call per 1000 (D-062). A mint DAS does not know is absent from the result. */
  getAssetBatch(mints: readonly string[]): Promise<Readonly<Record<string, AssetName>>>;
  /** DAS assets the owner holds now, exactly one call (page 1, limit 1000). */
  getAssetsByOwner(owner: string): Promise<AssetsByOwnerPage>;
  usage(): HeliusUsage;
  readonly budget: BudgetedFetch;
}

/** Docs: 10 credits per 100 transactions in full mode; signatures mode is a flat 10 (probe doc Q5). */
export function creditsForPage(details: "signatures" | "full", rows: number): number {
  if (details === "signatures") return 10;
  return Math.max(1, Math.ceil(rows / 100)) * 10;
}

/** Helius family: the JSON-RPC method for RPC calls, the path for parsed events. Never the query (it holds the key). */
export function heliusFamilyOf(url: string, init?: RequestInit): string {
  const path = (url.split("?")[0] ?? url).replace("https://mainnet.helius-rpc.com/", "").replace(/^v1\//, "");
  if (path !== "") return path;
  const body = init?.body;
  if (typeof body !== "string") return "rpc-unknown";
  try {
    const parsed: unknown = JSON.parse(body);
    const method = typeof parsed === "object" && parsed !== null ? (parsed as { method?: unknown }).method : undefined;
    return typeof method === "string" ? method : "rpc-unknown";
  } catch {
    return "rpc-unknown";
  }
}

export function createHeliusClient(options: HeliusClientOptions = {}): HeliusClient {
  const budget = createBudgetedFetch({
    provider: "helius",
    familyOf: heliusFamilyOf,
    maxCalls: options.maxCalls ?? 200,
    requestsPerSecond: options.requestsPerSecond ?? 5,
    fetchImpl: options.fetchImpl,
    sleep: options.sleep,
    now: options.now,
  });
  let credits = 0;
  let parsedEventsCalls = 0;

  function readKey(): string {
    const env = options.env ?? process.env;
    const key = env[HELIUS_KEY_VAR];
    if (key === undefined || key === "") throw new MissingApiKeyError(HELIUS_KEY_VAR);
    return key;
  }

  async function post(url: string, body: unknown): Promise<unknown> {
    const response = await budget.fetch(`${url}?api-key=${encodeURIComponent(readKey())}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new ProviderHttpError("helius", response.status);
    return response.json();
  }

  function throwIfErrorBody(method: string, json: unknown): void {
    if (typeof json !== "object" || json === null || Array.isArray(json)) return;
    const parsed = errorBodySchema.safeParse((json as { error?: unknown }).error);
    const hasError = (json as { error?: unknown }).error !== undefined;
    if (!hasError) return;
    const error = parsed.success ? parsed.data : {};
    throw new HeliusError(method, error.code ?? 0, error.message ?? "unknown");
  }

  async function rpc(method: string, params: unknown): Promise<unknown> {
    const json = await post(HELIUS_RPC_URL, { jsonrpc: "2.0", id: "1", method, params });
    throwIfErrorBody(method, json);
    const envelope = rpcEnvelopeSchema.safeParse(json);
    if (!envelope.success) throw new ProviderShapeError("helius", "json-rpc envelope");
    return envelope.data.result;
  }

  function buildConfig(request: SignaturesRequest | FullRequest): Record<string, unknown> {
    const blockTime: Record<string, number> = {};
    if (request.startTime !== undefined) blockTime.gte = request.startTime;
    if (request.endTime !== undefined) blockTime.lte = request.endTime;
    const filters: Record<string, unknown> = {};
    if (Object.keys(blockTime).length > 0) filters.blockTime = blockTime;
    if (request.tokenAccounts !== undefined) filters.tokenAccounts = request.tokenAccounts;
    const config: Record<string, unknown> = {
      transactionDetails: request.transactionDetails,
      limit: request.limit,
      sortOrder: request.sortOrder ?? "asc",
      maxSupportedTransactionVersion: request.maxSupportedTransactionVersion,
    };
    if (request.transactionDetails === "full") config.encoding = "jsonParsed";
    if (request.paginationToken !== undefined) config.paginationToken = request.paginationToken;
    if (Object.keys(filters).length > 0) config.filters = filters;
    return config;
  }

  const pageSchema = z.object({
    data: z.array(z.unknown()),
    paginationToken: z.string().nullable().optional(),
  });

  async function getTransactionsForAddress(request: SignaturesRequest): Promise<SignaturesPage>;
  async function getTransactionsForAddress(request: FullRequest): Promise<FullPage>;
  async function getTransactionsForAddress(
    request: SignaturesRequest | FullRequest,
  ): Promise<SignaturesPage | FullPage> {
    const isLimitValid = Number.isInteger(request.limit) && request.limit >= 1 && request.limit <= MAX_TRANSACTIONS_PER_CALL;
    if (!isLimitValid) throw new RangeError(`limit must be an integer from 1 to ${MAX_TRANSACTIONS_PER_CALL}`);
    const result = await rpc("getTransactionsForAddress", [request.address, buildConfig(request)]);
    const page = pageSchema.safeParse(result);
    if (!page.success) throw new ProviderShapeError("helius", "getTransactionsForAddress page");
    const token = page.data.paginationToken ?? null;
    const spent = creditsForPage(request.transactionDetails, page.data.data.length);
    credits += spent;
    if (request.transactionDetails === "signatures") {
      const rows = z.array(signatureRowSchema).safeParse(page.data.data);
      if (!rows.success) throw new ProviderShapeError("helius", "signature rows");
      return { data: rows.data, paginationToken: token, credits: spent };
    }
    const valid: HeliusFullTransaction[] = [];
    let malformed = 0;
    for (const item of page.data.data) {
      const parsed = fullTransactionSchema.safeParse(item);
      if (parsed.success) valid.push(parsed.data);
      else malformed += 1;
    }
    return { data: valid, paginationToken: token, credits: spent, malformed };
  }

  return {
    budget,
    getTransactionsForAddress,
    async parseTransactions(signatures: readonly string[]): Promise<ParseResult> {
      const entries: ParsedEventEntry[] = [];
      let calls = 0;
      for (let start = 0; start < signatures.length; start += PARSED_EVENTS_BATCH_SIZE) {
        const batch = signatures.slice(start, start + PARSED_EVENTS_BATCH_SIZE);
        const json = await post(HELIUS_PARSED_EVENTS_URL, { transactions: batch });
        calls += 1;
        parsedEventsCalls += 1;
        throwIfErrorBody("parsed-events/transactions", json);
        const list = z.array(parsedEntrySchema).safeParse(json);
        if (!list.success) throw new ProviderShapeError("helius", "parsed events array");
        entries.push(...list.data);
      }
      return { entries, calls, credits: null };
    },
    async getAccountInfo(address: string): Promise<AccountInfo> {
      const result = await rpc("getAccountInfo", [address, { encoding: "base64", dataSlice: { offset: 0, length: 0 } }]);
      const info = accountInfoSchema.safeParse(result);
      if (!info.success) throw new ProviderShapeError("helius", "getAccountInfo result");
      if (info.data.value === null) return { exists: false };
      return { exists: true, ...info.data.value };
    },
    async getAssetBatch(mints: readonly string[]): Promise<Readonly<Record<string, AssetName>>> {
      const out: Record<string, AssetName> = {};
      for (let start = 0; start < mints.length; start += ASSET_BATCH_SIZE) {
        const ids = mints.slice(start, start + ASSET_BATCH_SIZE);
        const result = await rpc("getAssetBatch", { ids });
        const list = z.array(z.unknown()).safeParse(result);
        if (!list.success) throw new ProviderShapeError("helius", "getAssetBatch result");
        list.data.forEach((raw, index) => {
          const asset = assetSchema.safeParse(raw);
          if (!asset.success) return;
          const id = asset.data.id ?? ids[index];
          const symbol = asset.data.content?.metadata?.symbol ?? asset.data.token_info?.symbol ?? "";
          const name = asset.data.content?.metadata?.name ?? "";
          if (id === undefined || symbol.trim() === "") return;
          out[id] = { symbol: symbol.trim(), name: name.trim() };
        });
      }
      return out;
    },
    async getAssetsByOwner(owner: string): Promise<AssetsByOwnerPage> {
      const result = await rpc("getAssetsByOwner", {
        ownerAddress: owner,
        page: 1,
        limit: DAS_OWNER_PAGE_LIMIT,
        options: { showCollectionMetadata: true, showUnverifiedCollections: false, showFungible: false, showNativeBalance: false },
      });
      const page = ownerPageSchema.safeParse(result);
      if (!page.success) throw new ProviderShapeError("helius", "getAssetsByOwner result");
      const items: OwnerAsset[] = [];
      let malformed = 0;
      for (const raw of page.data.items) {
        const parsed = ownerItemSchema.safeParse(raw);
        if (parsed.success) items.push(parsed.data);
        else malformed += 1;
      }
      return { items, malformed, limit: DAS_OWNER_PAGE_LIMIT, full: page.data.items.length >= DAS_OWNER_PAGE_LIMIT };
    },
    usage(): HeliusUsage {
      return { calls: budget.stats().calls, credits, parsedEventsCalls };
    },
  };
}

let shared: HeliusClient | undefined;

export function getHeliusClient(): HeliusClient {
  shared ??= createHeliusClient();
  return shared;
}

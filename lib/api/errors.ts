import "server-only";
import { CacheUnavailableError, CacheValueTooLargeError } from "@/lib/cache/errors";

export type ApiErrorCode =
  | "INVALID_ADDRESS"
  | "INVALID_INPUT"
  | "NOT_A_WALLET_TOKEN_ACCOUNT"
  | "NOT_A_WALLET_PROGRAM"
  | "JOB_NOT_FOUND"
  | "SHARE_NOT_FOUND"
  | "RECEIPT_EXPIRED"
  | "REPORT_NOT_READY"
  | "RATE_LIMITED"
  | "BUDGET_EXHAUSTED"
  | "WALLET_TOO_LARGE"
  | "CACHE_UNAVAILABLE"
  | "JOBS_UNAVAILABLE"
  | "MISSING_KEY"
  | "INTERNAL_ERROR";

interface ErrorSpec {
  readonly status: number;
  readonly message: string;
}

export const ERROR_TABLE: Readonly<Record<ApiErrorCode, ErrorSpec>> = {
  INVALID_ADDRESS: { status: 400, message: "That is not a valid Solana address." },
  INVALID_INPUT: { status: 400, message: "The request was not understood. Check it and try again." },
  NOT_A_WALLET_TOKEN_ACCOUNT: {
    status: 422,
    message: "That is a token account or token. Paste the wallet that owns it.",
  },
  NOT_A_WALLET_PROGRAM: { status: 422, message: "That is a program, not a wallet." },
  JOB_NOT_FOUND: { status: 404, message: "We could not find that report. It may have expired, so start it again." },
  SHARE_NOT_FOUND: { status: 404, message: "We could not find that share card." },
  // W1.3: no cached report behind /api/receipt (never built, or past REPORT_TTL_SECONDS). The receipt endpoint never
  // starts a job, so the only way back is the app.
  RECEIPT_EXPIRED: { status: 404, message: "This report expired; reopen your year." },
  REPORT_NOT_READY: { status: 409, message: "That report is not finished yet. Try again in a moment." },
  RATE_LIMITED: { status: 429, message: "Too many requests from your connection. Please wait a bit and try again." },
  BUDGET_EXHAUSTED: {
    status: 429,
    message: "We have hit today's data limit for new wallets. Saved reports and the demo wallets still work. Try again tomorrow.",
  },
  WALLET_TOO_LARGE: { status: 422, message: "This wallet has more activity than we can process right now." },
  CACHE_UNAVAILABLE: { status: 503, message: "The service is busy right now. Please try again in a minute." },
  JOBS_UNAVAILABLE: {
    status: 503,
    message: "New reports are switched off on this deployment. Saved reports and the demo wallets still work.",
  },
  // D-035. 503 like JOBS_UNAVAILABLE: a setup problem on this deployment, not a bad request. Never names a value.
  MISSING_KEY: {
    status: 503,
    message: "This deployment is missing a data key (CoinGecko or Helius), so it cannot build new reports. The example wallets still work.",
  },
  INTERNAL_ERROR: { status: 500, message: "Something went wrong on our side. Please try again." },
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly retryAfterSeconds: number | undefined;
  constructor(code: ApiErrorCode, message?: string, retryAfterSeconds?: number) {
    super(message ?? ERROR_TABLE[code].message);
    this.name = "ApiError";
    this.code = code;
    this.status = ERROR_TABLE[code].status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export interface ErrorBody {
  readonly error: { readonly code: ApiErrorCode; readonly message: string };
}

export function errorResponse(error: ApiError): Response {
  const headers = new Headers();
  if (error.retryAfterSeconds !== undefined) headers.set("Retry-After", String(error.retryAfterSeconds));
  const body: ErrorBody = { error: { code: error.code, message: error.message } };
  return Response.json(body, { status: error.status, headers });
}

/** Maps any thrown value to a response. Unknown errors never leak their text. */
export function toErrorResponse(err: unknown): Response {
  if (err instanceof ApiError) return errorResponse(err);
  // A value too big for the cache is about the wallet's size, not traffic: never "busy".
  if (err instanceof CacheValueTooLargeError) return errorResponse(new ApiError("WALLET_TOO_LARGE"));
  if (err instanceof CacheUnavailableError) return errorResponse(new ApiError("CACHE_UNAVAILABLE"));
  return errorResponse(new ApiError("INTERNAL_ERROR"));
}

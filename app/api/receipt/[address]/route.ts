import { ApiError, errorResponse, toErrorResponse } from "@/lib/api/errors";
import { getCache } from "@/lib/cache";
import { readLimits, reportKey } from "@/lib/report/constants";
import { loadDemoReport } from "@/lib/report/demo";
import { reportSchema, type Report } from "@/lib/report/types";
import { buildReceipt } from "@/lib/receipt/build";
import { DEFAULT_LOCALE, localeOf, type Locale } from "@/lib/receipt/i18n";
import { toMarkdown } from "@/lib/receipt/markdown";
import { parseWalletAddress } from "@/lib/solana/address";

interface Context {
  readonly params: Promise<{ address: string }>;
}

type ReceiptFormat = "md" | "json";

const CONTENT_TYPES: Readonly<Record<ReceiptFormat, string>> = {
  md: "text/markdown; charset=utf-8",
  json: "application/json; charset=utf-8",
};

function readFormat(request: Request): ReceiptFormat | null {
  const raw = new URL(request.url).searchParams.get("format");
  if (raw === null || raw === "md") return "md";
  if (raw === "json") return "json";
  return null;
}

/** Only `lang=es` gives the Spanish receipt; anything else is the English one, as on the page. */
function readLocale(request: Request): Locale {
  return localeOf(new URL(request.url).searchParams.get("lang") ?? undefined);
}

/**
 * `receipt-5FZf-ftiJ.md`: enough of the address to tell two files apart, short enough for a download bar. The Spanish file
 * is `receipt-5FZf-ftiJ-es.md`, so downloading both never overwrites one with the other.
 */
function receiptFilename(address: string, format: ReceiptFormat, locale: Locale): string {
  const suffix = locale === DEFAULT_LOCALE ? "" : `-${locale}`;
  return `receipt-${address.slice(0, 4)}-${address.slice(-4)}${suffix}.${format}`;
}

/** A baked demo report from disk, else the cached report. Read-only: no provider call and no cache write. */
async function findReport(address: string): Promise<Report | null> {
  const demo = loadDemoReport(address, readLimits(process.env));
  if (demo !== null) return demo;
  const cached = await getCache().get(reportKey(address));
  if (cached === null) return null;
  const parsed = reportSchema.safeParse(cached);
  return parsed.success ? parsed.data : null;
}

/**
 * GET /api/receipt/<address>?format=md|json[&lang=es] (W1.3). The receipt of a report that already exists: the same report always
 * gives the same bytes, because its only timestamp is the report's own `generatedAt`.
 */
export async function GET(request: Request, context: Context): Promise<Response> {
  try {
    const { address: raw } = await context.params;
    const parsedAddress = parseWalletAddress(raw);
    if (!parsedAddress.ok) return errorResponse(new ApiError("INVALID_ADDRESS"));
    const format = readFormat(request);
    if (format === null) return errorResponse(new ApiError("INVALID_INPUT", "Use format=md or format=json."));

    const report = await findReport(parsedAddress.address);
    if (report === null) return errorResponse(new ApiError("RECEIPT_EXPIRED"));

    const locale = readLocale(request);
    const receipt = buildReceipt(report, report.generatedAt, locale);
    const body = format === "md" ? toMarkdown(receipt, locale) : `${JSON.stringify(receipt, null, 2)}\n`;
    const headers = new Headers({
      "Content-Type": CONTENT_TYPES[format],
      "Content-Disposition": `attachment; filename="${receiptFilename(parsedAddress.address, format, locale)}"`,
      // The report can expire or be rebuilt; never let a shared cache answer for it.
      "Cache-Control": "no-store",
    });
    return new Response(body, { status: 200, headers });
  } catch (err) {
    return toErrorResponse(err);
  }
}

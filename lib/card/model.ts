import type { SharePayload } from "@/lib/api/share-card";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { formatDate, formatMoney, formatMultiple, truncateDisplay } from "@/lib/content/format";

export type LineTone = "gain" | "loss" | "neutral";

export interface CardLine {
  readonly text: string;
  readonly tone: LineTone;
}

/** Everything the 1200x630 card shows. Pure data: no JSX, no fonts, no clock. */
export interface CardModel {
  readonly kind: "report" | "generic";
  readonly year: string;
  /** Shortened address, never longer than 9 characters; empty on the generic card. */
  readonly handle: string;
  readonly headline: string;
  readonly label: string;
  readonly lines: readonly CardLine[];
  readonly tokensLabel: string | null;
  readonly tokens: readonly string[];
  readonly bestMoment: string | null;
  readonly attribution: string;
  readonly alt: string;
}

const PERIOD_YEAR = 2026;
const YEAR_END_MS = Date.parse("2026-12-31T23:59:59Z");
const MAX_LINES = 3;
const MAX_TOKENS = 3;
const TOKEN_MAX_CHARS = 10;
const BEST_MOMENT_MAX_CHARS = 100;
const MIN_SWAPS_FOR_RANK = 5;
const ELLIPSIS = "…";

const METRIC_LABELS: Readonly<Record<string, string>> = {
  volume: "by trading volume",
  profit: "by realized profit",
  tokens: "by tokens traded",
};

function isCount(value: number | undefined): value is number {
  return value !== undefined && Number.isFinite(value) && value >= 0;
}

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

/** `1,284`; `12.4K` from 10,000; `2.5M`, `2.5B` above. Never more than 3 significant digits past 10K. */
export function compactCount(value: number): string {
  const v = Math.round(value);
  if (v < 10_000) return v.toLocaleString("en-US");
  const units: readonly (readonly [number, string])[] = [
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ];
  for (const [size, suffix] of units) {
    if (v >= size) {
      const scaled = v / size;
      const text = scaled < 100 ? (Math.round(scaled * 10) / 10).toFixed(1).replace(/\.0$/, "") : String(Math.round(scaled));
      return `${text}${suffix}`;
    }
  }
  return String(v);
}

/** `$842`, `$1.4K`, `$3.4M`, `$4200B`: formatMoney tops out at M, so billions are handled here. */
export function compactMoney(value: number): string {
  const v = Math.abs(value);
  if (v >= 999_500_000) return `$${Math.round(v / 1e9).toLocaleString("en-US").replace(/,/g, "")}B`;
  return formatMoney(v);
}

export function shortHandle(address: string): string {
  const clean = address.replace(/[^A-Za-z0-9]/g, "");
  if (clean.length <= 9) return clean;
  return `${clean.slice(0, 4)}${ELLIPSIS}${clean.slice(-4)}`;
}

function yearLabel(generatedAt: string): string {
  const generated = Date.parse(generatedAt);
  const isYearOver = !Number.isNaN(generated) && generated > YEAR_END_MS;
  return isYearOver ? `${PERIOD_YEAR}` : `${PERIOD_YEAR} so far`;
}

function tokenSymbols(symbols: readonly string[]): string[] {
  return symbols
    .map((s) => truncateDisplay(s.trim(), TOKEN_MAX_CHARS))
    .filter((s) => s.length > 0)
    .slice(0, MAX_TOKENS);
}

function bestMomentText(text: string | null | undefined): string | null {
  if (typeof text !== "string") return null;
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean === "") return null;
  return truncateDisplay(clean, BEST_MOMENT_MAX_CHARS);
}

function pnlLine(usd: number): CardLine {
  if (Math.abs(usd) < 0.005) return { text: "break-even realized", tone: "neutral" };
  const gained = usd > 0;
  return { text: `${gained ? "+" : "-"}${compactMoney(usd)} realized`, tone: gained ? "gain" : "loss" };
}

function dateOrNull(iso: string): string | null {
  if (Number.isNaN(Date.parse(iso))) return null;
  return formatDate(iso, PERIOD_YEAR);
}

function altText(handle: string, headline: string, label: string): string {
  const who = handle === "" ? "Solana Wrapped card" : `Solana Wrapped card for ${handle}`;
  return `${who}: ${headline} ${label}. ${ATTRIBUTION_TEXT}.`.replace(/\s+/g, " ");
}

/** What a preview shows when the share id is unknown or the payload is unusable. HTTP 200 still. */
export function genericCardModel(): CardModel {
  const headline = "A Solana year in review";
  const label = "Paste any wallet and see what the long tail did to it.";
  return {
    kind: "generic",
    year: `${PERIOD_YEAR}`,
    handle: "",
    headline,
    label,
    lines: [],
    tokensLabel: null,
    tokens: [],
    bestMoment: null,
    attribution: ATTRIBUTION_TEXT,
    alt: altText("", headline, label),
  };
}

function isUsablePayload(p: SharePayload): boolean {
  return (
    typeof p === "object" &&
    p !== null &&
    typeof p.address === "string" &&
    p.address.length > 0 &&
    typeof p.graveyard === "object" &&
    p.graveyard !== null &&
    Array.isArray(p.graveyard.symbols)
  );
}

export interface CardModelOptions {
  /** Overrides `payload.percentileMethod` (D-014). */
  readonly percentileMethod?: string;
  /** Defaults to NODE_ENV === "production". */
  readonly isProduction?: boolean;
}

export function buildCardModel(payload: SharePayload, options: CardModelOptions = {}): CardModel {
  if (!isUsablePayload(payload)) return genericCardModel();

  const handle = shortHandle(payload.address);
  const swaps = isCount(payload.tradeCount) ? payload.tradeCount : undefined;
  const graveCount = isCount(payload.graveyard.count) ? payload.graveyard.count : 0;
  const tokens = tokenSymbols(payload.graveyard.symbols);

  const pct = payload.percentile;
  const hasValidPercentile =
    pct !== undefined &&
    Number.isFinite(pct.percentile) &&
    pct.percentile >= 0 &&
    pct.percentile <= 100 &&
    Number.isFinite(pct.sampleSize) &&
    pct.sampleSize > 0;
  const isBigEnoughToRank = swaps === undefined || swaps >= MIN_SWAPS_FOR_RANK;
  const isProduction = options.isProduction ?? process.env.NODE_ENV === "production";
  const isPlaceholderSample = (options.percentileMethod ?? payload.percentileMethod) === "placeholder" && isProduction;
  const showPercentile = hasValidPercentile && isBigEnoughToRank && !isPlaceholderSample;

  const cf = payload.counterfactual;
  const hasCounterfactual = cf !== undefined && Number.isFinite(cf.peakMultiple) && cf.peakMultiple > 1;

  let headline = "";
  let label = "";
  let usesSwaps = false;
  let usesCounterfactual = false;

  if (showPercentile && pct !== undefined) {
    const top = Math.max(1, Math.round(100 - pct.percentile));
    const metric = METRIC_LABELS[pct.metric] ?? `by ${truncateDisplay(pct.metric.replace(/[^A-Za-z0-9 ]/g, ""), 16)}`;
    headline = `Top ${top}%`;
    label = `of ${compactCount(pct.sampleSize)} sampled wallets, ${metric}`;
  } else if (hasCounterfactual && cf !== undefined) {
    const date = dateOrNull(cf.soldAt);
    headline = formatMultiple(cf.peakMultiple);
    label = date === null ? "A token you sold went on to peak here" : `A token you sold on ${date} went on to peak here`;
    usesCounterfactual = true;
  } else if (swaps !== undefined && swaps > 0) {
    headline = compactCount(swaps);
    label = `${plural(swaps, "swap", "swaps")} in ${yearLabel(payload.generatedAt)}`;
    usesSwaps = true;
  } else if (graveCount > 0) {
    headline = compactCount(graveCount);
    label = `dead ${plural(graveCount, "token", "tokens")} in your wallet's year`;
  } else {
    headline = "No swaps yet";
    label = `in ${yearLabel(payload.generatedAt)}`;
  }

  const lines: CardLine[] = [];
  if (!usesSwaps && swaps !== undefined && swaps > 0) {
    lines.push({ text: `${compactCount(swaps)} ${plural(swaps, "swap", "swaps")}`, tone: "neutral" });
  }
  if (payload.realizedPnlUsd !== undefined && Number.isFinite(payload.realizedPnlUsd) && swaps !== 0) {
    lines.push(pnlLine(payload.realizedPnlUsd));
  }
  if (!usesCounterfactual && hasCounterfactual && cf !== undefined) {
    const date = dateOrNull(cf.soldAt);
    const when = date === null ? "" : ` on ${date}`;
    lines.push({ text: `A token you sold${when} later hit ${formatMultiple(cf.peakMultiple)}`, tone: "neutral" });
  }

  const tokensLabel = graveCount > 0 ? `${compactCount(graveCount)} dead ${plural(graveCount, "token", "tokens")}` : null;

  return {
    kind: "report",
    year: yearLabel(payload.generatedAt),
    handle,
    headline,
    label,
    lines: lines.slice(0, MAX_LINES),
    tokensLabel,
    tokens,
    bestMoment: bestMomentText(payload.bestMoment),
    attribution: ATTRIBUTION_TEXT,
    alt: altText(handle, headline, label),
  };
}

// Punchline selection engine. Rules come from docs/content/punchlines.md ("How to read this file" and "Rules").
import { evaluateWhen, firstMetricName } from "@/lib/content/expr";
import {
  formatCount,
  formatDate,
  formatDuration,
  formatMoney,
  formatMultiple,
} from "@/lib/content/format";
import { displayLabel, fitLabel } from "@/lib/content/token-label";
import { rankText } from "@/lib/slides/copy";
import { FALLBACKS, TEMPLATES } from "@/lib/content/templates.generated";
import type {
  Catalog,
  DeckPunchlines,
  FieldScope,
  Fallback,
  PunchlineContext,
  PunchlineFields,
  SelectedPunchline,
  SlideKey,
  Template,
  Tone,
} from "@/lib/content/types";

const DEFAULT_CATALOG: Catalog = { templates: TEMPLATES, fallbacks: FALLBACKS };

/** Token display cap from punchlines.md. Names arrive already sanitized (24 chars); this only shortens for display. */
export const TOKEN_DISPLAY_MAX = 12;

interface PoolSpec {
  /** Template sections (headings of punchlines.md) that feed this slide. */
  readonly pools: readonly string[];
  /** If set, only these ids are taken from the pools. */
  readonly onlyIds?: readonly string[];
  readonly excludeIds?: readonly string[];
  /** Fallback pool for this slide. */
  readonly fallbackPool: string;
  /** Render nothing, not a generic line, when no template fits (a half of a merged slide that has no data). */
  readonly skipFallback?: boolean;
  /** Slide-level gate: nothing renders (not even a fallback) unless this metric is present, so a hidden or placeholder slide gains no line. */
  readonly requiresMetric?: string;
  /** Field set that fills these templates when it is not the slide's own. */
  readonly fieldScope?: FieldScope;
}

// The intro and the card's moment line have no pool of their own on purpose (the card uses `closing` and `bestMoment`).
const SLIDE_POOLS: Readonly<Partial<Record<SlideKey, readonly PoolSpec[]>>> = {
  totals: [{ pools: ["totals"], fallbackPool: "totals" }],
  trades: [
    { pools: ["biggest-win"], fallbackPool: "biggest-win", skipFallback: true, fieldScope: "biggest-win" },
    { pools: ["biggest-loss"], fallbackPool: "biggest-loss", skipFallback: true, fieldScope: "biggest-loss" },
  ],
  graveyard: [{ pools: ["graveyard"], fallbackPool: "graveyard", skipFallback: true }],
  "what-if": [
    { pools: ["counterfactual"], fallbackPool: "counterfactual", skipFallback: true },
    { pools: ["pnl"], onlyIds: ["pnl-beat-sol", "pnl-lost-to-sol"], fallbackPool: "pnl", skipFallback: true, fieldScope: "sol-story" },
  ],
  // Rule 1: a blocked tone takes the neutral fallback, so the pool keeps its fallbacks; only a real rank (a metric) opens the slide.
  percentile: [{ pools: ["percentile"], fallbackPool: "percentile", requiresMetric: "percentile.bestTopPct" }],
  card: [{ pools: ["closing"], fallbackPool: "closing" }],
};

/** Deck order: the slide order of docs/design/screens.md section 1 (the intro has no punchline). */
export const DECK_ORDER: readonly SlideKey[] = ["totals", "trades", "graveyard", "what-if", "percentile", "card"];

/** FNV-1a, 32 bit. Deterministic: same wallet, same lines (rule 8). */
export function hashAddress(address: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < address.length; i += 1) {
    h ^= address.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

type FieldKind = "count" | "money" | "multiple" | "duration" | "date" | "percentWhole" | "raw" | "token" | "sol" | "topPct" | "solGap";

const FIELD_KINDS: Readonly<Record<string, FieldKind>> = {
  swaps: "count", tokens: "count", busiestSwaps: "count", deadCount: "count", touched: "count", activeDays: "count",
  airdropCount: "count", failed: "count", graduated: "count", pumpswapTokens: "count", sampleSize: "count",
  volume: "money", profit: "money", loss: "money", missed: "money", avoided: "money", airdropValue: "money",
  fees: "money", tips: "money", vsSol: "solGap",
  multiple: "multiple",
  daysEarly: "duration", days: "duration", holdDays: "duration", shortLife: "duration", longLife: "duration",
  gapDays: "duration", longestStreak: "duration",
  saleDate: "date", buyDate: "date", deathDate: "date", busiestDate: "date",
  dropPct: "percentWhole", nightPct: "percentWhole", weekendPct: "percentWhole",
  topPct: "topPct", metricLabel: "raw",
  token: "token", topToken: "token",
  feesSol: "sol",
};

function periodYear(period: string): number {
  const year = Number.parseInt(period, 10);
  if (Number.isNaN(year)) return 2026;
  return year;
}

function formatField(name: string, raw: number | string, period: string): string | null {
  const kind = FIELD_KINDS[name];
  if (kind === undefined) return null;
  // R4-07: a token field carries the report-wide label ("MUMU 5Laf"); its mint suffix keeps its case and survives the cap.
  if (kind === "token") return fitLabel(displayLabel(String(raw)), TOKEN_DISPLAY_MAX);
  if (kind === "raw") return String(raw);
  // The view model passes the Difference row's own string (cents or whole dollars); a bare number is a plain amount.
  if (kind === "solGap" && typeof raw === "string") return raw;
  // A money field may arrive already formatted at the slide's own precision ("$9,672"); same string on screen and in the line.
  if (kind === "money" && typeof raw === "string" && raw.startsWith("$")) return raw;
  if (kind === "topPct") {
    const rank = Number(raw);
    if (Number.isNaN(rank)) return null;
    return String(Math.max(1, Math.round(rank)));
  }
  if (kind === "date") return formatDate(String(raw), periodYear(period));
  const n = typeof raw === "number" ? raw : Number(raw);
  if (Number.isNaN(n)) return null;
  switch (kind) {
    case "count":
      return formatCount(n);
    case "solGap":
    case "money":
      return formatMoney(n);
    case "multiple":
      return formatMultiple(n);
    case "duration":
      return formatDuration(n);
    case "percentWhole":
      return `${Math.round(n)}%`;
    case "sol":
      return `${n.toFixed(2)} SOL`;
    default:
      return null;
  }
}

/** Fills `{placeholders}`. Returns null when any cannot be filled: suppress, never soften (rule 4). */
export function interpolate(text: string, ctx: PunchlineContext, extra?: PunchlineFields): string | null {
  let missing = false;
  const out = text.replace(/\{(\w+)\}/g, (_match, name: string) => {
    if (name === "period") return ctx.period;
    if (name === "rank") {
      // The slide's own phrase (rankText) for the same rounded number, never a second wording.
      const rankRaw = extra?.topPct ?? ctx.fields.topPct;
      const rankValue = Number(rankRaw);
      if (rankRaw === undefined || Number.isNaN(rankValue)) {
        missing = true;
        return "";
      }
      return rankText(Math.max(1, Math.round(rankValue)));
    }
    const raw = extra?.[name] ?? ctx.fields[name];
    if (raw === undefined) {
      missing = true;
      return "";
    }
    const formatted = formatField(name, raw, ctx.period);
    if (formatted === null) {
      missing = true;
      return "";
    }
    return formatted;
  });
  return missing ? null : out;
}

interface Candidate {
  readonly template: Template;
  readonly text: string;
  readonly magnitude: number;
  readonly tieHash: number;
}

function magnitudeOf(template: Template, ctx: PunchlineContext): number {
  const name = firstMetricName(template.when);
  if (name === undefined) return 0;
  const value = (ctx.metrics as Record<string, number | boolean | undefined>)[name];
  if (typeof value === "number") return Math.abs(value);
  return 0;
}

/** Rule 12: lines that say "nothing to regret" (cf-none). They step aside when the SOL comparison on the same slide says holding SOL would have earned more. */
const NO_REGRET_IDS: readonly string[] = ["cf-none"];

function contradictsSolComparison(template: Template, ctx: PunchlineContext): boolean {
  if (!NO_REGRET_IDS.includes(template.id)) return false;
  const vsSol = ctx.metrics["pnl.vsSolUsd"];
  return typeof vsSol === "number" && vsSol < 0;
}

function isEligible(template: Template, ctx: PunchlineContext): boolean {
  if (contradictsSolComparison(template, ctx)) return false;
  return evaluateWhen(template.when, ctx.metrics) === true;
}

function candidatesFor(
  spec: PoolSpec,
  ctx: PunchlineContext,
  catalog: Catalog,
  fieldsFor: (template: Template) => PunchlineFields,
): Candidate[] {
  const out: Candidate[] = [];
  for (const template of catalog.templates) {
    if (!spec.pools.includes(template.pool)) continue;
    if (spec.onlyIds !== undefined && !spec.onlyIds.includes(template.id)) continue;
    if (spec.excludeIds?.includes(template.id)) continue;
    if (!isEligible(template, ctx)) continue;
    const text = interpolate(template.text, ctx, fieldsFor(template));
    if (text === null) continue;
    out.push({
      template,
      text,
      magnitude: magnitudeOf(template, ctx),
      tieHash: hashAddress(`${ctx.address}:${template.id}`),
    });
  }
  return out.sort((a, b) => {
    if (a.template.priority !== b.template.priority) return b.template.priority - a.template.priority;
    if (a.magnitude !== b.magnitude) return b.magnitude - a.magnitude;
    return a.tieHash - b.tieHash;
  });
}

function pickFallback(spec: PoolSpec, ctx: PunchlineContext, catalog: Catalog): SelectedPunchline | null {
  const pool: Fallback[] = catalog.fallbacks.filter((f) => f.pool === spec.fallbackPool);
  if (pool.length === 0) return null;
  const chosen = pool[hashAddress(ctx.address) % 6] ?? pool[0];
  if (chosen === undefined) return null;
  const text = interpolate(chosen.text, ctx);
  if (text === null) return null;
  return { id: chosen.id, text, tone: "neutral", priority: 0, isFallback: true, pool: chosen.pool };
}

export interface SelectOptions {
  readonly catalog?: Catalog;
  /** Tone of the previous slide's punchline: the first line of this slide must differ (rule 1). */
  readonly avoidTone?: Tone | null;
}

/** Punchline lines for one slide (up to two on the merged slides, none for the intro). */
export function selectForSlide(slide: SlideKey, ctx: PunchlineContext, options: SelectOptions = {}): SelectedPunchline[] {
  const specs = SLIDE_POOLS[slide];
  if (specs === undefined) return [];
  const catalog = options.catalog ?? DEFAULT_CATALOG;
  const lines: SelectedPunchline[] = [];
  specs.forEach((spec, index) => {
    const isGated = spec.requiresMetric !== undefined && ctx.metrics[spec.requiresMetric as keyof PunchlineContext["metrics"]] === undefined;
    if (isGated) return;
    const fields: PunchlineFields = { ...ctx.fields, ...(ctx.slideFields?.[spec.fieldScope ?? slide] ?? {}) };
    const ranked = candidatesFor(spec, ctx, catalog, () => fields);
    const avoid = index === 0 ? options.avoidTone ?? null : null;
    const pick = avoid === null ? ranked[0] : ranked.find((c) => c.template.tone !== avoid);
    if (pick !== undefined) {
      lines.push({
        id: pick.template.id,
        text: pick.text,
        tone: pick.template.tone,
        priority: pick.template.priority,
        isFallback: false,
        pool: pick.template.pool,
      });
      return;
    }
    if (spec.skipFallback === true) return;
    const fallback = pickFallback(spec, ctx, catalog);
    if (fallback !== null) lines.push(fallback);
  });
  return lines;
}

/** One punchline per slide for the whole deck, with the tone alternation rule applied in deck order. */
export function selectDeck(ctx: PunchlineContext, options: { readonly catalog?: Catalog } = {}): DeckPunchlines {
  const deck: DeckPunchlines = {};
  const isZeroActivity = ctx.metrics["totals.swaps"] === 0;
  if (isZeroActivity) {
    // Rule 11: zero-activity wallets get totals-zero-*, close-quiet and the fallbacks, nothing else.
    deck.totals = selectForSlide("totals", ctx, options);
    deck.card = selectForSlide("card", ctx, options);
    return deck;
  }
  let previousTone: Tone | null = null;
  let previousWasFallback = false;
  for (const slide of DECK_ORDER) {
    const isNeutralAfterFallback = previousTone === "neutral" && previousWasFallback;
    const avoidTone = isNeutralAfterFallback ? null : previousTone;
    const lines = selectForSlide(slide, ctx, { ...options, avoidTone });
    if (lines.length === 0) continue;
    deck[slide] = lines;
    const first = lines[0];
    if (first !== undefined) {
      previousTone = first.tone;
      previousWasFallback = first.isFallback;
    }
  }
  return deck;
}

// Which per-slide field set fills a template of each pool when the share card picks across the whole deck.
const POOL_FIELD_SCOPE: Readonly<Record<string, FieldScope>> = {
  totals: "totals",
  pnl: "pnl",
  "biggest-win": "biggest-win",
  "biggest-loss": "biggest-loss",
  counterfactual: "what-if",
  graveyard: "graveyard",
  percentile: "percentile",
  streaks: "busiest-day",
  airdrops: "airdrops-and-fees",
  "sol-fees": "airdrops-and-fees",
  closing: "card",
};

const BEST_MOMENT_IDS: readonly string[] = [
  "pnl-big-profit", "pnl-profit", "cf-near-peak", "cf-dodged", "pct-top1", "pct-top10", "st-long", "air-big", "close-best-win",
];

function isBestMomentId(id: string): boolean {
  return id.startsWith("win-") || BEST_MOMENT_IDS.includes(id);
}

/**
 * Share card default (rules 2 and 3): the eligible `warm` template with the highest priority among win-*, pnl-big-profit,
 * pnl-profit, cf-near-peak, cf-dodged, pct-top1, pct-top10, st-long, air-big, close-best-win. Loss lines are never in the
 * list, so a loss is never the headline while a win exists.
 */
export function bestMoment(ctx: PunchlineContext, options: { readonly catalog?: Catalog } = {}): SelectedPunchline | null {
  const catalog = options.catalog ?? DEFAULT_CATALOG;
  const pools = [...new Set(catalog.templates.filter((t) => isBestMomentId(t.id)).map((t) => t.pool))];
  const spec: PoolSpec = { pools, fallbackPool: "closing" };
  const ranked = candidatesFor(spec, ctx, catalog, (t) => ({
    ...ctx.fields,
    ...(ctx.slideFields?.[POOL_FIELD_SCOPE[t.pool] ?? "totals"] ?? {}),
  })).filter(
    (c) => isBestMomentId(c.template.id) && c.template.tone === "warm",
  );
  const pick = ranked[0];
  if (pick === undefined) return null;
  return {
    id: pick.template.id,
    text: pick.text,
    tone: pick.template.tone,
    priority: pick.template.priority,
    isFallback: false,
    pool: pick.template.pool,
  };
}

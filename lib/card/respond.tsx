import { ImageResponse } from "next/og";
import type { SharePayload } from "@/lib/api/share-card";
import type { CardFont } from "./fonts";
import type { SharePayloadLoader } from "./load";
import { buildCardModel, genericCardModel, type CardModel } from "./model";
import { CARD_HEIGHT, CARD_WIDTH, CardTree, POSTER_HEIGHT, POSTER_WIDTH, type CardVariant } from "./render";

/** A stored share never changes, so its card can sit on a CDN for a day. */
export const KNOWN_CACHE_CONTROL = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";
/** The fallback is short-lived: the id may be written a moment later. */
/**
 * An id with no stored share. Cached long so a loop over random ids is absorbed by the CDN instead of rendering
 * per request (MEDIUM-3); the fallback image is the same for every such id.
 */
export const UNKNOWN_CACHE_CONTROL = "public, max-age=3600, s-maxage=86400";
export const FALLBACK_CACHE_CONTROL = "public, max-age=60, s-maxage=60";

export interface RespondDeps {
  readonly loadPayload: SharePayloadLoader;
  readonly loadFonts: () => Promise<readonly CardFont[]>;
  /** Data URI of the attribution logo; omitted in tests that do not need it. */
  readonly loadLogo?: () => Promise<string>;
  /** Data URI of the persona's share background for the variant (R1-01); omitted in tests that do not need it. */
  readonly loadArt?: (archetypeId: string, variant: CardVariant) => Promise<string>;
  /** Swap dollar figures for ratios and percentages on the card. Default false. */
  readonly hideAmounts?: boolean;
  /** "og" (1200x630, the default) or "poster" (1080x1350, 4:5). */
  readonly variant?: CardVariant;
  /**
   * The wallet's primary SNS name, shown instead of the short address (display only). Resolves null when it has none;
   * rejects when the lookup failed, which renders without the name on the short cache. Omitted in tests that do not need it.
   */
  readonly loadHandleName?: (address: string) => Promise<string | null>;
}

const SIZES: Readonly<Record<CardVariant, { readonly width: number; readonly height: number }>> = {
  og: { width: CARD_WIDTH, height: CARD_HEIGHT },
  poster: { width: POSTER_WIDTH, height: POSTER_HEIGHT },
};

export function renderCardResponse(
  model: CardModel,
  fonts: readonly CardFont[],
  cacheControl: string,
  logoSrc?: string,
  variant: CardVariant = "og",
  artSrc?: string,
): ImageResponse {
  return new ImageResponse(<CardTree model={model} logoSrc={logoSrc} artSrc={artSrc} variant={variant} />, {
    ...SIZES[variant],
    // An empty array makes Satori throw; undefined selects next/og's bundled default face.
    ...(fonts.length === 0 ? {} : { fonts: fonts.map((f) => ({ name: f.name, data: f.data, weight: f.weight, style: f.style })) }),
    headers: { "Cache-Control": cacheControl },
  });
}

function safeModel(payload: SharePayload | null, hideAmounts: boolean, handleName: string | null): { model: CardModel; known: boolean } {
  if (payload === null) return { model: genericCardModel(), known: false };
  try {
    const model = buildCardModel(payload, { hideAmounts, handleName });
    return { model, known: model.kind === "report" };
  } catch {
    return { model: genericCardModel(), known: false };
  }
}

/**
 * Always an image. An unknown id, a bad payload, a cache failure, a missing font file or a missing logo
 * file all give a 200 PNG. A degraded render (no custom fonts, or text attribution instead of the logo)
 * gets the short cache so a fixed deploy replaces it quickly.
 * With no fonts passed, next/og falls back to its bundled default face.
 */
export async function respondWithCard(shareId: string, deps: RespondDeps): Promise<Response> {
  let loadFailed = false;
  const payload = await deps.loadPayload(shareId).catch(() => {
    loadFailed = true;
    return null;
  });
  const { loadHandleName } = deps;
  let nameFailed = false;
  const hasAddress = payload !== null && typeof payload.address === "string";
  const handleName =
    loadHandleName === undefined || !hasAddress
      ? null
      : await loadHandleName(payload.address).catch(() => {
          nameFailed = true;
          return null;
        });
  const { model, known } = safeModel(payload, deps.hideAmounts ?? false, handleName);
  const fonts = await deps.loadFonts().catch(() => null);
  const logoSrc = deps.loadLogo === undefined ? undefined : await deps.loadLogo().catch(() => null);
  const variant = deps.variant ?? "og";
  // A card with no archetype (generic, or stored before archetypes) has no art by design: that is not a degraded render.
  const { loadArt } = deps;
  const { archetypeId } = model;
  const artSrc = loadArt === undefined || archetypeId === null ? undefined : await loadArt(archetypeId, variant).catch(() => null);
  const isDegraded = fonts === null || logoSrc === null || artSrc === null || nameFailed;
  const isLongCacheOk = known && !isDegraded;
  const isUnknownId = payload === null && !loadFailed && !isDegraded;
  let cacheControl = FALLBACK_CACHE_CONTROL;
  if (isLongCacheOk) cacheControl = KNOWN_CACHE_CONTROL;
  if (isUnknownId) cacheControl = UNKNOWN_CACHE_CONTROL;
  return renderCardResponse(
    model,
    fonts ?? [],
    cacheControl,
    logoSrc ?? undefined,
    variant,
    artSrc ?? undefined,
  );
}

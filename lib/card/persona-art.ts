import type { ArchetypeId } from "@/lib/slides/archetype";

/**
 * R1-01: the card is the story's climax, so it carries the persona's chrome object (the settled frame of the persona
 * clip, baked by `scripts/art/make-card-art.sh`). One still per archetype, three files each in public/card-art/persona/:
 * `<id>.webp` for the face on screen, `<id>-poster.jpg` and `<id>-og.jpg` as the share images' full-bleed background
 * (the night aura plate with the object screen-blended in; Satori embeds JPEG, not WebP). Client-safe: paths only.
 */
export const PERSONA_ART_IDS = [
  "got-away",
  "sniper",
  "escape-artist",
  "gravedigger",
  "grinder",
  "token-tourist",
  "quiet-one",
] as const satisfies readonly ArchetypeId[];

/** D-054 item 4: one hero image per screen at most 120 KB. Each share background is one data URI in one render. */
export const CARD_ART_BYTES_CAP = 120 * 1024;

export type ShareArtVariant = "og" | "poster";

/** A stored share's id is data from the cache: only a known archetype ever names a file. */
export function isPersonaArtId(id: unknown): id is ArchetypeId {
  return typeof id === "string" && (PERSONA_ART_IDS as readonly string[]).includes(id);
}

/** The still the card face shows, served from public/. */
export function personaStillSrc(id: ArchetypeId): string {
  return `/card-art/persona/${id}.webp`;
}

/** The share image background for one archetype and size, relative to public/. */
export function personaShareArtFile(id: ArchetypeId, variant: ShareArtVariant): string {
  return `card-art/persona/${id}-${variant}.jpg`;
}

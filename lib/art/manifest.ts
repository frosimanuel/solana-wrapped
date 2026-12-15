import { SLIDE_KEYS, type SlideKey } from "@/lib/content/types";
import type { FieldName } from "@/lib/design/fields";

/**
 * The art manifest (Wave C, lane A1; docs/design/art.md). Keyed by slide key and role, never by an option's file
 * names, so any of the three art directions (o1, o2, o3) imports onto the same ids:
 *
 *   `<slide>.hero`        one full-frame image per screen (at most 120 KB, long side at most 1080 px)
 *   `<slide>.overlay-N`   up to two cut-outs on the screen (at most 40 KB each)
 *   `<slide>.carried`     the art element a transition hands to the next screen (at most 40 KB)
 *   `kit.<shape>`         the raster the kit shapes (Comet, RingStack, Burst, DotGrid, Scribble, Tombstone) draw
 *
 * Files live at `public/art/<screen>/`. A placeholder is `ph-<name>.webp`; once the import script has put a picked
 * option's image there it is `<name>.webp` and its id joins `GENERATED_IDS`. Screens only ever see ids.
 */

/** The 23 view keys come from the V1 contract (lib/content/types.ts); the manifest is typed on them. */
export { SLIDE_KEYS };
export type { SlideKey };

export type ArtRole = "hero" | "overlay" | "carried";

export type KitShape = "comet" | "ring" | "burst" | "dots" | "scribbleUnderline" | "scribbleLoop" | "tomb";

export type ArtId =
  | `${SlideKey}.hero`
  | `${SlideKey}.overlay-${1 | 2}`
  | `${SlideKey}.carried`
  | `kit.${KitShape}`;

export interface ArtAsset {
  readonly id: ArtId;
  readonly role: ArtRole;
  /** Directory under `public/art/`. */
  readonly dir: string;
  /** File stem without `ph-` and `.webp`. */
  readonly name: string;
  /** Pixel size of the WebP on disk, pinned by `art-budget.test.ts`. */
  readonly width: number;
  readonly height: number;
}

export interface SlideArt {
  /** Provisional field (wave-c.md 2.2); the stage re-runs the neighbor rule after skips. */
  readonly field: FieldName;
  readonly hero: ArtId;
  readonly overlays: readonly ArtId[];
  readonly carried?: ArtId;
  /** Where the hero's subject sits, 0 to 1 from the top-left. Used as `object-position` when the frame crops. */
  readonly focal: { readonly x: number; readonly y: number };
}

/** Ids whose files are real generated art (`<name>.webp`, no `ph-`). The import script lists the ids to add here. */
// art:generated:begin
export const GENERATED_IDS: ReadonlySet<ArtId> = new Set<ArtId>([]);
// art:generated:end

const HERO_SIZE = { width: 498, height: 1080 } as const;
const OVERLAY_SIZE = { width: 320, height: 320 } as const;
const CARRIED_SIZE = { width: 240, height: 240 } as const;

interface SlideSpec {
  readonly field: FieldName;
  readonly overlays: 0 | 1 | 2;
  readonly carried: boolean;
  readonly focal: { readonly x: number; readonly y: number };
}

const centre = { x: 0.5, y: 0.5 } as const;

/** Fields from wave-c.md 2.2. Overlays and carried elements: the transition pairs in section 6 that hand art over. */
const SLIDE_SPECS: Readonly<Record<SlideKey, SlideSpec>> = {
  intro: { field: "ultraviolet", overlays: 0, carried: true, focal: { x: 0.3, y: 0.35 } }, // comet head becomes the quiz "?"
  quiz: { field: "pink", overlays: 0, carried: false, focal: centre },
  totals: { field: "sun", overlays: 1, carried: false, focal: centre }, // receipt paper
  day1: { field: "night", overlays: 0, carried: false, focal: centre },
  busiest: { field: "night", overlays: 0, carried: false, focal: centre },
  rhythm: { field: "pink", overlays: 0, carried: true, focal: centre }, // lit calendar dots
  top5: { field: "coral", overlays: 0, carried: false, focal: centre },
  held: { field: "coral", overlays: 0, carried: false, focal: centre },
  nfts: { field: "night", overlays: 0, carried: false, focal: centre },
  ticker: { field: "ultraviolet", overlays: 0, carried: true, focal: centre }, // the ticker band
  fees: { field: "coral", overlays: 0, carried: false, focal: centre },
  narr: { field: "pink", overlays: 0, carried: false, focal: centre },
  solyear: { field: "sun", overlays: 0, carried: false, focal: centre },
  when: { field: "night", overlays: 0, carried: false, focal: centre },
  solmoments: { field: "night", overlays: 0, carried: false, focal: centre },
  trades: { field: "coral", overlays: 1, carried: false, focal: centre }, // medal or chip
  longhold: { field: "sun", overlays: 0, carried: false, focal: centre },
  graveyard: { field: "night", overlays: 1, carried: false, focal: { x: 0.5, y: 0.7 } }, // tombstone
  doa: { field: "night", overlays: 0, carried: false, focal: { x: 0.5, y: 0.7 } },
  survivors: { field: "night", overlays: 0, carried: false, focal: centre },
  "what-if": { field: "sun", overlays: 1, carried: false, focal: centre },
  percentile: { field: "pink", overlays: 0, carried: false, focal: centre },
  persona: { field: "ultraviolet", overlays: 0, carried: false, focal: centre },
  card: { field: "sun", overlays: 1, carried: true, focal: centre }, // the card shrinking into the End
  utility: { field: "night", overlays: 0, carried: false, focal: centre },
};

const KIT_FILES: Readonly<Record<KitShape, { name: string; width: number; height: number }>> = {
  comet: { name: "comet", width: 340, height: 85 },
  ring: { name: "ring", width: 320, height: 320 },
  burst: { name: "burst", width: 280, height: 280 },
  dots: { name: "dots", width: 32, height: 32 },
  scribbleUnderline: { name: "scribble-underline", width: 300, height: 40 },
  scribbleLoop: { name: "scribble-loop", width: 300, height: 40 },
  tomb: { name: "tomb", width: 300, height: 380 },
};

export const KIT_ART: Readonly<Record<KitShape, ArtId>> = {
  comet: "kit.comet",
  ring: "kit.ring",
  burst: "kit.burst",
  dots: "kit.dots",
  scribbleUnderline: "kit.scribbleUnderline",
  scribbleLoop: "kit.scribbleLoop",
  tomb: "kit.tomb",
};

function buildSlideArt(): Readonly<Record<SlideKey, SlideArt>> {
  const out: Partial<Record<SlideKey, SlideArt>> = {};
  for (const key of SLIDE_KEYS) {
    const spec = SLIDE_SPECS[key];
    const overlays: ArtId[] = [];
    for (let n = 1; n <= spec.overlays; n += 1) overlays.push(`${key}.overlay-${n as 1 | 2}`);
    out[key] = {
      field: spec.field,
      hero: `${key}.hero`,
      overlays,
      ...(spec.carried ? { carried: `${key}.carried` as ArtId } : {}),
      focal: spec.focal,
    };
  }
  return out as Readonly<Record<SlideKey, SlideArt>>;
}

export const SLIDE_ART: Readonly<Record<SlideKey, SlideArt>> = buildSlideArt();

function buildAssets(): readonly ArtAsset[] {
  const list: ArtAsset[] = [];
  for (const key of SLIDE_KEYS) {
    const s = SLIDE_ART[key];
    list.push({ id: s.hero, role: "hero", dir: key, name: "hero", ...HERO_SIZE });
    s.overlays.forEach((id, i) => {
      list.push({ id, role: "overlay", dir: key, name: `overlay-${i + 1}`, ...OVERLAY_SIZE });
    });
    if (s.carried) list.push({ id: s.carried, role: "carried", dir: key, name: "carried", ...CARRIED_SIZE });
  }
  for (const shape of Object.keys(KIT_ART) as KitShape[]) {
    const f = KIT_FILES[shape];
    list.push({ id: KIT_ART[shape], role: "overlay", dir: "kit", name: f.name, width: f.width, height: f.height });
  }
  return list;
}

export const ART_ASSETS: readonly ArtAsset[] = buildAssets();

const BY_ID: ReadonlyMap<string, ArtAsset> = new Map(ART_ASSETS.map((a) => [a.id, a]));

export function artAsset(id: ArtId): ArtAsset {
  const asset = BY_ID.get(id);
  if (!asset) throw new Error(`unknown art id: ${id}`);
  return asset;
}

/** Public URL of an asset: `/art/<screen>/<name>.webp`, or `ph-<name>.webp` while it is still a placeholder. */
export function artUrl(id: ArtId): string {
  const a = artAsset(id);
  const prefix = GENERATED_IDS.has(id) ? "" : "ph-";
  return `/art/${a.dir}/${prefix}${a.name}.webp`;
}

/**
 * D-068: the one gate. An id outside `GENERATED_IDS` renders nothing in every environment (development and test
 * included): nothing drawn is ever shown. Only `/dev/art` passes `allowPlaceholder` to see the labeled placeholders.
 * Components and the preloader ask here and never read `NODE_ENV` themselves.
 */
export function artVisible(id: ArtId, allowPlaceholder = false): boolean {
  if (GENERATED_IDS.has(id)) return true;
  return allowPlaceholder;
}

/** Whether the image behind this id is a labeled placeholder (art.md marks each asset `generated` or `placeholder`). */
export function isPlaceholder(id: ArtId): boolean {
  return !GENERATED_IDS.has(id);
}

/** The slide after `key` in master order, or null for the last one. A deck with skips passes its own list instead. */
export function nextSlideKey(key: SlideKey): SlideKey | null {
  const i = SLIDE_KEYS.indexOf(key);
  if (i < 0 || i === SLIDE_KEYS.length - 1) return null;
  return SLIDE_KEYS[i + 1] ?? null;
}

/** Every id one slide needs: hero, overlays, carried element. */
export function slideArtIds(key: SlideKey): readonly ArtId[] {
  const s = SLIDE_ART[key];
  return [s.hero, ...s.overlays, ...(s.carried ? [s.carried] : [])];
}

/** The ids to decode while `key` is on screen: those of the next slide only; none for the last. */
export function preloadIds(key: SlideKey): readonly ArtId[] {
  const next = nextSlideKey(key);
  return next ? slideArtIds(next) : [];
}

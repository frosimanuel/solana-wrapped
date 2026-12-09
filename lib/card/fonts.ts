import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { LOGO_SRC, type LogoVariant } from "@/lib/design/fields";
import { fontFamily, fontWeights } from "@/lib/design/tokens";
import { CARD_ART_BYTES_CAP, isPersonaArtId, personaShareArtFile, type ShareArtVariant } from "./persona-art";

/** Satori resolves the family by name; the card loads Anton under this name. */
export const displayFamily = "Anton";

/** Static OFL ttf shipped in public/fonts (licences beside them). Read from disk, never fetched. */
/**
 * Two faces, 288,840 bytes against the cap below (wrapped-direction.md section 4): Anton (400) for the archetype
 * title and the figures, Bricolage Grotesque ExtraBold for everything else. SemiBold is gone: with Anton in, three
 * faces would not fit, so any card text that used 600 now renders at 800. The cap is never raised.
 */
export const CARD_FONT_FILES = [
  { name: displayFamily, file: "Anton-Regular.ttf", weight: 400 },
  { name: fontFamily, file: "BricolageGrotesque-ExtraBold.ttf", weight: fontWeights.extrabold },
] as const;

/** docs/design/slides.md section 4: hard cap for all card fonts. */
export const CARD_FONT_BYTES_CAP = 300 * 1024;

export interface CardFont {
  readonly name: string;
  readonly data: ArrayBuffer;
  readonly weight: 400 | 800;
  readonly style: "normal";
}

let cached: Promise<readonly CardFont[]> | undefined;

function toArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

async function readAll(): Promise<readonly CardFont[]> {
  const root = join(process.cwd(), "public", "fonts");
  return Promise.all(
    CARD_FONT_FILES.map(async (f) => ({
      name: f.name,
      data: toArrayBuffer(await readFile(join(root, f.file))),
      weight: f.weight,
      style: "normal" as const,
    })),
  );
}

/** Loaded once per server instance; a failed read is not cached. */
export function loadCardFonts(): Promise<readonly CardFont[]> {
  if (cached === undefined) {
    cached = readAll().catch((err: unknown) => {
      cached = undefined;
      throw err;
    });
  }
  return cached;
}

export function totalFontBytes(fonts: readonly CardFont[]): number {
  return fonts.reduce((sum, f) => sum + f.data.byteLength, 0);
}

const artCached = new Map<string, Promise<string>>();

/**
 * The persona's share background (R1-01) as a JPEG data URI, read from public/card-art/persona, never fetched. Rejects for an
 * unknown archetype id or a file over CARD_ART_BYTES_CAP; respondWithCard then renders without art on a short cache.
 */
export function loadPersonaArt(id: string, variant: ShareArtVariant): Promise<string> {
  if (!isPersonaArtId(id)) return Promise.reject(new Error(`no persona art for ${id}`));
  const key = `${id}:${variant}`;
  const hit = artCached.get(key);
  if (hit !== undefined) return hit;
  const file = join(process.cwd(), "public", personaShareArtFile(id, variant));
  const pending = readFile(file)
    .then((buf) => {
      if (buf.byteLength > CARD_ART_BYTES_CAP) throw new Error(`${file} is over the card art cap`);
      return `data:image/jpeg;base64,${buf.toString("base64")}`;
    })
    .catch((err: unknown) => {
      artCached.delete(key);
      throw err;
    });
  artCached.set(key, pending);
  return pending;
}

/** The logo for the dark share card (R1-01): the white lockup, the brand kit's file for dark grounds, unmodified. */
export function loadCardLogo(): Promise<string> {
  return loadAttributionLogo("white");
}

const logoCached = new Map<LogoVariant, Promise<string>>();

/**
 * The official lockup from public/brand as a data URI, so ImageResponse never touches the network. The share poster
 * sits on lime, so the default is the moonnight (light-background) file; the landing's night image asks for the white
 * one. Never recoloured (public/brand/README.md).
 */
export function loadAttributionLogo(variant: LogoVariant = "moonnight"): Promise<string> {
  const hit = logoCached.get(variant);
  if (hit !== undefined) return hit;
  const file = join(process.cwd(), "public", LOGO_SRC[variant].replace(/^\//, ""));
  const pending = readFile(file)
    .then((buf) => `data:image/svg+xml;base64,${buf.toString("base64")}`)
    .catch((err: unknown) => {
      logoCached.delete(variant);
      throw err;
    });
  logoCached.set(variant, pending);
  return pending;
}

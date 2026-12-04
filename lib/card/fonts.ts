import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { LOGO_SRC, type LogoVariant } from "@/lib/design/fields";
import { fontFamily, fontWeights } from "@/lib/design/tokens";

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

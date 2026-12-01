import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ATTRIBUTION_LOGO_SRC } from "@/lib/content/attribution";

/** Static OFL ttf shipped in public/fonts (licences beside them). Read from disk, never fetched. */
export const CARD_FONT_FILES = [
  { name: "Bricolage Grotesque", file: "BricolageGrotesque-Bold.ttf", weight: 700 },
  { name: "Geist", file: "Geist-SemiBold.ttf", weight: 600 },
] as const;

/** docs/design/slides.md section 4: hard cap for all card fonts. */
export const CARD_FONT_BYTES_CAP = 300 * 1024;

export interface CardFont {
  readonly name: string;
  readonly data: ArrayBuffer;
  readonly weight: 700 | 600;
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

let logoCached: Promise<string> | undefined;

/** The official lockup from public/brand as a data URI, so ImageResponse never touches the network. */
export function loadAttributionLogo(): Promise<string> {
  if (logoCached === undefined) {
    const file = join(process.cwd(), "public", ATTRIBUTION_LOGO_SRC.replace(/^\//, ""));
    logoCached = readFile(file)
      .then((buf) => `data:image/svg+xml;base64,${buf.toString("base64")}`)
      .catch((err: unknown) => {
        logoCached = undefined;
        throw err;
      });
  }
  return logoCached;
}

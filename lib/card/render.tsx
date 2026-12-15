import type { ReactElement } from "react";
import { ATTRIBUTION_LOGO_RATIO, ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { FIELDS } from "@/lib/design/fields";
import { fontFamily, fontWeights } from "@/lib/design/tokens";
import { displayFamily } from "./fonts";
import { heroDisplay, type CardModel, type HeroParts } from "./model";
import { BRAND_NAME } from "@/lib/content/brand";

/** The OG / Twitter size. */
export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;
/** The 4:5 poster for saving and posting. */
export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1350;

export type CardVariant = "og" | "poster";

/**
 * R1-01: the share image is the story's climax, in the deck's look. The night base, the persona's chrome object over
 * the deck's aura plate as one raster background (`public/card-art/persona/<id>-<variant>.jpg`, baked from the persona clip,
 * D-055: raster art, nothing drawn by code, D-068), the archetype in Anton, ONE hero line (the row that carries the lead
 * moment, its leading figure in the pastel accent at poster scale), the other rows small, the short address and window,
 * and the CoinGecko attribution with the white lockup for dark grounds. Satori renders a CSS subset: flexbox, absolute
 * positioning, solid colors and <img>. No gradient, shadow or filter is used: the glow lives in the raster. Only Anton
 * (400) and Bricolage ExtraBold (800) are loaded.
 */
const BASE = FIELDS.night.field;
const INK = FIELDS.night.ink;
const ACCENT = FIELDS.night.accent;
/** Row rules: cream ink at 22% on the dark base. */
const RULE = "rgba(243, 234, 215, 0.22)";
/** Secondary text: cream ink at 78%. */
const INK_SOFT = "rgba(243, 234, 215, 0.78)";

interface Layout {
  readonly width: number;
  readonly height: number;
  readonly pad: number;
  /** Width of the text column: the full width on the poster, the left part beside the object on the OG card. */
  readonly column: number;
  readonly tagPx: number;
  readonly titleSingle: number;
  readonly titleWrapped: number;
  /** The hero's leading figure. */
  readonly figurePx: number;
  /** The hero words after the figure. */
  readonly heroRestPx: number;
  /** A hero row with no leading figure, set whole in Anton. */
  readonly heroSentencePx: number;
  readonly rowPx: number;
  readonly rowPadY: number;
  readonly logoHeight: number;
  readonly prefixPx: number;
}

const LAYOUTS: Readonly<Record<CardVariant, Layout>> = {
  og: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    pad: 56,
    column: 700,
    tagPx: 20,
    titleSingle: 96,
    titleWrapped: 72,
    figurePx: 136,
    heroRestPx: 28,
    heroSentencePx: 50,
    rowPx: 22,
    rowPadY: 9,
    logoHeight: 28,
    prefixPx: 20,
  },
  poster: {
    width: POSTER_WIDTH,
    height: POSTER_HEIGHT,
    pad: 72,
    column: 936,
    tagPx: 24,
    titleSingle: 136,
    titleWrapped: 104,
    figurePx: 184,
    heroRestPx: 40,
    heroSentencePx: 72,
    rowPx: 30,
    rowPadY: 14,
    logoHeight: 34,
    prefixPx: 26,
  },
};

/** A title this short fits one line at the single size; longer titles wrap to two lines at the smaller one. */
const SINGLE_LINE_MAX_CHARS = 11;

export function titleSize(title: string, variant: CardVariant): number {
  const layout = LAYOUTS[variant];
  return title.length <= SINGLE_LINE_MAX_CHARS ? layout.titleSingle : layout.titleWrapped;
}

/**
 * The one big line (R2-04): the figure huge in the accent and the short label under it; a hero with no figure is set
 * whole in Anton.
 */
function Hero({ hero, layout }: { readonly hero: HeroParts; readonly layout: Layout }): ReactElement {
  const { figure, rest, line } = hero;
  if (figure === null) {
    return (
      <div style={{ display: "flex", width: layout.column, fontFamily: displayFamily, fontWeight: 400, fontSize: layout.heroSentencePx, lineHeight: 1.02, color: INK }}>
        {rest}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", width: layout.column }}>
      <div style={{ display: "flex", fontFamily: displayFamily, fontWeight: 400, fontSize: layout.figurePx, lineHeight: 0.92, color: ACCENT }}>{figure}</div>
      <div style={{ display: "flex", fontFamily, fontWeight: fontWeights.extrabold, fontSize: layout.heroRestPx, lineHeight: 1.18, color: INK, marginTop: layout.rowPadY }}>
        {rest}
      </div>
      {line === undefined ? null : (
        <div style={{ display: "flex", fontFamily, fontWeight: fontWeights.extrabold, fontSize: layout.rowPx, lineHeight: 1.2, color: INK_SOFT, marginTop: layout.rowPadY / 2 }}>
          {line}
        </div>
      )}
    </div>
  );
}

function Row({ text, num, layout }: { readonly text: string; readonly num: string; readonly layout: Layout }): ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "center", borderTop: `2px solid ${RULE}`, padding: `${layout.rowPadY}px 0`, width: layout.column }}>
      <div style={{ display: "flex", fontFamily: displayFamily, fontWeight: 400, fontSize: layout.rowPx, lineHeight: 1.1, width: layout.rowPx * 1.9, flexShrink: 0, color: ACCENT }}>{num}</div>
      <div style={{ display: "flex", flexGrow: 1, flexShrink: 1, fontFamily, fontWeight: fontWeights.extrabold, fontSize: layout.rowPx, lineHeight: 1.2, color: INK_SOFT }}>{text}</div>
    </div>
  );
}

/**
 * "Powered by" plus the official white lockup (the dark-ground file, unmodified). With no logo file (a failed read) the
 * same words stand alone, so the image never loses its attribution.
 */
function Attribution({ model, logoSrc, layout }: { readonly model: CardModel; readonly logoSrc?: string; readonly layout: Layout }): ReactElement {
  const logoWidth = layout.logoHeight * ATTRIBUTION_LOGO_RATIO;
  if (logoSrc === undefined) {
    return <div style={{ display: "flex", fontFamily, fontWeight: fontWeights.extrabold, fontSize: layout.prefixPx, color: INK }}>{model.attribution || ATTRIBUTION_TEXT}</div>;
  }
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div style={{ display: "flex", fontFamily, fontWeight: fontWeights.extrabold, fontSize: layout.prefixPx, color: INK, marginRight: 16 }}>{ATTRIBUTION_PREFIX}</div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logoSrc} width={logoWidth} height={layout.logoHeight} alt={model.attribution || ATTRIBUTION_TEXT} />
    </div>
  );
}

/** The brand ("SOLWRAP"), top-left in the tag face: short, so it never reaches the object at the top of the poster. */
function Kicker({ layout }: { readonly layout: Layout }): ReactElement {
  return (
    <div style={{ display: "flex", fontFamily, fontWeight: fontWeights.extrabold, fontSize: layout.tagPx, lineHeight: 1.2, color: INK, textTransform: "uppercase", letterSpacing: "0.08em" }}>
      {BRAND_NAME}
    </div>
  );
}

/** The short address and the window ("28K7…RV8K · 2026 so far"), bottom-right beside the attribution. */
function Meta({ model, layout }: { readonly model: CardModel; readonly layout: Layout }): ReactElement {
  const text = model.handle === "" ? model.period : `${model.handle}  ·  ${model.period}`;
  return <div style={{ display: "flex", fontFamily, fontWeight: fontWeights.extrabold, fontSize: layout.tagPx, lineHeight: 1.2, color: INK_SOFT }}>{text}</div>;
}

/** The rows that are not the hero (a hand-edited model with an out-of-range index keeps them all), in their order, numbered among themselves. */
export function otherRows(model: CardModel): readonly { readonly num: string; readonly text: string }[] {
  // R3-01: numbered after the hero is taken out, so the shared image never reads 01, 03.
  return model.rows.filter((_, i) => i !== model.heroIndex).map((text, i) => ({ num: `0${i + 1}`, text }));
}

/** The JSX tree handed to ImageResponse. Flexbox only, inline styles, no remote assets. */
export function CardTree({
  model,
  logoSrc,
  artSrc,
  variant = "og",
}: {
  readonly model: CardModel;
  readonly logoSrc?: string;
  /** The persona's raster background for this variant (data URI). Without it the card is the night base alone. */
  readonly artSrc?: string;
  readonly variant?: CardVariant;
}): ReactElement {
  const layout = LAYOUTS[variant];
  const title = model.archetype ?? model.headline;
  const isGeneric = model.kind === "generic";
  const hero: HeroParts | null = isGeneric ? { figure: null, rest: model.label } : heroDisplay(model);
  const rest = isGeneric ? [] : otherRows(model);
  const isPoster = variant === "poster";
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        position: "relative",
        width: layout.width,
        height: layout.height,
        backgroundColor: BASE,
        fontFamily,
        fontWeight: fontWeights.extrabold,
        color: INK,
      }}
    >
      {artSrc === undefined ? null : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={artSrc} width={layout.width} height={layout.height} alt="" style={{ position: "absolute", top: 0, left: 0 }} />
      )}

      <div style={{ display: "flex", flexDirection: "column", position: "relative", width: layout.width, height: layout.height, padding: layout.pad }}>
        <Kicker layout={layout} />

        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: isPoster ? "flex-end" : "center", width: layout.column }}>
          <div
            style={{
              display: "flex",
              fontFamily: displayFamily,
              fontWeight: 400,
              fontSize: titleSize(title, variant),
              lineHeight: 0.95,
              textTransform: "uppercase",
              width: layout.column,
              marginBottom: layout.rowPadY * 2,
              color: INK,
            }}
          >
            {title}
          </div>

          {hero === null ? null : (
            <div style={{ display: "flex", marginBottom: layout.rowPadY * 2 }}>
              <Hero hero={hero} layout={layout} />
            </div>
          )}

          {rest.length === 0 ? null : (
            <div style={{ display: "flex", flexDirection: "column" }}>
              {rest.map((row) => (
                <Row key={row.text} text={row.text} num={row.num} layout={layout} />
              ))}
            </div>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: layout.column, marginTop: layout.rowPadY * 2 }}>
          <Attribution model={model} logoSrc={logoSrc} layout={layout} />
          <Meta model={model} layout={layout} />
        </div>
      </div>
    </div>
  );
}

import type { ReactElement } from "react";
import { ATTRIBUTION_LOGO_RATIO, ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { FIELDS } from "@/lib/design/fields";
import { fontFamily, fontWeights } from "@/lib/design/tokens";
import { displayFamily } from "./fonts";
import type { CardModel } from "./model";

/** The OG / Twitter size. */
export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;
/** The 4:5 poster for saving and posting. */
export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1350;

export type CardVariant = "og" | "poster";

/**
 * The share image reads as the same card as the screen's type-led face (D-068, `CardFace` with `data-layout="type"`):
 * the cream face with the dark base as ink, the archetype title in Anton at hero scale on top, the facts as ruled
 * bands sharing the rest of the height, the attribution bottom-left. Nothing is drawn by code: no svg, no shapes.
 * Colors come from `FIELDS.night` (the one table the CSS variables mirror): the face is its ink, the text is its field.
 * The logo is the moonnight file (dark lockup) for the cream face, unmodified. Satori renders a CSS subset: flexbox,
 * absolute positioning and solid colors only. No blur, gradient or filter. Only Anton (400) and Bricolage
 * ExtraBold (800) are loaded.
 */
const FACE = FIELDS.night.ink;
const INK = FIELDS.night.field;
/** Row rules: ink at 25%, as the on-screen `card-v3-row` rule. */
const RULE = "rgba(13, 10, 14, 0.25)";

interface Layout {
  readonly width: number;
  readonly height: number;
  readonly pad: number;
  readonly column: number;
  readonly tagPx: number;
  readonly titleSingle: number;
  readonly titleWrapped: number;
  readonly sentencePx: number;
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
    column: 1088,
    tagPx: 20,
    titleSingle: 168,
    titleWrapped: 104,
    sentencePx: 30,
    rowPx: 27,
    rowPadY: 12,
    logoHeight: 28,
    prefixPx: 22,
  },
  poster: {
    width: POSTER_WIDTH,
    height: POSTER_HEIGHT,
    pad: 72,
    column: 936,
    tagPx: 26,
    titleSingle: 250,
    titleWrapped: 168,
    sentencePx: 40,
    rowPx: 36,
    rowPadY: 18,
    logoHeight: 36,
    prefixPx: 28,
  },
};

/** A title this short fits one line at the single size; longer titles wrap to two lines at the smaller one. */
const SINGLE_LINE_MAX_CHARS = 11;

export function titleSize(title: string, variant: CardVariant): number {
  const layout = LAYOUTS[variant];
  return title.length <= SINGLE_LINE_MAX_CHARS ? layout.titleSingle : layout.titleWrapped;
}

function Row({ text, index, layout }: { readonly text: string; readonly index: number; readonly layout: Layout }): ReactElement {
  return (
    <div style={{ display: "flex", flexGrow: 1, alignItems: "center", borderTop: `2px solid ${RULE}`, padding: `${layout.rowPadY}px 0`, width: layout.column }}>
      <div style={{ display: "flex", fontFamily: displayFamily, fontWeight: 400, fontSize: layout.rowPx + 6, lineHeight: 1.1, width: layout.rowPx * 2, flexShrink: 0 }}>{index + 1}</div>
      <div style={{ display: "flex", flexGrow: 1, flexShrink: 1, fontFamily, fontWeight: fontWeights.extrabold, fontSize: layout.rowPx, lineHeight: 1.2 }}>{text}</div>
    </div>
  );
}

/**
 * "Powered by" plus the official lockup, bottom-left. With no logo file (a failed read) the same words stand alone, so
 * the image never loses its attribution.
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

/** The JSX tree handed to ImageResponse. Flexbox only, inline styles, no remote assets. */
export function CardTree({
  model,
  logoSrc,
  variant = "og",
}: {
  readonly model: CardModel;
  readonly logoSrc?: string;
  readonly variant?: CardVariant;
}): ReactElement {
  const layout = LAYOUTS[variant];
  const title = model.archetype ?? model.headline;
  const isGeneric = model.kind === "generic";
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        position: "relative",
        width: layout.width,
        height: layout.height,
        backgroundColor: FACE,
        padding: layout.pad,
        fontFamily,
        fontWeight: fontWeights.extrabold,
        color: INK,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, width: layout.column }}>
        <div style={{ display: "flex", alignItems: "center", fontFamily, fontWeight: fontWeights.extrabold, fontSize: layout.tagPx, lineHeight: 1.2 }}>
          <div style={{ display: "flex", textTransform: "uppercase", letterSpacing: "0.08em" }}>{`Solana Wrapped  ·  ${model.period}`}</div>
          {model.handle === "" ? null : <div style={{ display: "flex", marginLeft: 20 }}>{model.handle}</div>}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontFamily: displayFamily,
            fontWeight: 400,
            fontSize: titleSize(title, variant),
            lineHeight: 0.95,
            textTransform: "uppercase",
            width: layout.column,
            marginTop: layout.rowPadY * 2,
            marginBottom: layout.rowPadY * 2,
          }}
        >
          {title}
        </div>

        {isGeneric ? (
          <div style={{ display: "flex", flexGrow: 1, alignItems: "center", borderTop: `2px solid ${RULE}`, fontSize: layout.sentencePx, lineHeight: 1.2, maxWidth: layout.column }}>{model.label}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
            {model.rows.map((text, index) => (
              <Row key={text} text={text} index={index} layout={layout} />
            ))}
          </div>
        )}
      </div>

      <div style={{ display: "flex", marginTop: layout.rowPadY * 2 }}>
        <Attribution model={model} logoSrc={logoSrc} layout={layout} />
      </div>
    </div>
  );
}

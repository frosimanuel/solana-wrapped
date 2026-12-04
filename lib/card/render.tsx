import type { ReactElement } from "react";
import { ATTRIBUTION_LOGO_RATIO, ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { FIELDS } from "@/lib/design/fields";
import { fontFamily, fontWeights } from "@/lib/design/tokens";
import { cometExtras, cometTailPath, type CometSpec } from "./comet";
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
 * The share image is its own poster on the lime field (wrapped-direction.md section 8): the archetype title in Anton,
 * three ruled rows, the comet tail bleeding off the frame, the attribution bottom-left. Colors come from
 * `FIELDS.lime` (the one table the CSS variables mirror). Ink is the only text color; ultraviolet is the shape accent
 * and never carries text (ink on ultraviolet is 1.99). The logo is the moonnight file, unmodified, bare on the field.
 * Satori renders a CSS subset: flexbox, absolute positioning, solid colors and inline svg only. No blur, gradient or
 * filter. Satori ignores font-feature-settings, and only Anton (400) and Bricolage ExtraBold (800) are loaded.
 */
const LIME = FIELDS.lime;
const INK = LIME.ink;
const ACCENT = LIME.accent;
/** Row rules: ink at 20%, as the on-screen `type-row` rule. */
const RULE = "rgba(16, 19, 10, 0.2)";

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
  readonly comet: CometSpec;
  /** The poster pushes the title down to the rows and gives the comet the space above; the OG keeps it under the tag. */
  readonly isTitleLow: boolean;
}

const LAYOUTS: Readonly<Record<CardVariant, Layout>> = {
  og: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    pad: 56,
    column: 720,
    tagPx: 20,
    titleSingle: 148,
    titleWrapped: 100,
    sentencePx: 30,
    rowPx: 27,
    rowPadY: 12,
    logoHeight: 28,
    prefixPx: 22,
    comet: { headX: 990, headY: 470, tailX: 1330, tailY: 20, radius: 58, bend: 22 },
    isTitleLow: false,
  },
  poster: {
    width: POSTER_WIDTH,
    height: POSTER_HEIGHT,
    pad: 72,
    column: 936,
    tagPx: 26,
    titleSingle: 200,
    titleWrapped: 156,
    sentencePx: 40,
    rowPx: 36,
    rowPadY: 18,
    logoHeight: 36,
    prefixPx: 28,
    comet: { headX: 800, headY: 380, tailX: 1340, tailY: -40, radius: 100, bend: 30 },
    isTitleLow: true,
  },
};

/** A title this short fits one line at the single size; longer titles wrap to two lines at the smaller one. */
const SINGLE_LINE_MAX_CHARS = 11;

export function titleSize(title: string, variant: CardVariant): number {
  const layout = LAYOUTS[variant];
  return title.length <= SINGLE_LINE_MAX_CHARS ? layout.titleSingle : layout.titleWrapped;
}

function Comet({ layout }: { readonly layout: Layout }): ReactElement {
  const { comet } = layout;
  const extras = cometExtras(comet);
  return (
    <svg width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`} style={{ position: "absolute", left: 0, top: 0 }}>
      <path d={cometTailPath(comet)} fill={ACCENT} />
      {extras.streaks.map((d) => (
        <path key={d} d={d} fill={ACCENT} />
      ))}
      {extras.debris.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={ACCENT} />
      ))}
      <circle cx={comet.headX} cy={comet.headY} r={comet.radius} fill={ACCENT} />
    </svg>
  );
}

function Row({ text, index, layout }: { readonly text: string; readonly index: number; readonly layout: Layout }): ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", borderTop: `2px solid ${RULE}`, padding: `${layout.rowPadY}px 0`, width: layout.column }}>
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
        backgroundColor: LIME.field,
        padding: layout.pad,
        fontFamily,
        fontWeight: fontWeights.extrabold,
        color: INK,
      }}
    >
      <Comet layout={layout} />

      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, width: layout.column }}>
        <div style={{ display: "flex", alignItems: "center", fontFamily, fontWeight: fontWeights.extrabold, fontSize: layout.tagPx, lineHeight: 1.2 }}>
          <div style={{ display: "flex", textTransform: "uppercase", letterSpacing: "0.08em" }}>{`Solana Wrapped  ·  ${model.period}`}</div>
          {model.handle === "" ? null : <div style={{ display: "flex", marginLeft: 20 }}>{model.handle}</div>}
        </div>

        {layout.isTitleLow ? <div style={{ display: "flex", flexGrow: 1 }} /> : null}
        <div
          style={{
            display: "flex",
            flexGrow: layout.isTitleLow ? 0 : 1,
            alignItems: layout.isTitleLow ? "flex-end" : "center",
            fontFamily: displayFamily,
            fontWeight: 400,
            fontSize: titleSize(title, variant),
            lineHeight: 0.95,
            textTransform: "uppercase",
            width: layout.column,
            marginBottom: layout.isTitleLow ? layout.rowPadY * 2 : 0,
          }}
        >
          {title}
        </div>

        {isGeneric ? (
          <div style={{ display: "flex", fontSize: layout.sentencePx, lineHeight: 1.2, maxWidth: layout.column }}>{model.label}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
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

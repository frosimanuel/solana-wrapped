import type { ReactElement } from "react";
import { ATTRIBUTION_LOGO_RATIO, ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { fontFamily, fontWeights, invertedColors, typeScale } from "@/lib/design/tokens";
import type { CardLine, CardModel } from "./model";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

/**
 * The inverted spread of docs/design/style.md: ink ground, paper type, rules #3A3834, the accent on exactly one
 * element (the block above the figure). Every value comes from lib/design/tokens.ts. No radius, no shadow, no
 * gradient, one family. Satori ignores font-feature-settings, so figures are not forced tabular here.
 */
const INK = invertedColors.background;
const PAPER = invertedColors.text;
const RULE = invertedColors.rule;
const ACCENT = invertedColors.accent;

const MARGIN_X = 64;
const MARGIN_Y = 48;
const LOGO_HEIGHT = 24;
const LOGO_WIDTH = LOGO_HEIGHT * ATTRIBUTION_LOGO_RATIO;

/** The card is 1200 wide, the type scale is set for 375: label and body grow by the same step. */
const LABEL_PX = 20;
const SENTENCE_PX = 32;
const ROW_PX = 24;

function heroSize(text: string, hasMoment: boolean): number {
  if (text.length <= 6) return hasMoment ? 176 : 224;
  if (text.length <= 9) return hasMoment ? 144 : 176;
  if (text.length <= 14) return 112;
  return 80;
}

function labelStyle(color: string): Record<string, string | number> {
  return {
    display: "flex",
    fontFamily,
    fontWeight: fontWeights.semibold,
    fontSize: LABEL_PX,
    lineHeight: typeScale.label.lineHeight,
    letterSpacing: `${typeScale.label.trackingEm}em`,
    textTransform: "uppercase",
    color,
  };
}

function Row({ line }: { readonly line: CardLine }): ReactElement {
  return (
    <div
      style={{
        display: "flex",
        fontFamily,
        fontWeight: fontWeights.semibold,
        fontSize: ROW_PX,
        lineHeight: 1.2,
        color: PAPER,
        borderTop: `1px solid ${RULE}`,
        padding: "12px 0",
        width: 560,
      }}
    >
      {line.text}
    </div>
  );
}

function tokensText(model: CardModel): string | null {
  if (model.tokens.length === 0 && model.tokensLabel === null) return null;
  const names = model.tokens.join(", ");
  if (model.tokensLabel === null) return names;
  if (names === "") return model.tokensLabel;
  return `${model.tokensLabel}: ${names}`;
}

/**
 * The official lockup is a white wordmark made for dark grounds and may not be recoloured, so on this inverted card it
 * sits straight on the ink with "Powered by" beside it. A paper plate (style.md, for lockups that would clash) would
 * make the white wordmark vanish: see docs/design/card.md, round 1.
 */
function Attribution({ model, logoSrc }: { readonly model: CardModel; readonly logoSrc?: string }): ReactElement {
  if (logoSrc === undefined) {
    return <div style={{ ...labelStyle(PAPER), textTransform: "none", letterSpacing: "0em" }}>{model.attribution || ATTRIBUTION_TEXT}</div>;
  }
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div style={{ display: "flex", fontFamily, fontWeight: fontWeights.semibold, fontSize: 20, color: PAPER, marginRight: 16 }}>
        {ATTRIBUTION_PREFIX}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logoSrc} width={LOGO_WIDTH} height={LOGO_HEIGHT} alt={model.attribution || ATTRIBUTION_TEXT} />
    </div>
  );
}

/** The JSX tree handed to ImageResponse. Flexbox only, inline styles, no remote assets. */
export function CardTree({ model, logoSrc }: { readonly model: CardModel; readonly logoSrc?: string }): ReactElement {
  const hasMoment = model.bestMoment !== null;
  const tokens = tokensText(model);
  const kicker = model.handle === "" ? "Solana Wrapped" : `Solana Wrapped  /  ${model.handle}`;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        backgroundColor: INK,
        padding: `${MARGIN_Y}px ${MARGIN_X}px`,
        fontFamily,
        fontWeight: fontWeights.semibold,
        color: PAPER,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 12, borderBottom: `1px solid ${RULE}` }}>
        <div style={labelStyle(PAPER)}>{kicker}</div>
        <div style={labelStyle(PAPER)}>{model.period}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center" }}>
        <div style={{ display: "flex", width: 96, height: 12, backgroundColor: ACCENT, marginBottom: 24 }} />
        <div
          style={{
            display: "flex",
            fontFamily,
            fontWeight: fontWeights.extrabold,
            fontSize: heroSize(model.headline, hasMoment),
            lineHeight: typeScale.display.lineHeight,
            letterSpacing: `${typeScale.display.trackingEm}em`,
            color: PAPER,
            whiteSpace: "nowrap",
          }}
        >
          {model.headline}
        </div>
        <div style={{ display: "flex", fontSize: SENTENCE_PX, lineHeight: 1.2, color: PAPER, marginTop: 16, maxWidth: 1072 }}>{model.label}</div>
        {hasMoment ? (
          <div style={{ display: "flex", fontSize: ROW_PX, lineHeight: 1.3, color: PAPER, marginTop: 16, maxWidth: 900 }}>{model.bestMoment}</div>
        ) : null}
        {model.lines.length === 0 ? null : (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 24 }}>
            {model.lines.slice(0, hasMoment ? 1 : 2).map((line) => (
              <Row key={line.text} line={line} />
            ))}
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 12, borderTop: `1px solid ${RULE}` }}>
        <div style={labelStyle(PAPER)}>{tokens ?? ""}</div>
        <Attribution model={model} logoSrc={logoSrc} />
      </div>
    </div>
  );
}

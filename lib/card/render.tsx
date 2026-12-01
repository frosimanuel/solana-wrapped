import type { ReactElement } from "react";
import { ATTRIBUTION_LOGO_RATIO, ATTRIBUTION_PREFIX, ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import type { CardLine, CardModel, LineTone } from "./model";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

/** Inline hex from the token file in docs/design/slides.md section 3 (Satori has no CSS variables). */
const C = {
  bg: "#0B0B14",
  surface: "#161624",
  surface2: "#1F1F32",
  line: "#2C2C44",
  gain: "#38BDF8",
  loss: "#FB923C",
  grave: "#B4A99A",
  text: "#F4F4FA",
  text2: "#A3A3BA",
} as const;

const LOGO_HEIGHT = 24;
const LOGO_WIDTH = LOGO_HEIGHT * ATTRIBUTION_LOGO_RATIO;

const DISPLAY = "Bricolage Grotesque";
const BODY = "Geist";

function heroSize(text: string, hasMoment: boolean): number {
  if (text.length <= 6) return hasMoment ? 108 : 168;
  if (text.length <= 9) return hasMoment ? 92 : 128;
  if (text.length <= 14) return 92;
  return 68;
}

function toneColor(tone: LineTone): string {
  if (tone === "gain") return C.gain;
  if (tone === "loss") return C.loss;
  return C.text;
}

/** SVG triangles instead of the font glyphs: the glyph may be missing from a subset face. */
function Glyph({ tone }: { readonly tone: LineTone }): ReactElement | null {
  if (tone === "neutral") return null;
  const points = tone === "gain" ? "11,2 21,20 1,20" : "1,2 21,2 11,20";
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" style={{ marginRight: 14 }}>
      <polygon points={points} fill={toneColor(tone)} />
    </svg>
  );
}

function Line({ line }: { readonly line: CardLine }): ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "center", fontSize: 30, lineHeight: "40px", color: toneColor(line.tone) }}>
      <Glyph tone={line.tone} />
      <div style={{ display: "flex" }}>{line.text}</div>
    </div>
  );
}

function Wordmark(): ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "center", fontFamily: DISPLAY, fontWeight: 700, fontSize: 34, color: C.text }}>
      <div style={{ display: "flex" }}>Solana Wrapped</div>
      <div style={{ display: "flex", width: 12, height: 12, marginLeft: 10, marginTop: 6, backgroundColor: C.gain }} />
    </div>
  );
}

function Tokens({ model }: { readonly model: CardModel }): ReactElement | null {
  if (model.tokens.length === 0 && model.tokensLabel === null) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", marginTop: 20 }}>
      {model.tokensLabel === null ? null : (
        <div style={{ display: "flex", fontSize: 26, color: C.grave, marginRight: 16 }}>{model.tokensLabel}</div>
      )}
      {model.tokens.map((symbol) => (
        <div
          key={symbol}
          style={{
            display: "flex",
            fontSize: 26,
            color: C.grave,
            backgroundColor: C.surface2,
            border: `1px solid ${C.line}`,
            borderRadius: 999,
            padding: "4px 20px",
            marginRight: 12,
          }}
        >
          {symbol}
        </div>
      ))}
    </div>
  );
}

/** The JSX tree handed to ImageResponse. Flexbox only, inline styles, no remote assets. */
export function CardTree({ model, logoSrc }: { readonly model: CardModel; readonly logoSrc?: string }): ReactElement {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        backgroundColor: C.bg,
        backgroundImage: "radial-gradient(circle at 0% 0%, rgba(56,189,248,0.2), rgba(11,11,20,0) 55%)",
        padding: "48px 64px",
        fontFamily: BODY,
        fontWeight: 600,
        color: C.text,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Wordmark />
        <div style={{ display: "flex", fontSize: 26, color: C.text2 }}>{model.year}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center" }}>
        {model.handle === "" ? null : (
          <div style={{ display: "flex", fontSize: 30, color: C.text2, marginBottom: 4 }}>{model.handle}</div>
        )}
        <div
          style={{
            display: "flex",
            fontFamily: DISPLAY,
            fontWeight: 700,
            fontSize: heroSize(model.headline, model.bestMoment !== null),
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
            color: C.text,
            whiteSpace: "nowrap",
          }}
        >
          {model.headline}
        </div>
        <div style={{ display: "flex", fontSize: 32, lineHeight: "40px", color: C.text2, marginTop: 6 }}>{model.label}</div>
        {model.lines.length === 0 ? null : (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 22 }}>
            {(model.bestMoment === null ? model.lines : model.lines.slice(0, 2)).map((line) => (
              <Line key={line.text} line={line} />
            ))}
          </div>
        )}
        <Tokens model={model} />
        {model.bestMoment === null ? null : (
          <div style={{ display: "flex", fontSize: 28, lineHeight: "36px", color: C.text, marginTop: 16, maxWidth: 1000 }}>
            {model.bestMoment}
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 24, color: C.text2, paddingTop: 12 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {logoSrc === undefined ? (
            <div style={{ display: "flex" }}>{model.attribution || ATTRIBUTION_TEXT}</div>
          ) : (
            <div style={{ display: "flex", alignItems: "center" }}>
              <div style={{ display: "flex", marginRight: 12 }}>{ATTRIBUTION_PREFIX}</div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoSrc} width={LOGO_WIDTH} height={LOGO_HEIGHT} alt={model.attribution || ATTRIBUTION_TEXT} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

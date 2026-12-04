import { Burst } from "@/components/kit/Burst";
import { TradingCardShell } from "@/components/kit/TradingCardShell";
import { KIT_ART, artVisible } from "@/lib/art/manifest";
import type { CardModel } from "@/lib/card/model";
import type { CardSlide as CardView } from "@/lib/slides/view-model";

/**
 * The face is 4:5 and as tall as the screen allows: direction section 8, screen 7. 310 is measured in the browser
 * (frame check, lane V4): the slide body ends 106 px above the bottom on a phone and 138 px on desktop, and the face
 * needs the setup line, the 24 px gaps and the 48 px Share button above that line. At 812 tall it is 409 (327 wide),
 * at 667 it is 357. Share stays above the fold.
 */
const FACE_MAX_PX = 409;
const FACE_CHROME_PX = 310;
const FACE_HEIGHT = `min(${FACE_MAX_PX}px, calc(100dvh - ${FACE_CHROME_PX}px))`;

/** The box the face lives in. The turn wrapper takes it, the face fills it, so the turn rotates a box of the final size. */
export const CARD_FACE_BOX = { aspectRatio: "4 / 5", height: FACE_HEIGHT, maxWidth: "100%" } as const satisfies React.CSSProperties;

/**
 * Fit classes for the turn box, measured by lane F2 (docs/design/v2-exit.md M1, m8). Under 720 tall (375x667) the face
 * gives up 40 px more (D-044); on desktop at 800 tall under 860 tall it gives up 18 px plus 4 spare.
 */
export const CARD_FACE_FIT_CLASS =
  "[@media(max-height:720px)]:max-h-[calc(100dvh-350px)] [@media(min-width:768px)_and_(max-height:859px)]:max-h-[calc(100dvh-412px)]";

export type CardData = NonNullable<CardView["data"]>;

export interface CardRow {
  readonly num: string;
  readonly text: string;
}

/** The card shows three rows at most: the trade count, the dead tokens or the top token, then the lead line (D-037). */
const MAX_ROWS = 3;

/**
 * The stat rows, in order. The percentile chip stays off the card (D-036, the percentile is hidden), the lead line
 * comes last, a line that repeats an earlier row is dropped, and missing rows are dropped, never padded.
 */
export function cardRows(data: CardData): readonly CardRow[] {
  const texts: string[] = [];
  for (const chip of data.chips) {
    if (chip.key !== "rank") texts.push(chip.text);
  }
  if (data.moment !== "") texts.push(data.moment);
  const unique = texts.filter((text, i) => texts.indexOf(text) === i).slice(0, MAX_ROWS);
  return unique.map((text, i) => ({ num: `0${i + 1}`, text }));
}

export interface CardFaceContent {
  readonly title: string;
  readonly rows: readonly CardRow[];
  readonly handle: string;
  readonly period: string;
}

/**
 * D-058, one owner per fact: when the share model is a real report card with rows, it owns the title, the rows, the
 * short address and the period, so the screen shows exactly what the share PNG renders. The view's chips and moment are
 * only the fallback, for a deck with no share model (`/dev/deck` before this lane, the generic or row-less model).
 */
export function cardFaceContent(data: CardData, model: CardModel | null | undefined): CardFaceContent {
  const isReportModel = model !== null && model !== undefined && model.kind === "report" && model.rows.length > 0;
  if (!isReportModel) {
    return { title: data.archetype.title, rows: cardRows(data), handle: data.shortAddress, period: data.period };
  }
  return {
    title: model.archetype ?? data.archetype.title,
    rows: model.rows.slice(0, MAX_ROWS).map((text, i) => ({ num: `0${i + 1}`, text })),
    handle: model.handle === "" ? data.shortAddress : model.handle,
    period: model.period,
  };
}

/** A small seeded number from the title, so each archetype keeps its own emblem rotation. */
function seedOf(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 9973;
  return h + 1;
}

export interface CardFaceProps {
  readonly data: CardData;
  readonly settled?: boolean;
  /** The share model; when it is a report card with rows it owns the face's text (see `cardFaceContent`). */
  readonly model?: CardModel | null;
}

/**
 * The trading card (direction section 8, screen 7): the archetype in Anton, a Burst emblem, up to three numbered rows,
 * the short address and the comet tail crossing the corner. Ink card on the sun field (the card's preferred field, U1); the text is the field color.
 * Attribution is the footer band's job, not the face's.
 */
export function CardFace({ data, settled = false, model = null }: CardFaceProps): React.JSX.Element {
  const { title, rows, handle, period } = cardFaceContent(data, model);
  const seed = seedOf(title);
  // D-068: with no generated art the emblem slot would be an empty cream block, so the face goes type-led instead.
  const hasArt = artVisible("card.hero") || artVisible(KIT_ART.burst);
  return (
    <section aria-label="Your card" className="h-full w-full">
      <TradingCardShell
        className="card-v3"
        layout={hasArt ? "art" : "type"}
        width="100%"
        style={{ height: "100%" }}
        title={title}
        seed={seed}
        settled={settled}
        emblem={hasArt ? <Burst className="card-v3-burst" size={120} seed={seed} points={14} settled={settled} /> : null}
        stats={
          <div className="card-v3-foot">
            <ol className="card-v3-rows">
              {rows.map((row) => (
                <li key={row.num} className="card-v3-row">
                  <span aria-hidden="true" className="type-tag card-v3-num">
                    {row.num}
                  </span>
                  <span className="card-v3-text">{row.text}</span>
                </li>
              ))}
            </ol>
            <p className="type-tag card-v3-meta">
              {/* The tag style uppercases; a base58 address is case-sensitive, so it keeps its own case. */}
              <span className="normal-case">{handle}</span> · {period}
            </p>
          </div>
        }
      />
    </section>
  );
}

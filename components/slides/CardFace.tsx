import "@/components/kit/kit.css";
import { heroDisplay, heroParts, type CardModel, type HeroParts } from "@/lib/card/model";
import { isPersonaArtId, personaStillSrc } from "@/lib/card/persona-art";
import type { ArchetypeId } from "@/lib/slides/archetype";
import type { CardSlide as CardView } from "@/lib/slides/view-model";
import { usePrimaryName } from "@/components/slides/primary-name";
import { BRAND_NAME } from "@/lib/content/brand";

/**
 * The face takes the column's full width (R2-04: a 4:5 box at 375x667 was 253 px wide, left-aligned, with a dead band
 * beside it) and is as tall as the screen allows: direction section 8, screen 7. 310 is measured in the browser (frame
 * check, lane V4): the slide body ends 106 px above the bottom on a phone and 138 px on desktop, and the face needs the
 * setup line, the 24 px gaps and the 48 px Share button above that line. At 812 tall it is 409, at 667 it is 317 (the
 * fit class below). Share stays above the fold. The face is a flex column: the persona object takes what the text
 * leaves, so a wide, short face keeps every line and shrinks the object.
 */
const FACE_MAX_PX = 409;
const FACE_CHROME_PX = 310;
const FACE_HEIGHT = `min(${FACE_MAX_PX}px, calc(100dvh - ${FACE_CHROME_PX}px))`;

/** The box the face lives in. The turn wrapper takes it, the face fills it, so the turn rotates a box of the final size. */
export const CARD_FACE_BOX = { width: "100%", height: FACE_HEIGHT } as const satisfies React.CSSProperties;

/**
 * R4-04: from 1024 wide and 760 tall the stage frame is drawn at 1.15x, so the slide lays out in a box of
 * min(100dvh - 32, 900) / 1.15 (668 at 800 tall) and the viewport-based rules above overshoot it. Same 350 px of chrome as the
 * 667 phone rule, taken from the frame's own height. Written with `!` so it wins over the two rules above.
 */
const DESKTOP_FRAME_FIT = "[@media(min-width:1024px)_and_(min-height:760px)]:max-h-[calc(min(100dvh-32px,900px)/1.15-350px)]!";

/**
 * Fit classes for the turn box, measured by lane F2 (docs/design/v2-exit.md M1, m8). Under 720 tall (375x667) the face
 * gives up 40 px more (D-044); on desktop at 800 tall under 860 tall it gives up 18 px plus 4 spare.
 */
export const CARD_FACE_FIT_CLASS =
  "[@media(max-height:720px)]:max-h-[calc(100dvh-350px)] [@media(min-width:768px)_and_(max-height:859px)]:max-h-[calc(100dvh-412px)] " +
  DESKTOP_FRAME_FIT;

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
  /** R1-01: the row set as the card's one big line (an index into `rows`), or -1 when there are no rows. */
  readonly heroIndex: number;
  /** R2-04: the hero as it is set big (a figure and a short label), or null when there are no rows. */
  readonly hero: HeroParts | null;
  /** The persona whose still the face shows, or null for an id with no shipped still. */
  readonly personaId: ArchetypeId | null;
  readonly handle: string;
  readonly period: string;
}

/** The fallback hero: the moment (the lead line, last) when the view has one on the card, else the first row. */
function fallbackHeroIndex(data: CardData, rows: readonly CardRow[]): number {
  const momentAt = rows.findIndex((row) => row.text === data.moment);
  const hasMomentRow = data.moment !== "" && momentAt >= 0;
  if (hasMomentRow) return momentAt;
  return rows.length > 0 ? 0 : -1;
}

function personaOf(id: string | null | undefined): ArchetypeId | null {
  return isPersonaArtId(id) ? id : null;
}

/**
 * D-058, one owner per fact: when the share model is a real report card with rows, it owns the title, the rows, the
 * hero pick, the short address and the period, so the screen shows exactly what the share PNG renders. The view's chips
 * and moment are only the fallback, for a deck with no share model (`/dev/deck`, the generic or row-less model).
 */
export function cardFaceContent(data: CardData, model: CardModel | null | undefined): CardFaceContent {
  const isReportModel = model !== null && model !== undefined && model.kind === "report" && model.rows.length > 0;
  if (!isReportModel) {
    const rows = cardRows(data);
    const heroIndex = fallbackHeroIndex(data, rows);
    const heroText = rows[heroIndex]?.text;
    return {
      title: data.archetype.title,
      rows,
      heroIndex,
      hero: heroText === undefined ? null : heroParts(heroText),
      personaId: personaOf(data.archetype.id),
      handle: data.shortAddress,
      period: data.period,
    };
  }
  const rows = model.rows.slice(0, MAX_ROWS).map((text, i) => ({ num: `0${i + 1}`, text }));
  const isHeroInRange = model.heroIndex >= 0 && model.heroIndex < rows.length;
  const heroIndex = isHeroInRange ? model.heroIndex : 0;
  const heroText = rows[heroIndex]?.text;
  const modelHero = isHeroInRange ? heroDisplay(model) : null;
  return {
    title: model.archetype ?? data.archetype.title,
    rows,
    heroIndex,
    hero: modelHero ?? (heroText === undefined ? null : heroParts(heroText)),
    personaId: personaOf(model.archetypeId ?? data.archetype.id),
    handle: model.handle === "" ? data.shortAddress : model.handle,
    period: model.period,
  };
}

/**
 * The hero: the figure in the display face and accent, the short label under it, and (a missed sale, wave 2) the line
 * that names the sale and its multiple; a figure-less hero set whole.
 */
function HeroText({ hero }: { readonly hero: HeroParts }): React.JSX.Element {
  const { figure, rest, line } = hero;
  if (figure === null) return <span className="card-v4-sentence">{rest}</span>;
  return (
    <>
      <span className="card-v4-figure">{figure}</span> <span className="card-v4-rest">{rest}</span>
      {line === undefined ? null : (
        <>
          {" "}
          <span className="card-v4-line" data-testid="card-hero-line">
            {line}
          </span>
        </>
      )}
    </>
  );
}

export interface CardFaceProps {
  readonly data: CardData;
  readonly settled?: boolean;
  /** The share model; when it is a report card with rows it owns the face's text (see `cardFaceContent`). */
  readonly model?: CardModel | null;
}

/**
 * The card (R1-01: the story's climax, in the deck's look): the night face with the persona's chrome object filling the
 * top (the settled frame of the persona clip, blended into the face), the archetype in Anton, ONE hero line (the lead
 * row, moved first by CSS order, its leading figure in the accent at display scale), the other rows small, and the
 * short address with the window. DOM order of the rows is the model's, so the screen reads the rows the PNG renders.
 * Attribution is the footer band's job on screen; the share PNGs carry their own.
 */
export function CardFace({ data, model = null }: CardFaceProps): React.JSX.Element {
  const { title, rows, heroIndex, hero, personaId, handle, period } = cardFaceContent(data, model);
  // The wallet's primary name (toly.sns) when the deck has one, as the shared PNG renders it (lib/card/handle-name.ts).
  const primaryName = usePrimaryName();
  const shownHandle = primaryName ?? handle;
  return (
    <section aria-label="Your card" className="h-full w-full">
      {/* The share images draw the card on the night field and its accent; the face scopes the same field, so the figure is one colour on screen and in the PNG. */}
      <div className="card-v4" data-field="night" data-persona={personaId ?? undefined}>
        <p className="type-tag card-v4-kicker">{BRAND_NAME}</p>
        {personaId === null ? null : (
          <div aria-hidden="true" className="card-v4-art" data-testid="card-persona-art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={personaStillSrc(personaId)} alt="" width={410} height={656} decoding="async" />
          </div>
        )}
        <div className="card-v4-body">
          <h3 className="kit-card-title">{title}</h3>
          <ol className="card-v3-rows">
            {rows.map((row, i) => {
              const isHero = i === heroIndex;
              // R3-01: the hero row shows no number, so the others count 01, 02 among themselves (never 01, 03).
              const shownNum = `0${i + 1 - (heroIndex >= 0 && i > heroIndex ? 1 : 0)}`;
              return (
                <li key={row.num} className="card-v3-row" data-hero={isHero ? "true" : undefined}>
                  <span aria-hidden="true" className="type-tag card-v3-num">
                    {shownNum}
                  </span>
                  <span className="card-v3-text">{isHero && hero !== null ? <HeroText hero={hero} /> : row.text}</span>
                </li>
              );
            })}
          </ol>
          <p className="type-tag card-v3-meta">
            {/* The tag style uppercases; a base58 address is case-sensitive, so it keeps its own case. */}
            <span className="normal-case">{shownHandle}</span> · {period}
          </p>
        </div>
      </div>
    </section>
  );
}

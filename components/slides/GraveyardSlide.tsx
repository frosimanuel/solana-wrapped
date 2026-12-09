"use client";

import "./graveyard.css";
import { DotGrid, Tombstone } from "@/components/kit";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { useBeat } from "@/components/stage/use-beat";
import type { GraveyardSlide as View } from "@/lib/slides/view-model";

const TOMBSTONES_SHOWN = 3;
/** Up to this many dead tokens all stand as stones (four as a 2x2); a lone list row under three stones read as an orphan (R2-15). */
export const ALL_STONES_MAX = 4;
/** The 2x2's stones are shorter than the row's 190 px so two rows fit under the hero at 375x667. */
const GRID_STONE_MIN_PX = 128;
const NBSP = "\u00a0";

/**
 * Keeps a stone's short lines from wrapping to an orphan (R2-15: "Dead after 1 / day", "Dead on day / one"): a number
 * stays with the word after it, and the last two words stay together unless the last one is already bound. Pure.
 */
export function noOrphan(text: string): string {
  const joined = text.replace(/(\d+) (?=\S)/g, `$1${NBSP}`);
  const lastSpace = joined.lastIndexOf(" ");
  if (lastSpace < 0) return joined;
  const tail = joined.slice(lastSpace + 1);
  if (tail.includes(NBSP)) return joined;
  return `${joined.slice(0, lastSpace)}${NBSP}${tail}`;
}

/** How many dead tokens stand as stones: all of them up to four, else the top three and the rest as list rows. Pure. */
export function stoneCount(total: number): number {
  if (total <= ALL_STONES_MAX) return total;
  return TOMBSTONES_SHOWN;
}
/** R1-03: 250 ms a stone put the last graveyard row past 3 s; 120 keeps the cascade and settles by ~1.9 s. */
const STONE_STEP_MS = 120;
const RISE_MS = 360;
const SOIL_MS = 600;
const THIN_SCALE = 1.4;

/** Anton is wide: long symbols step down (graveyard.css) so they stay inside the slab. */
function symbolSize(symbol: string, isThin: boolean): "s" | "m" | "l" {
  if (isThin || symbol.length <= 5) return "s";
  if (symbol.length <= 7) return "m";
  return "l";
}

function stoneClass(isThin: boolean, isGrid: boolean): string {
  if (isThin) return "grave-stone flex justify-center";
  if (isGrid) return "grave-stone flex w-full max-w-[8.5rem] min-w-0 justify-center";
  return "grave-stone flex min-w-0 flex-1 justify-center";
}

/** Transform and opacity only; a settled screen has no transition at all. */
function riseStyle(shown: boolean, settled: boolean, delayMs: number): React.CSSProperties {
  return {
    opacity: shown ? 1 : 0,
    transform: shown ? "translateY(0)" : "translateY(2rem)",
    transition: settled ? "none" : `transform ${RISE_MS}ms ease-out ${delayMs}ms, opacity ${RISE_MS}ms ease-out ${delayMs}ms`,
  };
}

/**
 * Screen 4, "The graveyard" (direction section 8), on the night field. Setup: the Anton display word, which exits before the beat so it never overlaps the hero. Beat: dot-grid
 * soil rises at the bottom edge; the small title stays above the hero from then on. Reveal: the hero ("N of M"), then the
 * dead tokens rise as tombstones 120 ms apart (up to four, four as a 2x2; past four the top three) and the rest become a ruled list (a row that died on day one says so, like its stone would); "+N more" points to Method. One dead token: one centered tombstone at 1.4x.
 * Every value comes from the view model. The container stays transparent so the backdrop shows through.
 */
export function GraveyardSlide({ view }: { readonly view: View }): React.JSX.Element {
  const { phase, settled } = useBeat();
  const d = view.data;
  const revealed = phase === "reveal" || phase === "settled";
  const soilShown = settled || revealed || phase === "beat";
  const stonesShown = settled || revealed;
  const tombstones = d?.tombstones ?? [];
  const shownStones = stoneCount(tombstones.length);
  const stones = tombstones.slice(0, shownStones);
  const listed = tombstones.slice(shownStones);
  const isThin = view.thin && stones.length === 1;
  const isGrid = stones.length === ALL_STONES_MAX;
  const moreCount = d?.moreCount ?? 0;
  const noTransition = settled ? "none" : undefined;
  const thinScaleStyle: React.CSSProperties | undefined = isThin ? { transform: `scale(${THIN_SCALE})`, transformOrigin: "bottom center" } : undefined;
  let stoneStyle: React.CSSProperties = { padding: "1.5rem 0.5rem 1rem" };
  if (isThin) stoneStyle = { marginInline: "auto" };
  if (isGrid) stoneStyle = { padding: "1rem 0.5rem 0.75rem", minHeight: GRID_STONE_MIN_PX };
  const wordGone = settled || phase !== "setup";
  // The title stays as a small heading once the big word has gone (R2-15: the settled frame had no title at all).
  const titleStyle: React.CSSProperties = {
    opacity: wordGone ? 1 : 0,
    transition: noTransition ?? "opacity 280ms ease-out 120ms",
  };
  const wordStyle: React.CSSProperties = {
    opacity: wordGone ? 0 : 1,
    transform: wordGone ? "translateY(-1rem)" : "translateY(0)",
    transition: noTransition ?? "transform 280ms ease-out, opacity 280ms ease-out",
  };
  const soilStyle: React.CSSProperties = {
    opacity: soilShown ? 1 : 0,
    transform: soilShown ? "translateY(0)" : "translateY(100%)",
    transition: noTransition ?? `transform ${SOIL_MS}ms ease-out, opacity ${SOIL_MS}ms ease-out`,
  };

  return (
    <div className={`relative flex min-h-full flex-1 flex-col gap-6 ${isGrid ? "pb-8" : "pb-14"}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-1.5rem] bottom-[-2rem] h-[32%] overflow-hidden">
        <div data-soil="" className="h-full" style={soilStyle}>
          <DotGrid fade="top" width="100%" height="100%" color="var(--accent)" settled={settled} />
        </div>
      </div>

      <div className="relative flex flex-col gap-2">
        <h2 data-part="title" className="type-tag" style={titleStyle}>
          {view.setup}
        </h2>
        <p aria-hidden="true" className="type-display-word absolute inset-x-0 top-0" style={wordStyle}>
          {view.setup}
        </p>
        {view.hero === null ? null : <WrappedHero hero={view.hero} />}
      </div>

      {d !== null && d.allAlive && d.heroNote !== "" ? (
        <p className="type-sentence relative" style={riseStyle(stonesShown, settled, 0)}>
          {d.heroNote}
        </p>
      ) : null}

      {stones.length > 0 ? (
        <ul
          data-layout={isGrid ? "grid" : "row"}
          className={isGrid ? "relative m-0 grid list-none grid-cols-2 items-end justify-items-center gap-x-3 gap-y-3 p-0" : "relative m-0 flex list-none items-end justify-center gap-2 p-0"}
          style={isThin ? { minHeight: 190 * THIN_SCALE } : undefined}
        >
          {stones.map((t, i) => {
            // The view's short form: the full sentence is five lines on a 100 px slab.
            const lived = noOrphan(t.livedShort);
            return (
              <li
                key={t.token.mint ?? t.token.symbol}
                data-tomb=""
                data-sym={symbolSize(t.token.symbol, isThin)}
                className={stoneClass(isThin, isGrid)}
                style={riseStyle(stonesShown, settled, i * STONE_STEP_MS)}
              >
                <div data-thin-scale={isThin ? "" : undefined} style={thinScaleStyle} className="w-full">
                  <Tombstone
                    symbol={t.token.symbol}
                    logoUrl={t.token.logoUrl}
                    livedLabel={lived}
                    dateLabel={noOrphan(t.lastActive)}
                    seed={i + 1}
                    width={isThin ? 150 : "100%"}
                    style={stoneStyle}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      {listed.length > 0 || moreCount > 0 ? (
        <div className="relative flex flex-col">
          <ol className="m-0 flex list-none flex-col p-0">
            {listed.map((t, i) => (
              <li
                key={t.token.mint ?? t.token.symbol}
                data-grave-row=""
                className="type-row flex items-baseline gap-4 py-3"
                style={riseStyle(stonesShown, settled, (stones.length + i) * STONE_STEP_MS)}
              >
                <span className="type-row-num w-8 shrink-0">{stones.length + i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{t.token.symbol}</span>
                <span className="type-tag shrink-0 text-right">{t.diedOnDayOne ? `Day one, ${t.lastActive}` : t.lastActive}</span>
              </li>
            ))}
          </ol>
          {moreCount > 0 ? (
            <p className="type-tag pt-3" style={riseStyle(stonesShown, settled, (stones.length + listed.length) * STONE_STEP_MS)}>
              +{moreCount} more, in Method
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

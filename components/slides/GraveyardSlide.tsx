"use client";

import "./graveyard.css";
import { DotGrid, Tombstone } from "@/components/kit";
import { WrappedHero } from "@/components/slides/WrappedHero";
import { useBeat } from "@/components/stage/use-beat";
import type { GraveyardSlide as View } from "@/lib/slides/view-model";

const TOMBSTONES_SHOWN = 3;
const STONE_STEP_MS = 250;
const RISE_MS = 450;
const SOIL_MS = 600;
const THIN_SCALE = 1.4;

/** Anton is wide: long symbols step down (graveyard.css) so they stay inside the slab. */
function symbolSize(symbol: string, isThin: boolean): "s" | "m" | "l" {
  if (isThin || symbol.length <= 5) return "s";
  if (symbol.length <= 7) return "m";
  return "l";
}

/** "Gone the same day you bought in" is five lines on a 100 px slab; the tail is the same fact the date line carries. */
function stoneLived(lived: string | null): string {
  if (lived === null) return "Stopped trading";
  return capitalize(lived.replace(/ you bought in$/, ""));
}

function capitalize(text: string): string {
  return text.length === 0 ? text : `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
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
 * soil rises at the bottom edge. Reveal: the hero ("N of M"), then the top three dead tokens rise as tombstones 250 ms
 * apart and the rest become a ruled list; "+N more" points to Method. One dead token: one centered tombstone at 1.4x.
 * Every value comes from the view model. The container stays transparent so the backdrop shows through.
 */
export function GraveyardSlide({ view }: { readonly view: View }): React.JSX.Element {
  const { phase, settled } = useBeat();
  const d = view.data;
  const revealed = phase === "reveal" || phase === "settled";
  const soilShown = settled || revealed || phase === "beat";
  const stonesShown = settled || revealed;
  const tombstones = d?.tombstones ?? [];
  const stones = tombstones.slice(0, TOMBSTONES_SHOWN);
  const listed = tombstones.slice(TOMBSTONES_SHOWN);
  const isThin = view.thin && stones.length === 1;
  const moreCount = d?.moreCount ?? 0;
  const noTransition = settled ? "none" : undefined;
  const thinScaleStyle: React.CSSProperties | undefined = isThin ? { transform: `scale(${THIN_SCALE})`, transformOrigin: "bottom center" } : undefined;
  const stoneStyle: React.CSSProperties = isThin ? { marginInline: "auto" } : { padding: "1.5rem 0.5rem 1rem" };
  const wordGone = settled || phase !== "setup";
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
    <div className="relative flex min-h-full flex-1 flex-col gap-6 pb-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-1.5rem] bottom-[-2rem] h-[32%] overflow-hidden">
        <div data-soil="" className="h-full" style={soilStyle}>
          <DotGrid fade="top" width="100%" height="100%" color="var(--accent)" settled={settled} />
        </div>
      </div>

      <div className="relative">
        <h2 className="type-display-word absolute inset-x-0 top-0" style={wordStyle}>
          {view.setup}
        </h2>
        {view.hero === null ? null : <WrappedHero hero={view.hero} />}
      </div>

      {d !== null && d.allAlive && d.heroNote !== "" ? (
        <p className="type-sentence relative" style={riseStyle(stonesShown, settled, 0)}>
          {d.heroNote}
        </p>
      ) : null}

      {stones.length > 0 ? (
        <ul className="relative m-0 flex list-none items-end justify-center gap-2 p-0" style={isThin ? { minHeight: 190 * THIN_SCALE } : undefined}>
          {stones.map((t, i) => {
            const lived = stoneLived(t.lived);
            return (
              <li
                key={t.token.mint ?? t.token.symbol}
                data-tomb=""
                data-sym={symbolSize(t.token.symbol, isThin)}
                className={isThin ? "grave-stone flex justify-center" : "grave-stone flex min-w-0 flex-1 justify-center"}
                style={riseStyle(stonesShown, settled, i * STONE_STEP_MS)}
              >
                <div data-thin-scale={isThin ? "" : undefined} style={thinScaleStyle} className="w-full">
                  <Tombstone
                    symbol={t.token.symbol}
                    logoUrl={t.token.logoUrl}
                    livedLabel={lived}
                    dateLabel={t.lastActive}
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
                <span className="type-row-num w-8 shrink-0">{TOMBSTONES_SHOWN + i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{t.token.symbol}</span>
                <span className="type-tag shrink-0 text-right">{t.lastActive}</span>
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

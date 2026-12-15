"use client";

import Link from "next/link";
import { useState } from "react";
import { asStyle } from "@/components/landing/beat-style";
import { RingStack } from "@/components/kit";
import { AttributionLink } from "@/components/slides/AttributionLink";
import { Stage } from "@/components/stage/Stage";
import { SHARED } from "@/lib/motion/beats";
import { atStyle, listStyle } from "@/lib/motion/delays";
import { cn } from "@/lib/utils";
import type { RoundWinner, VersusPlayer, VersusResult, VersusRound } from "@/lib/versus/compare";
import { duelLabel, duelShareText, postOnXHref } from "@/lib/versus/share-text";
import { BRAND_NAME } from "@/lib/content/brand";

/** The source line under the rounds. Every dollar figure in a round is priced with CoinGecko (README, provenance). */
export const VERSUS_SOURCE_LINE = "Activity read from Solana via Helius. Every dollar figure priced with CoinGecko.";

const COPIED_MS = 2000;

/**
 * The rounds rise right after the verdict (60 ms) on a short step. They used to wait for the deck's caption beat (900 ms)
 * plus 150 ms a round, so the seventh round was still at opacity 0 about 2 s after the result arrived: a screenshot taken
 * when the page went quiet showed the scoreboard and then a long empty middle (judge simulation v2).
 */
const ROUNDS_START_MS = 180;
const ROUNDS_STEP_MS = 50;

function Player({ player, side, isWinner }: { readonly player: VersusPlayer; readonly side: "a" | "b"; readonly isWinner: boolean }): React.JSX.Element {
  return (
    <div data-slot={`versus-player-${side}`} className={cn("flex min-w-0 flex-1 flex-col gap-1", side === "b" && "items-end text-right")}>
      <Link data-slot={`versus-deck-${side}`} href={`/w/${player.address}`} className="type-tag break-all underline underline-offset-4">
        {player.handle}
      </Link>
      <span className="text-meta text-text-2">{player.persona ?? "No persona yet"}</span>
      {isWinner ? (
        <span data-slot="versus-crown" className="type-tag text-[color:var(--accent-2)]">
          Winner
        </span>
      ) : null}
    </div>
  );
}

function sideClass(round: VersusRound, side: "a" | "b"): string {
  if (round.winner === side) return "font-extrabold text-[color:var(--accent-2)]";
  return "text-text-2";
}

function Titles({ round, side }: { readonly round: VersusRound; readonly side: "a" | "b" }): React.JSX.Element | null {
  if (round.winner === "tie") return null;
  const title = round.winner === side ? round.award : round.roast;
  if (title === null) return null;
  const isAward = round.winner === side;
  return (
    <span data-slot={isAward ? "versus-award" : "versus-roast"} className={cn("type-tag", isAward ? "text-[color:var(--accent-2)]" : "text-text-2")}>
      {title}
    </span>
  );
}

function Round({ round, index }: { readonly round: VersusRound; readonly index: number }): React.JSX.Element {
  return (
    <li
      data-slot="versus-round"
      data-winner={round.winner}
      data-m="rise"
      style={asStyle(listStyle(ROUNDS_START_MS, ROUNDS_STEP_MS, index))}
      className="flex flex-col gap-1 border-t border-line py-3"
    >
      <span className="text-label font-semibold tracking-[0.08em] uppercase">{round.title}</span>
      <div className="flex items-baseline justify-between gap-4 tabular-nums">
        <span className={cn("text-body", sideClass(round, "a"))}>{round.a.text}</span>
        <span aria-hidden="true" className="text-meta text-text-2">
          vs
        </span>
        <span className={cn("text-right text-body", sideClass(round, "b"))}>{round.b.text}</span>
      </div>
      <div className="flex items-baseline justify-between gap-4">
        <Titles round={round} side="a" />
        <span className="ml-auto">
          <Titles round={round} side="b" />
        </span>
      </div>
      <p className="text-meta text-text-2">{round.line}</p>
    </li>
  );
}

function isWinner(winner: RoundWinner, side: "a" | "b"): boolean {
  return winner === side;
}

type ShareState = "idle" | "copied";

/**
 * Sends the duel: the native share sheet where there is one, otherwise the link goes to the clipboard and the button
 * says so. A cancelled sheet changes nothing; a sheet that fails for any other reason falls back to the clipboard.
 */
async function sendDuel(text: string, url: string): Promise<ShareState> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ text, url });
      return "idle";
    } catch (error) {
      const cancelled = error instanceof DOMException && error.name === "AbortError";
      if (cancelled) return "idle";
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "idle";
  }
}

/**
 * The bar pinned under the scrolling sheet: one full-width send button and three small links. It is a sibling of the
 * scroll area in the stage's column, not an overlay, so the last round and the attribution can never sit under it.
 */
function SendBar({ result, shareUrl }: { readonly result: VersusResult; readonly shareUrl: string }): React.JSX.Element {
  const [state, setState] = useState<ShareState>("idle");
  const text = duelShareText(result);

  async function onSend(): Promise<void> {
    const next = await sendDuel(text, shareUrl);
    setState(next);
    if (next === "copied") window.setTimeout(() => setState("idle"), COPIED_MS);
  }

  return (
    <div data-slot="versus-send-bar" className="relative z-20 flex shrink-0 flex-col gap-2 border-t border-line bg-[color:var(--field)] px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-10">
      <button
        type="button"
        data-testid="send-duel"
        onClick={() => void onSend()}
        className="type-tag inline-flex h-12 w-full items-center justify-center bg-[color:var(--ink)] px-6 text-[color:var(--field)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)]"
      >
        <span aria-live="polite">{state === "copied" ? "Link copied" : "Send the duel"}</span>
      </button>
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
        <a href={postOnXHref(text, shareUrl)} target="_blank" rel="noopener noreferrer" className="text-meta underline underline-offset-4">
          Post on X
        </a>
        <Link href={`/vs?a=${encodeURIComponent(result.a.address)}`} className="text-meta underline underline-offset-4">
          Try another opponent
        </Link>
        <Link href="/?focus=address" className="text-meta underline underline-offset-4">
          See your own year
        </Link>
      </div>
    </div>
  );
}

export interface VersusViewProps {
  readonly result: VersusResult;
  /** Absolute canonical URL of this match (`/vs/<a>/<b>`), for "Send the duel" and "Post on X". */
  readonly shareUrl: string;
}

/** The versus screen: the two players, the scoreboard, every round and the verdict, on the night field. */
export function VersusView({ result, shareUrl }: VersusViewProps): React.JSX.Element {
  return (
    <Stage field="night" frame="sheet">
      <div data-night-controls="" data-slot="versus" className="relative flex min-h-0 flex-1 flex-col gap-6 overflow-x-hidden overflow-y-auto px-6 pt-8 pb-8 [container-type:inline-size] md:px-10 md:pt-10">
        <span aria-hidden="true" className="pointer-events-none absolute top-4 right-0 z-0 opacity-60">
          <RingStack size={220} seed={11} settled color="var(--accent)" highlightColor="var(--accent-2)" />
        </span>
        <header className="relative z-10 flex flex-col gap-2">
          <Link href="/" className="type-tag">
            {BRAND_NAME}
          </Link>
          <h1 data-m="fade" style={asStyle(atStyle(0, SHARED.headerLabelFadeMs))} className="type-display-word text-[clamp(40px,13cqi,88px)] leading-[0.88]">
            Head to head
          </h1>
          <p className="text-meta text-text-2">Two wallets, one 2026. Same rules for both.</p>
        </header>

        <section aria-label="Scoreboard" className="relative z-10 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <Player player={result.a} side="a" isWinner={isWinner(result.winner, "a")} />
            <p data-slot="versus-score" aria-label={`Score ${result.score.a} to ${result.score.b}`} className="type-display-word shrink-0 text-[clamp(44px,15cqi,112px)] leading-none tabular-nums">
              {result.score.a}
              <span className="px-2 text-text-2">:</span>
              {result.score.b}
            </p>
            <Player player={result.b} side="b" isWinner={isWinner(result.winner, "b")} />
          </div>
          <p data-slot="versus-labels" data-m="rise" style={asStyle(atStyle(SHARED.headerRuleStartMs))} className="flex items-baseline justify-between gap-3">
            <span data-side="a" className="type-tag text-[color:var(--accent-2)]">
              {duelLabel(result, "a")}
            </span>
            <span aria-hidden="true" className="text-meta text-text-2">
              vs
            </span>
            <span data-side="b" className="type-tag text-right text-[color:var(--accent-2)]">
              {duelLabel(result, "b")}
            </span>
          </p>
          <p data-slot="versus-verdict" data-m="rise" style={asStyle(atStyle(SHARED.headerRuleStartMs))} className="text-body font-extrabold tracking-[-0.02em]">
            {result.verdict}
          </p>
        </section>

        <ol aria-label="Rounds" className="relative z-10 flex flex-col md:grid md:grid-cols-2 md:gap-x-10">
          {result.rounds.map((round, index) => (
            <Round key={round.id} round={round} index={index} />
          ))}
        </ol>

        <div className="relative z-10 flex flex-wrap gap-x-6 gap-y-2">
          <Link href={`/w/${result.a.address}`} className="text-meta underline underline-offset-4">
            Open {result.a.handle}&apos;s full year
          </Link>
          <Link href={`/w/${result.b.address}`} className="text-meta underline underline-offset-4">
            Open {result.b.handle}&apos;s full year
          </Link>
        </div>

        <footer className="relative z-10 mt-auto flex flex-col gap-2 pt-4">
          <p className="text-meta text-text-2">{VERSUS_SOURCE_LINE}</p>
          <AttributionLink />
          <p className="type-footer">Public on-chain data. Not financial advice.</p>
        </footer>
      </div>
      <SendBar result={result} shareUrl={shareUrl} />
    </Stage>
  );
}

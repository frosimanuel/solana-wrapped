"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EndRow } from "@/components/slides/EndRow";
import { AttributionLink as Attribution } from "@/components/slides/AttributionLink";
import { ProvenanceDrawer } from "@/components/slides/ProvenanceDrawer";
import { useDrawerExtra } from "@/components/stage/DrawerSlot";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { Stage } from "@/components/stage/Stage";
import { useMotionPreference } from "@/components/stage/use-motion-preference";
import { runWipe, wipeSupported, type WipeDirection, type WipeHandle } from "@/components/stage/wipe";
import { SHARED, beatsFor } from "@/lib/motion/beats";
import { cn } from "@/lib/utils";
import type { ProvenanceView } from "@/lib/slides/view-model";

export type Mood = "neutral" | "gain" | "loss" | "grave";

export interface StorySlide {
  readonly id: string;
  readonly title: string;
  readonly mood: Mood;
  /** Ink background, paper type: the graveyard and the card only (style.md). */
  readonly inverted?: boolean;
  readonly provenance: ProvenanceView;
  /** The slide's source line; it leads the Method drawer instead of sitting in the body. */
  readonly source?: string;
  readonly children: React.ReactNode;
}

export interface StoryShellProps {
  readonly slides: readonly StorySlide[];
  readonly initialIndex?: number;
  readonly onIndexChange?: (index: number) => void;
}

const SWIPE_DISTANCE_PX = 48;
const SWIPE_SPEED_PX_PER_MS = 0.3;
const SWIPE_MIN_FAST_PX = 16;
const SWIPE_MIN_FAST_MS = 20;

const INTERACTIVE_TAGS = new Set([
  "BUTTON",
  "A",
  "INPUT",
  "TEXTAREA",
  "SELECT",
]);

function isInteractive(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && INTERACTIVE_TAGS.has(target.tagName);
}

interface Outgoing {
  readonly slide: StorySlide;
  readonly dir: WipeDirection;
}

function focusHeading(root: HTMLElement | null): void {
  const heading = root?.querySelector<HTMLElement>("h1, h2");
  if (heading === undefined || heading === null) return;
  heading.setAttribute("tabindex", "-1");
  heading.style.outline = "none";
  heading.focus({ preventScroll: true });
}

const navWord =
  "text-label font-semibold tracking-[0.08em] uppercase underline-offset-4 hover:underline disabled:text-text-2 disabled:no-underline disabled:opacity-40";

export function StoryShell({ slides, initialIndex = 0, onIndexChange }: StoryShellProps): React.JSX.Element {
  const [index, setIndex] = useState(Math.min(Math.max(initialIndex, 0), slides.length - 1));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [outgoing, setOutgoing] = useState<Outgoing | null>(null);
  const [settledIds, setSettledIds] = useState<ReadonlySet<string>>(() => new Set());
  const [signal, setSignal] = useState(0);
  const [moreVisible, setMoreVisible] = useState(false);
  const motion = useMotionPreference();
  const extra = useDrawerExtra();
  const watchAgainRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const outRef = useRef<HTMLDivElement>(null);
  const wipeRef = useRef<WipeHandle | null>(null);
  const movedRef = useRef(false);
  const last = slides.length - 1;
  const canWipe = !motion.reduced && wipeSupported();

  const finishWipe = useCallback((): void => {
    wipeRef.current?.cancel();
    wipeRef.current = null;
    setOutgoing(null);
  }, []);

  const markSettled = useCallback((id: string): void => {
    setSettledIds((current) => new Set(current).add(id));
  }, []);

  const goTo = useCallback(
    (next: number, forceDir?: WipeDirection) => {
      const clamped = Math.min(Math.max(next, 0), last);
      if (clamped === index) return;
      const leaving = slides[index];
      finishWipe();
      if (leaving !== undefined) markSettled(leaving.id);
      movedRef.current = true;
      setOutgoing(canWipe && leaving !== undefined ? { slide: leaving, dir: forceDir ?? (clamped > index ? "fwd" : "back") } : null);
      setIndex(clamped);
      onIndexChange?.(clamped);
    },
    [canWipe, finishWipe, index, last, markSettled, onIndexChange, slides],
  );

  const slide = slides[index];
  const slideId = slide === undefined ? "" : slide.id;
  const isSettled = motion.reduced || settledIds.has(slideId);

  useLayoutEffect(() => {
    if (outgoing === null) return;
    const out = outRef.current;
    const incoming = bodyRef.current;
    if (out === null || incoming === null) return;
    wipeRef.current = runWipe({
      outgoing: out,
      incoming,
      dir: outgoing.dir,
      durationMs: SHARED.wipeMs,
      onDone: () => {
        wipeRef.current = null;
        setOutgoing(null);
        focusHeading(bodyRef.current);
      },
    });
  }, [outgoing]);

  useEffect(() => () => wipeRef.current?.cancel(), []);

  useEffect(() => {
    if (!movedRef.current || outgoing !== null) return;
    focusHeading(bodyRef.current);
  }, [index, outgoing]);

  const updateMore = useCallback((): void => {
    const body = bodyRef.current;
    if (body === null) return;
    const overflows = body.scrollHeight - body.clientHeight > 4;
    const atEnd = body.scrollTop + body.clientHeight >= body.scrollHeight - 4;
    setMoreVisible(overflows && !atEnd);
  }, []);

  useEffect(() => {
    updateMore();
    window.addEventListener("resize", updateMore);
    return () => window.removeEventListener("resize", updateMore);
  }, [updateMore, index]);

  /** A tap, Space, Enter or ArrowRight: motion.md 5.1. The first one settles; the next one moves. */
  const forward = useCallback(
    (fromKey: boolean): void => {
      const settleHere = (): void => {
        markSettled(slideId);
        setSignal((value) => value + 1);
      };
      if (outgoing !== null) {
        finishWipe();
        settleHere();
        return;
      }
      const hasBeats = beatsFor(slideId) !== null;
      if (hasBeats && !isSettled) {
        settleHere();
        return;
      }
      if (index === last) {
        if (fromKey) watchAgainRef.current?.focus();
        return;
      }
      goTo(index + 1);
    },
    [finishWipe, goTo, index, isSettled, last, markSettled, outgoing, slideId],
  );

  const back = useCallback((): void => {
    goTo(index - 1);
  }, [goTo, index]);

  const replay = useCallback((): void => {
    goTo(0, "fwd");
    setSettledIds(new Set());
  }, [goTo]);

  /**
   * The slide body scrolls (long lists, long copy), so it must receive touch and wheel itself. A tap on bare body
   * space still turns the slide: left 35% goes back, the rest goes forward, links and buttons keep their own click.
   */
  const onBodyTap = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const target = event.target as HTMLElement;
      if (target.closest("a, button, input, summary")) return;
      const box = event.currentTarget.getBoundingClientRect();
      const inBackZone = event.clientX - box.left < box.width * 0.35;
      if (inBackZone) {
        back();
        return;
      }
      forward(false);
    },
    [back, forward],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "i" || event.key === "I") {
        if (isInteractive(event.target)) return;
        setDrawerOpen((open) => !open);
        return;
      }
      if (drawerOpen) return;
      const isActivation = event.key === " " || event.key === "Enter";
      if (isActivation && isInteractive(event.target)) return;
      if (event.key === "ArrowRight" || isActivation) {
        event.preventDefault();
        forward(true);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        back();
      } else if (event.key === "Home") {
        goTo(0);
      } else if (event.key === "End") {
        goTo(last);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [back, drawerOpen, forward, goTo, last]);

  function onTouchStart(event: React.TouchEvent): void {
    const touch = event.touches[0];
    if (touch === undefined) return;
    touchStart.current = { x: touch.clientX, y: touch.clientY, t: Date.now() };
  }

  function onTouchEnd(event: React.TouchEvent): void {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (start === undefined || start === null || touch === undefined) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const elapsed = Date.now() - start.t;
    const isHorizontal = Math.abs(dx) > Math.abs(dy);
    const isFarEnough = Math.abs(dx) >= SWIPE_DISTANCE_PX;
    const isFastEnough =
      elapsed >= SWIPE_MIN_FAST_MS && Math.abs(dx) >= SWIPE_MIN_FAST_PX && Math.abs(dx) / elapsed >= SWIPE_SPEED_PX_PER_MS;
    if (!isHorizontal || !(isFarEnough || isFastEnough)) return;
    goTo(dx < 0 ? index + 1 : index - 1);
  }

  if (slide === undefined) return <></>;
  const position = `Slide ${index + 1} of ${slides.length}: ${slide.title}`;
  const isLast = index === last && slides.length > 1;
  const motionState = motion.osReduce ? "device" : motion.userOff ? "off" : "on";
  /** The Stage themes itself from the current slide; the leaving slide keeps its own tokens through the wipe (F3, m7). */
  const outgoingTheme = outgoing?.slide.inverted === true ? "dark" : "paper";
  const progressStyle = { "--dur": `${SHARED.progressFillMs}ms` } as React.CSSProperties;

  const outside = (
    <>
      <button type="button" aria-label="Previous slide" disabled={index === 0} onClick={back} className={navWord}>
        Previous
      </button>
      {isLast ? (
        <button type="button" aria-label="Replay" onClick={replay} className={navWord}>
          Replay
        </button>
      ) : (
        <button type="button" aria-label="Next slide" onClick={() => forward(false)} className={navWord}>
          Next
        </button>
      )}
    </>
  );

  return (
    <Stage inverted={slide.inverted === true} outside={outside}>
      <section
        aria-roledescription="carousel"
        aria-label="Your Solana year, wrapped"
        data-testid="swipe-area"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="relative flex min-h-0 flex-1 touch-pan-y flex-col overflow-hidden"
      >
        <div className="z-20 flex shrink-0 items-center px-6 pt-4">
          <ol className="flex flex-1 gap-1" aria-label="Progress">
            {slides.map((s, i) => {
              const isCurrent = i === index;
              return (
                <li key={s.id} className="flex-1">
                  <button
                    type="button"
                    aria-label={`Slide ${i + 1} of ${slides.length}: ${s.title}`}
                    aria-current={isCurrent ? "step" : undefined}
                    onClick={() => goTo(i)}
                    className="group flex h-11 w-full items-center"
                  >
                    <span className="relative block h-0.5 w-full overflow-hidden bg-line">
                      {i < index ? <span className="absolute inset-0 bg-foreground" /> : null}
                      {isCurrent ? (
                        <span
                          key={s.id}
                          data-testid="progress-fill"
                          data-m={motion.reduced ? undefined : "rule"}
                          style={progressStyle}
                          className="absolute inset-0 origin-left bg-foreground"
                        />
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div aria-hidden="true" data-testid="tap-prev" onClick={back} className="absolute inset-y-0 left-0 z-0 w-[35%]" />
        <div aria-hidden="true" data-testid="tap-next" onClick={() => forward(false)} className="absolute inset-y-0 right-0 z-0 w-[65%]" />

        <div className="relative z-10 min-h-0 flex-1 overflow-hidden">
          <div
            id="slide-content"
            data-testid="slide-body"
            data-settled={isSettled ? "true" : "false"}
            data-run={outgoing === null ? "true" : "false"}
            key={slide.id}
            ref={bodyRef}
            onClick={onBodyTap}
            onScroll={updateMore}
            className="absolute inset-0 flex min-h-0 flex-col gap-6 overflow-y-auto bg-background px-6 pt-4 pb-8"
          >
            <SettleProvider settled={isSettled} active={outgoing === null} signal={signal}>
              {slide.children}
            </SettleProvider>
          </div>
          {outgoing === null ? null : (
            <div
              data-testid="slide-body-out"
              data-settled="true"
              key={`out-${outgoing.slide.id}`}
              ref={outRef}
              aria-hidden="true"
              inert
              className={cn(
                "pointer-events-none absolute inset-0 flex min-h-0 flex-col gap-6 overflow-hidden bg-background px-6 pt-4 pb-8 text-foreground",
                outgoingTheme,
              )}
            >
              <SettleProvider settled active={false} signal={signal}>
                {outgoing.slide.children}
              </SettleProvider>
            </div>
          )}
          <span
            aria-hidden="true"
            data-testid="more-cue"
            data-visible={moreVisible ? "true" : "false"}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-background py-1 text-center text-label font-semibold tracking-[0.08em] text-text-2 uppercase opacity-0 transition-opacity duration-150 data-[visible=true]:opacity-100"
          >
            More
          </span>
        </div>

        <div data-testid="shell-footer" className="relative z-20 shrink-0 px-6">
          {isLast ? (
            <SettleProvider settled={isSettled} active={outgoing === null} signal={signal}>
              <EndRow onWatchAgain={replay} watchAgainRef={watchAgainRef} />
            </SettleProvider>
          ) : null}
          <div className="flex items-center justify-between border-t border-line py-2">
            <Attribution />
            <button
              type="button"
              aria-label="How we computed this"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-11 items-center text-label font-semibold tracking-[0.08em] uppercase underline-offset-4 hover:underline"
            >
              Method
            </button>
          </div>
        </div>

        <p data-testid="live-region" aria-live="polite" className="sr-only">
          {position}
        </p>
      </section>

      <ProvenanceDrawer
        title={slide.title}
        source={slide.source}
        provenance={slide.provenance}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        motion={{ state: motionState, onToggle: motion.toggle }}
        extra={extra}
      />
    </Stage>
  );
}

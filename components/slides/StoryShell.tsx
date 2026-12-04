"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EndRow } from "@/components/slides/EndRow";
import { ProvenanceDrawer } from "@/components/slides/ProvenanceDrawer";
import { useGetJobId } from "@/components/slides/share-context";
import { CloseLink, FooterBand, PausedTag, SegmentBar, SharePill } from "@/components/stage/Chrome";
import { fieldFor } from "@/components/stage/field";
import { useDrawerExtra } from "@/components/stage/DrawerSlot";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { Stage } from "@/components/stage/Stage";
import { useMotionPreference } from "@/components/stage/use-motion-preference";
import { runWipe, wipeSupported, type WipeDirection, type WipeHandle } from "@/components/stage/wipe";
import { FIELDS, type FieldName } from "@/lib/design/fields";
import { SHARED, beatsFor } from "@/lib/motion/beats";
import { cn } from "@/lib/utils";
import type { ProvenanceView } from "@/lib/slides/view-model";

export type Mood = "neutral" | "gain" | "loss" | "grave";

export interface StorySlide {
  readonly id: string;
  readonly title: string;
  readonly mood: Mood;
  /** @deprecated The field now follows the slide id (`SLIDE_FIELD`). Accepted and ignored; removed in Wave C. */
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
const HOLD_SLOP_PX = 10;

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
  readonly field: FieldName;
  /** Counts transitions so each flood restarts its CSS animation. */
  readonly id: number;
}

/** The screen container paints nothing itself: the Backdrop owns the field color and the grain. */
const SCREEN_STYLE = {
  position: "absolute",
  background: "transparent",
  containerType: "inline-size",
  "--grain-opacity": 0,
} as React.CSSProperties;

function focusHeading(root: HTMLElement | null): void {
  const heading = root?.querySelector<HTMLElement>("h1, h2");
  if (heading === undefined || heading === null) return;
  heading.setAttribute("tabindex", "-1");
  heading.style.outline = "none";
  heading.focus({ preventScroll: true });
}

function themeClass(field: FieldName): "dark" | "paper" {
  return FIELDS[field].dark ? "dark" : "paper";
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
  const [held, setHeld] = useState(false);
  const [hidden, setHidden] = useState(false);
  const getJobId = useGetJobId();
  const motion = useMotionPreference();
  const extra = useDrawerExtra();
  const watchAgainRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const outRef = useRef<HTMLDivElement>(null);
  const wipeRef = useRef<WipeHandle | null>(null);
  const movedRef = useRef(false);
  const transitionCount = useRef(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdStart = useRef<{ x: number; y: number } | null>(null);
  const swallowClick = useRef(false);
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
      transitionCount.current += 1;
      setOutgoing(
        canWipe && leaving !== undefined
          ? {
              slide: leaving,
              dir: forceDir ?? (clamped > index ? "fwd" : "back"),
              field: fieldFor(leaving.id, index),
              id: transitionCount.current,
            }
          : null,
      );
      setIndex(clamped);
      onIndexChange?.(clamped);
    },
    [canWipe, finishWipe, index, last, markSettled, onIndexChange, slides],
  );

  const slide = slides[index];
  const slideId = slide === undefined ? "" : slide.id;
  const slideField = fieldFor(slideId, index);
  /** Chrome stays in the leaving field until the flood has covered it, then switches once. It never animates. */
  const chromeField = outgoing === null ? slideField : outgoing.field;
  const paused = held || hidden;
  const cardIndex = slides.findIndex((s) => s.id === "card");
  const showSharePill = getJobId !== null && cardIndex >= 0 && index !== cardIndex;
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
      durationMs: SHARED.floodTotalMs,
      onDone: () => {
        wipeRef.current = null;
        setOutgoing(null);
        focusHeading(bodyRef.current);
      },
    });
  }, [outgoing]);

  useEffect(() => () => wipeRef.current?.cancel(), []);

  useEffect(() => {
    function onVisibility(): void {
      setHidden(document.visibilityState === "hidden");
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(
    () => () => {
      if (holdTimer.current !== null) clearTimeout(holdTimer.current);
    },
    [],
  );

  const settleCurrent = useCallback((): void => {
    markSettled(slideId);
    setSignal((value) => value + 1);
  }, [markSettled, slideId]);

  /** Hold to pause (section 7): 250 ms down anywhere pauses; the release that ends a hold is never a tap. */
  const clearHoldTimer = useCallback((): void => {
    if (holdTimer.current === null) return;
    clearTimeout(holdTimer.current);
    holdTimer.current = null;
  }, []);

  const onPointerDown = useCallback(
    (event: React.PointerEvent): void => {
      const isPrimary = event.pointerType !== "mouse" || event.button === 0;
      if (!isPrimary) return;
      swallowClick.current = false;
      holdStart.current = { x: event.clientX, y: event.clientY };
      clearHoldTimer();
      holdTimer.current = setTimeout(() => {
        holdTimer.current = null;
        swallowClick.current = true;
        setHeld(true);
      }, SHARED.holdPauseMs);
    },
    [clearHoldTimer],
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent): void => {
      const start = holdStart.current;
      if (start === null || holdTimer.current === null) return;
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (moved > HOLD_SLOP_PX) clearHoldTimer();
    },
    [clearHoldTimer],
  );

  const onPointerEnd = useCallback((): void => {
    clearHoldTimer();
    holdStart.current = null;
    setHeld(false);
    if (!swallowClick.current) return;
    // The click that follows this release belongs to the hold. Forget it if none arrives.
    setTimeout(() => {
      swallowClick.current = false;
    }, 50);
  }, [clearHoldTimer]);

  const onClickCapture = useCallback((event: React.MouseEvent): void => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }, []);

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
      const settleHere = settleCurrent;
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
    [finishWipe, goTo, index, isSettled, last, outgoing, settleCurrent, slideId],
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
  /** Each layer carries the theme of its own field, so the leaving screen keeps its tokens through the flood (F3, m7). */
  const outgoingTheme = outgoing === null ? "paper" : themeClass(outgoing.field);
  const flood = outgoing === null ? null : { dir: outgoing.dir, from: outgoing.field, id: outgoing.id };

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
    <Stage field={slideField} flood={flood} paused={paused} reducedMotion={motion.reduced} outside={outside}>
      <section
        aria-roledescription="carousel"
        aria-label="Your Solana year, wrapped"
        data-testid="swipe-area"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
        className="relative flex min-h-0 flex-1 touch-pan-y flex-col overflow-hidden"
      >
        <div
          data-testid="chrome-top"
          data-field={chromeField}
          className="z-20 flex shrink-0 items-center gap-1 pl-4 pr-1 pt-2"
          style={{ color: "var(--ink)" }}
        >
          <SegmentBar segments={slides} index={index} reduced={motion.reduced} onGo={goTo} />
          <CloseLink />
        </div>

        {paused ? <PausedTag /> : null}

        <div aria-hidden="true" data-testid="tap-prev" onClick={back} className="absolute inset-y-0 left-0 z-0 w-[35%]" />
        <div aria-hidden="true" data-testid="tap-next" onClick={() => forward(false)} className="absolute inset-y-0 right-0 z-0 w-[65%]" />

        <div className="relative z-10 min-h-0 flex-1 overflow-hidden">
          <div
            id="slide-content"
            data-testid="slide-body"
            data-field={slideField}
            data-settled={isSettled ? "true" : "false"}
            data-run={outgoing === null ? "true" : "false"}
            key={slide.id}
            ref={bodyRef}
            onClick={onBodyTap}
            onScroll={updateMore}
            style={SCREEN_STYLE}
            className="field inset-0 flex min-h-0 flex-col gap-6 overflow-y-auto px-6 pt-4 pb-8"
          >
            <SettleProvider settled={isSettled} active={outgoing === null} signal={signal} paused={paused} onSettle={settleCurrent}>
              {slide.children}
            </SettleProvider>
          </div>
          {outgoing === null ? null : (
            <div
              data-testid="slide-body-out"
              data-field={outgoing.field}
              data-settled="true"
              key={`out-${outgoing.slide.id}`}
              ref={outRef}
              aria-hidden="true"
              inert
              style={SCREEN_STYLE}
              className={cn(
                "field pointer-events-none inset-0 flex min-h-0 flex-col gap-6 overflow-hidden px-6 pt-4 pb-8",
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
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-[color:var(--field)] py-1 text-center text-label font-semibold tracking-[0.08em] text-[color:var(--ink)] uppercase opacity-0 transition-opacity duration-150 data-[visible=true]:opacity-100"
          >
            More
          </span>
        </div>

        <div data-testid="shell-footer" data-field={chromeField} className="relative z-20 shrink-0" style={{ color: "var(--ink)" }}>
          {isLast ? (
            <div className="px-4">
              <SettleProvider settled={isSettled} active={outgoing === null} signal={signal}>
                <EndRow onWatchAgain={replay} watchAgainRef={watchAgainRef} />
              </SettleProvider>
            </div>
          ) : null}
          {showSharePill ? <SharePill onShare={() => goTo(cardIndex)} /> : null}
          <FooterBand field={chromeField} onMethod={() => setDrawerOpen(true)} />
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

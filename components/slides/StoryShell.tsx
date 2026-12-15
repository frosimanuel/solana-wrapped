"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EndRow } from "@/components/slides/EndRow";
import { ProvenanceDrawer, type ProvenanceDrawerProps } from "@/components/slides/ProvenanceDrawer";
import { useGetJobId } from "@/components/slides/share-context";
import { CloseLink, FooterBand, PausedTag, SegmentBar, SharePill } from "@/components/stage/Chrome";
import { fieldFor } from "@/components/stage/field";
import { useDrawerExtra } from "@/components/stage/DrawerSlot";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { Stage } from "@/components/stage/Stage";
import { useMotionPreference } from "@/components/stage/use-motion-preference";
import { TransitionLayer } from "@/components/stage/TransitionLayer";
import { overlapPlan } from "@/components/stage/crossfade";
import { wipeSupported, type WipeDirection } from "@/components/stage/wipe";
import { useArtPreload } from "@/components/art";
import { SLIDE_KEYS, type SlideKey } from "@/lib/content/types";
import { measureIns, measureOuts } from "@/lib/motion/transitions/handoff";
import { resolveTransition } from "@/lib/motion/transitions/plan";
import { runTransition } from "@/lib/motion/transitions/run";
import type { HandoffOut, TransitionHandle, TransitionPlan } from "@/lib/motion/transitions/types";
import { FIELDS, type FieldName } from "@/lib/design/fields";
import { SHARED } from "@/lib/motion/beats";
import { cn } from "@/lib/utils";
import type { ProvenanceView } from "@/lib/slides/view-model";

export type Mood = "neutral" | "gain" | "loss" | "grave";

export interface StorySlide {
  readonly id: string;
  readonly title: string;
  readonly mood: Mood;
  /** The slide's field. Wins over the id lookup, so a deck of any shape (V1's `model.fields`) carries its own palette. */
  readonly field?: FieldName;
  /** @deprecated The field now follows the slide id (`SLIDE_FIELD`). Accepted and ignored; removed in Wave C. */
  readonly inverted?: boolean;
  readonly provenance: ProvenanceView;
  /** The slide's source line; it leads the Method drawer instead of sitting in the body. */
  readonly source?: string;
  /** False when the screen has nothing to share (an empty year's card has no Share button): no pill points at it. */
  readonly shareable?: boolean;
  readonly children: React.ReactNode;
}

export interface StoryShellProps {
  readonly slides: readonly StorySlide[];
  readonly initialIndex?: number;
  readonly onIndexChange?: (index: number) => void;
  /** Why the archetype was picked, from the view model; shown in the Method drawer. */
  readonly archetypeWhy?: string;
  /** The three named profit figures, from the view model; shown in the Method drawer. */
  readonly profitLabels?: ProvenanceDrawerProps["profitLabels"];
  /** The report was cut at the transaction cap: the Share button names the stretch, not the year. */
  readonly isCut?: boolean;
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
  /** Hand-off sources measured before the swap, while the live node still had its real style. */
  readonly outs: readonly HandoffOut[];
  /** Counts transitions so each flood restarts its CSS animation. */
  readonly id: number;
  /** The leaving screen keeps the footer space it had, so its text does not drop while it fades. */
  readonly reserveFoot: boolean;
}

/**
 * Screens that wait for an answer. While unanswered, a forward tap reveals the answer (no verdict) instead of moving on;
 * the next tap moves. Every other screen moves on at the first tap (wave 2 one-tap, superseding D-040).
 */
const WAITS_FOR_ANSWER: ReadonlySet<string> = new Set(["quiz"]);

/** A move asked for while a transition runs: it waits for that one to finish instead of cutting it short. */
interface QueuedMove {
  readonly next: number;
  readonly dir: WipeDirection | undefined;
}

/** The screen container paints nothing itself: the Backdrop owns the field color and the grain. */
const SCREEN_STYLE = {
  position: "absolute",
  background: "transparent",
  containerType: "inline-size",
  "--grain-opacity": 0,
} as React.CSSProperties;

/**
 * A body that scrolls is boxed between the chrome bands: it starts below the top chrome and stops above the footer, so
 * scrolled content is clipped at their edges and never slides under the segment bar, the close link or the share pill.
 * The 1rem top pad plus the box's offset puts the first line exactly where the free body's padding puts it.
 */
const RESERVED_STYLE = { ...SCREEN_STYLE, top: "var(--chrome-top,0px)", bottom: "var(--chrome-bottom,0px)" } as React.CSSProperties;
/** PL2: the reserved body pads its bottom by the More cue height (3rem), so the cue never covers the last line. */
const RESERVED_PAD = "pt-4 pb-12";
/** A body that fits spans the whole stage, behind the chrome (art reaches the edges), and pads past the chrome instead. */
const FREE_PAD = "pt-[calc(var(--chrome-top,0px)+1rem)] pb-[calc(var(--chrome-bottom,0px)+3rem)]";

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

/** What the More measure reads as the slide's content (art is aria-hidden and may reach under the footer). */
const READABLE = "h1, h2, h3, p, li, dd, dt, td, button, a";

const navWord =
  "inline-flex min-h-11 min-w-11 items-center justify-center text-label font-semibold tracking-[0.08em] uppercase underline-offset-4 hover:underline disabled:text-text-2 disabled:no-underline disabled:opacity-40";

export function StoryShell({ slides, initialIndex = 0, onIndexChange, archetypeWhy, profitLabels, isCut = false }: StoryShellProps): React.JSX.Element {
  const [index, setIndex] = useState(Math.min(Math.max(initialIndex, 0), slides.length - 1));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [outgoing, setOutgoing] = useState<Outgoing | null>(null);
  const [settledIds, setSettledIds] = useState<ReadonlySet<string>>(() => new Set());
  const [signal, setSignal] = useState(0);
  const [moreVisible, setMoreVisible] = useState(false);
  /**
   * The body scrolls: its box then stops above the footer controls and starts below the top chrome (segment bar and close),
   * instead of running under them (no overlap at any height). At scroll 0 the text sits exactly where the padding put it;
   * scrolled, it is clipped at the chrome's edge rather than sliding under the bar (fallback-video capture, card slide).
   */
  const [reserveFoot, setReserveFoot] = useState(false);
  /** Heights of the chrome above and below the screen. The slide body spans the whole stage and pads past them. */
  const [chromeBox, setChromeBox] = useState({ top: 0, bottom: 0 });
  const topRef = useRef<HTMLDivElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState(false);
  const [hidden, setHidden] = useState(false);
  const getJobId = useGetJobId();
  const motion = useMotionPreference();
  const extra = useDrawerExtra();
  const watchAgainRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const outRef = useRef<HTMLDivElement>(null);
  const queuedRef = useRef<QueuedMove | null>(null);
  const runRef = useRef<TransitionHandle | null>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState<TransitionPlan | null>(null);
  /** T0: the incoming screen's `active`. True at rest; false from the swap until the plan's T0. */
  const [arrived, setArrived] = useState(true);
  const movedRef = useRef(false);
  const transitionCount = useRef(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdStart = useRef<{ x: number; y: number } | null>(null);
  const swallowClick = useRef(false);
  const last = slides.length - 1;
  const canWipe = !motion.reduced && wipeSupported();
  const nextSlide = slides[index + 1];
  const nextField: FieldName | undefined = nextSlide === undefined ? undefined : (nextSlide.field ?? fieldFor(nextSlide.id, index + 1));
  const fieldOf = useCallback((s: StorySlide, i: number): FieldName => s.field ?? fieldFor(s.id, i), []);

  /** A tap or a new transition: jump the running one to its end (T0, then done). Idempotent. */
  const finishWipe = useCallback((): void => {
    const running = runRef.current;
    runRef.current = null;
    running?.finish();
    setOutgoing(null);
    setArrived(true);
  }, []);

  const markSettled = useCallback((id: string): void => {
    setSettledIds((current) => new Set(current).add(id));
  }, []);

  const goTo = useCallback(
    (next: number, forceDir?: WipeDirection) => {
      const clamped = Math.min(Math.max(next, 0), last);
      if (clamped === index) {
        queuedRef.current = null;
        return;
      }
      // A move during a running transition waits for it (the newest one wins), so a quick second tap never snaps the fade
      // half way and the leaving slide never pops back to full before it goes.
      if (runRef.current !== null) {
        queuedRef.current = { next: clamped, dir: forceDir };
        return;
      }
      const leaving = slides[index];
      finishWipe();
      if (leaving !== undefined) markSettled(leaving.id);
      movedRef.current = true;
      transitionCount.current += 1;
      if (canWipe && leaving !== undefined) {
        const stage = bodyRef.current?.closest<HTMLElement>('[data-testid="stage"]') ?? null;
        setArrived(false);
        setOutgoing({
          slide: leaving,
          dir: forceDir ?? (clamped > index ? "fwd" : "back"),
          field: fieldOf(leaving, index),
          outs: stage === null ? [] : measureOuts(bodyRef.current, stage),
          id: transitionCount.current,
          reserveFoot,
        });
      } else {
        setOutgoing(null);
      }
      setIndex(clamped);
      onIndexChange?.(clamped);
    },
    [canWipe, fieldOf, finishWipe, index, last, markSettled, onIndexChange, reserveFoot, slides],
  );

  const slide = slides[index];
  const slideId = slide === undefined ? "" : slide.id;
  const slideField = slide === undefined ? fieldFor(slideId, index) : fieldOf(slide, index);
  /** Chrome stays in the leaving field until the flood has covered it, then switches once. It never animates. */
  const chromeField = outgoing === null ? slideField : outgoing.field;
  const paused = held || hidden;
  const cardIndex = slides.findIndex((s) => s.id === "card" && s.shareable !== false);
  const showSharePill = getJobId !== null && cardIndex >= 0 && index !== cardIndex;
  const isSettled = motion.reduced || settledIds.has(slideId);

  useLayoutEffect(() => {
    if (outgoing === null) return;
    const out = outRef.current;
    const incoming = bodyRef.current;
    const layer = layerRef.current;
    if (out === null || incoming === null || layer === null) return;
    const stage = incoming.closest<HTMLElement>('[data-testid="stage"]');
    const stageBox = stage === null ? incoming.getBoundingClientRect() : stage.getBoundingClientRect();
    // R2-17: the flood left a blank near-black frame between slides; it is swapped for the overlapping crossfade.
    const resolved = overlapPlan(resolveTransition({
      from: outgoing.slide.id as SlideKey,
      to: slideId as SlideKey,
      dir: outgoing.dir,
      outs: outgoing.outs,
      ins: stage === null ? [] : measureIns(incoming, stage),
      reduced: motion.reduced,
      canAnimate: wipeSupported(),
      viewport: { x: 0, y: 0, w: stageBox.width, h: stageBox.height },
    }));
    setPlan(resolved);
    let done = false;
    const handle = runTransition({
      plan: resolved,
      layer,
      outgoing: out,
      incoming,
      onT0: () => setArrived(true),
      onDone: () => {
        done = true;
        runRef.current = null;
        setOutgoing(null);
        setArrived(true);
        focusHeading(bodyRef.current);
      },
    });
    // An instant plan (a cut) can finish inside runTransition: keep no handle for a run that is already over.
    if (!done) runRef.current = handle;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outgoing]);

  /** One handle: a hold or a hidden tab pauses the exit, the clocks and the candles together, so T0 cannot fire early. */
  useEffect(() => {
    const running = runRef.current;
    if (running === null) return;
    if (paused) running.pause();
    else running.resume();
  }, [paused, outgoing]);

  useEffect(() => () => runRef.current?.cancel(), []);

  /** The queued move runs once the transition in front of it is done. */
  useEffect(() => {
    if (outgoing !== null) return;
    const queued = queuedRef.current;
    if (queued === null) return;
    queuedRef.current = null;
    goTo(queued.next, queued.dir);
  }, [outgoing, goTo]);

  /** D-059: the art and the aura sit behind the chrome, edge to edge, so the body pads past the chrome it no longer sits below. */
  useLayoutEffect(() => {
    const top = topRef.current;
    const foot = footRef.current;
    if (top === null || foot === null) return;
    function measure(): void {
      setChromeBox((prev) => {
        const next = { top: Math.round(top?.offsetHeight ?? 0), bottom: Math.round(foot?.offsetHeight ?? 0) };
        return prev.top === next.top && prev.bottom === next.bottom ? prev : next;
      });
    }
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(top);
    observer.observe(foot);
    return () => observer.disconnect();
  }, []);

  useArtPreload(
    SLIDE_KEYS.includes(slideId as SlideKey) ? (slideId as SlideKey) : "intro",
    slides.slice(index + 1).map((s) => s.id).filter((id): id is SlideKey => SLIDE_KEYS.includes(id as SlideKey)).slice(0, 1),
    SLIDE_KEYS.includes(slideId as SlideKey),
  );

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
    const layer = body.parentElement;
    const layerHeight = layer === null ? body.clientHeight : layer.clientHeight;
    const foot = footRef.current?.offsetHeight ?? 0;
    // Where the readable content really ends, in body coordinates. The slide's own box can end above its text (a child that
    // does not shrink), so scrollHeight alone misses it; art is aria-hidden and may reach under the footer.
    // Measured from the layer's top, not the body's: a reserving body starts below the top chrome, and a measure taken from
    // its own top would read the content that much shorter and flip the reservation off again.
    const bodyTop = (layer ?? body).getBoundingClientRect().top;
    // A `data-keep-clear` box (space a slide reserves for a reveal, a torn paper edge) counts even when it is aria-hidden or
    // holds no text of its own: it must never sit under the footer either.
    let contentBottom = 0;
    body.querySelectorAll<HTMLElement>(`${READABLE}, [data-keep-clear]`).forEach((el) => {
      const keepsClear = el.closest("[data-keep-clear]") !== null;
      if (!keepsClear && el.closest('[aria-hidden="true"]') !== null) return;
      contentBottom = Math.max(contentBottom, el.getBoundingClientRect().bottom - bodyTop + body.scrollTop);
    });
    const runsUnderFoot = layerHeight > 0 && contentBottom > layerHeight - foot - 8;
    const overflows = body.scrollHeight - body.clientHeight > 4 || runsUnderFoot;
    const atEnd = body.scrollTop + body.clientHeight >= body.scrollHeight - 4;
    setMoreVisible(overflows && !atEnd);
    setReserveFoot(runsUnderFoot);
  }, []);

  // Measured again when a transition ends: during the flood the incoming screen has not reached its final layout.
  const isTransitioning = outgoing !== null;
  // Measured again once the footer space is reserved (review 5, 375x667): text 8 to 52 px under the footer did not scroll
  // until the body stopped above the footer, and the measure taken before that said "at the end", so MORE never showed.
  // A ResizeObserver catches content that grows in place (the quiz's answer line, a reveal) with no index change.
  // A layout effect, so the footer space is decided before the first paint and long slides do not jump a frame later.
  useLayoutEffect(() => {
    updateMore();
    window.addEventListener("resize", updateMore);
    const body = bodyRef.current;
    const observer = typeof ResizeObserver === "undefined" || body === null ? null : new ResizeObserver(() => updateMore());
    if (observer !== null && body !== null) {
      observer.observe(body);
      for (const child of Array.from(body.children)) observer.observe(child);
    }
    return () => {
      window.removeEventListener("resize", updateMore);
      observer?.disconnect();
    };
  }, [updateMore, index, chromeBox.bottom, isTransitioning, reserveFoot]);

  /**
   * A tap, Space, Enter or ArrowRight moves on in one gesture: `goTo` marks the screen it leaves settled, so coming back
   * shows it final. Supersedes D-040 (motion.md 5.1, "the first tap settles"). An unanswered quiz keeps its gate, and
   * the last screen has nowhere to go, so there the tap settles.
   */
  const forward = useCallback(
    (fromKey: boolean): void => {
      if (outgoing !== null) {
        // Mid-transition: the tap means "the next one", queued behind the fade that is still running.
        if (index < last) goTo(index + 1);
        return;
      }
      const waitsForAnswer = WAITS_FOR_ANSWER.has(slideId) && !isSettled;
      if (waitsForAnswer) {
        settleCurrent();
        return;
      }
      if (index === last) {
        if (!isSettled) settleCurrent();
        if (fromKey) watchAgainRef.current?.focus();
        return;
      }
      goTo(index + 1);
    },
    [goTo, index, isSettled, last, outgoing, settleCurrent, slideId],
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
      // A spent control (an answered quiz option) marks itself data-advance-tap: its tap turns the slide (R4a).
      const isSpentControl = target.closest("[data-advance-tap]") !== null;
      if (!isSpentControl && target.closest("a, button, input, summary, [data-no-advance]")) return;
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
  /** The More cue sits on the body's last strip only when the body stops above the footer; that strip then fades out. */
  const fadesFoot = moreVisible && reserveFoot;
  const position = `Slide ${index + 1} of ${slides.length}: ${slide.title}`;
  const isLast = index === last && slides.length > 1;
  const motionState = motion.osReduce ? "device" : motion.userOff ? "off" : "on";
  /** Each layer carries the theme of its own field, so the leaving screen keeps its tokens through the flood (F3, m7). */
  const outgoingTheme = outgoing === null ? "paper" : themeClass(outgoing.field);
  const screens: readonly { readonly slide: StorySlide; readonly role: "in" | "out" }[] =
    outgoing === null || outgoing.slide.id === slide.id
      ? [{ slide, role: "in" }]
      : [
          { slide, role: "in" },
          { slide: outgoing.slide, role: "out" },
        ];
  // Only a flood plan paints the Backdrop flood; the crossfade (R2-17) leaves the field change to the Aura's own crossfade.
  const isFlood = outgoing !== null && plan !== null && plan.kind === "flood";
  const flood = outgoing === null || !isFlood ? null : { dir: outgoing.dir, from: outgoing.field, id: outgoing.id };

  const outside = (
    <>
      <button type="button" aria-label="Previous slide" disabled={index === 0} onClick={back} className={navWord}>
        Previous
      </button>
      {/* The last slide's Replay lives in the EndRow; a second one out here read as a duplicate at 1280. The row is centered,
          so an invisible "Next" holds its place there, or Previous would slide 30 px sideways (jitter lane). */}
      {isLast ? (
        <span aria-hidden="true" className={cn(navWord, "invisible")}>
          Next
        </span>
      ) : (
        <button type="button" aria-label="Next slide" onClick={() => forward(false)} className={navWord}>
          Next
        </button>
      )}
    </>
  );

  return (
    <Stage field={slideField} nextField={nextField} flood={flood} paused={paused} transitioning={outgoing !== null} reducedMotion={motion.reduced} outside={outside}>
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
        style={{ "--chrome-top": `${chromeBox.top}px`, "--chrome-bottom": `${chromeBox.bottom}px` } as React.CSSProperties}
      >
        <div
          data-testid="chrome-top"
          ref={topRef}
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

        <div data-testid="screen-layer" className="absolute inset-0 z-10 overflow-hidden">
          {/* The leaving screen is the same node as the screen that was live, keyed by its slide id in one list: React moves it
              instead of mounting a copy, so its scroll, its art and its video stay exactly where the reader left them. */}
          {screens.map(({ slide: screen, role }) =>
            role === "in" ? (
              <div
                id="slide-content"
                data-testid="slide-body"
                data-slide-key={screen.id}
                data-field={slideField}
                data-settled={isSettled ? "true" : "false"}
                data-run={arrived ? "true" : "false"}
                key={screen.id}
                ref={bodyRef}
                onClick={onBodyTap}
                onScroll={updateMore}
                data-reserve-foot={reserveFoot ? "true" : "false"}
                data-fade-foot={fadesFoot ? "true" : "false"}
                style={reserveFoot ? RESERVED_STYLE : SCREEN_STYLE}
                className={cn(
                  "field inset-0 flex min-h-0 flex-col gap-6 overflow-y-auto px-6",
                  reserveFoot ? RESERVED_PAD : FREE_PAD,
                )}
              >
                <SettleProvider settled={isSettled} active={arrived} signal={signal} paused={paused} onSettle={settleCurrent}>
                  {screen.children}
                </SettleProvider>
              </div>
            ) : (
              <div
                data-testid="slide-body-out"
                data-field={outgoing === null ? slideField : outgoing.field}
                data-settled="true"
                key={screen.id}
                ref={outRef}
                aria-hidden="true"
                inert
                style={outgoing?.reserveFoot === true ? RESERVED_STYLE : SCREEN_STYLE}
                className={cn(
                  "field pointer-events-none inset-0 flex min-h-0 flex-col gap-6 overflow-hidden px-6",
                  outgoing?.reserveFoot === true ? RESERVED_PAD : FREE_PAD,
                  outgoingTheme,
                )}
              >
                <SettleProvider settled active={false} signal={signal}>
                  {screen.children}
                </SettleProvider>
              </div>
            ),
          )}
          {outgoing === null ? null : <TransitionLayer key={outgoing.id} ref={layerRef} kind={plan === null ? "flood" : plan.kind} id={outgoing.id} />}
          <span
            aria-hidden="true"
            data-testid="more-cue"
            data-visible={moreVisible ? "true" : "false"}
            style={{ background: "radial-gradient(ellipse 50% 50% at 50% 50%, color-mix(in srgb, var(--field) 85%, transparent) 30%, transparent 100%)" }}
            className="pointer-events-none absolute bottom-[var(--chrome-bottom,0px)] left-1/2 z-10 flex h-8 w-44 -translate-x-1/2 items-center justify-center text-label font-semibold tracking-[0.08em] text-[color:var(--ink)] uppercase opacity-0 transition-opacity duration-150 data-[visible=true]:opacity-100"
          >
            More
          </span>
        </div>

        <div data-testid="shell-footer" ref={footRef} data-field={chromeField} className="relative z-20 mt-auto shrink-0" style={{ color: "var(--ink)" }}>
          {isLast ? (
            <div className="px-4">
              <SettleProvider settled={isSettled} active={arrived} signal={signal}>
                <EndRow onWatchAgain={replay} watchAgainRef={watchAgainRef} />
              </SettleProvider>
            </div>
          ) : null}
          {showSharePill ? <SharePill onShare={() => goTo(cardIndex)} isCut={isCut} /> : null}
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
        archetypeWhy={archetypeWhy}
        profitLabels={profitLabels}
      />
    </Stage>
  );
}

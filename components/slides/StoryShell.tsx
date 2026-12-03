"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AttributionLink as Attribution } from "@/components/slides/AttributionLink";
import { ProvenanceDrawer } from "@/components/slides/ProvenanceDrawer";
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

export function StoryShell({
  slides,
  initialIndex = 0,
  onIndexChange,
}: StoryShellProps): React.JSX.Element {
  const [index, setIndex] = useState(
    Math.min(Math.max(initialIndex, 0), slides.length - 1),
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const watchAgainRef = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const last = slides.length - 1;

  const goTo = useCallback(
    (next: number) => {
      const clamped = Math.min(Math.max(next, 0), last);
      setIndex(clamped);
      onIndexChange?.(clamped);
    },
    [last, onIndexChange],
  );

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
      goTo(inBackZone ? index - 1 : index + 1);
    },
    [goTo, index],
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
        if (index === last) {
          // End of the deck: answer the key by moving focus to the way forward instead of doing nothing.
          watchAgainRef.current?.focus();
          return;
        }
        goTo(index + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(index - 1);
      } else if (event.key === "Home") {
        goTo(0);
      } else if (event.key === "End") {
        goTo(last);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, goTo, index, last]);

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
      elapsed >= SWIPE_MIN_FAST_MS &&
      Math.abs(dx) >= SWIPE_MIN_FAST_PX &&
      Math.abs(dx) / elapsed >= SWIPE_SPEED_PX_PER_MS;
    if (!isHorizontal || !(isFarEnough || isFastEnough)) return;
    goTo(dx < 0 ? index + 1 : index - 1);
  }

  const slide = slides[index];
  if (slide === undefined) return <></>;
  const position = `Slide ${index + 1} of ${slides.length}: ${slide.title}`;

  const isLast = index === last && slides.length > 1;

  const navWord =
    "text-label font-semibold tracking-[0.08em] uppercase underline-offset-4 hover:underline disabled:text-text-2 disabled:no-underline disabled:opacity-40";

  return (
    <div
      data-testid="shell-root"
      className={cn("flex min-h-dvh bg-bg text-foreground md:pl-[max(48px,10vw)]", slide.inverted ? "dark" : "")}
    >
      <section
        aria-roledescription="carousel"
        aria-label="Your Solana year, wrapped"
        data-testid="swipe-area"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className={cn(
          "relative flex h-dvh w-full touch-pan-y flex-col overflow-hidden bg-background text-foreground md:max-w-[520px]")}
      >
        <div className="z-20 flex items-center justify-between gap-6 px-6 pt-4">
          <ol className="flex flex-1 gap-1" aria-label="Progress">
            {slides.map((s, i) => (
              <li key={s.id} className="flex-1">
                <button
                  type="button"
                  aria-label={`Slide ${i + 1} of ${slides.length}: ${s.title}`}
                  aria-current={i === index ? "step" : undefined}
                  onClick={() => goTo(i)}
                  className="group flex h-11 w-full items-center"
                >
                  <span
                    className={cn(
                      "h-0.5 w-full",
                      i <= index ? "bg-foreground" : "bg-line",
                    )}
                  />
                </button>
              </li>
            ))}
          </ol>
          <div className="hidden gap-4 md:flex">
            <button
              type="button"
              aria-label="Previous slide"
              disabled={index === 0}
              onClick={() => goTo(index - 1)}
              className={navWord}
            >
              Previous
            </button>
            {isLast ? (
              <button type="button" aria-label="Watch again" onClick={() => goTo(0)} className={navWord}>
                Watch again
              </button>
            ) : (
              <button type="button" aria-label="Next slide" onClick={() => goTo(index + 1)} className={navWord}>
                Next
              </button>
            )}
          </div>
        </div>

        <div
          aria-hidden="true"
          data-testid="tap-prev"
          onClick={() => goTo(index - 1)}
          className="absolute inset-y-0 left-0 z-0 w-[35%]"
        />
        <div
          aria-hidden="true"
          data-testid="tap-next"
          onClick={() => goTo(index + 1)}
          className="absolute inset-y-0 right-0 z-0 w-[65%]"
        />

        <div
          id="slide-content"
          data-testid="slide-body"
          key={slide.id}
          onClick={onBodyTap}
          className="z-10 flex flex-1 flex-col gap-6 overflow-y-auto px-6 pt-4 pb-8"
        >
          {slide.children}
        </div>

        <div className="relative z-20 shrink-0 px-6">
          {isLast ? (
            <div data-testid="end-actions" className="flex items-center justify-between gap-6 border-t border-line">
              <button
                ref={watchAgainRef}
                type="button"
                onClick={() => goTo(0)}
                className={cn(navWord, "inline-flex h-11 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus")}
              >
                Watch again
              </button>
              <Link
                href="/?focus=address"
                className={cn(navWord, "inline-flex h-11 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus")}
              >
                Try another wallet
              </Link>
            </div>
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
        provenance={slide.provenance}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />
    </div>
  );
}

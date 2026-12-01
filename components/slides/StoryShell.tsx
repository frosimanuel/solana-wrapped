"use client";

import { ChevronLeft, ChevronRight, Info } from "lucide-react";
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

const GLOW: Readonly<Record<Mood, string>> = {
  neutral: "from-text/10",
  gain: "from-gain/20",
  loss: "from-loss/20",
  grave: "from-grave/20",
};

const INTERACTIVE_TAGS = new Set(["BUTTON", "A", "INPUT", "TEXTAREA", "SELECT"]);

function isInteractive(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && INTERACTIVE_TAGS.has(target.tagName);
}

export function StoryShell({ slides, initialIndex = 0, onIndexChange }: StoryShellProps): React.JSX.Element {
  const [index, setIndex] = useState(Math.min(Math.max(initialIndex, 0), slides.length - 1));
  const [drawerOpen, setDrawerOpen] = useState(false);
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
    const isFastEnough = elapsed >= SWIPE_MIN_FAST_MS && Math.abs(dx) >= SWIPE_MIN_FAST_PX && Math.abs(dx) / elapsed >= SWIPE_SPEED_PX_PER_MS;
    if (!isHorizontal || !(isFarEnough || isFastEnough)) return;
    goTo(dx < 0 ? index + 1 : index - 1);
  }

  const slide = slides[index];
  if (slide === undefined) return <></>;
  const position = `Slide ${index + 1} of ${slides.length}: ${slide.title}`;

  return (
    <div className="flex min-h-dvh items-center justify-center gap-4 bg-bg md:p-6">
      <button
        type="button"
        aria-label="Previous slide"
        disabled={index === 0}
        onClick={() => goTo(index - 1)}
        className="hidden size-11 items-center justify-center rounded-full text-text-2 hover:text-text disabled:opacity-30 md:inline-flex"
      >
        <ChevronLeft aria-hidden="true" />
      </button>

      <section
        aria-roledescription="carousel"
        aria-label="Your Solana year, wrapped"
        data-testid="swipe-area"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className={cn(
          "relative flex h-dvh w-full touch-pan-y flex-col overflow-hidden bg-gradient-to-br to-transparent to-60% bg-bg md:h-[min(100dvh-48px,860px)] md:w-auto md:aspect-[9/16] md:rounded-card md:border md:border-line md:shadow-[0_24px_80px_-12px_rgb(0_0_0/0.6)]",
          GLOW[slide.mood],
        )}
      >
        <ol className="z-20 flex gap-1 px-5 pt-4" aria-label="Progress">
          {slides.map((s, i) => (
            <li key={s.id} className="flex-1">
              <button
                type="button"
                aria-label={`Slide ${i + 1} of ${slides.length}: ${s.title}`}
                aria-current={i === index ? "step" : undefined}
                onClick={() => goTo(i)}
                className="group flex h-11 w-full items-center"
              >
                <span className={cn("h-1 w-full rounded-full", i <= index ? "bg-text" : "bg-line")} />
              </button>
            </li>
          ))}
        </ol>

        <div aria-hidden="true" data-testid="tap-prev" onClick={() => goTo(index - 1)} className="absolute inset-y-0 left-0 z-0 w-[35%]" />
        <div aria-hidden="true" data-testid="tap-next" onClick={() => goTo(index + 1)} className="absolute inset-y-0 right-0 z-0 w-[65%]" />

        <div
          id="slide-content"
          data-testid="slide-body"
          key={slide.id}
          className="pointer-events-none z-10 flex flex-1 flex-col gap-4 overflow-y-auto px-5 pt-6 pb-14 [&_a]:pointer-events-auto [&_button]:pointer-events-auto"
        >
          {slide.children}
        </div>

        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between px-5 pb-2">
          <div className="flex items-center gap-2">
            {/* Room for the official CoinGecko logo, about 16 px high. Filled when the file lands; no placeholder drawn. */}
            <span data-slot="attribution-logo" className="h-4" />
            <Attribution />
          </div>
          <button
            type="button"
            aria-label="How we computed this"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex size-11 items-center justify-center rounded-full text-text-2 hover:text-text"
          >
            <Info aria-hidden="true" className="size-5" />
          </button>
        </div>

        <p data-testid="live-region" aria-live="polite" className="sr-only">
          {position}
        </p>
      </section>

      <button
        type="button"
        aria-label="Next slide"
        disabled={index === last}
        onClick={() => goTo(index + 1)}
        className="hidden size-11 items-center justify-center rounded-full text-text-2 hover:text-text disabled:opacity-30 md:inline-flex"
      >
        <ChevronRight aria-hidden="true" />
      </button>

      <ProvenanceDrawer title={slide.title} provenance={slide.provenance} open={drawerOpen} onOpenChange={setDrawerOpen} />
    </div>
  );
}

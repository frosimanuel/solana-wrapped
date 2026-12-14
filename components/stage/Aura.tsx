"use client";

import { useEffect, useRef, useState } from "react";
import { type FieldName } from "@/lib/design/fields";
import { useMotionPreference } from "./use-motion-preference";

/** Crossfade length when the field (hue set) changes. Mirrors `--sw-aura-fade` in stage.css. */
export const AURA_FADE_MS = 700;
/** The follow translate, in percent of the box, toward the pointer at the screen edge. */
export const AURA_FOLLOW_PCT = 2.5;

/** The six unified sets own a plate pair; the two deprecated aliases borrow their target's. */
const PLATE_SET: Readonly<Record<FieldName, string>> = {
  night: "night",
  ultraviolet: "ultraviolet",
  sun: "sun",
  coral: "coral",
  pink: "pink",
  sky: "sky",
  mint: "sky",
  lime: "sun",
};

export function plateSrc(field: FieldName, orientation: "portrait" | "landscape"): string {
  return `/aura/${PLATE_SET[field]}-${orientation}.webp`;
}

export const GRAIN_SRC = "/aura/grain.webp";

const requested = new Set<string>();

/** Starts fetching a set's plates so the crossfade never waits on the network. Safe to call repeatedly. */
export function preloadAura(field: FieldName): void {
  if (typeof Image === "undefined") return;
  for (const orientation of ["portrait", "landscape"] as const) {
    const src = plateSrc(field, orientation);
    if (requested.has(src)) continue;
    requested.add(src);
    const img = new Image();
    img.src = src;
    img.decode?.().catch(() => undefined);
  }
}

interface Layer {
  readonly id: number;
  readonly field: FieldName;
  readonly leaving: boolean;
}

export interface AuraProps {
  readonly field: FieldName;
  /** The set most likely to show next; its plates are fetched ahead. */
  readonly nextField?: FieldName;
}

export function Plates({ field }: { readonly field: FieldName }): React.JSX.Element {
  return (
    <>
      {["a", "b"].map((slot) => (
        <picture key={slot} className={`sw-aura-plate sw-aura-plate-${slot}`}>
          <source media="(orientation: landscape)" srcSet={plateSrc(field, "landscape")} />
          <img src={plateSrc(field, "portrait")} alt="" draggable={false} decoding="async" />
        </picture>
      ))}
    </>
  );
}

/**
 * The D-059 aura: two plate layers (a breathing one and a counter-drifting one) per hue set, plus grain. Only
 * transform and opacity animate; blur and hue are baked into the plates. Follows the pointer a little. A field change
 * crossfades. Reduced motion: still plate, no grain motion, no follow.
 */
export function Aura({ field, nextField }: AuraProps): React.JSX.Element {
  const { reduced } = useMotionPreference();
  const idRef = useRef(1);
  const [layers, setLayers] = useState<readonly Layer[]>([{ id: 0, field, leaving: false }]);
  const followRef = useRef<HTMLDivElement | null>(null);

  // A new field mounts a new layer; the old one fades out and is removed once the fade is over.
  useEffect(() => {
    const current = layers.find((layer) => !layer.leaving);
    if (current !== undefined && current.field === field) return;
    const id = idRef.current;
    idRef.current += 1;
    // At most two layers fade out at once: on quick taps the oldest (nearly gone by then) is dropped, not stacked.
    setLayers((all) => [...all.slice(-2).map((layer) => ({ ...layer, leaving: true })), { id, field, leaving: false }]);
    const timer = window.setTimeout(() => {
      setLayers((all) => all.filter((layer) => !layer.leaving));
    }, AURA_FADE_MS + 50);
    return () => window.clearTimeout(timer);
    // `layers` is read for the current field only; the effect is keyed by the field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [field]);

  useEffect(() => {
    if (nextField !== undefined) preloadAura(nextField);
  }, [nextField]);

  // Pointer follow: rAF-throttled, eased back on leave. Writes one transform on one element.
  useEffect(() => {
    const el = followRef.current;
    if (reduced || el === null) return;
    let frame = 0;
    let tx = 0;
    let ty = 0;
    function flush(): void {
      frame = 0;
      if (el === null) return;
      el.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0)`;
    }
    function schedule(): void {
      if (frame === 0) frame = window.requestAnimationFrame(flush);
    }
    function onMove(event: PointerEvent): void {
      // Only a mouse steers the glow: on a phone every tap is a pointer move, and the glow lurched on each one.
      if (event.pointerType !== "mouse") return;
      const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      tx = -nx * AURA_FOLLOW_PCT;
      ty = -ny * AURA_FOLLOW_PCT;
      el?.setAttribute("data-follow", "on");
      schedule();
    }
    function onLeave(): void {
      tx = 0;
      ty = 0;
      el?.setAttribute("data-follow", "off");
      schedule();
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [reduced]);

  return (
    <div data-testid="aura" data-motion={reduced ? "still" : "live"} className="sw-aura">
      <div ref={followRef} data-testid="aura-follow" data-follow="off" className="sw-aura-follow">
        {layers.map((layer) => (
          <div
            key={layer.id}
            data-testid="aura-layer"
            data-aura-field={layer.field}
            data-state={layer.leaving ? "leaving" : layer.id === 0 ? "steady" : "entering"}
            className="sw-aura-layer"
          >
            <Plates field={layer.field} />
          </div>
        ))}
      </div>
      <div data-testid="grain" className="sw-grain" />
    </div>
  );
}

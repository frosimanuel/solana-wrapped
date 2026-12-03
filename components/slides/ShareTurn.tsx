"use client";

import "./card-motion.css";
import { useEffect, useRef, useState } from "react";
import { TurnReveal, type TurnTiming } from "@/components/slides/TurnReveal";
import { BEATS } from "@/lib/motion/beats";

export interface ShareTurnProps {
  readonly src: string;
  readonly alt: string;
  /** The staged actions under the card. They wait with the turn, so their delays count from the same T0. */
  readonly children?: React.ReactNode;
}

/** Share page (motion.md section 6): edge at 200 ms for 600, face at 800 ms for 800. The image fades in with the turn. */
const SHARE_TIMING: TurnTiming = {
  edgeStartMs: BEATS.share.edgeStartMs,
  edgeMs: BEATS.share.edgeMs,
  faceStartMs: BEATS.share.faceStartMs,
  faceMs: BEATS.share.faceMs,
  faceFadeMs: BEATS.share.faceMs,
};

/** A slow or hung image must not hold the page on the back for good. Not a beat: a safety net. */
const DECODE_GIVE_UP_MS = 4000;

type State = "wait" | "go";

/**
 * The share page's card turn, CSS only (D-042): this component holds no animation library, it only decides when the
 * CSS may start. T0 is the moment `img.decode()` resolves, so the face never turns before its picture can paint. The
 * box reserves 1200:630 from the first byte (CLS 0). A decode error, a missing `decode` or the safety net all start
 * the turn anyway; with JavaScript off, the noscript rule in the page starts it.
 */
export function ShareTurn({ src, alt, children }: ShareTurnProps): React.JSX.Element {
  const imageRef = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<State>("wait");

  useEffect(() => {
    const image = imageRef.current;
    let isLive = true;
    const go = (): void => {
      if (isLive) setState("go");
    };
    if (image === null || typeof image.decode !== "function") {
      go();
      return undefined;
    }
    const giveUp = window.setTimeout(go, DECODE_GIVE_UP_MS);
    image.decode().then(go, go);
    return () => {
      isLive = false;
      window.clearTimeout(giveUp);
    };
  }, []);

  return (
    <div data-testid="share-stage" data-state={state} className="share-stage flex flex-col gap-12">
      <TurnReveal timing={SHARE_TIMING} paused={state === "wait"} style={{ aspectRatio: "1200 / 630", width: "100%" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- dynamic og route, next/image adds nothing */}
        <img ref={imageRef} src={src} alt={alt} width={1200} height={630} className="h-full w-full" />
      </TurnReveal>
      {children}
    </div>
  );
}

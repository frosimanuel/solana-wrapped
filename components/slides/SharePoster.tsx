"use client";

import { useEffect, useRef, useState } from "react";
import { CardArrival } from "@/components/slides/CardArrival";

export interface SharePosterProps {
  /** The 1200x630 image, shown from 768 px wide (and wherever `portraitSrc` is absent). */
  readonly src: string;
  /** R2-06: the 1080x1350 poster, shown under 768 px wide, where the landscape image is a thin strip. */
  readonly portraitSrc?: string;
  readonly alt: string;
  /** The actions under the card are available as the poster loads. */
  readonly children?: React.ReactNode;
}

/** Under this width the page shows the portrait poster (Tailwind's md breakpoint, the page's own). */
export const PORTRAIT_MEDIA = "(max-width: 767px)";

/** Reserve the poster's aspect ratio from the first paint. Decode only starts the accent, so content is never gated. */
export function SharePoster({ src, portraitSrc, alt, children }: SharePosterProps): React.JSX.Element {
  const imageRef = useRef<HTMLImageElement>(null);
  const [decoded, setDecoded] = useState<{ readonly src: string; readonly portraitSrc: string | undefined } | null>(null);
  const ready = decoded !== null && decoded.src === src && decoded.portraitSrc === portraitSrc;

  useEffect(() => {
    const image = imageRef.current;
    if (image === null) return;
    let live = true;
    // The seat waits at its first frame for the decode; a failed or missing decode still lets it land, never stuck tilted.
    const land = (): void => {
      if (live) setDecoded({ src, portraitSrc });
    };
    if (typeof image.decode !== "function") {
      queueMicrotask(land);
    } else {
      void image.decode().then(land, land);
    }
    return () => {
      live = false;
    };
  }, [src, portraitSrc]);

  return (
    <div data-testid="share-stage" className="flex flex-col gap-12">
      <CardArrival
        ready={ready}
        className={portraitSrc === undefined ? "aspect-[1200/630] w-full" : "aspect-[1200/630] w-full max-md:mx-auto max-md:aspect-[4/5] max-md:max-w-[480px]"}
      >
        <picture className="block h-full w-full">
          {portraitSrc === undefined ? null : <source media={PORTRAIT_MEDIA} srcSet={portraitSrc} width={1080} height={1350} />}
          {/* Inside <picture> the rule does not fire: a dynamic og route, next/image adds nothing. */}
          <img ref={imageRef} src={src} alt={alt} width={1200} height={630} className="h-full w-full" />
        </picture>
      </CardArrival>
      {children}
    </div>
  );
}

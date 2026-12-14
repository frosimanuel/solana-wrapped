"use client";

import Link from "next/link";
import { useState } from "react";
import { ATTRIBUTION_LOGO_ALT, ATTRIBUTION_TEXT, ATTRIBUTION_URL } from "@/lib/content/attribution";
import { FIELDS, LOGO_SRC, type FieldName } from "@/lib/design/fields";
import { SHARED } from "@/lib/motion/beats";
import { CUT_COPY } from "@/lib/slides/copy";

/** The chrome never animates with the screen (wrapped-direction.md section 7): it is static and sits above it. */

const MONO = { fontFamily: "var(--font-space-mono, ui-monospace, monospace)" } as const;
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)]";

export interface SegmentBarProps {
  readonly segments: readonly { readonly id: string; readonly title: string }[];
  readonly index: number;
  readonly reduced: boolean;
  readonly onGo: (index: number) => void;
}

/** 3 px segments, ink at 40%, the fill in full ink. One per screen; each still navigates (D-042). */
export function SegmentBar({ segments, index, reduced, onGo }: SegmentBarProps): React.JSX.Element {
  const progressStyle = { "--dur": `${SHARED.progressFillMs}ms` } as React.CSSProperties;
  // Only a step forward fills the new segment. Going back lands on a segment that was already full, so it stays full
  // (it used to empty and fill again).
  const [shown, setShown] = useState({ index, forward: true });
  if (shown.index !== index) setShown({ index, forward: index > shown.index });
  const fills = !reduced && shown.forward;
  return (
    <ol className="flex flex-1 gap-1" aria-label="Progress">
      {segments.map((s, i) => {
        const isCurrent = i === index;
        return (
          <li key={s.id} className="flex-1">
            <button
              type="button"
              aria-label={`Slide ${i + 1} of ${segments.length}: ${s.title}`}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => onGo(i)}
              className={`group flex h-11 w-full items-center ${FOCUS}`}
            >
              <span
                data-slot="segment"
                className="relative block h-[3px] w-full overflow-hidden"
                style={{ background: "color-mix(in srgb, var(--ink) 40%, transparent)" }}
              >
                {i < index ? <span className="absolute inset-0 bg-[color:var(--ink)]" /> : null}
                {isCurrent ? (
                  <span
                    key={s.id}
                    data-testid="progress-fill"
                    data-m={fills ? "rule" : undefined}
                    style={progressStyle}
                    className="absolute inset-0 origin-left bg-[color:var(--ink)]"
                  />
                ) : null}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Top right, 44 px target, back to the landing page. */
export function CloseLink(): React.JSX.Element {
  return (
    <Link
      href="/"
      aria-label="Close and return to the start"
      data-testid="close-link"
      className={`inline-flex size-11 shrink-0 items-center justify-center ${FOCUS}`}
    >
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
        <path d="M2 2 14 14M14 2 2 14" />
      </svg>
    </Link>
  );
}

/** The quiet pill above the footer band. It jumps to the card slide, where the share flow lives. */
/** A cut report covers a stretch, not the year, so its Share button says so (fourth lead). */
export function SharePill({ onShare, isCut = false }: { readonly onShare: () => void; readonly isCut?: boolean }): React.JSX.Element {
  return (
    <div className="flex justify-end px-4">
      <button
        type="button"
        data-testid="share-pill"
        onClick={onShare}
        className={`inline-flex min-h-11 items-center ${FOCUS}`}
        style={MONO}
      >
        <span
          className="inline-flex h-7 items-center rounded-full border px-3 text-label font-bold uppercase"
          style={{ borderColor: "color-mix(in srgb, var(--ink) 40%, transparent)" }}
        >
          {isCut ? CUT_COPY.sharePill : "Share your year"}
        </span>
      </button>
    </div>
  );
}

export interface FooterBandProps {
  readonly field: FieldName;
  readonly onMethod: () => void;
}

/**
 * 36 px, 16 px side padding, inside the safe area, on every data screen. The attribution is a hard rule (D-015): the
 * logo variant for the field (never recolored, never on a plate) plus the shared text, linked. The band fades in from transparent (no
 * hard top edge) to 70% field color, so the bottom glow shows through while the text stays readable.
 */
export function FooterBand({ field, onMethod }: FooterBandProps): React.JSX.Element {
  const spec = FIELDS[field];
  return (
    <div
      data-testid="footer-band"
      className="sw-footer-band relative z-[2] flex shrink-0 items-center justify-between gap-3 px-4 pt-3 pb-[env(safe-area-inset-bottom)]"
      style={{
        background: "linear-gradient(to bottom, transparent, color-mix(in srgb, var(--field) 70%, transparent) 45%)",
        color: "var(--ink)",
        minHeight: "calc(48px + env(safe-area-inset-bottom))",
        ...MONO,
      }}
    >
      <a
        href={ATTRIBUTION_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ATTRIBUTION_TEXT}
        data-testid="attribution"
        className={`inline-flex h-9 min-w-0 items-center gap-2 text-label leading-none tracking-normal hover:underline hover:underline-offset-4 ${FOCUS}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- static brand SVG, never recolored */}
        <img src={LOGO_SRC[spec.logo]} alt={ATTRIBUTION_LOGO_ALT} data-logo={spec.logo} height={16} width={88} style={{ height: 16, width: "auto" }} />
        <span aria-hidden="true" className="truncate">
          {ATTRIBUTION_TEXT}
        </span>
      </a>
      <button
        type="button"
        aria-label="How we computed this"
        onClick={onMethod}
        className={`-my-1 inline-flex h-11 shrink-0 items-center text-label font-bold uppercase underline-offset-4 hover:underline ${FOCUS}`}
      >
        Method
      </button>
    </div>
  );
}

export function PausedTag(): React.JSX.Element {
  return (
    <span
      role="status"
      data-testid="paused-tag"
      className="pointer-events-none absolute bottom-16 left-4 z-30 border px-2 py-1 text-label font-bold uppercase"
      style={{ ...MONO, borderColor: "var(--ink)", color: "var(--ink)", background: "var(--field)" }}
    >
      Paused
    </span>
  );
}

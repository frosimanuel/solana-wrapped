"use client";

import { useEffect, useRef, useState } from "react";
import { SHARING_OFF_NOTICE } from "@/lib/slides/copy";
import { useGetJobId, type GetJobId } from "@/components/slides/share-context";

export const BUTTON_CLASS =
  "type-tag inline-flex min-h-12 items-center justify-center bg-[color:var(--ink)] px-6 text-[color:var(--field)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)] disabled:opacity-60";
const LINK_CLASS =
  "type-tag inline-flex min-h-12 items-center justify-center text-[color:var(--ink)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)]";

type Phase =
  | { readonly kind: "idle" }
  | { readonly kind: "working" }
  | { readonly kind: "ready"; readonly shareId: string; readonly url: string; readonly copied: boolean }
  | { readonly kind: "off" }
  | { readonly kind: "error" };

export interface ShareActionsProps {
  /** Overrides the context; tests use it. */
  readonly getJobId?: GetJobId | null;
  readonly fetchImpl?: typeof fetch;
  readonly clipboard?: { readonly writeText: (text: string) => Promise<void> } | null;
  readonly origin?: string;
  readonly initiallyOff?: boolean;
}

function readClipboard(): { readonly writeText: (text: string) => Promise<void> } | null {
  if (typeof navigator === "undefined") return null;
  const clipboard = navigator.clipboard as Navigator["clipboard"] | undefined;
  return clipboard === undefined ? null : clipboard;
}

export function ShareActions({ getJobId, fetchImpl, clipboard, origin, initiallyOff = false }: ShareActionsProps): React.JSX.Element | null {
  const contextGetJobId = useGetJobId();
  const resolveJobId = getJobId === undefined ? contextGetJobId : getJobId;
  const [phase, setPhase] = useState<Phase>(initiallyOff ? { kind: "off" } : { kind: "idle" });
  const statusRef = useRef<HTMLDivElement>(null);
  const hasAnswer = phase.kind === "ready" || phase.kind === "error";

  // The card slide scrolls on a phone, and the answer to the tap renders under the fold there.
  useEffect(() => {
    if (!hasAnswer) return;
    statusRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [hasAnswer]);

  if (phase.kind === "off") {
    return (
      <p role="note" className="type-body border-t-2 border-[color:var(--ink)] pt-2">
        {SHARING_OFF_NOTICE}
      </p>
    );
  }
  if (resolveJobId === null) return null;

  async function onShare(): Promise<void> {
    if (resolveJobId === null) return;
    setPhase({ kind: "working" });
    try {
      const jobId = await resolveJobId();
      const doFetch = fetchImpl ?? fetch;
      const response = await doFetch("/api/share", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const code = readErrorCode(body);
        setPhase(code === "CACHE_UNAVAILABLE" ? { kind: "off" } : { kind: "error" });
        return;
      }
      const shareId = readShareId(body);
      if (shareId === null) {
        setPhase({ kind: "error" });
        return;
      }
      const base = origin ?? window.location.origin;
      const url = `${base}/s/${shareId}`;
      const target = clipboard === undefined ? readClipboard() : clipboard;
      let copied = false;
      if (target !== null) {
        try {
          await target.writeText(url);
          copied = true;
        } catch {
          copied = false;
        }
      }
      setPhase({ kind: "ready", shareId, url, copied });
    } catch {
      setPhase({ kind: "error" });
    }
  }

  const isWorking = phase.kind === "working";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => void onShare()} disabled={isWorking} className={BUTTON_CLASS}>
          {isWorking ? "Making your link..." : "Share"}
        </button>
        {phase.kind === "ready" ? (
          <a href={`/s/${phase.shareId}/opengraph-image`} download="solana-wrapped.png" className={LINK_CLASS}>
            Download
          </a>
        ) : null}
      </div>
      <div ref={statusRef} role="status" aria-live="polite" className="type-body flex scroll-mb-4 flex-col gap-2">
        {phase.kind === "ready" && phase.copied ? <p>Link copied.</p> : null}
        {phase.kind === "ready" && !phase.copied ? (
          <>
            <p>Copy this link to share your card.</p>
            <input
              readOnly
              value={phase.url}
              aria-label="Share link"
              onFocus={(event) => event.currentTarget.select()}
              className="min-h-11 w-full border-b-2 border-[color:var(--ink)] bg-transparent px-0 text-[color:var(--ink)] focus-visible:outline-2 focus-visible:outline-[color:var(--ink)]"
            />
          </>
        ) : null}
        {phase.kind === "error" ? <p>We could not make a link just now. Try again in a moment.</p> : null}
      </div>
    </div>
  );
}

function readErrorCode(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const error = (body as { error?: unknown }).error;
  if (typeof error !== "object" || error === null) return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

function readShareId(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const shareId = (body as { shareId?: unknown }).shareId;
  return typeof shareId === "string" && shareId !== "" ? shareId : null;
}

"use client";

import { useEffect, useRef, useState } from "react";
import { SharingOffNotice } from "@/components/slides/states";
import { TakeItWithYou } from "@/components/slides/TakeItWithYou";
import { useGetJobId, type GetJobId } from "@/components/slides/share-context";
import { sharePagePath, sharePosterPath } from "@/lib/card/paths";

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

type Clipboard = { readonly writeText: (text: string) => Promise<void> };
type WebShare = (data: { readonly title: string; readonly url: string }) => Promise<void>;

export interface ShareActionsProps {
  /** Overrides the context; tests use it. */
  readonly getJobId?: GetJobId | null;
  readonly fetchImpl?: typeof fetch;
  readonly clipboard?: Clipboard | null;
  /** The Web Share API (`navigator.share`); null where the browser has none. Tests inject it. */
  readonly webShare?: WebShare | null;
  readonly origin?: string;
  readonly initiallyOff?: boolean;
  /**
   * W1.4: the full address of the report on screen. When present, the receipt block (TakeItWithYou) leads and the share
   * controls sit one rank under it. It shows with or without sharing: the receipt needs no share link.
   */
  readonly address?: string | null;
}

/** How long "Copied" stays on the Copy button. Not a beat: feedback. */
const COPIED_MS = 2000;
const SHARE_TITLE = "My Solana year, wrapped";

/**
 * R2-05: one share id per report for the whole session. A second tap on Share, a replay of the deck or a reload of the
 * same report reuses the id it got, so the reader never mints a pile of links to one card. Keyed by job id (one job is
 * one finished report); kept in memory and, when the browser allows, in sessionStorage.
 */
const sessionShareIds = new Map<string, string>();
const STORAGE_PREFIX = "sw-share:";

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function rememberedShareId(jobId: string): string | null {
  const inMemory = sessionShareIds.get(jobId);
  if (inMemory !== undefined) return inMemory;
  try {
    const stored = storage()?.getItem(`${STORAGE_PREFIX}${jobId}`) ?? null;
    return stored === null || stored === "" ? null : stored;
  } catch {
    return null;
  }
}

export function rememberShareId(jobId: string, shareId: string): void {
  sessionShareIds.set(jobId, shareId);
  try {
    storage()?.setItem(`${STORAGE_PREFIX}${jobId}`, shareId);
  } catch {
    // Private mode or a full store: the in-memory copy still covers this page.
  }
}

/** Tests only: forget every remembered share id. */
export function clearSessionShareIds(): void {
  for (const jobId of sessionShareIds.keys()) {
    try {
      storage()?.removeItem(`${STORAGE_PREFIX}${jobId}`);
    } catch {
      // Nothing to clear.
    }
  }
  sessionShareIds.clear();
}

function readClipboard(): Clipboard | null {
  if (typeof navigator === "undefined") return null;
  const clipboard = navigator.clipboard as Navigator["clipboard"] | undefined;
  return clipboard === undefined ? null : clipboard;
}

function readWebShare(): WebShare | null {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") return null;
  return (data) => navigator.share(data);
}

async function copyText(target: Clipboard | null, text: string): Promise<boolean> {
  if (target === null) return false;
  try {
    await target.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * The link after a tap on Share (R2-05): one contained row, the URL truncated with an ellipsis inside a bordered field
 * and a Copy button at its end, so a long URL never runs out of the column or over the end row at 375x667.
 */
function LinkField({ url, copied, onCopy }: { readonly url: string; readonly copied: boolean; readonly onCopy: () => void }): React.JSX.Element {
  return (
    <div className="flex min-h-12 min-w-0 flex-1 items-stretch border-2 border-[color:var(--ink)]">
      {/* The field is short at 375 (the Copy button takes 5.5rem), so a plain left ellipsis cut the URL right after the
          origin and hid the one part a reader might retype. `dir="rtl"` moves the ellipsis to the start and keeps the
          share id in view; the value itself is untouched and still copies whole. */}
      <input
        readOnly
        value={url}
        aria-label="Share link"
        dir="rtl"
        onFocus={(event) => event.currentTarget.select()}
        className="type-body min-w-0 flex-1 truncate bg-transparent px-3 text-left text-[color:var(--ink)] focus-visible:outline-2 focus-visible:outline-[color:var(--ink)]"
      />
      <button type="button" onClick={onCopy} className={COPY_CLASS} data-copied={copied ? "true" : undefined}>
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

/** W1.4: Share sits one rank under the receipt rows, so it is outlined, not filled. */
const SECONDARY_BUTTON_CLASS =
  "type-tag inline-flex min-h-12 items-center justify-center border-2 border-[color:var(--ink)] px-6 text-[color:var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)] disabled:opacity-60";

const COPY_CLASS =
  "type-tag inline-flex min-w-[5.5rem] flex-none items-center justify-center bg-[color:var(--ink)] px-3 text-[color:var(--field)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)]";

/**
 * W1.4: the receipt block first, the share controls (or the sharing-off notice) under it. With no address it is the share
 * controls alone, as before.
 */
export function ShareActions(props: ShareActionsProps): React.JSX.Element | null {
  const { address = null, fetchImpl, clipboard } = props;
  const share = <ShareControls {...props} />;
  if (address === null || address === "") return share;
  return (
    <div className="flex flex-col gap-6">
      <TakeItWithYou address={address} fetchImpl={fetchImpl} clipboard={clipboard} />
      {share}
    </div>
  );
}

function ShareControls({ getJobId, fetchImpl, clipboard, webShare, origin, initiallyOff = false }: ShareActionsProps): React.JSX.Element | null {
  const contextGetJobId = useGetJobId();
  const resolveJobId = getJobId === undefined ? contextGetJobId : getJobId;
  const [phase, setPhase] = useState<Phase>(initiallyOff ? { kind: "off" } : { kind: "idle" });
  const statusRef = useRef<HTMLDivElement>(null);
  const copiedTimer = useRef<number | null>(null);
  const hasAnswer = phase.kind === "ready" || phase.kind === "error";

  // The card slide scrolls on a phone, and the answer to the tap (the link row or the error line) can land under the fold.
  useEffect(() => {
    if (!hasAnswer) return;
    statusRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [hasAnswer]);

  useEffect(
    () => () => {
      if (copiedTimer.current !== null) window.clearTimeout(copiedTimer.current);
    },
    [],
  );

  if (phase.kind === "off") {
    return <SharingOffNotice className="type-body border-t-2 border-[color:var(--ink)] pt-2" />;
  }
  if (resolveJobId === null) return null;

  const clipboardTarget = (): Clipboard | null => (clipboard === undefined ? readClipboard() : clipboard);

  /** The share id for this report: the one this session already made, else a new one from the server. */
  async function obtainShareId(jobId: string): Promise<{ readonly shareId: string } | { readonly failure: Phase }> {
    const remembered = rememberedShareId(jobId);
    if (remembered !== null) return { shareId: remembered };
    const doFetch = fetchImpl ?? fetch;
    const response = await doFetch("/api/share", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const code = readErrorCode(body);
      return { failure: code === "CACHE_UNAVAILABLE" ? { kind: "off" } : { kind: "error" } };
    }
    const shareId = readShareId(body);
    if (shareId === null) return { failure: { kind: "error" } };
    rememberShareId(jobId, shareId);
    return { shareId };
  }

  async function onShare(): Promise<void> {
    if (resolveJobId === null) return;
    setPhase({ kind: "working" });
    try {
      const jobId = await resolveJobId();
      const result = await obtainShareId(jobId);
      if ("failure" in result) {
        setPhase(result.failure);
        return;
      }
      const { shareId } = result;
      const base = origin ?? window.location.origin;
      const url = `${base}${sharePagePath(shareId)}`;
      // A phone with the Web Share API gets its share sheet; everywhere else the link goes to the clipboard. Either way
      // the link field stays, so a dismissed sheet or a refused clipboard still leaves the link one tap from copied.
      const share = webShare === undefined ? readWebShare() : webShare;
      let copied = false;
      if (share === null) {
        copied = await copyText(clipboardTarget(), url);
      } else {
        await share({ title: SHARE_TITLE, url }).catch(() => undefined);
      }
      setPhase({ kind: "ready", shareId, url, copied });
    } catch {
      setPhase({ kind: "error" });
    }
  }

  async function onCopy(url: string, shareId: string): Promise<void> {
    const copied = await copyText(clipboardTarget(), url);
    setPhase({ kind: "ready", shareId, url, copied });
    if (!copied) return;
    if (copiedTimer.current !== null) window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => {
      setPhase((current) => (current.kind === "ready" ? { ...current, copied: false } : current));
    }, COPIED_MS);
  }

  const isWorking = phase.kind === "working";
  return (
    <div ref={statusRef} className="flex scroll-mb-4 flex-col gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {phase.kind === "ready" ? (
          <LinkField url={phase.url} copied={phase.copied} onCopy={() => void onCopy(phase.url, phase.shareId)} />
        ) : (
          <button type="button" onClick={() => void onShare()} disabled={isWorking} className={`${SECONDARY_BUTTON_CLASS} w-full`}>
            {isWorking ? "Making your link..." : "Share"}
          </button>
        )}
        {phase.kind === "ready" ? (
          // R2-06: the download is the 4:5 poster (1080x1350), the format people post; the 1200x630 image stays the link preview.
          <a href={sharePosterPath(phase.shareId)} download="solana-wrapped.png" className={`${LINK_CLASS} flex-none`}>
            Download
          </a>
        ) : null}
      </div>
      <div role="status" aria-live="polite" className="type-body flex flex-col gap-2 empty:hidden">
        {phase.kind === "ready" && phase.copied ? <p className="sr-only">Link copied.</p> : null}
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

export function readShareId(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const shareId = (body as { shareId?: unknown }).shareId;
  return typeof shareId === "string" && shareId !== "" ? shareId : null;
}

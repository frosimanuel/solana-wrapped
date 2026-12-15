"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { challengeHref, useEndHandoff, useHostEndRow } from "@/components/slides/EndRow";
import { SharingOffNotice } from "@/components/slides/states";
import { TakeItWithYou } from "@/components/slides/TakeItWithYou";
import { useGetJobId, type GetJobId } from "@/components/slides/share-context";
import {
  CHALLENGE_LABEL,
  DOWNLOAD_IMAGE_LABEL,
  LINK_COPIED_LABEL,
  MORE_LABEL,
  POST_ON_X_LABEL,
  SHARE_ERROR_TEXT,
  SHARE_LABEL,
  SHARE_TITLE,
  SHARE_WORKING_LABEL,
  xIntentHref,
  xPostText,
} from "@/lib/card/copy";
import type { CardModel } from "@/lib/card/model";
import { sharePagePath, sharePosterPath } from "@/lib/card/paths";

export const BUTTON_CLASS =
  "type-tag inline-flex min-h-12 items-center justify-center bg-[color:var(--ink)] px-6 text-[color:var(--field)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)] disabled:opacity-60";
const LINK_CLASS =
  "type-tag inline-flex min-h-12 items-center justify-center text-[color:var(--ink)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)]";

type Phase =
  | { readonly kind: "idle" }
  | { readonly kind: "working" }
  | { readonly kind: "ready"; readonly shareId: string; readonly url: string }
  | { readonly kind: "off" }
  | { readonly kind: "error" };

type Clipboard = { readonly writeText: (text: string) => Promise<void> };
interface ShareData {
  readonly title: string;
  readonly url: string;
  readonly files?: readonly File[];
}
type WebShare = (data: ShareData) => Promise<void>;
type CanShare = (data: { readonly files: readonly File[] }) => boolean;

export interface ShareActionsProps {
  /** Overrides the context; tests use it. */
  readonly getJobId?: GetJobId | null;
  readonly fetchImpl?: typeof fetch;
  readonly clipboard?: Clipboard | null;
  /** The Web Share API (`navigator.share`); null where the browser has none. Tests inject it. */
  readonly webShare?: WebShare | null;
  /** `navigator.canShare`, for the poster file; null where the browser has none. Tests inject it. */
  readonly canShare?: CanShare | null;
  readonly origin?: string;
  readonly initiallyOff?: boolean;
  /**
   * W1.4: the full address of the report on screen. When present, the receipt block (TakeItWithYou) leads and the share
   * controls sit one rank under it. It shows with or without sharing: the receipt needs no share link.
   */
  readonly address?: string | null;
  /** The card on screen: the Post on X text is built from its strings only. */
  readonly model?: CardModel | null;
  /** More content the card screen keeps under "More" (the closing line, the collectible). */
  readonly children?: React.ReactNode;
}

/** How long "Copied" stays on the Copy button. Not a beat: feedback. */
const COPIED_MS = 2000;
const POSTER_FILE_NAME = "solana-wrapped.png";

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
  return (data) => navigator.share({ title: data.title, url: data.url, ...(data.files === undefined ? {} : { files: [...data.files] }) });
}

function readCanShare(): CanShare | null {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") return null;
  return (data) => navigator.canShare({ files: [...data.files] });
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function subscribeNever(): () => void {
  return () => undefined;
}
function readOrigin(): string {
  return window.location.origin;
}
function readNoOrigin(): string {
  return "";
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

/** Wave 2: the three actions are full width and 48 px tall; Share is filled, the other two outlined. */
const PRIMARY_CLASS = `${BUTTON_CLASS} w-full`;
const SECONDARY_BUTTON_CLASS =
  "type-tag inline-flex min-h-12 w-full items-center justify-center border-2 border-[color:var(--ink)] px-6 text-[color:var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)] disabled:opacity-60";
const MORE_ITEM_CLASS = `${LINK_CLASS} justify-start px-0`;

const COPY_CLASS =
  "type-tag inline-flex min-w-[5.5rem] flex-none items-center justify-center bg-[color:var(--ink)] px-3 text-[color:var(--field)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)]";

/** A link to share: the share page when one was made, else the wallet's own deck. */
interface ShareTarget {
  readonly url: string;
  readonly shareId: string | null;
}

/**
 * Wave 2 share-loop: the last screen's actions. Three full-width buttons in this order (Share, Post on X, Challenge a
 * friend), then one "More" disclosure, closed by default, holding everything else (the poster download, the receipt
 * files and prompt, the collectible, Replay, Try another wallet). Share works with no wallet connected: with no job, or
 * when sharing is off or fails, the link is the wallet's own deck (`/w/<address>`), whose preview image is the card.
 * With no address it is the Share button alone, as before.
 */
export function ShareActions(props: ShareActionsProps): React.JSX.Element | null {
  const { getJobId, fetchImpl, clipboard, webShare, canShare, origin, initiallyOff = false, address = null, model = null, children } = props;
  const contextGetJobId = useGetJobId();
  const resolveJobId = getJobId === undefined ? contextGetJobId : getJobId;
  const [phase, setPhase] = useState<Phase>(initiallyOff ? { kind: "off" } : { kind: "idle" });
  const [copied, setCopied] = useState(false);
  const [shownLink, setShownLink] = useState<string | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const copiedTimer = useRef<number | null>(null);
  const browserOrigin = useSyncExternalStore(subscribeNever, readOrigin, readNoOrigin);
  const base = origin ?? browserOrigin;
  const hasAddress = address !== null && address !== "";
  const hasAnswer = copied || shownLink !== null || phase.kind === "error";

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

  const isOff = phase.kind === "off";
  const canMakeShareId = resolveJobId !== null && !isOff;
  if (!hasAddress && isOff) return <SharingOffNotice className="type-body border-t-2 border-[color:var(--ink)] pt-2" />;
  if (!hasAddress && resolveJobId === null) return null;

  const clipboardTarget = (): Clipboard | null => (clipboard === undefined ? readClipboard() : clipboard);
  const walletUrl = hasAddress ? `${base}/w/${encodeURIComponent(address)}` : null;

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

  /**
   * The link to share: the share page (made once per report and session), else the wallet's deck. Null only when
   * neither exists, and then the phase says why.
   */
  async function resolveTarget(): Promise<ShareTarget | null> {
    if (phase.kind === "ready") return { url: phase.url, shareId: phase.shareId };
    if (canMakeShareId) {
      setPhase({ kind: "working" });
      try {
        const jobId = await resolveJobId();
        const result = await obtainShareId(jobId);
        if (!("failure" in result)) {
          const url = `${base}${sharePagePath(result.shareId)}`;
          setPhase({ kind: "ready", shareId: result.shareId, url });
          return { url, shareId: result.shareId };
        }
        const isFailureSilent = walletUrl !== null;
        setPhase(isFailureSilent && result.failure.kind === "error" ? { kind: "idle" } : result.failure);
      } catch {
        setPhase(walletUrl === null ? { kind: "error" } : { kind: "idle" });
      }
    }
    return walletUrl === null ? null : { url: walletUrl, shareId: null };
  }

  /** The poster as a file, when this browser can share files; null otherwise (the link is shared instead). */
  async function posterFile(shareId: string | null): Promise<File | null> {
    const check = canShare === undefined ? readCanShare() : canShare;
    if (shareId === null || check === null) return null;
    try {
      const doFetch = fetchImpl ?? fetch;
      const response = await doFetch(sharePosterPath(shareId));
      if (!response.ok) return null;
      const blob = await response.blob();
      const file = new File([blob], POSTER_FILE_NAME, { type: "image/png" });
      return check({ files: [file] }) ? file : null;
    } catch {
      return null;
    }
  }

  function flashCopied(): void {
    setCopied(true);
    if (copiedTimer.current !== null) window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
  }

  async function copyOrShow(url: string): Promise<void> {
    const didCopy = await copyText(clipboardTarget(), url);
    if (didCopy) {
      setShownLink(null);
      flashCopied();
      return;
    }
    setShownLink(url);
  }

  /** The Copy button of the link field: the field stays, the button says Copied for a moment. */
  async function copyFromField(url: string): Promise<void> {
    if (await copyText(clipboardTarget(), url)) flashCopied();
  }

  async function onShare(): Promise<void> {
    const target = await resolveTarget();
    if (target === null) return;
    // A phone with the Web Share API gets its share sheet (with the poster image where files can be shared); everywhere
    // else the link goes to the clipboard. A refused clipboard shows the link in a field, one tap from copied.
    const share = webShare === undefined ? readWebShare() : webShare;
    if (share === null) {
      await copyOrShow(target.url);
      return;
    }
    const file = await posterFile(target.shareId);
    try {
      await share(file === null ? { title: SHARE_TITLE, url: target.url } : { title: SHARE_TITLE, url: target.url, files: [file] });
    } catch (error) {
      if (!isAbort(error)) await copyOrShow(target.url);
    }
  }

  async function onDownload(): Promise<void> {
    const target = await resolveTarget();
    if (target === null || target.shareId === null) return;
    const link = document.createElement("a");
    link.href = sharePosterPath(target.shareId);
    link.download = POSTER_FILE_NAME;
    document.body.append(link);
    link.click();
    link.remove();
  }

  const isWorking = phase.kind === "working";
  const xLinkUrl = phase.kind === "ready" ? phase.url : walletUrl;
  const xHref = model === null || xLinkUrl === null ? null : xIntentHref(xPostText(model), xLinkUrl);
  const readyShareId = phase.kind === "ready" ? phase.shareId : null;
  const shareLabel = copied ? LINK_COPIED_LABEL : SHARE_LABEL;
  const showDownload = readyShareId !== null || canMakeShareId;

  /** R2-06: the download is the 4:5 poster (1080x1350), the format people post; the 1200x630 image stays the link preview. */
  function downloadItem(): React.JSX.Element {
    if (readyShareId !== null) {
      return (
        <a href={sharePosterPath(readyShareId)} download={POSTER_FILE_NAME} className={MORE_ITEM_CLASS}>
          {DOWNLOAD_IMAGE_LABEL}
        </a>
      );
    }
    return (
      <button type="button" onClick={() => void onDownload()} disabled={isWorking} className={MORE_ITEM_CLASS}>
        {DOWNLOAD_IMAGE_LABEL}
      </button>
    );
  }

  return (
    <div ref={statusRef} className="flex scroll-mb-4 flex-col gap-3" data-slot="share-actions">
      <button
        type="button"
        data-testid="share-primary"
        onClick={() => void onShare()}
        disabled={isWorking}
        data-copied={copied ? "true" : undefined}
        className={PRIMARY_CLASS}
      >
        {isWorking ? SHARE_WORKING_LABEL : shareLabel}
      </button>
      {xHref === null ? null : (
        <a href={xHref} target="_blank" rel="noopener noreferrer" data-testid="post-on-x" className={SECONDARY_BUTTON_CLASS}>
          {POST_ON_X_LABEL}
        </a>
      )}
      {hasAddress ? (
        <Link href={challengeHref(`/w/${address}`)} data-testid="challenge-friend" className={SECONDARY_BUTTON_CLASS}>
          {CHALLENGE_LABEL}
        </Link>
      ) : null}
      {shownLink === null ? null : (
        <div className="flex min-w-0">
          <LinkField url={shownLink} copied={copied} onCopy={() => void copyFromField(shownLink)} />
        </div>
      )}
      <div role="status" aria-live="polite" className="type-body flex flex-col gap-2 empty:hidden">
        {copied ? <p className="sr-only">Link copied.</p> : null}
        {phase.kind === "error" ? <p>{SHARE_ERROR_TEXT}</p> : null}
      </div>
      {hasAddress ? (
        <MoreActions address={address} fetchImpl={fetchImpl} clipboard={clipboard} download={showDownload ? downloadItem() : null}>
          {children}
        </MoreActions>
      ) : null}
    </div>
  );
}

interface MoreActionsProps {
  readonly address: string;
  readonly fetchImpl?: typeof fetch;
  readonly clipboard?: Clipboard | null;
  /** The poster download, first in the panel; null when there is no way to make the image (no job, sharing off). */
  readonly download: React.ReactNode;
  readonly children?: React.ReactNode;
}

/**
 * "More": one disclosure, closed by default. Nothing that used to be on the last screen is gone; it is one tap away.
 * While it is mounted it hosts the end row (Replay, Try another wallet), so the footer row steps aside; ArrowRight on the
 * last screen lands on its toggle.
 */
function MoreActions({ address, fetchImpl, clipboard, download, children }: MoreActionsProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const end = useEndHandoff();
  useHostEndRow();
  return (
    <div data-slot="share-more" className="flex flex-col">
      <button
        ref={end?.watchAgainRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        data-testid="share-more-toggle"
        onClick={() => setIsOpen((open) => !open)}
        className={`${LINK_CLASS} min-h-11 w-full justify-between`}
      >
        <span>{MORE_LABEL}</span>
        <span aria-hidden="true">{isOpen ? "\u2212" : "+"}</span>
      </button>
      {isOpen ? (
        <div id={panelId} data-testid="share-more" className="flex flex-col gap-4 border-t-2 border-[color:color-mix(in_srgb,var(--ink)_20%,transparent)] pt-3">
          {download}
          <TakeItWithYou address={address} fetchImpl={fetchImpl} clipboard={clipboard} />
          <div className="flex flex-col">{children}</div>
          <div className="flex flex-wrap items-center gap-x-6" data-testid="end-actions-more">
            {end === null ? null : (
              <button type="button" onClick={end.onWatchAgain} className={MORE_ITEM_CLASS}>
                Replay
              </button>
            )}
            <Link href="/?focus=address" className={MORE_ITEM_CLASS}>
              Try another wallet
            </Link>
          </div>
        </div>
      ) : null}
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

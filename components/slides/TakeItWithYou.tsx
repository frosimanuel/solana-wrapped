"use client";

import { useEffect, useId, useRef, useState } from "react";
import { receiptPath } from "@/lib/card/paths";
import { buildPrompt, PROMPT_QUESTIONS } from "@/lib/receipt/prompt";
import { ReceiptSchema } from "@/lib/receipt/types";

/** W1.7, exact copy: the kicker over the rows. */
export const HANDOFF_KICKER = "Your year is done. Here it is, in a file.";

/**
 * The small print under the rows. The brief's wording began "Every number here already appeared in a screen", but the
 * receipt header also prints coverage counts no screen shows (transactions read, tokens priced of tokens requested:
 * `coverageLine` in lib/receipt/markdown.ts). This says only what the receipt's honesty check (a) holds: every figure
 * traces to the Report the deck was built from, with its source, and nothing in the file is computed for it.
 */
export const HANDOFF_SMALL_PRINT =
  "Every number here comes from the report behind these screens, with its source. Nothing new was computed for this file.";

type Clipboard = { readonly writeText: (text: string) => Promise<void> };

/** The prompt for this wallet, loaded when the prompt row opens. */
type LoadState =
  | { readonly kind: "idle" }
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly prompt: string }
  | { readonly kind: "failed" };

/** What the last tap on Copy did. "fallback" shows the prompt in a selected text box for a manual copy. */
type CopyState = { readonly kind: "idle" } | { readonly kind: "copied" } | { readonly kind: "fallback" };

export interface TakeItWithYouProps {
  /** The full wallet address of the report on screen. */
  readonly address: string;
  /** Tests inject these. */
  readonly fetchImpl?: typeof fetch;
  readonly clipboard?: Clipboard | null;
}

const ROW_CLASS =
  "type-tag flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left text-[color:var(--ink)] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[color:var(--ink)]";
const HINT_CLASS = "type-footer flex-none opacity-70";
const COPY_BUTTON_CLASS =
  "type-tag inline-flex min-h-12 w-full items-center justify-center bg-[color:var(--ink)] px-6 text-[color:var(--field)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)] disabled:opacity-60";
const FALLBACK_TEXT_CLASS =
  "type-footer h-32 w-full resize-none border-2 border-[color:var(--ink)] bg-transparent p-3 text-[color:var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ink)]";

function readClipboard(): Clipboard | null {
  if (typeof navigator === "undefined") return null;
  const clipboard = navigator.clipboard as Navigator["clipboard"] | undefined;
  return clipboard === undefined ? null : clipboard;
}

/** The prompt for this wallet: the receipt as JSON from the endpoint, checked against the v1 contract, then `buildPrompt`. */
async function loadPrompt(address: string, doFetch: typeof fetch): Promise<string | null> {
  try {
    const response = await doFetch(receiptPath(address, "json"));
    if (!response.ok) return null;
    const parsed = ReceiptSchema.safeParse(await response.json());
    return parsed.success ? buildPrompt(parsed.data) : null;
  } catch {
    return null;
  }
}

function statusMessage(load: LoadState, copy: CopyState): string | null {
  if (load.kind === "failed") return "We could not load your receipt just now. Download the file, or try again in a moment.";
  if (copy.kind === "copied") return "Prompt copied. Paste it into any AI chat.";
  if (copy.kind === "fallback") return "This browser did not let us copy. The prompt is selected below: copy it from there.";
  return null;
}

function copyButtonLabel(load: LoadState): string {
  if (load.kind === "ready") return "Copy the prompt";
  if (load.kind === "failed") return "Try again";
  return "Getting your receipt...";
}

/**
 * W1.4: the handoff under the card. The deck ends by handing over something to keep: the receipt as a file, as data, and
 * as a prompt for an AI. The prompt row opens to show its six questions before anything is copied; the reveal is a plain
 * conditional render, so it does not depend on animation (reduced motion included).
 *
 * Copying: browsers only let a page write to the clipboard during the user's tap (transient user activation), and an
 * awaited fetch can outlast it. So opening the row loads the prompt, Copy stays disabled until it is ready, and the click
 * handler calls `writeText` synchronously with nothing awaited before it. If the browser refuses anyway, the prompt shows
 * in a read-only text box, already selected, for a manual copy.
 */
export function TakeItWithYou({ address, fetchImpl, clipboard }: TakeItWithYouProps): React.JSX.Element {
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [load, setLoad] = useState<LoadState>({ kind: "idle" });
  const [copy, setCopy] = useState<CopyState>({ kind: "idle" });
  // Each load gets a number; a reply from an older one is ignored.
  const loadSeq = useRef(0);
  const fallbackRef = useRef<HTMLTextAreaElement | null>(null);

  function startLoading(): void {
    loadSeq.current += 1;
    const seq = loadSeq.current;
    setLoad({ kind: "loading" });
    void loadPrompt(address, fetchImpl ?? fetch).then((prompt) => {
      if (seq !== loadSeq.current) return;
      setLoad(prompt === null ? { kind: "failed" } : { kind: "ready", prompt });
    });
  }

  function onToggle(): void {
    const next = !isOpen;
    setIsOpen(next);
    const needsLoad = load.kind === "idle" || load.kind === "failed";
    if (next && needsLoad) startLoading();
  }

  // Synchronous on purpose: nothing is awaited before writeText, so the call happens inside the tap.
  function onCopy(): void {
    if (load.kind === "failed") {
      startLoading();
      return;
    }
    if (load.kind !== "ready") return;
    const target = clipboard === undefined ? readClipboard() : clipboard;
    if (target === null) {
      setCopy({ kind: "fallback" });
      return;
    }
    let pending: Promise<void>;
    try {
      pending = target.writeText(load.prompt);
    } catch {
      setCopy({ kind: "fallback" });
      return;
    }
    pending.then(
      () => setCopy({ kind: "copied" }),
      () => setCopy({ kind: "fallback" }),
    );
  }

  const isFallback = copy.kind === "fallback" && load.kind === "ready";
  const fallbackPrompt = isFallback ? load.prompt : null;
  const showFallback = fallbackPrompt !== null;
  useEffect(() => {
    if (!showFallback) return;
    fallbackRef.current?.focus();
    fallbackRef.current?.select();
  }, [showFallback]);

  const message = statusMessage(load, copy);
  const isLoading = load.kind === "loading" || load.kind === "idle";
  return (
    <section data-slot="take-it-with-you" aria-labelledby={`${panelId}-kicker`} className="flex flex-col gap-3">
      <p id={`${panelId}-kicker`} className="type-sentence">
        {HANDOFF_KICKER}
      </p>
      <ul className="flex flex-col border-2 border-[color:var(--ink)]">
        <li>
          <a href={receiptPath(address, "md")} download className={ROW_CLASS} data-slot="receipt-file">
            <span>Download the file</span>
            <span className={HINT_CLASS} aria-hidden="true">.md</span>
          </a>
        </li>
        <li className="border-t-2 border-[color:var(--ink)]">
          <a href={receiptPath(address, "json")} download className={ROW_CLASS} data-slot="receipt-data">
            <span>Download the data</span>
            <span className={HINT_CLASS} aria-hidden="true">.json</span>
          </a>
        </li>
        <li className="border-t-2 border-[color:var(--ink)]">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={isOpen}
            aria-controls={`${panelId}-prompt`}
            className={ROW_CLASS}
            data-slot="receipt-prompt"
          >
            <span>Copy a prompt for an AI</span>
            <span className={HINT_CLASS} aria-hidden="true">{isOpen ? "Close" : "Open"}</span>
          </button>
          {isOpen ? (
            <div id={`${panelId}-prompt`} className="flex flex-col gap-3 border-t-2 border-[color:var(--ink)] p-4">
              <p className="type-footer">The prompt asks an AI to answer only from your receipt:</p>
              <ol className="type-footer flex list-decimal flex-col gap-1 pl-5">
                {PROMPT_QUESTIONS.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ol>
              <button
                type="button"
                onClick={onCopy}
                disabled={isLoading}
                className={COPY_BUTTON_CLASS}
                data-slot="receipt-prompt-copy"
              >
                {copyButtonLabel(load)}
              </button>
              {fallbackPrompt === null ? null : (
                <textarea
                  ref={fallbackRef}
                  readOnly
                  value={fallbackPrompt}
                  aria-label="The prompt, selected for copying"
                  onFocus={(event) => event.currentTarget.select()}
                  className={FALLBACK_TEXT_CLASS}
                  data-slot="receipt-prompt-text"
                />
              )}
            </div>
          ) : null}
        </li>
      </ul>
      <div role="status" aria-live="polite" className="type-body empty:hidden">
        {message === null ? null : <p>{message}</p>}
      </div>
      <p data-slot="receipt-small-print" className="type-footer opacity-80">
        {HANDOFF_SMALL_PRINT}
      </p>
    </section>
  );
}

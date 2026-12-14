"use client";

import { useId, useRef, useState } from "react";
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

type CopyState =
  | { readonly kind: "idle" }
  | { readonly kind: "working" }
  | { readonly kind: "copied" }
  | { readonly kind: "unavailable" }
  | { readonly kind: "copy-failed" };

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

function copyMessage(state: CopyState): string | null {
  if (state.kind === "copied") return "Prompt copied. Paste it into any AI chat.";
  if (state.kind === "unavailable") return "We could not load your receipt just now. Download the file and try again in a moment.";
  if (state.kind === "copy-failed") return "This browser did not let us copy. Download the file and paste it into an AI chat with these questions.";
  return null;
}

/**
 * W1.4: the handoff under the card. The deck ends by handing over something to keep: the receipt as a file, as data, and
 * as a prompt for an AI. The prompt row opens to show its six questions before anything is copied; the reveal is a plain
 * conditional render, so it does not depend on animation (reduced motion included).
 */
export function TakeItWithYou({ address, fetchImpl, clipboard }: TakeItWithYouProps): React.JSX.Element {
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [copy, setCopy] = useState<CopyState>({ kind: "idle" });
  // Opening the row starts the fetch, so the tap on Copy finds the prompt ready and the clipboard write stays inside it.
  const promptRef = useRef<Promise<string | null> | null>(null);

  function startLoading(): Promise<string | null> {
    if (promptRef.current === null) promptRef.current = loadPrompt(address, fetchImpl ?? fetch);
    return promptRef.current;
  }

  function onToggle(): void {
    const next = !isOpen;
    setIsOpen(next);
    if (next) void startLoading();
  }

  async function onCopy(): Promise<void> {
    setCopy({ kind: "working" });
    const prompt = await startLoading();
    if (prompt === null) {
      // A failed load is not cached: the next tap asks again.
      promptRef.current = null;
      setCopy({ kind: "unavailable" });
      return;
    }
    const target = clipboard === undefined ? readClipboard() : clipboard;
    if (target === null) {
      setCopy({ kind: "copy-failed" });
      return;
    }
    try {
      await target.writeText(prompt);
      setCopy({ kind: "copied" });
    } catch {
      setCopy({ kind: "copy-failed" });
    }
  }

  const message = copyMessage(copy);
  const isWorking = copy.kind === "working";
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
              <button type="button" onClick={() => void onCopy()} disabled={isWorking} className={COPY_BUTTON_CLASS}>
                {isWorking ? "Getting your receipt..." : "Copy the prompt"}
              </button>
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

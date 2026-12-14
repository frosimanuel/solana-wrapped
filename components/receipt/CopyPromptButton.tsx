"use client";

import { useState } from "react";

type CopyState = "idle" | "copied" | "failed";

const LABELS: Readonly<Record<CopyState, string>> = {
  idle: "Copy the prompt",
  copied: "Copied",
  failed: "Copy failed: select the text above",
};

/** Copies the prompt text. The result is announced through a polite live region; the button keeps its place. */
export function CopyPromptButton({ text }: { readonly text: string }): React.JSX.Element {
  const [state, setState] = useState<CopyState>("idle");

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="receipt-copy">
      <button type="button" data-slot="receipt-copy" className="receipt-button" onClick={() => void copy()}>
        {LABELS[state]}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {state === "idle" ? "" : LABELS[state]}
      </span>
    </div>
  );
}

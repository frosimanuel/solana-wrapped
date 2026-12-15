"use client";

import { useState } from "react";

type CopyState = "idle" | "copied" | "failed";

export type CopyLabels = Readonly<Record<CopyState, string>>;

/**
 * Copies the prompt text. The result is announced through a polite live region; the button keeps its place. The server page
 * passes the labels in its locale (lib/receipt/i18n.ts), so the client bundle carries no dictionary.
 */
export function CopyPromptButton({ text, labels }: { readonly text: string; readonly labels: CopyLabels }): React.JSX.Element {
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
        {labels[state]}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {state === "idle" ? "" : labels[state]}
      </span>
    </div>
  );
}

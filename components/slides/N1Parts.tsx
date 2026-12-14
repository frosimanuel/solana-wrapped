"use client";

import { useBeat } from "@/components/stage/use-beat";

/** The three flags every N1 screen reads from the beat clock. Settled (tap, seen screen, reduced motion) shows all. */
export function useN1Phase(): { readonly settled: boolean; readonly beatOn: boolean; readonly revealed: boolean; readonly setupOn: boolean } {
  const { phase, settled, active } = useBeat();
  const revealed = settled || phase === "reveal" || phase === "settled";
  const beatOn = revealed || phase === "beat";
  const setupOn = settled || active;
  return { settled, beatOn, revealed, setupOn };
}

interface RiseProps {
  readonly shown: boolean;
  readonly settled: boolean;
  readonly delayMs?: number;
  readonly className?: string;
  readonly as?: "p" | "div";
  readonly children: React.ReactNode;
}

/** A line that rises 12 px and fades in (opacity and transform only). Settled shows it at once. */
export function Rise({ shown, settled, delayMs = 0, className, as = "p", children }: RiseProps): React.JSX.Element {
  const style: React.CSSProperties = {
    opacity: shown ? 1 : 0,
    transform: shown ? "translateY(0)" : "translateY(12px)",
    transition: settled ? "none" : `opacity 280ms var(--arrival-ease) ${delayMs}ms, transform 280ms var(--arrival-ease) ${delayMs}ms`,
  };
  if (as === "div") {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  return (
    <p className={className} style={style}>
      {children}
    </p>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** "2026-10-26" becomes "Oct 26"; an already formatted label passes through. */
export function shortDate(label: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(label);
  if (m === null) return label;
  return `${MONTHS[Number(m[1]) - 1] ?? ""} ${Number(m[2])}`;
}

"use client";

const RISE_MS = 320;

export interface RiseProps {
  readonly shown: boolean;
  readonly settled: boolean;
  readonly delayMs?: number;
  readonly className?: string;
  readonly children: React.ReactNode;
  readonly as?: "p" | "div" | "h2";
}

/** A line that rises 12 px and fades in (transform and opacity only). Settled screens show it at once. Shared by lane N3's screens. */
export function Rise({ shown, settled, delayMs = 0, className, children, as = "p" }: RiseProps): React.JSX.Element {
  const style: React.CSSProperties = {
    opacity: shown ? 1 : 0,
    transform: shown ? "translateY(0)" : "translateY(12px)",
    transition: settled ? "none" : `opacity ${RISE_MS}ms var(--arrival-ease) ${delayMs}ms, transform ${RISE_MS}ms var(--arrival-ease) ${delayMs}ms`,
  };
  if (as === "div") return <div className={className} style={style}>{children}</div>;
  if (as === "h2") return <h2 className={className} style={style}>{children}</h2>;
  return <p className={className} style={style}>{children}</p>;
}

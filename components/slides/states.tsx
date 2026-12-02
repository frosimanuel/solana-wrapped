"use client";

import { useEffect, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/content/format";
import type { ProgressCounts } from "@/lib/report/types";
import {
  ERROR_COPY,
  LOADING_LINES,
  LOADING_NOTE,
  PARTIAL_NOTICE,
  SHARING_OFF_NOTICE,
  SLOW_NOTE,
  TRUNCATED_NOTICE,
  type ErrorCase,
} from "@/lib/slides/copy";

/** The job's real progress counts. No line takes a wallet count: the sample size is not part of job progress. */
export type LoadingCounts = ProgressCounts;

const LINE_COUNT_KEYS: readonly (keyof LoadingCounts | null)[] = ["transactions", "tokens", null, null, null];

function fillLine(line: string, count: number | undefined): string {
  if (count === undefined) {
    // No honest number yet: drop the placeholder rather than invent one.
    return line
      .replace(/ \(found \{N\} so far\)/, "")
      .replace("{N} tokens", "your tokens")
      .replace("{N} wallets", "other wallets");
  }
  return line.replace("{N}", formatCount(count));
}

export interface LoadingStateProps {
  readonly counts: LoadingCounts;
  /** Index of the line for the stage that is running now (0 to 4). Earlier lines read as done. */
  readonly activeLine?: number;
  /** 0 to 100, only when the job reports real progress. */
  readonly percent?: number;
  /** The job has run past its usual time. */
  readonly slow?: boolean;
}

export function LoadingState({ counts, activeLine, percent, slow = false }: LoadingStateProps): React.JSX.Element {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <Progress aria-label="Building your report" {...(percent === undefined ? {} : { value: percent })} />
      <ul className="flex flex-col gap-3 text-md">
        {LOADING_LINES.map((line, i) => {
          const key = LINE_COUNT_KEYS[i] ?? null;
          const count = key === null ? undefined : counts[key];
          const isActive = activeLine === i;
          const isPending = activeLine !== undefined && i > activeLine;
          let lineClass: string | undefined;
          if (isPending) lineClass = "text-text-2";
          return (
            <li
              key={line}
              {...(isActive ? { "aria-current": "step" as const } : {})}
              className={lineClass}
            >
              {fillLine(line, count)}
              {isActive ? <span aria-hidden="true" className="m-draw-rule mt-1 block h-px w-full bg-ink" /> : null}
            </li>
          );
        })}
      </ul>
      {slow ? <p className="text-sm text-text">{SLOW_NOTE}</p> : null}
      <p className="text-sm text-text-2">{LOADING_NOTE}</p>
      <div className="flex flex-col gap-3" aria-hidden="true">
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  );
}

export interface ErrorStateProps {
  readonly error: ErrorCase;
  readonly period: string;
  readonly onAction: () => void;
  /** From the server's Retry-After header. Only changes the action label of the rate-limit case. */
  readonly retryAfterSeconds?: number;
}

/** Counts down the server's real Retry-After, one second at a time, and never goes below zero. */
function useCountdown(seconds: number | undefined): number | undefined {
  // `elapsed` belongs to one `seconds` value; a new value reads as zero ticks without any setState in the effect body.
  const [state, setState] = useState<{ readonly for: number | undefined; readonly ticks: number }>({ for: seconds, ticks: 0 });
  const hasCountdown = seconds !== undefined && seconds > 0;
  useEffect(() => {
    if (!hasCountdown) return;
    const id = setInterval(() => {
      setState((current) => ({ for: seconds, ticks: current.for === seconds ? current.ticks + 1 : 1 }));
    }, 1000);
    return () => clearInterval(id);
  }, [hasCountdown, seconds]);
  if (seconds === undefined) return undefined;
  const ticks = state.for === seconds ? state.ticks : 0;
  return Math.max(0, seconds - ticks);
}

export function ErrorState({ error, period, onAction, retryAfterSeconds }: ErrorStateProps): React.JSX.Element {
  const copy = ERROR_COPY[error];
  const left = useCountdown(error === "rate-limit" ? retryAfterSeconds : undefined);
  const isWaiting = left !== undefined && left > 0;
  const action = isWaiting ? `Retry in ${left}s` : copy.action;
  return (
    <div role="alert" className="flex flex-col items-start gap-4">
      <h2 className="font-display text-lg">{copy.title}</h2>
      <p className="text-md text-text-2">{copy.body.replaceAll("{period}", period)}</p>
      <button
        type="button"
        onClick={onAction}
        disabled={isWaiting}
        className="min-h-12 rounded-button bg-text px-5 font-semibold text-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
      >
        {action}
      </button>
    </div>
  );
}

export function EmptyState({ text }: { readonly text: string }): React.JSX.Element {
  return <p className="text-md text-text-2">{text}</p>;
}

function Notice({ children }: { readonly children: React.ReactNode }): React.JSX.Element {
  return (
    <p role="note" className="rounded-tile border border-line bg-surface p-3 text-sm text-text-2">
      {children}
    </p>
  );
}

export function SharingOffNotice(): React.JSX.Element {
  return <Notice>{SHARING_OFF_NOTICE}</Notice>;
}

export function PartialNotice({ count }: { readonly count: number }): React.JSX.Element {
  return <Notice>{PARTIAL_NOTICE.replace("{N}", formatCount(count))}</Notice>;
}

export function TruncatedNotice({ date }: { readonly date: string }): React.JSX.Element {
  return <Notice>{TRUNCATED_NOTICE.replace("{date}", date)}</Notice>;
}

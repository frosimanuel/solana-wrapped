"use client";

import { useEffect, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { AttributionLink } from "@/components/slides/AttributionLink";
import { formatCount } from "@/lib/content/format";
import type { ProgressCounts } from "@/lib/report/types";
import {
  ERROR_COPY,
  LOADING_LINES,
  LOADING_NOTE,
  RATE_LIMIT_COUNTDOWN_MAX_SECONDS,
  RATE_LIMIT_LONG_COPY,
  RATE_LIMIT_RETRY_LABEL,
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

type LineStatus = "done" | "active" | "pending";

function lineStatus(index: number, activeLine: number | undefined): LineStatus {
  if (activeLine === undefined) return "pending";
  if (index < activeLine) return "done";
  if (index === activeLine) return "active";
  return "pending";
}

const LINE_CLASS: Readonly<Record<LineStatus, string>> = {
  done: "flex gap-3 text-text",
  active: "flex gap-3 font-semibold text-text",
  pending: "flex gap-3 text-text-2",
};

const MARKER: Readonly<Record<LineStatus, string>> = { done: "\u2713", active: "\u2192", pending: "" };

export function LoadingState({ counts, activeLine, percent, slow = false }: LoadingStateProps): React.JSX.Element {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <Progress aria-label="Building your report" {...(percent === undefined ? {} : { value: percent })} />
      <ul className="flex flex-col gap-3 text-md">
        {LOADING_LINES.map((line, i) => {
          const key = LINE_COUNT_KEYS[i] ?? null;
          const count = key === null ? undefined : counts[key];
          const status = lineStatus(i, activeLine);
          const isActive = status === "active";
          return (
            <li
              key={line}
              {...(isActive ? { "aria-current": "step" as const } : {})}
              data-status={status}
              className={LINE_CLASS[status]}
            >
              <span aria-hidden="true" className={status === "done" ? "m-stamp w-4 shrink-0 font-semibold" : "w-4 shrink-0 font-semibold"}>
                {MARKER[status]}
              </span>
              <span className="flex-1">
                {fillLine(line, count)}
                {isActive ? <span aria-hidden="true" className="m-draw-rule mt-1 block h-px w-full bg-ink" /> : null}
              </span>
            </li>
          );
        })}
      </ul>
      {slow ? <p className="text-sm text-text">{SLOW_NOTE}</p> : null}
      <p className="text-sm text-text-2">{LOADING_NOTE}</p>
    </div>
  );
}

export interface ErrorStateProps {
  readonly error: ErrorCase;
  readonly period: string;
  readonly onAction: () => void;
  /** From the server's Retry-After header. Only changes the rate-limit case. */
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

/** True when the rate-limit wait is too long for a countdown: the one action is the example wallet instead of a retry. */
export function isLongRateLimit(error: ErrorCase, retryAfterSeconds: number | undefined): boolean {
  return error === "rate-limit" && retryAfterSeconds !== undefined && retryAfterSeconds > RATE_LIMIT_COUNTDOWN_MAX_SECONDS;
}

export function ErrorState({ error, period, onAction, retryAfterSeconds }: ErrorStateProps): React.JSX.Element {
  const isLong = isLongRateLimit(error, retryAfterSeconds);
  const copy = isLong ? RATE_LIMIT_LONG_COPY : ERROR_COPY[error];
  const left = useCountdown(error === "rate-limit" && !isLong ? retryAfterSeconds : undefined);
  const isWaiting = left !== undefined && left > 0;
  const action = isWaiting ? RATE_LIMIT_RETRY_LABEL.replace("{N}", String(left)) : copy.action;
  const minutes = Math.max(1, Math.ceil((retryAfterSeconds ?? 0) / 60));
  const body = copy.body.replaceAll("{period}", period).replaceAll("{minutes}", String(minutes));
  return (
    <div role="alert" className="m-settle flex flex-col items-start gap-4">
      <h2 className="font-display text-xl font-extrabold tracking-tight">{copy.title}</h2>
      <p className="text-md text-text-2">{body}</p>
      <button
        type="button"
        onClick={onAction}
        disabled={isWaiting}
        className="min-h-12 rounded-button bg-text px-5 font-semibold text-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:border disabled:border-line disabled:bg-transparent disabled:text-text-2"
      >
        {action}
      </button>
    </div>
  );
}

export interface StateScreenProps {
  readonly address: string;
  readonly children: React.ReactNode;
}

/** The frame every loading and error screen shares: title, the address in mono, the state, attribution. */
export function StateScreen({ address, children }: StateScreenProps): React.JSX.Element {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-md lg:mx-0 lg:ml-12 flex-1 flex-col gap-6 px-5 pt-8 pb-8">
      <h1 className="text-xs font-semibold tracking-[0.08em] text-text uppercase">Your Solana year, wrapped</h1>
      <p className="font-mono text-xs break-all text-text-2">{address}</p>
      <div className="flex flex-col gap-6 pt-6">{children}</div>
      <div className="mt-auto pt-12">
        <AttributionLink />
      </div>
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

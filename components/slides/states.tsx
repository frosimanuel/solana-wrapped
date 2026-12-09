"use client";

import { useEffect, useState } from "react";
import { asStyle } from "@/components/landing/beat-style";
import "@/components/landing/night-controls.css";
import { RingStack } from "@/components/kit";
import { AttributionLink } from "@/components/slides/AttributionLink";
import { Stage } from "@/components/stage/Stage";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/content/format";
import { BEATS, SHARED } from "@/lib/motion/beats";
import { atStyle, durStyle, listStyle, mergeStyles } from "@/lib/motion/delays";
import { MIN_SAMPLE_SIZE } from "@/lib/report/percentile/constants";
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
import "./states.css";

/** The job's real progress counts. No line takes a wallet count: the sample size is not part of job progress. */
export type LoadingCounts = ProgressCounts;

/** "Comparing you with {N} wallets..." is not a stage the job runs, and the rank is hidden (D-036): found by its words, not its place. */
const COMPARE_LINE = /^Comparing you/;

/**
 * Wait used when the server answers 429 without a Retry-After header. The limit is an hourly window, so the real wait
 * can be long; 60 s keeps a visible, disabled countdown (never a free retry) while a short limit still clears quickly.
 * Each failed retry returns here, so the user can try at most once a minute.
 */
export const RATE_LIMIT_DEFAULT_WAIT_SECONDS = 60;

/** The wait the rate-limit screen uses: the server's value, else the named default. Other errors have none. */
export function effectiveRetryAfter(error: ErrorCase, retryAfterSeconds: number | undefined): number | undefined {
  if (error !== "rate-limit") return retryAfterSeconds;
  return retryAfterSeconds ?? RATE_LIMIT_DEFAULT_WAIT_SECONDS;
}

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
  /** Index (into LOADING_LINES) of the stage that is running now. Before the first report of progress, the first stage runs. */
  readonly activeLine?: number;
  /** Kept for the runner's props: the bar steps by stage (motion.md section 6), so a within-stage percent has no part in it. */
  readonly percent?: number;
  /** The job has run past its usual time. */
  readonly slow?: boolean;
  /**
   * Size of the wallet sample the rank will use. The comparison line shows only when this is a real sample
   * (MIN_SAMPLE_SIZE or more); unknown or a placeholder means no rank will show, so the line is left out.
   */
  readonly sampleWallets?: number;
}

interface StageLine {
  readonly text: string;
  /** Position in LOADING_LINES, which is what `activeLine` counts. */
  readonly source: number;
  readonly count: number | undefined;
}

function stageLines(counts: LoadingCounts, sampleWallets: number | undefined): readonly StageLine[] {
  const hasRealSample = sampleWallets !== undefined && sampleWallets >= MIN_SAMPLE_SIZE;
  const lines: StageLine[] = [];
  LOADING_LINES.forEach((text, source) => {
    const isCompare = COMPARE_LINE.test(text);
    if (isCompare && !hasRealSample) return;
    const key = LINE_COUNT_KEYS[source] ?? null;
    const keyed = key === null ? undefined : counts[key];
    lines.push({ text, source, count: isCompare ? sampleWallets : keyed });
  });
  return lines;
}

/** The line for the running stage; an index past the end reads as the last line, never as nothing. */
function positionOf(lines: readonly StageLine[], activeLine: number | undefined): number {
  if (activeLine === undefined) return 0;
  const exact = lines.findIndex((line) => line.source === activeLine);
  if (exact >= 0) return exact;
  const next = lines.findIndex((line) => line.source > activeLine);
  if (next >= 0) return next;
  return lines.length - 1;
}

export function LoadingState({ counts, activeLine, slow = false, sampleWallets }: LoadingStateProps): React.JSX.Element {
  const lines = stageLines(counts, sampleWallets);
  const position = positionOf(lines, activeLine);
  const line = lines[position];
  const lineText = line === undefined ? "" : fillLine(line.text, line.count);
  const lineKey = line?.source ?? 0;
  // The first line is staged at the no-flash time; every later one swaps in at once.
  const [firstKey] = useState(lineKey);
  const lineDelay = lineKey === firstKey ? BEATS.loading.noFlashMs : 0;
  const hasProgress = activeLine !== undefined;
  const step = hasProgress && lines.length > 0 ? (position + 1) / lines.length : 0;
  const barStyle = {
    ...asStyle(mergeStyles(durStyle(BEATS.loading.barStepMs), { "--bar-ms": `${BEATS.loading.barStepMs}ms` })),
    transform: `scaleX(${step})`,
  };
  // One notch per real job stage: the whole ring stack turns by 360 / stage count. Nothing here runs on a timer.
  const notches = Math.max(lines.length, 1);
  const turn = hasProgress ? (position * 360) / notches : 0;
  const ringsStyle = asStyle(mergeStyles(durStyle(BEATS.loading.barStepMs), { "--bar-ms": `${BEATS.loading.barStepMs}ms` }));
  const ringsTurn: React.CSSProperties = { ...ringsStyle, transform: `rotate(${turn}deg)` };
  const lineStyle = asStyle(
    mergeStyles(atStyle(lineDelay), { "--swap-ms": `${BEATS.loading.lineSwapMs}ms`, "--swap-px": `${BEATS.loading.lineSwapPx}px` }),
  );
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <div className="relative flex flex-col items-center gap-6 py-4">
        <span
          aria-hidden="true"
          data-slot="loading-rings"
          data-notch={position}
          style={ringsTurn}
          className="block"
        >
          <RingStack size={200} seed={5} settled color="var(--accent)" highlightColor="var(--accent-2)" />
        </span>
        <p
          key={lineKey}
          data-slot="loading-line"
          aria-current="step"
          style={lineStyle}
          className="type-sentence relative min-h-[2lh] text-center font-semibold"
        >
          {lineText}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Building your report"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(step * 100)}
        className="h-0.5 w-full overflow-hidden bg-rule"
      >
        <div data-slot="loading-bar" className="h-full w-full bg-ink" style={barStyle} />
      </div>
      {slow ? <p className="text-meta text-text">{SLOW_NOTE}</p> : null}
      <p className="text-meta text-text-2">{LOADING_NOTE}</p>
    </div>
  );
}

export interface ErrorStateProps {
  readonly error: ErrorCase;
  readonly period: string;
  readonly onAction: () => void;
  /** From the server's Retry-After header. Only changes the rate-limit case. */
  readonly retryAfterSeconds?: number;
  /** Rate-limit screens keep the example wallet reachable next to the countdown. */
  readonly onExample?: () => void;
  /** Replaces the case's body: an address the page could already tell was wrong uses the landing form's own sentence. */
  readonly body?: string;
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

export function ErrorState({ error, period, onAction, onExample, retryAfterSeconds: serverRetryAfter, body: bodyOverride }: ErrorStateProps): React.JSX.Element {
  const retryAfterSeconds = effectiveRetryAfter(error, serverRetryAfter);
  const isLong = isLongRateLimit(error, retryAfterSeconds);
  const copy = isLong ? RATE_LIMIT_LONG_COPY : ERROR_COPY[error];
  const left = useCountdown(error === "rate-limit" && !isLong ? retryAfterSeconds : undefined);
  const isWaiting = left !== undefined && left > 0;
  const action = isWaiting ? RATE_LIMIT_RETRY_LABEL.replace("{N}", String(left)) : copy.action;
  const firstIsExample = copy.action === RATE_LIMIT_LONG_COPY.action;
  const showExample = onExample !== undefined && !isLong && !firstIsExample;
  const minutes = Math.max(1, Math.ceil((retryAfterSeconds ?? 0) / 60));
  const body = bodyOverride ?? copy.body.replaceAll("{period}", period).replaceAll("{minutes}", String(minutes));
  // Staged once, on mount: title, body, then the actions, one list step apart. A countdown tick restages nothing.
  const step = (index: number): React.CSSProperties => asStyle(listStyle(0, SHARED.listStepMs, index));
  return (
    <div role="alert" className="flex flex-col items-start gap-4">
      <h2 data-m="rise" style={step(0)} className="type-display-word">
        {copy.title}
      </h2>
      <p data-m="rise" style={step(1)} className="text-body text-text-2">
        {body}
      </p>
      <div data-m="rise" style={step(2)} className="flex flex-col items-start gap-4">
        <Button type="button" onClick={onAction} disabled={isWaiting}>
          {action}
        </Button>
        {showExample ? (
          <Button type="button" variant="outline" onClick={onExample}>
            {RATE_LIMIT_LONG_COPY.action}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export interface StateScreenProps {
  readonly address: string;
  readonly children: React.ReactNode;
}

/**
 * The frame every loading and error screen shares: title, the address in mono, the state, attribution, inside the Stage
 * and Band. Its whole content fades in at `noFlashMs`, so a report that is baked or fast never flashes this screen
 * (motion.md section 6, Loading: "nothing" for the first 300 ms). The wrapper is mounted once per run, so an error that
 * replaces the loading state does not wait again.
 */
export function StateScreen({ address, children }: StateScreenProps): React.JSX.Element {
  return (
    <Stage field="night">
      <div
        data-night-controls=""
        data-slot="state-content"
        data-m="fade"
        style={asStyle(atStyle(BEATS.loading.noFlashMs, BEATS.loading.rimFadeMs))}
        className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 pt-8 pb-8"
      >
        <h1 className="type-tag">Your Solana year, wrapped</h1>
        <p className="type-footer break-all">{address}</p>
        <div className="flex flex-col gap-6 pt-6">{children}</div>
        <div className="mt-auto pt-12">
          <AttributionLink />
        </div>
      </div>
    </Stage>
  );
}

export function EmptyState({ text }: { readonly text: string }): React.JSX.Element {
  return <p className="text-body text-text-2">{text}</p>;
}

function Notice({ children, className = "border-t border-line pt-2 text-meta text-text-2" }: { readonly children: React.ReactNode; readonly className?: string }): React.JSX.Element {
  return (
    <p role="note" className={className}>
      {children}
    </p>
  );
}

/** The one sharing-off notice. The card passes its own ink-on-field className; the default is the quiet note style. */
export function SharingOffNotice({ className }: { readonly className?: string }): React.JSX.Element {
  return <Notice className={className}>{SHARING_OFF_NOTICE}</Notice>;
}

export function PartialNotice({ count }: { readonly count: number }): React.JSX.Element {
  return <Notice>{PARTIAL_NOTICE.replace("{N}", formatCount(count))}</Notice>;
}

export function TruncatedNotice({ date }: { readonly date: string }): React.JSX.Element {
  return <Notice>{TRUNCATED_NOTICE.replace("{date}", date)}</Notice>;
}

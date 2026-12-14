"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { ErrorState, StateScreen } from "@/components/slides/states";
import { VersusView } from "@/components/versus/VersusView";
import type { Report } from "@/lib/report/types";
import type { ErrorCase } from "@/lib/slides/copy";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";
import { runReportJob, type PollProgress } from "@/lib/slides/report-client";
import { describeAddressError, parseWalletAddress } from "@/lib/solana/address";
import { shortAddress } from "@/lib/slides/view-model";
import { compareReports, versusPath } from "@/lib/versus/compare";

type SideState =
  | { readonly kind: "loading"; readonly done: number; readonly total: number; readonly slow: boolean }
  | { readonly kind: "done"; readonly report: Report }
  | { readonly kind: "error"; readonly error: ErrorCase; readonly retryAfterSeconds?: number | undefined };

const START: SideState = { kind: "loading", done: 0, total: 0, slow: false };

function fromProgress(p: PollProgress): SideState {
  return { kind: "loading", done: p.done, total: p.total, slow: p.slow };
}

function ProgressRow({ address, state }: { readonly address: string; readonly state: SideState }): React.JSX.Element {
  let text = "Reading the chain";
  if (state.kind === "done") text = "Ready";
  if (state.kind === "loading" && state.total > 0) text = `Step ${state.done} of ${state.total}`;
  if (state.kind === "loading" && state.slow) text = `${text}. A busy wallet, still going`;
  let share = 0;
  if (state.kind === "done") share = 1;
  if (state.kind === "loading" && state.total > 0) share = state.done / state.total;
  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <span className="type-tag">{shortAddress(address)}</span>
        <span className="text-meta text-text-2">{text}</span>
      </div>
      <span aria-hidden="true" className="block h-1 w-full bg-line">
        <span className="block h-full origin-left bg-[color:var(--accent)] transition-transform" style={{ transform: `scaleX(${share})` }} />
      </span>
    </li>
  );
}

type AddressError = "empty" | "evm" | "invalid";

function firstInvalid(...parsed: readonly ReturnType<typeof parseWalletAddress>[]): AddressError | null {
  for (const p of parsed) if (!p.ok) return p.reason;
  return null;
}

type Failure = { readonly side: string; readonly state: Extract<SideState, { kind: "error" }> };

function firstFailure(...sides: readonly (readonly [string, SideState])[]): Failure | null {
  for (const [side, state] of sides) if (state.kind === "error") return { side, state };
  return null;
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

export interface VersusRunnerProps {
  readonly a: string;
  readonly b: string;
}

/** Runs both wallets' report jobs side by side (same endpoints and limits as a single deck), then plays the match. */
export function VersusRunner({ a, b }: VersusRunnerProps): React.JSX.Element {
  const router = useRouter();
  const parsedA = parseWalletAddress(a);
  const parsedB = parseWalletAddress(b);
  const invalidReason = firstInvalid(parsedA, parsedB);
  const isSame = parsedA.ok && parsedB.ok && parsedA.address === parsedB.address;
  const [sideA, setSideA] = useState<SideState>(START);
  const [sideB, setSideB] = useState<SideState>(START);
  const origin = useSyncExternalStore(subscribeNever, readOrigin, readNoOrigin);
  const controllerRef = useRef<AbortController | null>(null);

  const run = useCallback((): void => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const one = (address: string, set: (s: SideState) => void): void => {
      void runReportJob({
        address,
        signal: controller.signal,
        onProgress: (p) => {
          if (!controller.signal.aborted) set(fromProgress(p));
        },
      }).then((outcome) => {
        if (controller.signal.aborted || outcome.kind === "aborted") return;
        if (outcome.kind === "done") set({ kind: "done", report: outcome.report });
        else if (outcome.kind === "stalled") set({ kind: "error", error: "slow" });
        else set({ kind: "error", error: outcome.error, retryAfterSeconds: outcome.retryAfterSeconds });
      });
    };
    one(a, setSideA);
    one(b, setSideB);
  }, [a, b]);

  useEffect(() => {
    if (invalidReason !== null || isSame) return undefined;
    run();
    return () => controllerRef.current?.abort();
  }, [invalidReason, isSame, run]);

  function retry(): void {
    setSideA(START);
    setSideB(START);
    run();
  }

  const result = useMemo(
    () => (sideA.kind === "done" && sideB.kind === "done" ? compareReports(sideA.report, sideB.report) : null),
    [sideA, sideB],
  );

  if (result !== null) {
    return (
      <MotionRoot>
        <VersusView result={result} shareUrl={`${origin}${versusPath(a, b)}`} />
      </MotionRoot>
    );
  }

  const label = `${shortAddress(a)} vs ${shortAddress(b)}`;
  if (invalidReason !== null) {
    return (
      <StateScreen address={label}>
        <ErrorState error="invalid-address" period="2026" body={describeAddressError(invalidReason)} onAction={() => router.push("/vs")} />
      </StateScreen>
    );
  }
  if (isSame) {
    return (
      <StateScreen address={label}>
        <p className="type-sentence">That is the same wallet twice. Pick a friend to play against.</p>
        <button type="button" className="type-tag self-start underline underline-offset-4" onClick={() => router.push(`/vs?a=${encodeURIComponent(a)}`)}>
          Pick an opponent
        </button>
      </StateScreen>
    );
  }

  const failed = firstFailure([a, sideA], [b, sideB]);
  if (failed !== null) {
    const { error, retryAfterSeconds } = failed.state;
    return (
      <StateScreen address={label}>
        <p className="text-meta text-text-2">Trouble with {shortAddress(failed.side)}.</p>
        <ErrorState
          error={error}
          period="2026"
          onAction={retry}
          onExample={() => router.push(EXAMPLE_WALLET_HREF)}
          {...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds })}
        />
      </StateScreen>
    );
  }

  return (
    <StateScreen address={label}>
      <div role="status" aria-live="polite" className="flex flex-col gap-6">
        <p className="type-sentence">Reading both wallets. Same rules, same prices, same year.</p>
        <ul className="flex flex-col gap-4">
          <ProgressRow address={a} state={sideA} />
          <ProgressRow address={b} state={sideB} />
        </ul>
      </div>
    </StateScreen>
  );
}

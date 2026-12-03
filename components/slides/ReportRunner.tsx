"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { DrawerExtraProvider } from "@/components/stage/DrawerSlot";
import { Deck } from "@/components/slides/Deck";
import { effectiveRetryAfter, ErrorState, isLongRateLimit, LoadingState, StateScreen, type LoadingCounts } from "@/components/slides/states";
import { ConnectChip } from "@/components/wallet/ConnectChip";
import { cardModelForReport } from "@/lib/card/slide-model";
import type { Report } from "@/lib/report/types";
import type { ErrorCase } from "@/lib/slides/copy";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";
import { runReportJob, type PollProgress } from "@/lib/slides/report-client";
import { toSlideViewModel } from "@/lib/slides/view-model";

/** Which of the five loading lines a pipeline stage belongs to (docs/content/slides-copy.md, loading screen). */
const STAGE_LINE: Readonly<Record<string, number>> = {
  classify: 0,
  "fetch-events": 0,
  normalize: 1,
  price: 1,
  metrics: 2,
  render: 4,
};

type Phase =
  | { readonly kind: "loading"; readonly counts: LoadingCounts; readonly activeLine: number | undefined; readonly percent: number | undefined; readonly slow: boolean }
  | { readonly kind: "done"; readonly report: Report }
  | { readonly kind: "error"; readonly error: ErrorCase; readonly retryAfterSeconds: number | undefined };

const INITIAL: Phase = { kind: "loading", counts: {}, activeLine: undefined, percent: undefined, slow: false };

function toLoading(p: PollProgress): Phase {
  const activeLine = p.current === null ? undefined : STAGE_LINE[p.current];
  const percent = p.total > 0 ? Math.round((p.done / p.total) * 100) : undefined;
  return { kind: "loading", counts: p.counts, activeLine, percent, slow: p.slow };
}

export interface ReportRunnerProps {
  readonly address: string;
  /** Size of the real wallet sample, passed by the server page only when it is not a placeholder. */
  readonly sampleWallets?: number | undefined;
}

export function ReportRunner({ address, sampleWallets }: ReportRunnerProps): React.JSX.Element {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>(INITIAL);
  const jobIdRef = useRef<string | null>(null);
  const resumeRef = useRef<string | undefined>(undefined);
  const controllerRef = useRef<AbortController | null>(null);

  const run = useCallback(
    (resumeJobId?: string): void => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      void runReportJob({
        address,
        signal: controller.signal,
        ...(resumeJobId === undefined ? {} : { resumeJobId }),
        onProgress: (progress) => {
          if (controller.signal.aborted) return;
          jobIdRef.current = progress.jobId;
          setPhase(toLoading(progress));
        },
      }).then((outcome) => {
        if (controller.signal.aborted || outcome.kind === "aborted") return;
        if (outcome.kind === "done") {
          if (outcome.jobId !== null) jobIdRef.current = outcome.jobId;
          setPhase({ kind: "done", report: outcome.report });
          return;
        }
        if (outcome.kind === "stalled") {
          jobIdRef.current = outcome.jobId;
          resumeRef.current = outcome.jobId;
          setPhase({ kind: "error", error: "slow", retryAfterSeconds: undefined });
          return;
        }
        resumeRef.current = outcome.error === "rate-limit" ? (outcome.jobId ?? undefined) : undefined;
        setPhase({ kind: "error", error: outcome.error, retryAfterSeconds: outcome.retryAfterSeconds });
      });
    },
    [address],
  );

  useEffect(() => {
    run();
    return () => controllerRef.current?.abort();
  }, [run]);

  /** A report shown from the cache has no job yet; the share call needs one, and a cached start is cheap. */
  const getJobId = useCallback(async (): Promise<string> => {
    if (jobIdRef.current !== null) return jobIdRef.current;
    const response = await fetch("/api/report/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ address }),
    });
    const body: unknown = await response.json().catch(() => null);
    const jobId = typeof body === "object" && body !== null ? (body as { jobId?: unknown }).jobId : undefined;
    if (!response.ok || typeof jobId !== "string") throw new Error("no job");
    jobIdRef.current = jobId;
    return jobId;
  }, [address]);

  function onErrorAction(error: ErrorCase, retryAfterSeconds: number | undefined): void {
    if (isLongRateLimit(error, retryAfterSeconds)) {
      router.push(EXAMPLE_WALLET_HREF);
      return;
    }
    if (error === "invalid-address" || error === "not-a-wallet") {
      router.push("/");
      return;
    }
    if (error === "budget-exhausted" || error === "wallet-too-large" || error === "jobs-off" || error === "no-activity" || error === "missing-key") {
      router.push(EXAMPLE_WALLET_HREF);
      return;
    }
    if (error === "slow" || error === "rate-limit") {
      setPhase(INITIAL);
      run(resumeRef.current);
      return;
    }
    setPhase(INITIAL);
    run();
  }

  if (phase.kind === "done") {
    const model = toSlideViewModel(phase.report);
    return (
      <MotionRoot>
        <DrawerExtraProvider node={<ConnectChip reportAddress={address} />}>
          <Deck model={model} getJobId={getJobId} cardModel={cardModelForReport(phase.report)} />
        </DrawerExtraProvider>
      </MotionRoot>
    );
  }

  const body =
    phase.kind === "error" ? (
      <ErrorState
        error={phase.error}
        period="2026"
        onAction={() => onErrorAction(phase.error, effectiveRetryAfter(phase.error, phase.retryAfterSeconds))}
        onExample={() => router.push(EXAMPLE_WALLET_HREF)}
        {...(phase.retryAfterSeconds === undefined ? {} : { retryAfterSeconds: phase.retryAfterSeconds })}
      />
    ) : (
      <LoadingState
        counts={phase.counts}
        slow={phase.slow}
        {...(phase.activeLine === undefined ? {} : { activeLine: phase.activeLine })}
        {...(phase.percent === undefined ? {} : { percent: phase.percent })}
        {...(sampleWallets === undefined ? {} : { sampleWallets })}
      />
    );

  return <StateScreen address={address}>{body}</StateScreen>;
}

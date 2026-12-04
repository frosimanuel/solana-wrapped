"use client";

import { notFound, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ErrorState, LoadingState, StateScreen } from "@/components/slides/states";
import fixture from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import type { ErrorCase } from "@/lib/slides/copy";

// Dev-only gallery of the loading and error screens (docs/design/states-loop.md). 404 in production.
// `?case=<id>` renders one screen alone, which is what the screenshot loop uses.
// Every number on these screens is that wallet's own, read from its baked report, so a screenshot never disagrees
// with a wallet a judge can open. `transactions` is what the runner shows as "found N so far" (job.ts: fetch-events
// `kept`, which the report stores as `coverage.transactions`); `tokens` is "Pricing N tokens" (price `fetched`,
// stored as `coverage.tokensPriced`).
const ADDRESS: string = fixture.address;
const COUNTS = { transactions: fixture.coverage.transactions, tokens: fixture.coverage.tokensPriced } as const;
// Pipeline stages: classify, fetch-events, normalize, price, metrics, render. Percent is stages done over six.
const STAGES = 6;
function percentAfter(done: number): number {
  return Math.round((done / STAGES) * 100);
}

interface GalleryCase {
  readonly id: string;
  readonly label: string;
  readonly render: () => React.JSX.Element;
}

function error(id: ErrorCase, retryAfterSeconds?: number): React.JSX.Element {
  return (
    <ErrorState
      error={id}
      period="2026"
      onAction={() => undefined}
      onExample={() => undefined}
      {...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds })}
    />
  );
}

const CASES: readonly GalleryCase[] = [
  { id: "loading", label: "Loading, stage 2 of 5", render: () => <LoadingState counts={COUNTS} activeLine={1} percent={percentAfter(3)} /> },
  { id: "loading-start", label: "Loading, no count yet", render: () => <LoadingState counts={{}} /> },
  { id: "slow", label: "Loading, past the usual time", render: () => <LoadingState counts={{ transactions: COUNTS.transactions }} activeLine={0} percent={percentAfter(1)} slow /> },
  { id: "invalid-address", label: "Invalid address", render: () => error("invalid-address") },
  { id: "not-a-wallet", label: "Not a wallet", render: () => error("not-a-wallet") },
  { id: "job-expired", label: "Report expired", render: () => error("job-expired") },
  { id: "not-ready", label: "Not ready", render: () => error("not-ready") },
  { id: "rate-limit-short", label: "Rate limit, short wait", render: () => error("rate-limit", 75) },
  { id: "rate-limit-no-header", label: "Rate limit, no Retry-After (default wait)", render: () => error("rate-limit") },
  { id: "rate-limit-long", label: "Rate limit, long wait", render: () => error("rate-limit", 2700) },
  { id: "budget-exhausted", label: "Budget exhausted", render: () => error("budget-exhausted") },
  { id: "wallet-too-large", label: "Wallet too large", render: () => error("wallet-too-large") },
  { id: "busy", label: "Service busy", render: () => error("busy") },
  { id: "jobs-off", label: "New reports off", render: () => error("jobs-off") },
  { id: "stalled", label: "Stalled, keep waiting", render: () => error("slow") },
  { id: "offline", label: "Offline", render: () => error("offline") },
  { id: "unknown", label: "Unknown error", render: () => error("unknown") },
];

function Gallery(): React.JSX.Element {
  const only = useSearchParams().get("case");
  const shown = only === null ? CASES : CASES.filter((c) => c.id === only);
  return (
    <main className="flex flex-col">
      {shown.map((c) => (
        <section key={c.id} id={c.id} data-case={c.id} className="flex flex-col">
          {only === null ? <p className="bg-ink px-5 py-3 font-mono text-meta text-paper">{c.label}</p> : null}
          <StateScreen address={ADDRESS}>{c.render()}</StateScreen>
        </section>
      ))}
    </main>
  );
}

export default function StatesPage(): React.JSX.Element {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Gallery />
    </Suspense>
  );
}

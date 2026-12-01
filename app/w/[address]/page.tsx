import type { Metadata } from "next";
import { Attribution } from "@/components/Attribution";
import { Deck } from "@/components/slides/Deck";
import { LoadingState } from "@/components/slides/states";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { reportSchema } from "@/lib/report/types";
import { fontVariables } from "@/lib/slides/fonts";
import { slideExtrasSchema } from "@/lib/slides/extras";
import { toSlideViewModel } from "@/lib/slides/view-model";

export const metadata: Metadata = { title: "Your Solana year, wrapped" };

interface PageProps {
  readonly params: Promise<{ address: string }>;
  readonly searchParams: Promise<{ demo?: string | string[] }>;
}

export default async function WalletPage({ params, searchParams }: PageProps): Promise<React.JSX.Element> {
  const { address } = await params;
  const { demo } = await searchParams;

  if (demo === "1") {
    const model = toSlideViewModel(reportSchema.parse(demoReport), slideExtrasSchema.parse(demoExtras));
    return (
      <main id="main" className={`${fontVariables} font-sans`}>
        <a href="#slide-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-text focus:p-3 focus:text-bg">
          Skip to the slide
        </a>
        <p className="fixed top-2 left-1/2 z-30 -translate-x-1/2 rounded-chip border border-line bg-surface px-3 py-1 text-xs text-text-2">
          Demo data, not a real wallet
        </p>
        <Deck model={model} />
      </main>
    );
  }

  // TODO(wiring lane): start the job (POST /api/report/start), poll /api/report/[id]/step, then render <Deck/> from
  // toSlideViewModel(report) or <ErrorState/> for the failure cases. Until then the page shows the loading state.
  return (
    <main id="main" className={`${fontVariables} mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-12 font-sans`}>
      <h1 className="font-display text-lg">Building your report</h1>
      <p className="font-mono text-sm break-all text-text-2">{address}</p>
      <LoadingState counts={{}} />
      <Attribution />
    </main>
  );
}

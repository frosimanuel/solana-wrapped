import type { Metadata } from "next";
import { cardModelForReport } from "@/lib/card/slide-model";
import { Deck } from "@/components/slides/Deck";
import { ReportRunner } from "@/components/slides/ReportRunner";
import demoExtras from "@/fixtures/report/demo-extras.json";
import demoReport from "@/fixtures/report/demo-report.json";
import { realSampleProvenance } from "@/lib/report/percentile/provenance";
import { reportSchema } from "@/lib/report/types";
import { fontVariables } from "@/lib/slides/fonts";
import { slideExtrasSchema } from "@/lib/slides/extras";
import { regretChartFor } from "@/lib/slides/regret-chart";
import { toSlideViewModel } from "@/lib/slides/view-model";

export const metadata: Metadata = { title: "Your Solana year, wrapped" };

interface PageProps {
  readonly params: Promise<{ address: string }>;
  readonly searchParams: Promise<{ demo?: string | string[] }>;
}

export default async function WalletPage({ params, searchParams }: PageProps): Promise<React.JSX.Element> {
  const { address } = await params;
  const { demo } = await searchParams;

  // The synthetic fixture is a dev and test aid only. Production serves real baked wallets.
  const isDemoAllowed = process.env.NODE_ENV !== "production";
  if (demo === "1" && isDemoAllowed) {
    const demoParsed = reportSchema.parse(demoReport);
    const model = toSlideViewModel(demoParsed, slideExtrasSchema.parse(demoExtras));
    return (
      <main id="main" className={`${fontVariables} font-sans`}>
        <a href="#slide-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-text focus:p-3 focus:text-bg">
          Skip to the slide
        </a>
        <Deck model={model} cardModel={cardModelForReport(demoParsed)} regretChart={regretChartFor(demoParsed.extras)} />
      </main>
    );
  }

  return (
    <main id="main" className={`${fontVariables} flex flex-1 flex-col font-sans`}>
      <ReportRunner address={address} sampleWallets={realSampleProvenance()?.n} />
    </main>
  );
}

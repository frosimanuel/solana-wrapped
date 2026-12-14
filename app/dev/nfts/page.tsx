import { notFound } from "next/navigation";
import { Deck } from "@/components/slides/Deck";
import demoReport from "@/fixtures/report/demo-report.json";
import { cardModelForReport } from "@/lib/card/slide-model";
import { reportSchema } from "@/lib/report/types";
import { syntheticNftCollectorExtras } from "@/lib/slides/dev-samples";
import { toSlideViewModel } from "@/lib/slides/view-model";

// Dev-only: the demo deck with a SYNTHETIC NFT collector wallet, opened on the NFT screen. 404 in production.
export default function DevNftsPage(): React.JSX.Element {
  if (process.env.NODE_ENV === "production") notFound();
  const report = reportSchema.parse(demoReport);
  const model = toSlideViewModel(report, syntheticNftCollectorExtras());
  return (
    <>
      <div style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 100, textAlign: "center", fontFamily: "monospace", fontSize: 10, background: "#b00", color: "#fff", pointerEvents: "none" }}>
        SYNTHETIC NFT collector, dev only
      </div>
      <Deck model={model} cardModel={cardModelForReport(report)} initialKey="nfts" />
    </>
  );
}

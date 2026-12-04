import { notFound } from "next/navigation";
import { Deck } from "@/components/slides/Deck";
import f5FZf from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import fFKey from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import f28K7 from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import fHfzG from "@/fixtures/report/HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS.json";
import { cardModelForReport } from "@/lib/card/slide-model";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel, type SlideViewModel } from "@/lib/slides/view-model";

// Dev-only: the real Deck for a baked fixture. `?w=5FZf|FKey|28K7|HfzG` picks the wallet, `&at=<slide key>` opens on
// that screen. With no `w` it lists each deck's keys as plain text. 404 in production (screen lanes shoot here).
const FIXTURES: Readonly<Record<string, unknown>> = { "5FZf": f5FZf, FKey: fFKey, "28K7": f28K7, HfzG: fHfzG };
const WALLET_IDS = Object.keys(FIXTURES);

function reportFor(id: string): Report {
  return reportSchema.parse(FIXTURES[id]);
}

function modelFor(id: string): SlideViewModel {
  return toSlideViewModel(reportFor(id));
}

type Param = string | string[] | undefined;
function first(value: Param): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function DevDeckPage({ searchParams }: { readonly searchParams: Promise<Record<string, Param>> }): Promise<React.JSX.Element> {
  if (process.env.NODE_ENV === "production") notFound();
  const params = await searchParams;
  const w = first(params.w);
  if (w === undefined || !WALLET_IDS.includes(w)) {
    return (
      <main style={{ padding: 16, fontFamily: "monospace", color: "#fff", background: "#111", minHeight: "100vh" }}>
        <h1>/dev/deck</h1>
        <p>Open one with ?w=&lt;id&gt;&amp;at=&lt;key&gt;.</p>
        {WALLET_IDS.map((id) => {
          const model = modelFor(id);
          return (
            <section key={id}>
              <h2>
                {id} ({model.shape}, {model.slides.length} screens)
              </h2>
              <p>{model.slides.map((s) => s.key).join(", ")}</p>
            </section>
          );
        })}
      </main>
    );
  }
  return <Deck model={modelFor(w)} cardModel={cardModelForReport(reportFor(w))} initialKey={first(params.at)} />;
}

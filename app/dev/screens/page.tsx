import Link from "next/link";
import { notFound } from "next/navigation";
import { Deck } from "@/components/slides/Deck";
import f5FZf from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { reportSchema } from "@/lib/report/types";
import { SAMPLE_KEYS, sampleFor } from "@/lib/slides/dev-samples";
import { toSlideViewModel } from "@/lib/slides/view-model";

// Dev-only: one real screen in the real stage, from sample views, for the four keys no baked deck reaches. `?at=<key>`.
// 404 in production. Not wallet data, so a label says so.
type Param = string | string[] | undefined;
function first(value: Param): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function DevScreensPage({ searchParams }: { readonly searchParams: Promise<Record<string, Param>> }): Promise<React.JSX.Element> {
  if (process.env.NODE_ENV === "production") notFound();
  const params = await searchParams;
  const at = first(params.at);
  const view = at === undefined ? null : sampleFor(at);
  if (view === null) {
    return (
      <main style={{ padding: 16, fontFamily: "monospace", color: "#fff", background: "#111", minHeight: "100vh" }}>
        <h1>/dev/screens</h1>
        <p>SAMPLE DATA, dev only. Open one with ?at=&lt;key&gt;.</p>
        <ul>
          {SAMPLE_KEYS.map((key) => (
            <li key={key}>
              <Link href={`/dev/screens?at=${key}`}>{key}</Link>
            </li>
          ))}
        </ul>
      </main>
    );
  }
  const base = toSlideViewModel(reportSchema.parse(f5FZf));
  const model = { ...base, slides: [view], fields: base.fields.slice(0, 1) };
  return (
    <>
      <div style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 100, textAlign: "center", fontFamily: "monospace", fontSize: 10, background: "#b00", color: "#fff", pointerEvents: "none" }}>
        SAMPLE DATA, dev only
      </div>
      <Deck model={model} />
    </>
  );
}

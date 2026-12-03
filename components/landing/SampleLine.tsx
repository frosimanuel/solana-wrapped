import { asStyle } from "@/components/landing/beat-style";
import { sampleLineFor } from "@/components/landing/sample-line";
import exampleReport from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { BEATS } from "@/lib/motion/beats";
import { atStyle } from "@/lib/motion/delays";
import { reportSchema } from "@/lib/report/types";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";

const parsed = reportSchema.safeParse(exampleReport);
const SAMPLE = parsed.success && parsed.data.address === EXAMPLE_WALLET_ADDRESS ? sampleLineFor(parsed.data) : null;

/** The sample line, fading in at `sampleStartMs`. Renders nothing when the baked report has no moment to show. */
export function SampleLine(): React.JSX.Element | null {
  if (SAMPLE === null) return null;
  return (
    <p
      data-slot="landing-sample"
      data-m="fade"
      title={SAMPLE.title}
      style={asStyle(atStyle(BEATS.landing.sampleStartMs, BEATS.landing.sampleFadeMs))}
      className="max-w-[36ch] border-t border-rule pt-3 text-meta text-ink-2"
    >
      {SAMPLE.text}
    </p>
  );
}

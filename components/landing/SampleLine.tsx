import { sampleLineFor } from "@/components/landing/sample-line";
import exampleReport from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { reportSchema } from "@/lib/report/types";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";

const parsed = reportSchema.safeParse(exampleReport);
const SAMPLE = parsed.success && parsed.data.address === EXAMPLE_WALLET_ADDRESS ? sampleLineFor(parsed.data) : null;

/** The sample line is readable from the first paint. Renders nothing when the baked report has no moment to show. */
export function SampleLine(): React.JSX.Element | null {
  if (SAMPLE === null) return null;
  return (
    <p
      data-slot="landing-sample"
      title={SAMPLE.title}
      className="type-footer max-w-[36ch] border-t border-ink/30 pt-3"
    >
      {SAMPLE.text}
    </p>
  );
}

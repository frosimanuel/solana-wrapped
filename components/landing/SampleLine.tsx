import { sampleLineFor } from "@/components/landing/sample-line";
import exampleReport from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { reportSchema } from "@/lib/report/types";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";

const parsed = reportSchema.safeParse(exampleReport);
const SAMPLE = parsed.success && parsed.data.address === EXAMPLE_WALLET_ADDRESS ? sampleLineFor(parsed.data) : null;

/**
 * The sample line is readable from the first paint. `lead` (W1.7: the rest of the landing subline) opens the block and
 * always shows; the example wallet's moment follows it, and is left out when the baked report has no moment to show.
 */
export function SampleLine({ lead = null }: { readonly lead?: string | null }): React.JSX.Element | null {
  const hasLead = lead !== null && lead !== "";
  if (SAMPLE === null && !hasLead) return null;
  return (
    <div data-slot="landing-sample-block" className="type-footer flex max-w-[36ch] flex-col gap-1 border-t border-ink/30 pt-3">
      {hasLead ? <p data-slot="landing-receipts">{lead}</p> : null}
      {SAMPLE === null ? null : (
        <p data-slot="landing-sample" title={SAMPLE.title}>
          {SAMPLE.text}
        </p>
      )}
    </div>
  );
}

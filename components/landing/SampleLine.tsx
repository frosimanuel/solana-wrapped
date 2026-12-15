import Link from "next/link";
import type { DemoPick } from "@/components/landing/demo-wallets";
import { sampleLineFor } from "@/components/landing/sample-line";
import exampleReport from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { reportSchema } from "@/lib/report/types";
import { EXAMPLE_WALLET_ADDRESS, EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";

const parsed = reportSchema.safeParse(exampleReport);
const SAMPLE = parsed.success && parsed.data.address === EXAMPLE_WALLET_ADDRESS ? sampleLineFor(parsed.data) : null;

/**
 * The real example at reading size, directly under the form: one tap opens that wallet's baked deck. The sentence is the
 * example report's own card moment (`sampleLineFor`), never a typed figure. It is the landing's first `/w/` link, so it
 * shows only while the example wallet is in the served demo pool (D-085: a landing `/w/` link is a bare pool wallet, never
 * one that would start a paid job). No moment or no pool wallet, no block.
 */
export function SampleLine({ pool }: { readonly pool: readonly DemoPick[] }): React.JSX.Element | null {
  const isServed = pool.some((pick) => pick.address === EXAMPLE_WALLET_ADDRESS);
  if (SAMPLE === null || !isServed) return null;
  return (
    <Link
      href={EXAMPLE_WALLET_HREF}
      title={SAMPLE.title}
      data-testid="landing-example"
      data-slot="landing-example"
      className="landing-example flex max-w-[480px] flex-col gap-1 py-1 pl-3"
    >
      <span data-slot="landing-example-eyebrow" className="type-tag">
        A real wallet <span className="opacity-70">· {SAMPLE.shortAddress}</span>
      </span>
      <span data-slot="landing-sample" className="type-sentence text-pretty">
        {SAMPLE.text}{" "}
        <span aria-hidden="true" className="landing-example-arrow">
          →
        </span>
      </span>
    </Link>
  );
}

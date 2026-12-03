import type { Report } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

export interface SampleLine {
  readonly text: string;
  /** Provenance, shown as the title attribute: whose report, which window, where the figure comes from. */
  readonly title: string;
}

/**
 * The landing's one sample line (motion.md section 6, Landing): the baked example wallet's own card moment with its
 * short address. It adds no number: the moment is the view model's string, the same one the card slide shows.
 * Returns null when the report has no moment to show; the landing then leaves the line out.
 */
export function sampleLineFor(report: Report): SampleLine | null {
  const vm = toSlideViewModel(report);
  const card = vm.slides.find((slide) => slide.key === "card");
  const data = card?.data ?? null;
  if (data === null) return null;
  const moment = data.moment.trim();
  if (moment === "") return null;
  return {
    text: `Example wallet ${vm.shortAddress}. ${moment}`,
    title: `From the saved report for the example wallet ${vm.shortAddress}, ${data.period}, UTC. The same line is on its card. Open the example to see how every figure is built.`,
  };
}

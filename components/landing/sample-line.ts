import type { Report } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

export interface SampleLine {
  /** The card moment, reworded for a stranger's wallet: its leading "You" taken off, every figure untouched. */
  readonly text: string;
  /** The wallet's short address, from the view model ("5FZf...ftiJ"). */
  readonly shortAddress: string;
  /** Provenance, shown as the title attribute: whose report, which window, where the figure comes from. */
  readonly title: string;
}

/** The card moment speaks to the wallet's owner ("You sold…"); on the landing it is someone else's wallet. */
const SECOND_PERSON_LEAD = /^you\s+(\S)/i;

function forAStranger(moment: string): string {
  return moment.replace(SECOND_PERSON_LEAD, (_whole, first: string) => first.toUpperCase());
}

/**
 * The landing's real example (motion.md section 6, Landing): the baked example wallet's own card moment. It adds no
 * number: the sentence is the view model's string, the same one the card slide shows, with only its leading "You" taken
 * off (the reader is not that wallet's owner). Every figure in it therefore changes when the report does.
 * Returns null when the report has no moment to show; the landing then leaves the example out.
 */
export function sampleLineFor(report: Report): SampleLine | null {
  const vm = toSlideViewModel(report);
  const card = vm.slides.find((slide) => slide.key === "card");
  const data = card?.data ?? null;
  if (data === null) return null;
  const moment = data.moment.trim();
  if (moment === "") return null;
  return {
    text: forAStranger(moment),
    shortAddress: vm.shortAddress,
    title: `From the saved report for the example wallet ${vm.shortAddress}, ${data.period}, UTC. The same line is on its card. Open the example to see how every figure is built.`,
  };
}

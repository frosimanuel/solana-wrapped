import { TradeSlide } from "@/components/slides/TradeSlide";
import type { BiggestWinSlide as View } from "@/lib/slides/view-model";

export function BiggestWinSlide({ view }: { readonly view: View }): React.JSX.Element {
  return <TradeSlide view={view} kind="win" />;
}

import { TradeSlide } from "@/components/slides/TradeSlide";
import type { BiggestLossSlide as View } from "@/lib/slides/view-model";

export function BiggestLossSlide({ view }: { readonly view: View }): React.JSX.Element {
  return <TradeSlide view={view} kind="loss" />;
}

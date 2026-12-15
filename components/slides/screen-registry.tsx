import type { NewSlideKey, SlideView } from "@/lib/slides/view-model";
import { N1_RENDERERS } from "@/components/slides/screens/n1";
import { N2_RENDERERS } from "@/components/slides/screens/n2";
import { N3_RENDERERS } from "@/components/slides/screens/n3";
import { UTILITY_RENDERERS } from "@/components/slides/screens/utility";

/**
 * The screens added in Wave C. One entry per key. Each screen lane owns one file under `components/slides/screens/`
 * (n1, n2, n3) and adds its lines there; this file only spreads them, and Deck.tsx is never touched for a new screen.
 * A key with no entry renders nothing (an empty frame), so every key the view model can emit must have an entry before
 * main is pushed.
 */
type NewView<K extends NewSlideKey> = Extract<SlideView, { key: K }>;

export type ScreenRenderers = { readonly [K in NewSlideKey]?: (view: NewView<K>) => React.ReactNode };

export const SCREEN_RENDERERS: ScreenRenderers = { ...N1_RENDERERS, ...N2_RENDERERS, ...N3_RENDERERS, ...UTILITY_RENDERERS };

export function renderNewScreen(view: Extract<SlideView, { key: NewSlideKey }>): React.ReactNode {
  const render = SCREEN_RENDERERS[view.key] as ((v: typeof view) => React.ReactNode) | undefined;
  if (render === undefined) return null;
  return render(view);
}

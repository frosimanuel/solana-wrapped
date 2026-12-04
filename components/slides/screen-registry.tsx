import type { NewSlideKey, SlideView } from "@/lib/slides/view-model";

/**
 * The screens added in Wave C. One entry per key; a screen lane adds its line and its import here and touches nothing else
 * in Deck.tsx. A key with no entry renders nothing (an empty frame), and the deck selector never lists a screen whose
 * builder is missing, so a missing entry only shows while a lane is mid-flight.
 *
 *   quiz: (view) => <QuizScreen view={view} />,
 */
type NewView<K extends NewSlideKey> = Extract<SlideView, { key: K }>;

export type ScreenRenderers = { readonly [K in NewSlideKey]?: (view: NewView<K>) => React.ReactNode };

export const SCREEN_RENDERERS: ScreenRenderers = {};

export function renderNewScreen(view: Extract<SlideView, { key: NewSlideKey }>): React.ReactNode {
  const render = SCREEN_RENDERERS[view.key] as ((v: typeof view) => React.ReactNode) | undefined;
  if (render === undefined) return null;
  return render(view);
}

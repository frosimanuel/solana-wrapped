// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { PersonaSlide } from "@/components/slides/PersonaSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { SCREEN_RENDERERS } from "@/components/slides/screen-registry";
import { PHASE_START_MS } from "@/lib/motion/phases";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type PersonaSlide as PersonaView } from "@/lib/slides/view-model";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function personaView(): PersonaView {
  const report = reportSchema.parse(mihaoJson);
  const slide = toSlideViewModel(report, report.extras!).slides.find((s) => s.key === "persona");
  if (!slide || slide.key !== "persona") throw new Error("persona missing");
  return slide;
}
const view = personaView();

function advance(ms: number): void {
  act(() => void vi.advanceTimersByTime(ms));
}
function root(c: HTMLElement): HTMLElement {
  return c.querySelector<HTMLElement>("[data-testid=persona]")!;
}

describe("PersonaSlide v3", () => {
  it("is registered, so no real deck renders an empty frame for persona", () => {
    expect(SCREEN_RENDERERS.persona).toBeTypeOf("function");
  });

  it("shows the archetype title unchanged, in the display face, and the why from the view", () => {
    const { container } = render(<PersonaSlide view={view} />);
    const title = container.querySelector(".type-display-word");
    expect(title?.textContent).toBe(view.data!.archetype.title);
    expect(container.textContent).toContain(view.data!.why);
    expect(container.textContent).toContain(view.setup);
  });

  it("holds the title back until the loud beat and shows it at once when settled (reduced motion)", () => {
    const { container, unmount } = render(
      <SettleProvider>
        <PersonaSlide view={view} />
      </SettleProvider>,
    );
    const title = (): HTMLElement => container.querySelector<HTMLElement>(".type-display-word")!;
    expect(title().style.opacity).toBe("0");
    advance(PHASE_START_MS.reveal + 50);
    expect(title().style.opacity).toBe("1");
    unmount();
    const settled = render(
      <SettleProvider settled>
        <PersonaSlide view={view} />
      </SettleProvider>,
    );
    expect(settled.container.querySelector<HTMLElement>(".type-display-word")!.style.opacity).toBe("1");
    expect(settled.container.querySelector<HTMLElement>(".type-display-word")!.style.transition).toBe("none");
  });

  it("draws nothing as SVG and uses no green or teal inline", () => {
    const { container } = render(
      <SettleProvider settled>
        <PersonaSlide view={view} />
      </SettleProvider>,
    );
    expect(container.querySelector("svg")).toBeNull();
    expect(root(container).outerHTML).not.toMatch(/green|lime|teal/i);
  });

  it("renders nothing when the view has no data", () => {
    const { container } = render(<PersonaSlide view={{ ...view, data: null }} />);
    expect(container.textContent).toBe("");
  });
});

// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Aura } from "@/components/stage/Aura";
import { REDUCE_MOTION_KEY, useMotionPreference } from "@/components/stage/use-motion-preference";

/**
 * React #418 regression: the landing's Aura rendered `data-motion="live"` on the server and `"still"` on the first
 * client render whenever the device asked for reduced motion or the viewer had turned motion off. The first client
 * render must match the server HTML; the real preference arrives right after hydration.
 */

function stubReducedMotion(matches: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

/** The server has no matchMedia and no storage: render the HTML the way Next.js would, before the browser exists. */
function serverHtml(): string {
  vi.stubGlobal("matchMedia", undefined);
  window.localStorage.clear();
  return renderToString(<Aura field="night" />);
}

interface Hydrated {
  readonly container: HTMLElement;
  readonly hydrationErrors: readonly string[];
  readonly root: Root;
}

async function hydrate(html: string): Promise<Hydrated> {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.appendChild(container);
  const hydrationErrors: string[] = [];
  const consoleError = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    hydrationErrors.push(args.map(String).join(" "));
  });
  let root: Root | undefined;
  await act(async () => {
    root = hydrateRoot(container, <Aura field="night" />, {
      onRecoverableError: (error) => hydrationErrors.push(String(error)),
    });
  });
  consoleError.mockRestore();
  if (root === undefined) throw new Error("hydrateRoot did not run");
  return { container, hydrationErrors, root };
}

function motionOf(container: HTMLElement): string | null {
  return container.querySelector("[data-testid='aura']")?.getAttribute("data-motion") ?? null;
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("useMotionPreference hydrates without a mismatch (React #418)", () => {
  it("the server renders motion on", () => {
    expect(serverHtml()).toContain('data-motion="live"');
  });

  it("device reduced motion: no hydration error, and the Aura settles right after", async () => {
    const html = serverHtml();
    stubReducedMotion(true);
    const { container, hydrationErrors, root } = await hydrate(html);
    expect(hydrationErrors).toEqual([]);
    expect(motionOf(container)).toBe("still");
    act(() => root.unmount());
  });

  it("motion turned off in the Method drawer (saved in storage): no hydration error, and the Aura settles", async () => {
    const html = serverHtml();
    stubReducedMotion(false);
    window.localStorage.setItem(REDUCE_MOTION_KEY, "1");
    const { container, hydrationErrors, root } = await hydrate(html);
    expect(hydrationErrors).toEqual([]);
    expect(motionOf(container)).toBe("still");
    act(() => root.unmount());
  });

  it("no preference: stays live", async () => {
    const html = serverHtml();
    stubReducedMotion(false);
    const { container, hydrationErrors, root } = await hydrate(html);
    expect(hydrationErrors).toEqual([]);
    expect(motionOf(container)).toBe("live");
    act(() => root.unmount());
  });
});

describe("useMotionPreference on a client-only mount (the deck)", () => {
  function Probe({ id }: { readonly id: string }): React.JSX.Element {
    const { reduced, toggle } = useMotionPreference();
    return (
      <button type="button" data-testid={id} data-reduced={String(reduced)} onClick={toggle}>
        toggle
      </button>
    );
  }

  it("reads the real preference on the first render, so screens mount settled", () => {
    stubReducedMotion(true);
    const { getByTestId } = render(<Probe id="a" />);
    expect(getByTestId("a").getAttribute("data-reduced")).toBe("true");
  });

  it("one toggle reaches every user of the hook and is saved", () => {
    stubReducedMotion(false);
    const { getByTestId } = render(
      <>
        <Probe id="a" />
        <Probe id="b" />
      </>,
    );
    act(() => getByTestId("a").click());
    expect(getByTestId("a").getAttribute("data-reduced")).toBe("true");
    expect(getByTestId("b").getAttribute("data-reduced")).toBe("true");
    expect(window.localStorage.getItem(REDUCE_MOTION_KEY)).toBe("1");
    act(() => getByTestId("b").click());
    expect(getByTestId("a").getAttribute("data-reduced")).toBe("false");
    expect(window.localStorage.getItem(REDUCE_MOTION_KEY)).toBe("0");
  });
});

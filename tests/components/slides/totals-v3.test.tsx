// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PHASE_START_MS } from "@/lib/motion/phases";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { TotalsSlide } from "@/components/slides/TotalsSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type SlideView } from "@/lib/slides/view-model";

vi.mock("@/lib/art/manifest", async (importOriginal) =>
  (await import("../../helpers/art-all-generated")).allArtGenerated(await importOriginal<typeof import("@/lib/art/manifest")>()),
);

type Totals = Extract<SlideView, { key: "totals" }>;

function baseView(): Totals {
  const report = reportSchema.parse(mihaoJson);
  const slide = toSlideViewModel(report, report.extras).slides.find((s) => s.key === "totals");
  if (!slide || slide.key !== "totals" || slide.data === null) throw new Error("totals slide missing");
  return slide;
}
function withData(patch: Partial<NonNullable<Totals["data"]>>): Totals {
  const v = baseView();
  return { ...v, data: { ...(v.data as NonNullable<Totals["data"]>), ...patch } };
}
function mount(view: Totals, settled = false) {
  return render(
    <SettleProvider settled={settled}>
      <TotalsSlide view={view} />
    </SettleProvider>,
  );
}
function labels(c: HTMLElement): string[] {
  return Array.from(c.querySelectorAll(".kit-receipt-rows li")).map((li) => li.firstElementChild?.textContent ?? "");
}
function advance(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("TotalsSlide v3 (direction section 8, screen 2)", () => {
  it("shows the setup line from the view model and the hero through WrappedHero", () => {
    const v = baseView();
    const { container } = mount(v, true);
    expect(container.textContent).toContain(v.setup);
    expect(container.querySelector(".type-hero")?.textContent).toBe(v.hero?.text);
    expect(container.querySelector("p.font-display")).toBeNull();
  });

  it("draws the receipt on the receipt paper variable with the six rows in order, top token as the total", () => {
    const v = baseView();
    const { container } = mount(v, true);
    // R4-06: the base view's hero is the volume, so the Volume row is not drawn a second time.
    expect(labels(container).slice(0, 4)).toEqual(["Trades", "Tokens", "Days traded", "Fees"]);
    const receipt = container.querySelector<HTMLElement>(".kit-receipt");
    expect(receipt?.style.getPropertyValue("--kit-paper")).toBe("var(--receipt-paper)");
    expect(container.querySelector(".kit-receipt-total")?.textContent).toContain(v.data?.topToken?.symbol ?? "never");
  });

  it("R4-06: keeps the Volume row when the hero is something else", () => {
    const v = baseView();
    const other = { ...v, hero: { ...v.hero!, text: "12" } };
    const { container } = mount(other, true);
    expect(labels(container)).toContain("Volume");
    expect(labels(mount(v, true).container)).not.toContain("Volume");
  });

  it("reads fees from feesText: 'not counted' when unknown, never $0", () => {
    const { container } = mount(withData({ feesText: "not counted" }), true);
    const fees = Array.from(container.querySelectorAll(".kit-receipt-rows li")).find((li) => li.firstElementChild?.textContent === "Fees");
    expect(fees?.lastElementChild?.textContent).toBe("not counted");
    expect(container.querySelector(".kit-receipt")?.textContent).not.toMatch(/\$0(?![.\d])/);
  });

  it("drops the failed row when unknown instead of zeroing it, and the receipt still stands (thin)", () => {
    const { container } = mount(withData({ failedText: null }), true);
    expect(labels(container)).not.toContain("Failed, fee paid");
    expect(labels(container).length).toBeGreaterThanOrEqual(4);
  });

  it("without a top token the trades count becomes the total line", () => {
    const v = baseView();
    const { container } = mount(withData({ topToken: null, tradeCount: v.data?.tradeCount ?? "1" }), true);
    expect(labels(container)).not.toContain("Trades");
    expect(container.querySelector(".kit-receipt-total")?.firstElementChild?.textContent).toBe("Trades");
  });

  it("prints the rows stepped: hidden through setup and beat, running at reveal, shown when settled", () => {
    const { container } = mount(baseView());
    const print = (): string | null => container.querySelector(".totals-receipt")?.getAttribute("data-print") ?? null;
    expect(print()).toBe("wait");
    advance(PHASE_START_MS.beat + 50);
    expect(print()).toBe("wait");
    advance(PHASE_START_MS.reveal - PHASE_START_MS.beat);
    expect(print()).toBe("run");
    cleanup();
    const settled = mount(baseView(), true);
    expect(settled.container.querySelector(".totals-receipt")?.getAttribute("data-print")).toBe("done");
  });

  it("steps the print 120 ms per row in the stylesheet", () => {
    const css = readFileSync("components/slides/totals-receipt.css", "utf8");
    expect(css).toMatch(/li:nth-child\(2\) \{ animation-delay: 120ms; \}/);
    expect(css).toMatch(/li:nth-child\(3\) \{ animation-delay: 240ms; \}/);
    expect(css).toMatch(/steps\(1, end\)/);
  });

  it("keeps a red ring stack decorative and bleeding off the right edge", () => {
    const { container } = mount(baseView(), true);
    const ring = container.querySelector(".totals-ring");
    expect(ring?.closest("[aria-hidden='true']")).not.toBeNull();
    expect(readFileSync("components/slides/totals-receipt.css", "utf8")).toMatch(/\.totals-ring \{[^}]*right: -9rem/);
  });

  it("keeps the window caveat on the slide and the source line off it", () => {
    const v = baseView();
    const { container } = render(
      <SettleProvider settled>
        <TotalsSlide view={v} truncatedAt="November 13" />
      </SettleProvider>,
    );
    expect(container.textContent).toContain("Covers January 1 to November 13 only.");
    // R4b: a cut report covers a stretch, not the year, so the receipt title says so.
    expect(container.textContent).not.toContain("Your year, itemized");
    expect(container.textContent).toContain("Your stretch, itemized");
    expect(container.textContent).not.toContain(v.source);
  });

  // R2-11: at 375x667 the disclosure sat under the receipt, under the MORE fade. It now sits under the setup line.
  it("puts the cut disclosure right under the setup line, in small meta type, above the receipt", () => {
    const v = baseView();
    const line = "Covers January 1 to January 5: we stop reading a wallet at 5,000 transactions.";
    const { container } = render(
      <SettleProvider settled>
        <TotalsSlide view={v} truncatedAt="January 5" truncatedLine={line} />
      </SettleProvider>,
    );
    const cut = container.querySelector<HTMLElement>("[data-testid='totals-cut']");
    expect(cut?.textContent).toBe(line);
    expect(cut?.className).toContain("text-meta");
    const setup = container.querySelector<HTMLElement>(".totals-setup");
    expect(cut?.previousElementSibling).toBe(setup);
    const receipt = container.querySelector<HTMLElement>(".totals-receipt");
    expect(cut!.compareDocumentPosition(receipt!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.textContent?.split(line)).toHaveLength(2);
  });

  it("a full-year report has no cut line", () => {
    const { container } = render(
      <SettleProvider settled>
        <TotalsSlide view={baseView()} />
      </SettleProvider>,
    );
    expect(container.querySelector("[data-testid='totals-cut']")).toBeNull();
  });

  it("uses no hex literals, no old HeroNumber and no banned word in the component or its stylesheet", () => {
    const files = ["components/slides/TotalsSlide.tsx", "components/slides/totals-receipt.css"].map((f) => readFileSync(f, "utf8"));
    for (const src of files) {
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(src).not.toMatch(/Spotify/i);
      expect(src).not.toContain("HeroNumber");
    }
  });
});

describe("Totals v3 (RS1): art layers, a screen's own placeholders", () => {
  it("draws the totals hero and the receipt-paper overlay as aria-hidden ArtLayers", () => {
    const { container } = mount(baseView(), true);
    const hero = container.querySelector('img[data-art="totals.hero"]');
    const overlay = container.querySelector('img[data-art="totals.overlay-1"]');
    expect(hero?.getAttribute("aria-hidden")).toBe("true");
    expect(overlay?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("Totals: the Perps line when the small print is not in the deck", () => {
  it("renders the view's perpsLine once under the receipt, and nothing without one", () => {
    const line = "You also traded perps on Jupiter: 7 transactions.";
    const { container } = mount(withData({ perpsLine: line }), true);
    const shown = container.querySelectorAll('[data-testid="totals-perps"]');
    expect(shown).toHaveLength(1);
    expect(shown[0]?.textContent).toBe(line);
    expect(container.textContent?.split("traded perps").length).toBe(2);
    cleanup();
    const plain = mount(baseView(), true).container;
    expect(plain.querySelector('[data-testid="totals-perps"]')).toBeNull();
  });
});

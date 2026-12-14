// @vitest-environment jsdom
// NFTS, night field: how many NFTs the wallet holds now. The data is SYNTHETIC.
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NftsSlide } from "@/components/slides/NftsSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import type { NftsSlide as View } from "@/lib/slides/view-model";

function viewOf(top: boolean): View {
  return {
    key: "nfts",
    label: "NFTs",
    headline: "NFTs in this wallet",
    subline: "Counted today. Airdrops count too.",
    source: "src",
    provenance: { summary: "", entries: [] },
    punchlines: [{ id: "nfts-some-of-them", text: top ? "17 of the 42 NFTs here are Mad Lads. The rest keep them company." : "42 NFTs sit in this wallet right now.", tone: "neutral", priority: 1, isFallback: false, pool: "nfts" }],
    emptyText: null,
    thin: false,
    setup: "Not everything in here is a token.",
    hero: { text: "42", chars: 2, countTo: null, format: { kind: "fixed" }, tag: "NFTs in this wallet now" },
    data: { count: 42, compressed: 30, collections: 6, topCollection: top ? { name: "Mad Lads", count: 17 } : null, asOfLabel: "December 14" },
  };
}
afterEach(cleanup);
function mount(view: View): HTMLElement {
  return render(
    <SettleProvider settled>
      <NftsSlide view={view} />
    </SettleProvider>,
  ).container;
}

describe("NFTS", () => {
  it("shows the setup, the count as the hero, its tag and the punchline", () => {
    const v = viewOf(true);
    const c = mount(v);
    expect(c.textContent).toContain(v.setup);
    expect(c.querySelector(".type-hero")?.textContent).toBe("42");
    expect(c.textContent).toContain(v.hero!.tag);
    expect(c.querySelector("[data-nfts-punchline]")?.textContent).toBe(v.punchlines[0]!.text);
  });
  it("names the top collection with its count when there is one", () => {
    const c = mount(viewOf(true));
    expect(c.querySelector("[data-nfts-top]")?.textContent).toContain("Mad Lads");
    expect(c.querySelector("[data-nfts-top]")?.textContent).toContain("17");
  });
  it("has no top-collection row without one", () => {
    expect(mount(viewOf(false)).querySelector("[data-nfts-top]")).toBeNull();
  });
  it("renders nothing without data", () => {
    const c = mount({ ...viewOf(false), data: null });
    expect(c.textContent).toBe("");
  });
});

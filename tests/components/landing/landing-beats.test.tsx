// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import { Landing } from "@/components/landing/Landing";
import { sampleLineFor } from "@/components/landing/sample-line";
import fixture from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { BEATS } from "@/lib/motion/beats";
import { reportSchema } from "@/lib/report/types";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";
import { toSlideViewModel } from "@/lib/slides/view-model";

afterEach(cleanup);

function staged(container: HTMLElement, text: string): HTMLElement {
  const el = Array.from(container.querySelectorAll<HTMLElement>("[data-m]")).find((e) => e.textContent?.trim() === text);
  if (el === undefined) throw new Error(`no staged element with text ${text}`);
  return el;
}

function delayOf(el: HTMLElement): string {
  return el.style.getPropertyValue("--d");
}

describe("landing beats (motion.md section 6, Landing)", () => {
  it("stages every element at its beats.ts time, and nothing else holds a number", () => {
    const { container } = render(<Landing />);
    const b = BEATS.landing;
    const nav = container.querySelector<HTMLElement>("header[data-m]");
    expect(nav?.getAttribute("data-m")).toBe("fade");
    expect(delayOf(nav as HTMLElement)).toBe("0");
    expect((nav as HTMLElement).style.getPropertyValue("--dur")).toBe(`${b.navFadeMs}ms`);
    const sub = staged(container, "The sale you made too early, the tokens that died, and what it all came to.");
    expect(delayOf(sub)).toBe(String(b.subStartMs));
    expect(delayOf(container.querySelector<HTMLElement>("[data-slot=landing-form]") as HTMLElement)).toBe(String(b.formStartMs));
  });

  it("keeps one h1 that still reads as the one sentence", () => {
    render(<Landing />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Your Solana year");
  });

  it("keeps the attribution out of the staging: it is there from the first frame", () => {
    const { container } = render(<Landing />);
    const link = screen.getByLabelText(ATTRIBUTION_TEXT);
    expect(link.closest("[data-m]")).toBeNull();
    expect(container.querySelector("footer")?.contains(link)).toBe(true);
  });

  it("sits in the Stage over the Backdrop (invariant 1, Band replaced), and imports no motion library", () => {
    const { container } = render(<Landing />);
    expect(container.querySelector("[data-testid=stage-root]")).not.toBeNull();
    expect(container.querySelector("[data-testid=backdrop]")).not.toBeNull();
    for (const file of ["Landing.tsx", "SampleLine.tsx", "sample-line.ts"]) {
      const source = readFileSync(`components/landing/${file}`, "utf8");
      expect(source).not.toMatch(/from "motion|from "framer-motion|motion\/react/);
      expect(source).not.toMatch(/(?<![\w-])\d{3,}\s*ms\b/);
    }
  });
});

describe("the sample line", () => {
  const report = reportSchema.parse(fixture);
  const vm = toSlideViewModel(report);
  const card = vm.slides.find((s) => s.key === "card");
  const moment = card?.data !== null && card?.data !== undefined && "moment" in card.data ? card.data.moment : "";

  it("is the baked example wallet's own card moment, with the wallet's short address", () => {
    const line = sampleLineFor(report);
    expect(moment.length).toBeGreaterThan(0);
    expect(line?.text).toContain(moment);
    expect(line?.text).toContain(vm.shortAddress);
    expect(line?.text).not.toMatch(/Spotify/i);
  });

  it("carries its provenance in the title attribute: wallet, window, and where the figure comes from", () => {
    const line = sampleLineFor(report);
    expect(line?.title).toContain(report.address === EXAMPLE_WALLET_ADDRESS ? vm.shortAddress : "never");
    expect(line?.title).toMatch(/Jan 1 to .*UTC|January 1 to/);
    expect(line?.title).toMatch(/baked|saved/i);
  });

  it("renders in the landing, fading in at sampleStartMs over sampleFadeMs", () => {
    const { container } = render(<Landing />);
    const el = container.querySelector<HTMLElement>("[data-slot=landing-sample]");
    expect(el?.getAttribute("data-m")).toBe("fade");
    expect(delayOf(el as HTMLElement)).toBe(String(BEATS.landing.sampleStartMs));
    expect((el as HTMLElement).style.getPropertyValue("--dur")).toBe(`${BEATS.landing.sampleFadeMs}ms`);
    expect(el?.getAttribute("title")).toBe(sampleLineFor(report)?.title);
    expect(el?.textContent).toContain(vm.shortAddress);
  });

  it("is left out, not faked, when the report has no card moment", () => {
    const empty = { ...report, sections: [] } as unknown as typeof report;
    const line = sampleLineFor(empty);
    expect(line === null || !line.text.includes("mihao")).toBe(true);
  });

  it("adds no number of its own: every digit group is already in the view model's strings", () => {
    const line = sampleLineFor(report);
    const allowed = JSON.stringify(vm);
    const digitGroups = (line?.text ?? "").match(/\d[\d,.]*/g) ?? [];
    for (const group of digitGroups) expect(allowed).toContain(group);
  });

  it("keeps the attribution and the data note in the Stage footer, outside the scroll area, unstaged", () => {
    const { container } = render(<Landing />);
    const scroll = container.querySelector("[data-slot='landing-scroll']");
    const footer = container.querySelector<HTMLElement>("[data-slot='landing-footer']");
    expect(scroll).not.toBeNull();
    expect(footer).not.toBeNull();
    expect((footer as HTMLElement).querySelector("[data-slot='landing-attribution']")).not.toBeNull();
    expect((footer as HTMLElement).textContent).toContain("Not financial advice");
    expect((scroll as HTMLElement).contains(footer)).toBe(false);
    expect((footer as HTMLElement).querySelector("[data-m]")).toBeNull();
    expect(container.querySelector("[data-testid='stage']")?.contains(footer)).toBe(true);
  });
});

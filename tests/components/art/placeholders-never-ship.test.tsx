// @vitest-environment jsdom
// D-066: in a production build an art id outside GENERATED_IDS renders nothing; development keeps the labeled placeholders.
import { cleanup, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Landing } from "@/components/landing/Landing";
import { Deck } from "@/components/slides/Deck";
import { LoadingState } from "@/components/slides/states";
import { ArtLayer } from "@/components/art/ArtLayer";
import { createArtPreloader } from "@/components/art/useArtPreload";
import { Burst } from "@/components/kit/Burst";
import { Comet } from "@/components/kit/Comet";
import { DotGrid } from "@/components/kit/DotGrid";
import { RingStack } from "@/components/kit/RingStack";
import { Scribble } from "@/components/kit/Scribble";
import { Tombstone } from "@/components/kit/Tombstone";
import { ART_ASSETS, artVisible } from "@/lib/art/manifest";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { readFileSync } from "node:fs";
import path from "node:path";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/components/wallet/WalletProvider", () => ({
  WalletProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

/** A labeled placeholder URL: `/art/<dir>/ph-<name>.webp`. */
const PH_URL = /\/art\/[a-z0-9-]+\/ph-/;

beforeEach(() => window.localStorage.setItem("sw:reduce-motion", "1"));
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  window.localStorage.clear();
});

function bakedModel(address: string): ReturnType<typeof toSlideViewModel> {
  const file = path.resolve(process.cwd(), "fixtures/report", `${address}.json`);
  return toSlideViewModel(reportSchema.parse(JSON.parse(readFileSync(file, "utf8"))));
}

function kitMarkup(): string {
  return renderToStaticMarkup(
    <div>
      <Comet />
      <RingStack />
      <Burst />
      <DotGrid />
      <Scribble kind="underline" />
      <Scribble kind="loop" />
      <Tombstone symbol="WIF" livedLabel="lived 4 days" dateLabel="Mar 3" />
    </div>,
  );
}

describe("D-066 art gate", () => {
  it("is open in development and closed in production for an id outside GENERATED_IDS", () => {
    expect(artVisible("intro.hero")).toBe(true);
    vi.stubEnv("NODE_ENV", "production");
    expect(artVisible("intro.hero")).toBe(false);
  });

  it("production: ArtLayer and every kit shape render no image and no placeholder text", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(renderToStaticMarkup(<ArtLayer id="intro.hero" />)).toBe("");
    const html = kitMarkup();
    expect(html).not.toMatch(PH_URL);
    expect(html).not.toContain("PLACEHOLDER");
    expect(html).not.toContain("<img");
  });

  it("development: the same shapes still show the labeled placeholders", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(renderToStaticMarkup(<ArtLayer id="intro.hero" />)).toContain("ph-hero.webp");
    const html = kitMarkup();
    expect(html).toContain("ph-comet.webp");
    expect(html).toContain("ph-tomb.webp");
    expect(html).toContain("ph-dots.webp");
  });

  it("production: the preloader requests nothing for ids that render nothing", () => {
    vi.stubEnv("NODE_ENV", "production");
    const created: string[] = [];
    const preload = createArtPreloader(() => {
      const img = { src: "" };
      created.push("img");
      return img;
    });
    preload("intro");
    expect(created).toEqual([]);
  });

  it("production: the landing and the loading state carry no ph- URL and no PLACEHOLDER", () => {
    vi.stubEnv("NODE_ENV", "production");
    const landing = render(<Landing />).container.innerHTML;
    expect(landing).not.toMatch(PH_URL);
    expect(landing).not.toContain("PLACEHOLDER");
    cleanup();
    const loading = render(<LoadingState counts={{ transactions: 12 }} activeLine={1} />).container.innerHTML;
    expect(loading).not.toMatch(PH_URL);
    expect(loading).not.toContain("PLACEHOLDER");
  });

  it("development: the landing still shows a labeled placeholder", () => {
    vi.stubEnv("NODE_ENV", "development");
    const landing = render(<Landing />).container.innerHTML;
    expect(landing).toMatch(PH_URL);
  });

  it("every manifest asset follows the gate", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(ART_ASSETS.every((a) => !artVisible(a.id))).toBe(true);
  });

  for (const address of BAKED_DEMO_WALLETS) {
    it(`production: every slide of ${address.slice(0, 4)} has no ph- URL and no PLACEHOLDER`, () => {
      vi.stubEnv("NODE_ENV", "production");
      const model = bakedModel(address);
      const { container } = render(<Deck model={model} />);
      for (let i = 0; i < model.slides.length; i += 1) {
        const html = container.innerHTML;
        expect(html, `slide ${model.slides[i]?.key}`).not.toMatch(PH_URL);
        expect(html, `slide ${model.slides[i]?.key}`).not.toContain("PLACEHOLDER");
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
      }
    });
  }

  it("development: a baked deck shows a placeholder on at least one slide", () => {
    vi.stubEnv("NODE_ENV", "development");
    const { container } = render(<Deck model={bakedModel(BAKED_DEMO_WALLETS[0] ?? "")} />);
    expect(container.innerHTML).toMatch(PH_URL);
  });
});

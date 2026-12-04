// @vitest-environment jsdom
// D-068: an art id outside GENERATED_IDS renders nothing in every environment (development, test, production).
// Only /dev/art passes allowPlaceholder to see the labeled placeholders. This file never narrows: every test runs per env.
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
import { ART_ASSETS, GENERATED_IDS, artVisible } from "@/lib/art/manifest";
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

const ENVS = ["development", "test", "production"] as const;

describe("D-068 art gate", () => {
  it("every manifest id is a placeholder today, so none is visible without the /dev/art opt-in", () => {
    expect(GENERATED_IDS.size).toBe(0);
  });

  for (const env of ENVS) {
    describe(`NODE_ENV=${env}`, () => {
      beforeEach(() => vi.stubEnv("NODE_ENV", env));

      it("artVisible is false for an id outside GENERATED_IDS and true only with the explicit placeholder opt-in", () => {
        expect(artVisible("intro.hero")).toBe(false);
        expect(artVisible("intro.hero", true)).toBe(true);
      });

      it("every manifest asset follows the gate", () => {
        expect(ART_ASSETS.every((a) => !artVisible(a.id))).toBe(true);
      });

      it("ArtLayer and every kit shape render no image and no placeholder text", () => {
        expect(renderToStaticMarkup(<ArtLayer id="intro.hero" />)).toBe("");
        const html = kitMarkup();
        expect(html).not.toMatch(PH_URL);
        expect(html).not.toContain("PLACEHOLDER");
        expect(html).not.toContain("<img");
      });

      it("ArtLayer shows the labeled placeholder only with allowPlaceholder (the /dev/art page)", () => {
        expect(renderToStaticMarkup(<ArtLayer id="intro.hero" allowPlaceholder />)).toContain("ph-hero.webp");
      });

      it("the preloader requests nothing for ids that render nothing", () => {
        const created: string[] = [];
        const preload = createArtPreloader(() => {
          const img = { src: "" };
          created.push("img");
          return img;
        });
        preload("intro");
        expect(created).toEqual([]);
      });

      it("the landing and the loading state carry no ph- URL and no PLACEHOLDER", () => {
        const landing = render(<Landing />).container.innerHTML;
        expect(landing).not.toMatch(PH_URL);
        expect(landing).not.toContain("PLACEHOLDER");
        cleanup();
        const loading = render(<LoadingState counts={{ transactions: 12 }} activeLine={1} />).container.innerHTML;
        expect(loading).not.toMatch(PH_URL);
        expect(loading).not.toContain("PLACEHOLDER");
      });

      for (const address of BAKED_DEMO_WALLETS) {
        it(`every slide of ${address.slice(0, 4)} has no ph- URL, no PLACEHOLDER and no art image`, () => {
          const model = bakedModel(address);
          const { container } = render(<Deck model={model} />);
          for (let i = 0; i < model.slides.length; i += 1) {
            const html = container.innerHTML;
            expect(html, `slide ${model.slides[i]?.key}`).not.toMatch(PH_URL);
            expect(html, `slide ${model.slides[i]?.key}`).not.toContain("PLACEHOLDER");
            expect(container.querySelector("img[data-art]"), `slide ${model.slides[i]?.key}`).toBeNull();
            window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
          }
        });
      }
    });
  }
});

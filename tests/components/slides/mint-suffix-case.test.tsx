// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { Tombstone } from "@/components/kit";
import { TokenLabel, splitMintSuffix } from "@/components/kit/TokenLabel";
import { CardSlide } from "@/components/slides/CardSlide";
import { IntroSlide } from "@/components/slides/IntroSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { cardModelForReport } from "@/lib/card/slide-model";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel, type CardSlide as CardView, type IntroSlide as IntroView } from "@/lib/slides/view-model";

afterEach(cleanup);

/**
 * Base58 is case-sensitive. The uppercasing styles (`.type-display-word`, `.kit-tomb-sym`, `.type-tag`) must never
 * touch a mint fragment: "T*RD EB8y" keeps "EB8y" (D-067 uppercases the ticker only), and every short address keeps
 * its case. jsdom loads no CSS, so the tests pin the `normal-case` opt-out on the element that holds the text.
 */
const WALLETS = [
  "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
  "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
  "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
  "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS",
] as const;

function report(address: string): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")) as unknown);
}

function holderOf(container: HTMLElement, text: string): HTMLElement {
  const holder = Array.from(container.querySelectorAll<HTMLElement>("*")).find((el) => el.children.length === 0 && (el.textContent ?? "").trim() === text);
  if (holder === undefined) throw new Error(`no element holds exactly "${text}"`);
  return holder;
}

describe("a mint suffix keeps its case inside an uppercasing style", () => {
  it("splits a disambiguating mint suffix off the ticker, and nothing else", () => {
    expect(splitMintSuffix("T*RD EB8y")).toEqual({ ticker: "T*RD", suffix: "EB8y" });
    expect(splitMintSuffix("SI")).toEqual({ ticker: "SI", suffix: null });
    expect(splitMintSuffix("ÜBERCAT")).toEqual({ ticker: "ÜBERCAT", suffix: null });
  });

  it("TokenLabel puts the suffix in a normal-case span", () => {
    const { container } = render(
      <p className="type-display-word">
        <TokenLabel text="T*RD EB8y" />
      </p>,
    );
    expect(container.textContent).toBe("T*RD EB8y");
    expect(holderOf(container, "EB8y").className).toContain("normal-case");
  });

  it("a tombstone for 28K7's T*RD EB8y keeps the suffix case", () => {
    const { container } = render(<Tombstone symbol="T*RD EB8y" livedLabel="Quiet after your trade" dateLabel="October 6" />);
    expect(holderOf(container, "EB8y").className).toContain("normal-case");
  });
});

describe("the short address keeps its real case on every baked wallet", () => {
  for (const address of WALLETS) {
    it(`${address.slice(0, 4)}: intro and card`, () => {
      const r = report(address);
      const vm = toSlideViewModel(r);
      const intro = vm.slides.find((s): s is IntroView => s.key === "intro");
      if (intro === undefined || intro.data === null) throw new Error("no intro");
      const a = render(
        <SettleProvider settled>
          <IntroSlide view={intro} />
        </SettleProvider>,
      );
      expect(holderOf(a.container, intro.data.shortAddress).className).toContain("normal-case");
      cleanup();
      const card = vm.slides.find((s): s is CardView => s.key === "card");
      if (card === undefined || card.data === null) throw new Error("no card");
      const model = cardModelForReport(r);
      const b = render(
        <SettleProvider settled>
          <CardSlide view={card} model={model} />
        </SettleProvider>,
      );
      expect(holderOf(b.container, model.handle).className).toContain("normal-case");
    });
  }
});

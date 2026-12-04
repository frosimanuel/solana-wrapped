// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { CardSlide } from "@/components/slides/CardSlide";
import { IntroSlide } from "@/components/slides/IntroSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { cardModelForReport } from "@/lib/card/slide-model";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel, type CardSlide as CardView, type IntroSlide as IntroView } from "@/lib/slides/view-model";

afterEach(cleanup);

/**
 * A Solana address is case-sensitive base58: "5FZF...FTIJ" is a different (and invalid) address from "5FZf...ftiJ".
 * The tag style (`.type-tag`, app/globals.css) uppercases its text, so the short address inside it must opt out with
 * `normal-case`. jsdom loads no CSS, so the test pins the opt-out on the element that holds the address.
 */
const ADDRESS = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";

function report(): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${ADDRESS}.json`, "utf8")) as unknown);
}

function addressHolder(container: HTMLElement, short: string): HTMLElement {
  const holder = Array.from(container.querySelectorAll<HTMLElement>("*")).find(
    (el) => el.children.length === 0 && (el.textContent ?? "").trim() === short,
  );
  if (holder === undefined) throw new Error(`no element holds exactly "${short}"`);
  return holder;
}

describe("the short address keeps its real case (base58 is case-sensitive)", () => {
  it("intro: the address sits in its own normal-case element", () => {
    const view = toSlideViewModel(report()).slides.find((s): s is IntroView => s.key === "intro");
    if (view === undefined || view.data === null) throw new Error("no intro");
    const { container } = render(
      <SettleProvider settled>
        <IntroSlide view={view} />
      </SettleProvider>,
    );
    expect(addressHolder(container, view.data.shortAddress).className).toContain("normal-case");
  });

  it("card: the address sits in its own normal-case element", () => {
    const r = report();
    const view = toSlideViewModel(r).slides.find((s): s is CardView => s.key === "card");
    if (view === undefined || view.data === null) throw new Error("no card");
    const model = cardModelForReport(r);
    const { container } = render(
      <SettleProvider settled>
        <CardSlide view={view} model={model} />
      </SettleProvider>,
    );
    expect(addressHolder(container, model.handle).className).toContain("normal-case");
  });
});

// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import hfzgJson from "@/fixtures/report/HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS.json";
import { TotalsSlide } from "@/components/slides/TotalsSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type TotalsSlide as TotalsView } from "@/lib/slides/view-model";

afterEach(cleanup);

// R4a, measured with Playwright on /dev/deck: HfzG's receipt (count hero "11 trades", 6 rows and a total) ran 74 px past
// a 1280x800 screen, so the total line sat below the fold; a cut line adds about 44 px. The count hero filled the 240px
// cap. Totals caps its hero at 17svh and tightens its gaps on screens up to 820px tall (jsdom cannot lay out, so the
// classes and the rule are pinned; the measurement script is in the lead's scratchpad).
function totals(): TotalsView {
  const report = reportSchema.parse(hfzgJson);
  return toSlideViewModel(report, report.extras).slides.find((s) => s.key === "totals") as TotalsView;
}

describe("the receipt fits a 1280x800 screen", () => {
  it("the hero size rule takes a per-screen cap, 240px by default", () => {
    expect(readFileSync("app/globals.css", "utf8")).toMatch(/font-size: min\(var\(--hero-max, 240px\), 30svh,/);
  });
  it("Totals sets that cap to 17svh on its hero", () => {
    const { container } = render(
      <SettleProvider settled>
        <TotalsSlide view={totals()} />
      </SettleProvider>,
    );
    const hero = container.querySelector(".type-hero");
    expect(hero?.closest(".totals-hero")).not.toBeNull();
    expect(readFileSync("components/slides/totals-receipt.css", "utf8")).toMatch(/\.totals-hero \{[^}]*--hero-max: 17svh/);
  });
  it("Totals tightens its gaps on screens up to 820px tall", () => {
    const { container } = render(
      <SettleProvider settled>
        <TotalsSlide view={totals()} />
      </SettleProvider>,
    );
    expect(container.firstElementChild?.className).toContain("[@media(max-height:820px)]:gap-4");
  });
});

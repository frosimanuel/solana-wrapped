// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import { RegretChart } from "@/components/kit/RegretChart";
import { regretSourceLine, WhatIfSlide } from "@/components/slides/WhatIfSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { reportSchema } from "@/lib/report/types";
import { regretChartFor, type RegretChartView } from "@/lib/slides/regret-chart";
import { toSlideViewModel, type SlideView } from "@/lib/slides/view-model";

afterEach(cleanup);

type WhatIf = Extract<SlideView, { key: "what-if" }>;

function whatIf(json: unknown): { readonly view: WhatIf; readonly chart: RegretChartView | null } {
  const report = reportSchema.parse(json);
  const view = toSlideViewModel(report, report.extras).slides.find((s) => s.key === "what-if");
  if (view === undefined || view.key !== "what-if") throw new Error("what-if missing");
  return { view, chart: regretChartFor(report.extras) };
}

describe("WhatIfSlide with the regret chart (mihao, settled)", () => {
  it("draws the chart with the two labels, the slide's sentence as its label, and the hero unchanged", () => {
    const { view, chart } = whatIf(mihaoJson);
    const { getByTestId, container } = render(
      <SettleProvider settled>
        <WhatIfSlide view={view} regretChart={chart} />
      </SettleProvider>,
    );
    const el = getByTestId("regret-chart");
    expect(el.getAttribute("role")).toBe("img");
    expect(el.getAttribute("aria-label")).toBe(view.data?.hero);
    expect(getByTestId("regret-sale-label").textContent).toBe("You sold · Nov 10");
    expect(getByTestId("regret-peak-label").textContent).toBe("12x · Nov 15");
    expect(container.textContent).toContain("$9,672");
    expect(container.textContent).toContain("Daily closes from the CoinGecko onchain API.");
    // No axis numbers, no new figure: the chart's text is the two labels only.
    expect(el.textContent).toBe("You sold · Nov 1012x · Nov 15");
    // Settled: the final frame at once, no transition.
    expect(getByTestId("regret-peak-dot").style.transition).toBe("none");
    expect(getByTestId("regret-peak-dot").style.transform).toContain("scale(1)");
    expect(getByTestId("regret-ghost")).toBeTruthy();
    expect(getByTestId("regret-band")).toBeTruthy();
  });

  it("without a chart the slide renders as before (sale tag line, no chart)", () => {
    const { view } = whatIf(mihaoJson);
    const { queryByTestId, container } = render(
      <SettleProvider settled>
        <WhatIfSlide view={view} />
      </SettleProvider>,
    );
    expect(queryByTestId("regret-chart")).toBeNull();
    expect(container.textContent).toContain("Sold MIHAO November 10");
  });

  it("a chart for another sale is not drawn beside this one", () => {
    const { view, chart } = whatIf(mihaoJson);
    if (chart === null) throw new Error("chart expected");
    const { queryByTestId } = render(
      <SettleProvider settled>
        <WhatIfSlide view={view} regretChart={{ ...chart, saleDate: "2026-11-09" }} />
      </SettleProvider>,
    );
    expect(queryByTestId("regret-chart")).toBeNull();
  });

  it("a wallet with no stored series gets no chart", () => {
    expect(whatIf(fkeyJson).chart).toBeNull();
  });
});

describe("RegretChart motion", () => {
  it("before the reveal nothing is drawn; transitions run line, hold, then ghost", () => {
    const { chart } = whatIf(mihaoJson);
    if (chart === null) throw new Error("chart expected");
    const { getByTestId } = render(<RegretChart chart={chart} ariaLabel="x" endLabel="12x" shown={false} settled={false} />);
    expect(getByTestId("regret-peak-dot").style.transform).toContain("scale(0)");
    expect(getByTestId("regret-peak-label").style.opacity).toBe("0");
  });
});

describe("the long-tail line", () => {
  it("names the missing coin page for a pool-only token", () => {
    const { chart } = whatIf(mihaoJson);
    if (chart === null) throw new Error("chart expected");
    expect(regretSourceLine({ ...chart, coinId: null })).toBe(
      "MIHAO has no CoinGecko coin page. This is its pool, day by day, from the CoinGecko onchain API.",
    );
    expect(regretSourceLine(chart)).toBe("Daily closes from the CoinGecko onchain API.");
  });
});

// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EndRow } from "@/components/slides/EndRow";
import { UtilitySlide } from "@/components/slides/UtilitySlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type UtilitySlide as View } from "@/lib/slides/view-model";

afterEach(cleanup);

const ADDRESS = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";

function utilityView(): View {
  const report = reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${ADDRESS}.json`, "utf8")));
  const view = toSlideViewModel(report).slides.find((s) => s.key === "utility");
  if (view === undefined || view.key !== "utility") throw new Error("no utility screen");
  return view;
}

describe("UtilitySlide", () => {
  it("shows the headline and five links, export first, each a keyboard-reachable anchor to this wallet's page", () => {
    render(
      <SettleProvider settled>
        <UtilitySlide view={utilityView()} />
      </SettleProvider>,
    );
    expect(screen.getByRole("heading", { name: "Your year doesn't end here." })).toBeTruthy();
    const list = screen.getByRole("list", { name: "What you can do with your report" });
    const links = within(list).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      `/w/${ADDRESS}/export`,
      `/w/${ADDRESS}/ask`,
      `/vs?a=${ADDRESS}`,
      `/w/${ADDRESS}/receipt`,
      `/w/${ADDRESS}/books`,
    ]);
    // Anchors with an href are in the tab order; nothing on the screen sets a negative tabindex.
    for (const a of links) expect(a.getAttribute("tabindex")).toBeNull();
    expect(links[0]?.textContent).toContain("Take all your data");
    expect(links[1]?.textContent).toContain("Ask any AI where your money went");
  });

  it("puts each example line under its link, as text the report already shows", () => {
    const view = utilityView();
    render(
      <SettleProvider settled>
        <UtilitySlide view={view} />
      </SettleProvider>,
    );
    const examples = screen.getAllByText((_, el) => el?.getAttribute("data-slot") === "utility-example").map((el) => el.textContent);
    expect(examples).toEqual(view.data.rows.map((r) => r.example).filter((e) => e !== null));
  });

  it("hosts the end row: the footer's row (with its second Challenge a friend) steps aside, Replay comes here", () => {
    render(
      <SettleProvider settled>
        <UtilitySlide view={utilityView()} />
        <EndRow onWatchAgain={() => {}} />
      </SettleProvider>,
    );
    expect(screen.queryByTestId("end-actions")).toBeNull();
    const end = screen.getByTestId("end-actions-utility");
    expect(within(end).getByRole("button", { name: "Replay" })).toBeTruthy();
    expect(within(end).getByRole("link", { name: "Try another wallet" }).getAttribute("href")).toBe("/?focus=address");
    expect(screen.getAllByRole("link", { name: /Challenge a friend/ })).toHaveLength(1);
  });
});

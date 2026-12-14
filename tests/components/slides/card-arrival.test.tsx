// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CardArrival } from "@/components/slides/CardArrival";
import { EndRow } from "@/components/slides/EndRow";
import { SettleProvider } from "@/components/stage/SettleProvider";

afterEach(cleanup);

describe("CardArrival", () => {
  it("waits for T0 to run the accent while keeping the face in the box", () => {
    const { container, rerender } = render(
      <SettleProvider active={false}>
        <CardArrival><p>face</p></CardArrival>
      </SettleProvider>,
    );
    const card = container.querySelector("[data-slot=card-arrival]");
    expect(card?.contains(screen.getByText("face"))).toBe(true);
    expect(card?.getAttribute("data-run")).toBe("false");
    rerender(
      <SettleProvider active>
        <CardArrival><p>face</p></CardArrival>
      </SettleProvider>,
    );
    expect(card?.getAttribute("data-run")).toBe("true");
  });

  it("presents the same face in the settled path used by the deck's motion toggle", () => {
    const { container } = render(
      <SettleProvider settled>
        <CardArrival>face</CardArrival>
      </SettleProvider>,
    );
    const card = container.querySelector("[data-slot=card-arrival]");
    expect(card?.getAttribute("data-settled")).toBe("true");
    expect(card?.textContent).toBe("face");
  });
});

describe("End row", () => {
  it("renders controls without staging them behind the card animation", () => {
    render(<EndRow onWatchAgain={() => {}} />);
    expect(screen.getByTestId("end-actions").hasAttribute("data-run")).toBe(false);
    expect(screen.getByRole("button", { name: "Replay" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Try another wallet" }).getAttribute("href")).toBe("/?focus=address");
  });
});

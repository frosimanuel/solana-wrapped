// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { useScreenActive, useSettled, useSettleSignal } from "@/components/stage/use-settle";

afterEach(cleanup);

function Probe(): React.JSX.Element {
  return (
    <p data-testid="probe">
      {String(useSettled())}|{String(useScreenActive())}|{useSettleSignal()}
    </p>
  );
}

describe("settle hooks", () => {
  it("have safe defaults outside a provider", () => {
    render(<Probe />);
    expect(screen.getByTestId("probe").textContent).toBe("false|true|0");
  });
  it("read the provider values", () => {
    render(
      <SettleProvider settled active={false} signal={3}>
        <Probe />
      </SettleProvider>,
    );
    expect(screen.getByTestId("probe").textContent).toBe("true|false|3");
  });
  it("provider defaults are settled=false, active=true, signal=0", () => {
    render(
      <SettleProvider>
        <Probe />
      </SettleProvider>,
    );
    expect(screen.getByTestId("probe").textContent).toBe("false|true|0");
  });
  it("updates when the signal increments", () => {
    const { rerender } = render(
      <SettleProvider signal={0}>
        <Probe />
      </SettleProvider>,
    );
    rerender(
      <SettleProvider settled signal={1}>
        <Probe />
      </SettleProvider>,
    );
    expect(screen.getByTestId("probe").textContent).toBe("true|true|1");
  });
});

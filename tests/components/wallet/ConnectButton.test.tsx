// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConnectButtonView } from "@/components/wallet/ConnectButton";
import { routeForAddress, shortenAddress } from "@/components/wallet/address-display";

const ADDRESS = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

afterEach(cleanup);

describe("shortenAddress", () => {
  it("keeps the first 4 and last 4 characters", () => {
    expect(shortenAddress(ADDRESS)).toBe(`${ADDRESS.slice(0, 4)}...${ADDRESS.slice(-4)}`);
  });
});

describe("routeForAddress", () => {
  it("maps a valid account address to /w/<address>", () => {
    expect(routeForAddress(ADDRESS)).toBe(`/w/${ADDRESS}`);
  });
  it("returns null for something that is not a Solana address", () => {
    expect(routeForAddress("nope")).toBeNull();
  });
});

describe("ConnectButtonView", () => {
  const noop = vi.fn();

  it("shows No wallet found with a Phantom link when nothing is installed", () => {
    render(<ConnectButtonView wallets={[]} address={null} onConnect={noop} onDisconnect={noop} />);
    expect(screen.getByText("No wallet found")).toBeTruthy();
    const link = screen.getByRole("link", { name: /phantom/i });
    expect(link.getAttribute("href")).toBe("https://phantom.app");
  });

  it("lists installed wallets and connects the one clicked", () => {
    const onConnect = vi.fn();
    render(
      <ConnectButtonView
        wallets={[{ name: "Phantom", icon: "" }, { name: "Solflare", icon: "" }]}
        address={null}
        onConnect={onConnect}
        onDisconnect={noop}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /solflare/i }));
    expect(onConnect).toHaveBeenCalledWith("Solflare");
  });

  it("shows the short address and a disconnect button when connected", () => {
    const onDisconnect = vi.fn();
    render(<ConnectButtonView wallets={[]} address={ADDRESS} onConnect={noop} onDisconnect={onDisconnect} />);
    expect(screen.getByText(shortenAddress(ADDRESS))).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /disconnect/i }));
    expect(onDisconnect).toHaveBeenCalled();
  });
});

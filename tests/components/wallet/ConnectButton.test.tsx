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

  // R3-04: with no wallet detected the headline is "Connect wallet" (it opens the Phantom page); the install link is a small hint.
  it("headlines Connect wallet with a small Phantom hint when nothing is installed", () => {
    render(<ConnectButtonView wallets={[]} address={null} onConnect={noop} onDisconnect={noop} />);
    expect(screen.queryByText("No wallet found")).toBeNull();
    const connect = screen.getByRole("link", { name: "Connect wallet" });
    expect(connect.getAttribute("href")).toBe("https://phantom.app");
    expect(screen.getByText(/works with phantom/i)).toBeTruthy();
    // One link: the hint is plain text, not a second "Get Phantom" call to action.
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("keeps the no-wallet status compact so it sits beside the submit button, not on a full-width row", () => {
    const { container } = render(<ConnectButtonView wallets={[]} address={null} onConnect={noop} onDisconnect={noop} />);
    const status = container.querySelector("[data-slot='wallet-status']");
    expect(status?.className).toContain("inline-flex");
    expect(status?.className).not.toContain("w-full");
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

describe("ConnectButtonView design system", () => {
  const noop = vi.fn();
  const OFF_SYSTEM = /(^|\s)(text-sm|text-text-2|text-loss)(\s|$)/;
  const wallets = [{ name: "Phantom" }] as never;

  it("uses only the meta type style and ink-2 in every state, with the error as a plain meta line", () => {
    const views = [
      <ConnectButtonView key="a" wallets={[]} address={null} onConnect={noop} onDisconnect={noop} />,
      <ConnectButtonView key="b" wallets={[]} address={null} isMobile pageUrl="https://x.test/" onConnect={noop} onDisconnect={noop} />,
      <ConnectButtonView key="c" wallets={wallets} address={null} error="Connection was cancelled." onConnect={noop} onDisconnect={noop} />,
      <ConnectButtonView key="d" wallets={wallets} address={ADDRESS} testNetworkOnly onConnect={noop} onDisconnect={noop} />,
    ];
    for (const view of views) {
      const { container, unmount } = render(view);
      for (const el of Array.from(container.querySelectorAll("[class]"))) {
        expect(el.getAttribute("class")).not.toMatch(OFF_SYSTEM);
      }
      unmount();
    }
    render(<ConnectButtonView wallets={wallets} address={null} error="Connection was cancelled." onConnect={noop} onDisconnect={noop} />);
    expect(screen.getByRole("alert").className).toBe("text-meta");
  });
});

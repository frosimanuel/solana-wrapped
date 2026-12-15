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

  it("shows a quiet Connect wallet trigger with a one-line hint and no dialog until it is clicked", () => {
    render(<ConnectButtonView wallets={[]} address={null} onConnect={noop} onDisconnect={noop} />);
    expect(screen.getByRole("button", { name: "Connect wallet" })).toBeTruthy();
    expect(screen.getByText(/phantom, solflare, backpack and more/i)).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("with no wallet at all the dialog says so and lists the five install links on a desktop", () => {
    render(<ConnectButtonView wallets={[]} address={null} onConnect={noop} onDisconnect={noop} />);
    fireEvent.click(screen.getByRole("button", { name: "Connect wallet" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText(/no wallet found in this browser/i)).toBeTruthy();
    expect(screen.getByText(/paste any address/i)).toBeTruthy();
    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual([
      expect.stringContaining("Phantom"),
      expect.stringContaining("Solflare"),
      expect.stringContaining("Backpack"),
      expect.stringContaining("Glow"),
      expect.stringContaining("Nightly"),
    ]);
    expect(links[0]?.getAttribute("href")).toBe("https://phantom.com");
    expect(links[0]?.getAttribute("rel")).toBe("noopener noreferrer");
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
    fireEvent.click(screen.getByRole("button", { name: "Connect wallet" }));
    fireEvent.click(screen.getByRole("button", { name: /solflare/i }));
    expect(onConnect).toHaveBeenCalledWith("Solflare");
  });

  it("maps each registered wallet to a button with its name and icon, ahead of the install rows", () => {
    render(
      <ConnectButtonView
        wallets={[{ name: "Acme", icon: "data:image/svg+xml;base64,AAAA" }, { name: "Zed", icon: "data:image/svg+xml;base64,BBBB" }]}
        address={null}
        onConnect={noop}
        onDisconnect={noop}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Connect wallet" }));
    const acme = screen.getByRole("button", { name: /acme/i });
    const zed = screen.getByRole("button", { name: /zed/i });
    expect(acme.querySelector("img")?.getAttribute("src")).toBe("data:image/svg+xml;base64,AAAA");
    expect(zed.querySelector("img")?.getAttribute("src")).toBe("data:image/svg+xml;base64,BBBB");
    expect(screen.queryByText(/no wallet found/i)).toBeNull();
  });

  it("while connecting: the clicked row is aria-busy, every wallet button is disabled, the dialog stays open", () => {
    render(
      <ConnectButtonView
        wallets={[{ name: "Acme", icon: "" }, { name: "Zed", icon: "" }]}
        address={null}
        connecting="Acme"
        open
        onConnect={noop}
        onDisconnect={noop}
      />,
    );
    const acme = screen.getByRole("button", { name: /acme/i });
    expect(acme.getAttribute("aria-busy")).toBe("true");
    expect(acme.textContent).toContain("Connecting…");
    expect((acme as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: /zed/i }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("on a phone Phantom and Solflare open in their app and the rest install", () => {
    render(<ConnectButtonView wallets={[]} address={null} isMobile pageUrl="https://x.test/p" open onConnect={noop} onDisconnect={noop} />);
    const phantom = screen.getByRole("link", { name: /phantom/i });
    expect(phantom.getAttribute("href")).toContain("https://phantom.com/ul/browse/");
    expect(phantom.textContent).toContain("Open in app");
    expect(screen.getByRole("link", { name: /solflare/i }).getAttribute("href")).toContain("https://solflare.com/ul/v1/browse/");
    expect(screen.getByRole("link", { name: /backpack/i }).getAttribute("href")).toBe("https://backpack.app");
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
      <ConnectButtonView key="a" wallets={[]} address={null} open onConnect={noop} onDisconnect={noop} />,
      <ConnectButtonView key="b" wallets={[]} address={null} open isMobile pageUrl="https://x.test/" onConnect={noop} onDisconnect={noop} />,
      <ConnectButtonView key="c" wallets={wallets} address={null} open error="Connection was cancelled." onConnect={noop} onDisconnect={noop} />,
      <ConnectButtonView key="d" wallets={wallets} address={ADDRESS} testNetworkOnly onConnect={noop} onDisconnect={noop} />,
    ];
    for (const view of views) {
      const { unmount } = render(view);
      for (const el of Array.from(document.body.querySelectorAll("[class]"))) {
        expect(el.getAttribute("class")).not.toMatch(OFF_SYSTEM);
      }
      unmount();
    }
    render(<ConnectButtonView wallets={wallets} address={null} open error="Connection was cancelled." onConnect={noop} onDisconnect={noop} />);
    expect(screen.getByRole("alert").className).toBe("text-meta");
  });
});

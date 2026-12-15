// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { getWallets } from "@wallet-standard/app";
import type { Wallet } from "@wallet-standard/base";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

import { ConnectButton } from "@/components/wallet/ConnectButton";
import { WalletProvider } from "@/components/wallet/WalletProvider";

const A = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const B = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";

type Listener = (props: { accounts?: readonly unknown[] }) => void;

function fakeWallet(chains: readonly string[], address = A) {
  const listeners = new Set<Listener>();
  const account = (addr: string) => ({ address: addr, publicKey: new Uint8Array(32), chains, features: [] });
  const wallet = {
    version: "1.0.0",
    name: "FakeWallet",
    icon: "data:image/svg+xml;base64,AAAA",
    chains: ["solana:mainnet", "solana:devnet"],
    accounts: [],
    features: {
      "standard:connect": { version: "1.0.0", connect: async () => ({ accounts: [account(address)] }) },
      "standard:disconnect": { version: "1.0.0", disconnect: async () => undefined },
      "standard:events": {
        version: "1.0.0",
        on: (_event: "change", listener: Listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
      },
    },
  } as unknown as Wallet;
  return {
    wallet,
    switchTo: (addr: string) => listeners.forEach((l) => l({ accounts: [account(addr)] })),
  };
}

let unregister: (() => void) | null = null;
function install(w: Wallet): void {
  unregister = getWallets().register(w);
}

function setUserAgent(ua: string): void {
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue(ua);
}

beforeEach(() => push.mockReset());
afterEach(() => {
  cleanup();
  unregister?.();
  unregister = null;
  vi.restoreAllMocks();
});

async function connectFlow(chains: readonly string[]) {
  const fake = fakeWallet(chains);
  install(fake.wallet);
  const ui = (
    <WalletProvider>
      <ConnectButton />
    </WalletProvider>
  );
  const view = render(ui);
  fireEvent.click(await screen.findByRole("button", { name: "Connect wallet" }));
  fireEvent.click(await screen.findByRole("button", { name: /FakeWallet/ }));
  await screen.findByText("9WzD...AWWM");
  return { fake, view, ui };
}

describe("ConnectButton flow", () => {
  it("navigates exactly once per connect, and not again when the landing page mounts again (Back)", async () => {
    const { view } = await connectFlow(["solana:mainnet"]);
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    expect(push).toHaveBeenCalledWith(`/w/${A}`);
    // Back to the landing page: the button remounts while the wallet is still connected.
    view.rerender(
      <WalletProvider>
        <div />
      </WalletProvider>,
    );
    push.mockClear();
    view.rerender(
      <WalletProvider>
        <ConnectButton />
      </WalletProvider>,
    );
    expect(push).not.toHaveBeenCalled();
  });

  it("does not navigate on mount when a wallet is already connected; offers a View your report link", async () => {
    const { view } = await connectFlow(["solana:mainnet"]);
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    push.mockClear();
    view.rerender(
      <WalletProvider>
        <ConnectButton key="remounted" />
      </WalletProvider>,
    );
    expect(push).not.toHaveBeenCalled();
    const link = await screen.findByRole("link", { name: /view your report/i });
    expect(link.getAttribute("href")).toBe(`/w/${A}`);
  });

  it("on a test network: shows the one-line notice, keeps the connection, does not navigate", async () => {
    await connectFlow(["solana:devnet"]);
    expect(screen.getByText(/mainnet only/i)).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: /view your report/i }).getAttribute("href")).toBe(`/w/${A}`);
  });

  it("switching accounts in the wallet updates the address and does not navigate", async () => {
    const { fake } = await connectFlow(["solana:mainnet"]);
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    push.mockClear();
    act(() => fake.switchTo(B));
    await screen.findByText("FKey...c4ND");
    expect(push).not.toHaveBeenCalled();
  });
});

describe("ConnectButton while disconnected", () => {
  it("does not navigate while disconnected", async () => {
    install(fakeWallet(["solana:mainnet"]).wallet);
    render(
      <WalletProvider>
        <ConnectButton />
      </WalletProvider>,
    );
    // The wallet is registered but never connected: the button offers to connect.
    fireEvent.click(await screen.findByRole("button", { name: "Connect wallet" }));
    await screen.findByRole("button", { name: /FakeWallet/ });
    // Let any mount effects settle before asserting.
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByRole("link", { name: /view your report/i })).toBeNull();
    expect(push).not.toHaveBeenCalled();
  });
});

describe("ConnectButton reads the Wallet Standard registry", () => {
  it("two registered Solana wallets become two picker rows with their icons; a non-Solana wallet is left out", async () => {
    const backpack = { ...fakeWallet(["solana:mainnet"]).wallet, name: "Backpack", icon: "data:image/svg+xml;base64,QkFDSw==" } as Wallet;
    const glow = { ...fakeWallet(["solana:mainnet"]).wallet, name: "Glow", icon: "data:image/svg+xml;base64,R0xPVw==" } as Wallet;
    const evmOnly = { ...fakeWallet(["eip155:1"]).wallet, name: "EvmOnly", chains: ["eip155:1"] } as unknown as Wallet;
    const offs = [backpack, glow, evmOnly].map((w) => getWallets().register(w));
    try {
      render(
        <WalletProvider>
          <ConnectButton />
        </WalletProvider>,
      );
      fireEvent.click(await screen.findByRole("button", { name: "Connect wallet" }));
      const rows = await screen.findAllByRole("button", { name: /Detected/ });
      expect(rows.map((row) => row.textContent)).toEqual(["BackpackDetected", "GlowDetected"]);
      expect(rows.map((row) => row.querySelector("img")?.getAttribute("src"))).toEqual([backpack.icon, glow.icon]);
      expect(screen.queryByText("EvmOnly")).toBeNull();
      // The detected wallets drop out of the install list; the other three catalog wallets stay as install links.
      expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
        "PPhantomInstall",
        "SSolflareInstall",
        "NNightlyInstall",
      ]);
    } finally {
      offs.forEach((off) => off());
    }
  });
});

describe("ConnectButton without a wallet", () => {
  it("on a phone: the dialog offers Phantom and Solflare in-app browser links for the current page", async () => {
    setUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148");
    render(
      <WalletProvider>
        <ConnectButton />
      </WalletProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Connect wallet" }));
    const phantom = await screen.findByRole("link", { name: /Phantom/ });
    const solflare = screen.getByRole("link", { name: /Solflare/ });
    const page = encodeURIComponent(window.location.href);
    const ref = encodeURIComponent(window.location.origin);
    expect(phantom.getAttribute("href")).toBe(`https://phantom.com/ul/browse/${page}?ref=${ref}`);
    expect(solflare.getAttribute("href")).toBe(`https://solflare.com/ul/v1/browse/${page}?ref=${ref}`);
    expect(screen.getByRole("link", { name: /Backpack/ }).getAttribute("href")).toBe("https://backpack.app");
    expect(screen.getByText(/no wallet found/i)).toBeTruthy();
    expect(screen.getByText(/paste any address/i)).toBeTruthy();
  });

  it("on a desktop: the dialog lists install links only, no deep links", async () => {
    setUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36");
    render(
      <WalletProvider>
        <ConnectButton />
      </WalletProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Connect wallet" }));
    const phantom = await screen.findByRole("link", { name: /Phantom/ });
    expect(phantom.getAttribute("href")).toBe("https://phantom.com");
    expect(screen.getAllByRole("link")).toHaveLength(5);
  });
});

describe("ConnectButton connection states", () => {
  it("a rejected connection shows an alert naming the wallet, re-enables the buttons and does not navigate", async () => {
    const fake = fakeWallet(["solana:mainnet"]);
    (fake.wallet.features as Record<string, { connect: () => Promise<unknown> }>)["standard:connect"]!.connect = () =>
      Promise.reject(new Error("User rejected"));
    install(fake.wallet);
    render(
      <WalletProvider>
        <ConnectButton />
      </WalletProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Connect wallet" }));
    fireEvent.click(await screen.findByRole("button", { name: /FakeWallet/ }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("FakeWallet didn't connect");
    expect(alert.textContent).toContain("Nothing was shared");
    await waitFor(() => expect((screen.getByRole("button", { name: /FakeWallet/ }) as HTMLButtonElement).disabled).toBe(false));
    expect(push).not.toHaveBeenCalled();
  });

  it("while the wallet prompt is pending the row is aria-busy and every wallet button is disabled", async () => {
    const fake = fakeWallet(["solana:mainnet"]);
    let release: (value: unknown) => void = () => undefined;
    (fake.wallet.features as Record<string, { connect: () => Promise<unknown> }>)["standard:connect"]!.connect = () =>
      new Promise((resolve) => {
        release = resolve;
      });
    install(fake.wallet);
    render(
      <WalletProvider>
        <ConnectButton />
      </WalletProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Connect wallet" }));
    fireEvent.click(await screen.findByRole("button", { name: /FakeWallet/ }));
    const row = await screen.findByRole("button", { name: /Connecting/ });
    expect(row.getAttribute("aria-busy")).toBe("true");
    expect((row as HTMLButtonElement).disabled).toBe(true);
    await act(async () => {
      release({ accounts: [{ address: A, publicKey: new Uint8Array(32), chains: ["solana:mainnet"], features: [] }] });
    });
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/w/${A}`));
  });
});

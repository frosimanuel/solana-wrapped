// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const state = { address: null as string | null };
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({
    wallets: [{ name: "Phantom", icon: "" }],
    address: state.address,
    connect: vi.fn(),
    disconnect: vi.fn(),
    error: null,
  }),
}));

import { ConnectButton } from "@/components/wallet/ConnectButton";

const ADDRESS = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

afterEach(() => {
  cleanup();
  push.mockReset();
});

describe("ConnectButton", () => {
  it("navigates to /w/<address> once an account is connected", () => {
    state.address = ADDRESS;
    render(<ConnectButton />);
    expect(push).toHaveBeenCalledWith(`/w/${ADDRESS}`);
  });

  it("does not navigate while disconnected", () => {
    state.address = null;
    render(<ConnectButton />);
    expect(push).not.toHaveBeenCalled();
  });
});

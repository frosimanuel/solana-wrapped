// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const state = { address: null as string | null };
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: state.address, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import { ConnectChip } from "@/components/wallet/ConnectChip";

const MINE = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const OTHER = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";

afterEach(cleanup);

describe("ConnectChip", () => {
  it("renders nothing when no wallet is connected", () => {
    state.address = null;
    const { container } = render(<ConnectChip reportAddress={MINE} />);
    expect(container.textContent).toBe("");
  });

  it("says 'your wallet' when the connected address is the report address", () => {
    state.address = MINE;
    render(<ConnectChip reportAddress={MINE} />);
    expect(screen.getByText("your wallet")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("links to the connected wallet's own report when it differs", () => {
    state.address = OTHER;
    render(<ConnectChip reportAddress={MINE} />);
    const link = screen.getByRole("link", { name: /your wallet/i });
    expect(link.getAttribute("href")).toBe(`/w/${OTHER}`);
    expect(link.textContent).toContain("FKey...c4ND");
  });

  it("ignores a connected value that is not a valid address", () => {
    state.address = "not-an-address";
    const { container } = render(<ConnectChip reportAddress={MINE} />);
    expect(container.textContent).toBe("");
  });
});

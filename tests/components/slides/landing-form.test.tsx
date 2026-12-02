// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [{ name: "Phantom", icon: "" }], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import { LandingForm } from "@/components/slides/LandingForm";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";

const VALID = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

afterEach(() => {
  cleanup();
  push.mockReset();
});

function submit(value: string): void {
  fireEvent.change(screen.getByLabelText(/^solana wallet$/i), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: /show my year/i }));
}

describe("LandingForm", () => {
  it("routes a valid address to its report", () => {
    render(<LandingForm />);
    submit(`  ${VALID}  `);
    expect(push).toHaveBeenCalledWith(`/w/${VALID}`);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the plain-language error and does not navigate on an invalid address", () => {
    render(<LandingForm />);
    submit("hello");
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("That is not a valid Solana address.");
    expect(screen.getByLabelText(/^solana wallet$/i).getAttribute("aria-invalid")).toBe("true");
  });

  it("explains an Ethereum address and an empty field", () => {
    render(<LandingForm />);
    submit("0x" + "a".repeat(40));
    expect(screen.getByRole("alert").textContent).toContain("Ethereum");
    submit("");
    expect(screen.getByRole("alert").textContent).toContain("Paste a Solana wallet address");
  });

  it("links to a real baked example wallet (never ?demo=1) and offers the wallet connect", () => {
    render(<LandingForm />);
    const href = screen.getByRole("link", { name: /see an example wallet/i }).getAttribute("href");
    expect(href).toBe(EXAMPLE_WALLET_HREF);
    expect(href).not.toContain("demo=1");
    expect(screen.getByText("or connect a wallet")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Phantom" })).toBeTruthy();
  });
});

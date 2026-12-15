// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, prefetch: vi.fn() }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [{ name: "Phantom", icon: "" }], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
}));

import { LandingForm } from "@/components/slides/LandingForm";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";
import { poolPicks } from "../landing/pool-fixtures";

const SERVED = poolPicks();
const VALID = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
  window.history.replaceState({}, "", "/");
  push.mockReset();
});

function submit(value: string): void {
  fireEvent.change(screen.getByLabelText(/^solana wallet$/i), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: /show my year/i }));
}

describe("LandingForm", () => {
  it("routes a valid address to its report", () => {
    render(<LandingForm demoPool={SERVED} />);
    submit(`  ${VALID}  `);
    expect(push).toHaveBeenCalledWith(`/w/${VALID}`);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("uses the reserved hint line while opening and leaves the input editable", async () => {
    let finish = (): void => {};
    push.mockReturnValueOnce(new Promise<void>((resolve) => {
      finish = resolve;
    }));
    render(<LandingForm demoPool={SERVED} />);

    submit(VALID);
    const message = screen.getByRole("status");
    expect(message.textContent).toBe("Opening your report…");
    const input = screen.getByLabelText(/^solana wallet$/i);
    expect(input.closest("[data-slot=address-entry]")?.getAttribute("data-pending")).toBe("true");
    expect(input.hasAttribute("disabled")).toBe(false);
    await act(async () => finish());
    expect(message.textContent).toBe("");
  });

  it("shows the plain-language error and does not navigate on an invalid address", () => {
    render(<LandingForm demoPool={SERVED} />);
    submit("hello");
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("That is not a valid Solana address.");
    expect(screen.getByLabelText(/^solana wallet$/i).getAttribute("aria-invalid")).toBe("true");
  });

  it("explains an Ethereum address and an empty field", () => {
    render(<LandingForm demoPool={SERVED} />);
    submit("0x" + "a".repeat(40));
    expect(screen.getByRole("alert").textContent).toContain("Ethereum");
    submit("");
    expect(screen.getByRole("alert").textContent).toContain("Paste a Solana wallet address");
  });

  // Layout lane (2026-12-09): the error line was inserted under the field and pushed the button down 18 to 36 px. The
  // space for a two-line message is held from the first frame; the message fills it.
  it("holds the message space before any error, so showing one moves nothing", () => {
    render(<LandingForm demoPool={SERVED} />);
    const space = document.querySelector<HTMLElement>("[data-slot='input-message-space']");
    expect(space).not.toBeNull();
    expect(space!.className).toContain("min-h-");
    submit("hello");
    expect(screen.getByRole("alert").parentElement).toBe(space);
  });

  it("offers Surprise me, head to head and one chip per featured wallet (never ?demo=1), and the wallet connect", () => {
    render(<LandingForm demoPool={SERVED} />);
    const hrefs = screen.getAllByRole("link", { name: /example wallet/i }).map((a) => a.getAttribute("href"));
    expect(hrefs).toHaveLength(SERVED.filter((p) => p.featured).length);
    expect(hrefs).toContain(EXAMPLE_WALLET_HREF);
    for (const href of hrefs) expect(href).not.toContain("demo=1");
    expect(screen.getByText("or connect a wallet")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Phantom" })).toBeTruthy();
  });

  // R3-04: the wallet connect shares the submit row (above the fold at 375x667); the demo chips follow.
  it("puts the wallet connect in the submit row and the demo chips after it", () => {
    const { container } = render(<LandingForm demoPool={SERVED} />);
    const chip = screen.getAllByRole("link", { name: /example wallet/i })[0] as HTMLElement;
    expect(chip.getAttribute("data-slot")).toBe("demo-chip");
    expect(chip.getAttribute("class")).toMatch(/min-h-11/);
    const submitBtn = screen.getByRole("button", { name: /show my year/i });
    const connect = screen.getByText("or connect a wallet");
    const row = container.querySelector("[data-slot='landing-actions']");
    expect(row?.contains(submitBtn)).toBe(true);
    expect(row?.contains(connect)).toBe(true);
    const after = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(submitBtn.compareDocumentPosition(connect) & after).toBeTruthy();
    expect(connect.compareDocumentPosition(chip) & after).toBeTruthy();
  });

  it("never lets a wallet button submit the address form", () => {
    render(<LandingForm demoPool={SERVED} />);
    expect(screen.getByRole("button", { name: "Phantom" }).getAttribute("type")).toBe("button");
  });

  it("is built on Input and Button: hairline input, ink submit, no box, radius, mono or red", () => {
    const { container } = render(<LandingForm demoPool={SERVED} />);
    const input = screen.getByLabelText(/^solana wallet$/i);
    expect(input.getAttribute("data-slot")).toBe("input");
    const submit = screen.getByRole("button", { name: /show my year/i });
    expect(submit.getAttribute("data-slot")).toBe("button");
    expect(submit.getAttribute("data-variant")).toBe("default");
    const classes = Array.from(container.querySelectorAll("*")).map((el) => el.getAttribute("class") ?? "").join(" ");
    expect(classes).not.toMatch(/rounded-(tile|button|md|lg|xl)|border-line|bg-surface|font-mono|text-loss/);
  });

  it("shows the error as a meta line under the rule, tied to the input, never a red border", () => {
    render(<LandingForm demoPool={SERVED} />);
    submit("hello");
    const alert = screen.getByRole("alert");
    expect(alert.getAttribute("data-slot")).toBe("input-message");
    const input = screen.getByLabelText(/^solana wallet$/i);
    expect(input.getAttribute("aria-describedby")).toBe(alert.id);
    expect(input.getAttribute("class") ?? "").not.toMatch(/red|loss|destructive/);
  });

  it("keeps the typed value after an error", () => {
    render(<LandingForm demoPool={SERVED} />);
    submit("hello");
    expect((screen.getByLabelText(/^solana wallet$/i) as HTMLInputElement).value).toBe("hello");
  });

  it("focuses the address field when the page is opened with ?focus=address (Try another wallet)", () => {
    window.history.replaceState({}, "", "/?focus=address");
    render(<LandingForm demoPool={SERVED} />);
    expect(document.activeElement).toBe(screen.getByLabelText(/^solana wallet$/i));
  });

  it("leaves focus alone on a plain visit", () => {
    render(<LandingForm demoPool={SERVED} />);
    expect(document.activeElement).not.toBe(screen.getByLabelText(/^solana wallet$/i));
  });

  // UIUX-04: the reserved message space is never blank. A reader new to crypto learns where the address comes from and
  // what one looks like, in the same room an error takes, so showing the hint moves nothing either.
  it("shows where to copy an address before any error, described by the field", () => {
    render(<LandingForm demoPool={SERVED} />);
    const space = document.querySelector<HTMLElement>("[data-slot='input-message-space']");
    const hint = space?.querySelector("[data-slot='input-message']");
    expect(hint?.textContent).toContain("Phantom");
    expect(hint?.textContent).toContain("32–44");
    const input = screen.getByLabelText(/^solana wallet$/i);
    expect(input.getAttribute("aria-describedby")).toBe(hint?.id);
    expect(screen.queryByRole("alert")).toBeNull();
    submit("hello");
    expect(screen.getByRole("alert").textContent).toBe("That is not a valid Solana address.");
    expect(space?.querySelector("[data-slot='input-message']")?.textContent).not.toContain("Phantom");
    expect(input.getAttribute("aria-describedby")).toBe(screen.getByRole("alert").id);
  });

  describe("names (SNS)", () => {
    const TOLY = "86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY";

    function answer(body: unknown, status = 200): ReturnType<typeof vi.fn> {
      const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
      vi.stubGlobal("fetch", fetchMock);
      return fetchMock;
    }

    it("looks up a .sns name on the server and opens the wallet it points at", async () => {
      const fetchMock = answer({ kind: "found", address: TOLY, name: "toly.sns", typed: "toly.sns", moved: false });
      render(<LandingForm demoPool={SERVED} />);
      submit(" Toly.SNS ");
      await waitFor(() => expect(push).toHaveBeenCalledWith(`/w/${TOLY}`));
      expect(fetchMock).toHaveBeenCalledWith("/api/sns/resolve?name=toly.sns", expect.anything());
    });

    it("says it is looking the name up while the server answers", async () => {
      let reply: (response: Response) => void = () => {};
      vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((resolve) => {
        reply = resolve;
      })));
      render(<LandingForm demoPool={SERVED} />);
      submit("toly.sns");
      expect(screen.getByRole("status").textContent).toBe("Looking up toly.sns…");
      await act(async () => reply(new Response(JSON.stringify({ kind: "not-found" }), { status: 404 })));
      expect(screen.getByRole("alert").textContent).toBe("No wallet uses toly.sns.");
      expect(push).not.toHaveBeenCalled();
    });

    it("explains the .sol to .sns move before opening, and opens on the second press", async () => {
      answer({ kind: "found", address: TOLY, name: "toly.sns", typed: "toly.sol", moved: true });
      render(<LandingForm demoPool={SERVED} />);
      submit("toly.sol");
      await waitFor(() => expect(screen.getByText(/SNS moved \.sol names to \.sns in 2026\. toly\.sns is 86xC…2MMY/)).toBeTruthy());
      expect(push).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: /show my year/i }));
      expect(push).toHaveBeenCalledWith(`/w/${TOLY}`);
    });

    it("refuses a name owned by a program and says so", async () => {
      answer({ kind: "not-a-wallet", name: "jup.sns" }, 422);
      render(<LandingForm demoPool={SERVED} />);
      submit("jup.sns");
      await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("jup.sns belongs to a program, not a person's wallet."));
      expect(push).not.toHaveBeenCalled();
    });

    it("falls back to asking for the address when the lookup fails", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => {
        throw new TypeError("network");
      }));
      render(<LandingForm demoPool={SERVED} />);
      submit("toly.sns");
      await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Paste the wallet address instead."));
    });
  });
});

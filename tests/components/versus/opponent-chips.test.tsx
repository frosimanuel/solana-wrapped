// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, prefetch: vi.fn() }) }));

import { chipLabel, opponentChips, VersusForm, type OpponentPick } from "@/components/versus/VersusForm";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const SNIPER = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const POOL: readonly OpponentPick[] = [
  { address: MIHAO, title: "The One That Got Away" },
  { address: FKEY, title: "The Token Tourist" },
  { address: SNIPER, title: null },
];

beforeEach(() => push.mockReset());
afterEach(cleanup);

function chips(): readonly string[] {
  return screen.queryAllByRole("button").filter((b) => b.getAttribute("data-slot") === "versus-opponent-chip").map((b) => b.textContent ?? "");
}

describe("opponent chips on /vs", () => {
  it("labels a chip with its baked persona title, else its short address", () => {
    expect(chipLabel(POOL[0]!)).toBe("The One That Got Away");
    expect(chipLabel(POOL[2]!)).toBe("28K7...RV8K");
  });

  it("leaves out the wallet already in field A", () => {
    expect(opponentChips(POOL, MIHAO).map((p) => p.address)).toEqual([FKEY, SNIPER]);
    expect(opponentChips(POOL, "").map((p) => p.address)).toEqual([MIHAO, FKEY, SNIPER]);
  });

  it("with ?a= prefilled, a chip fills field B and starts the duel", () => {
    render(<VersusForm initialA={MIHAO} pool={POOL} />);
    expect(screen.getByLabelText("Your wallet")).toHaveProperty("value", MIHAO);
    expect(screen.getByPlaceholderText("A friend's wallet")).toBeTruthy();
    expect(screen.getByText("Or pick an opponent:")).toBeTruthy();
    expect(chips()).toEqual(["The Token Tourist", "28K7...RV8K"]);
    fireEvent.click(screen.getByRole("button", { name: "The Token Tourist" }));
    expect(push).toHaveBeenCalledWith(`/vs/${MIHAO}/${FKEY}`);
  });

  it("with no ?a=, the first chip fills field A, the second starts the duel", () => {
    render(<VersusForm pool={POOL} />);
    expect(screen.getByLabelText("Your wallet")).toHaveProperty("value", "");
    fireEvent.click(screen.getByRole("button", { name: "The One That Got Away" }));
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Your wallet")).toHaveProperty("value", MIHAO);
    expect(chips()).toEqual(["The Token Tourist", "28K7...RV8K"]);
    fireEvent.click(screen.getByRole("button", { name: "28K7...RV8K" }));
    expect(push).toHaveBeenCalledWith(`/vs/${MIHAO}/${SNIPER}`);
  });

  it("starts the duel from the button with two pasted wallets", () => {
    render(<VersusForm pool={POOL} />);
    fireEvent.change(screen.getByLabelText("Your wallet"), { target: { value: SNIPER } });
    fireEvent.change(screen.getByLabelText("Opponent"), { target: { value: FKEY } });
    fireEvent.click(screen.getByRole("button", { name: "Start the duel" }));
    expect(push).toHaveBeenCalledWith(`/vs/${SNIPER}/${FKEY}`);
  });
});

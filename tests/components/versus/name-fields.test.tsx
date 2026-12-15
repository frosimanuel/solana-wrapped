// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, prefetch: vi.fn() }) }));

import { resolveField, VersusForm } from "@/components/versus/VersusForm";
import type { NameLookup } from "@/lib/solana/sns-lookup";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";

function answering(kind: string, address?: string): typeof fetch {
  return vi.fn(async () => new Response(JSON.stringify({ kind, address }), { status: 200 })) as unknown as typeof fetch;
}

beforeEach(() => push.mockReset());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("resolveField (PR #30's resolver, reused)", () => {
  it("reads a pasted address without any lookup", async () => {
    const lookup = vi.fn<(input: string) => Promise<NameLookup>>();
    await expect(resolveField(` ${FKEY} `, lookup)).resolves.toEqual({ kind: "address", address: FKEY });
    expect(lookup).not.toHaveBeenCalled();
  });

  it("opens a name.sns as its wallet", async () => {
    const lookup = vi.fn(async (): Promise<NameLookup> => ({ kind: "found", address: FKEY, name: "toly.sns", moved: false }));
    await expect(resolveField("Toly.SNS", lookup)).resolves.toEqual({ kind: "address", address: FKEY });
    expect(lookup).toHaveBeenCalledWith("toly.sns");
  });

  it("fills a legacy .sol with its .sns twin's wallet and asks for a second press", async () => {
    const lookup = vi.fn(async (): Promise<NameLookup> => ({ kind: "found", address: FKEY, name: "toly.sns", moved: true }));
    const outcome = await resolveField("toly.sol", lookup);
    expect(outcome).toEqual({
      kind: "moved",
      address: FKEY,
      note: "SNS moved .sol names to .sns in 2026. toly.sns is FKey...c4ND. Press Start the duel again to use it.",
    });
  });

  it("passes the resolver's problem through", async () => {
    const lookup = vi.fn(async (): Promise<NameLookup> => ({ kind: "problem", message: "No wallet uses nobody.sns." }));
    await expect(resolveField("nobody.sns", lookup)).resolves.toEqual({ kind: "problem", message: "No wallet uses nobody.sns." });
  });
});

describe("VersusForm with names", () => {
  it("a name.sns in the opponent field starts the duel against its wallet", async () => {
    vi.stubGlobal("fetch", answering("found", FKEY));
    render(<VersusForm initialA={MIHAO} />);
    fireEvent.change(screen.getByLabelText("Opponent"), { target: { value: "toly.sns" } });
    fireEvent.click(screen.getByRole("button", { name: "Start the duel" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/vs/${MIHAO}/${FKEY}`));
    expect(fetch).toHaveBeenCalledWith("/api/sns/resolve?name=toly.sns", expect.anything());
  });

  it("a .sol is filled in as its wallet first, then the second press starts the duel", async () => {
    vi.stubGlobal("fetch", answering("found", FKEY));
    render(<VersusForm initialA={MIHAO} />);
    fireEvent.change(screen.getByLabelText("Opponent"), { target: { value: "toly.sol" } });
    fireEvent.click(screen.getByRole("button", { name: "Start the duel" }));
    await screen.findByText(/SNS moved \.sol names to \.sns in 2026\. toly\.sns is FKey\.\.\.c4ND\./);
    expect(push).not.toHaveBeenCalled();
    expect((screen.getByLabelText("Opponent") as HTMLInputElement).value).toBe(FKEY);
    fireEvent.click(screen.getByRole("button", { name: "Start the duel" }));
    expect(push).toHaveBeenCalledWith(`/vs/${MIHAO}/${FKEY}`);
  });

  it("a name nobody uses shows the resolver's sentence against the right field", async () => {
    vi.stubGlobal("fetch", answering("not-found"));
    render(<VersusForm initialA="nobody.sns" />);
    fireEvent.change(screen.getByLabelText("Opponent"), { target: { value: FKEY } });
    fireEvent.click(screen.getByRole("button", { name: "Start the duel" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Your wallet: No wallet uses nobody.sns.");
    expect(push).not.toHaveBeenCalled();
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { HANDOFF_KICKER, HANDOFF_SMALL_PRINT, TakeItWithYou } from "@/components/slides/TakeItWithYou";
import { buildReceipt } from "@/lib/receipt/build";
import { buildPrompt, PROMPT_PREAMBLE, PROMPT_QUESTIONS } from "@/lib/receipt/prompt";
import { reportSchema } from "@/lib/report/types";

afterEach(cleanup);

const report = reportSchema.parse(mihaoJson);
const ADDRESS = report.address;
const receipt = buildReceipt(report, report.generatedAt);

function okFetchMock(): ReturnType<typeof vi.fn<typeof fetch>> {
  return vi.fn<typeof fetch>(async () => new Response(JSON.stringify(receipt), { status: 200, headers: { "content-type": "application/json" } }));
}

function okFetch(): typeof fetch {
  return okFetchMock();
}

function openPrompt(): void {
  fireEvent.click(screen.getByRole("button", { name: /copy a prompt for an ai/i }));
}

describe("TakeItWithYou (W1.4)", () => {
  it("says the kicker, then the three rows in order, then the small print", () => {
    const { container } = render(<TakeItWithYou address={ADDRESS} fetchImpl={okFetch()} clipboard={null} />);
    const block = container.querySelector("[data-slot=take-it-with-you]");
    expect(block?.textContent?.startsWith(HANDOFF_KICKER)).toBe(true);
    expect(HANDOFF_KICKER).toBe("Your year is done. Here it is, in a file.");
    const rows = within(block as HTMLElement).getAllByRole("listitem").map((li) => li.firstElementChild?.firstElementChild?.textContent);
    expect(rows).toEqual(["Download the file", "Download the data", "Copy a prompt for an AI"]);
    const smallPrint = container.querySelector("[data-slot=receipt-small-print]");
    expect(smallPrint?.textContent).toBe(HANDOFF_SMALL_PRINT);
    // The small print is the last thing in the block.
    expect(block?.lastElementChild).toBe(smallPrint);
  });

  it("points the two downloads at the receipt route, markdown and JSON", () => {
    render(<TakeItWithYou address={ADDRESS} fetchImpl={okFetch()} clipboard={null} />);
    const file = screen.getByRole("link", { name: /download the file/i });
    const data = screen.getByRole("link", { name: /download the data/i });
    expect(file.getAttribute("href")).toBe(`/api/receipt/${ADDRESS}?format=md`);
    expect(data.getAttribute("href")).toBe(`/api/receipt/${ADDRESS}?format=json`);
    expect(file.hasAttribute("download")).toBe(true);
    expect(data.hasAttribute("download")).toBe(true);
  });

  it("opens the prompt row to show the six questions before anything is copied", () => {
    const writeText = vi.fn(async () => undefined);
    render(<TakeItWithYou address={ADDRESS} fetchImpl={okFetch()} clipboard={{ writeText }} />);
    const toggle = screen.getByRole("button", { name: /copy a prompt for an ai/i });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText(PROMPT_QUESTIONS[0] ?? "")).toBeNull();
    openPrompt();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const panel = document.getElementById(toggle.getAttribute("aria-controls") ?? "");
    expect(panel).not.toBeNull();
    const questions = within(panel as HTMLElement).getAllByRole("listitem").map((li) => li.textContent);
    expect(questions).toEqual([...PROMPT_QUESTIONS]);
    expect(questions).toHaveLength(6);
    expect(writeText).not.toHaveBeenCalled();
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById(toggle.getAttribute("aria-controls") ?? "")).toBeNull();
  });

  it("reveals without animation: no motion hook, transition or animation class in the block", () => {
    const { container } = render(<TakeItWithYou address={ADDRESS} fetchImpl={okFetch()} clipboard={null} />);
    openPrompt();
    const block = container.querySelector("[data-slot=take-it-with-you]") as HTMLElement;
    expect(block.querySelector("[data-m]")).toBeNull();
    expect(block.outerHTML).not.toMatch(/\b(transition|animate-|duration-)/);
  });

  it("copies the exact prompt buildPrompt makes from the receipt JSON, synchronously inside the tap", async () => {
    const fetchImpl = okFetchMock();
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => undefined);
    render(<TakeItWithYou address={ADDRESS} fetchImpl={fetchImpl} clipboard={{ writeText }} />);
    openPrompt();
    // Opening the row already asked for the receipt, so the copy tap finds it ready.
    expect(fetchImpl).toHaveBeenCalledWith(`/api/receipt/${ADDRESS}?format=json`);
    const copyButton = await screen.findByRole("button", { name: "Copy the prompt" });
    fireEvent.click(copyButton);
    // No waitFor: writeText must already have run when the click handler returned, i.e. inside the user activation.
    expect(writeText).toHaveBeenCalledTimes(1);
    const copied = writeText.mock.calls[0]?.[0] ?? "";
    expect(copied).toBe(buildPrompt(receipt));
    expect(copied.startsWith(PROMPT_PREAMBLE)).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/prompt copied/i)).toBeTruthy();
    expect(document.querySelector("[data-slot=receipt-prompt-text]")).toBeNull();
  });

  it("keeps Copy disabled while the receipt loads, so a tap never waits on the network", () => {
    const fetchImpl = vi.fn<typeof fetch>(() => new Promise<Response>(() => undefined));
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => undefined);
    render(<TakeItWithYou address={ADDRESS} fetchImpl={fetchImpl} clipboard={{ writeText }} />);
    openPrompt();
    const copyButton = document.querySelector("[data-slot=receipt-prompt-copy]") as HTMLButtonElement;
    expect(copyButton.disabled).toBe(true);
    expect(copyButton.textContent).toBe("Getting your receipt...");
    fireEvent.click(copyButton);
    expect(writeText).not.toHaveBeenCalled();
  });

  it("says the receipt could not load, copies nothing, and asks again on Try again", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ error: { code: "RECEIPT_EXPIRED" } }), { status: 404 }));
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => undefined);
    render(<TakeItWithYou address={ADDRESS} fetchImpl={fetchImpl} clipboard={{ writeText }} />);
    openPrompt();
    expect(await screen.findByText(/could not load your receipt/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(writeText).not.toHaveBeenCalled();
    await waitFor(() => expect(fetchImpl).toHaveBeenCalledTimes(2));
  });

  it("refuses a body that is not a v1 receipt", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ receipt: 99 }), { status: 200 }));
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => undefined);
    render(<TakeItWithYou address={ADDRESS} fetchImpl={fetchImpl} clipboard={{ writeText }} />);
    openPrompt();
    expect(await screen.findByText(/could not load your receipt/i)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Copy the prompt" })).toBeNull();
    expect(writeText).not.toHaveBeenCalled();
  });

  function expectSelectedFallback(): void {
    const box = document.querySelector("[data-slot=receipt-prompt-text]") as HTMLTextAreaElement | null;
    expect(box).not.toBeNull();
    expect(box?.readOnly).toBe(true);
    expect(box?.value).toBe(buildPrompt(receipt));
    expect(document.activeElement).toBe(box);
    expect(box?.selectionStart).toBe(0);
    expect(box?.selectionEnd).toBe(buildPrompt(receipt).length);
  }

  it("shows the prompt preselected in a text box when the clipboard rejects", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {
      throw new Error("NotAllowedError");
    });
    render(<TakeItWithYou address={ADDRESS} fetchImpl={okFetch()} clipboard={{ writeText }} />);
    openPrompt();
    fireEvent.click(await screen.findByRole("button", { name: "Copy the prompt" }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/did not let us copy/i)).toBeTruthy();
    expectSelectedFallback();
  });

  it("falls back the same way when writeText throws before returning a promise", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() => {
      throw new Error("SecurityError");
    });
    render(<TakeItWithYou address={ADDRESS} fetchImpl={okFetch()} clipboard={{ writeText }} />);
    openPrompt();
    fireEvent.click(await screen.findByRole("button", { name: "Copy the prompt" }));
    expect(await screen.findByText(/did not let us copy/i)).toBeTruthy();
    expectSelectedFallback();
  });

  it("falls back the same way when the browser has no clipboard API", async () => {
    render(<TakeItWithYou address={ADDRESS} fetchImpl={okFetch()} clipboard={null} />);
    openPrompt();
    fireEvent.click(await screen.findByRole("button", { name: "Copy the prompt" }));
    expect(await screen.findByText(/did not let us copy/i)).toBeTruthy();
    expectSelectedFallback();
  });

  // Honesty: the small print may only claim what the receipt holds. The receipt header prints coverage counts that no
  // screen shows, so "every number already appeared in a screen" would be false; the line must not say it.
  it("never claims every number appeared on a screen", () => {
    expect(HANDOFF_SMALL_PRINT).not.toMatch(/appeared in a screen/i);
    expect(HANDOFF_SMALL_PRINT).toMatch(/Nothing new was computed for this file\.$/);
  });
});

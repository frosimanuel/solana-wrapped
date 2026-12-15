// @vitest-environment jsdom
// W1.4 against the real route: the handoff's links and its prompt fetch go through `receiptPath`, and this sends those exact
// URLs to the `/api/receipt/[address]` handler on main, so a drift in either side fails here instead of 404ing in a browser.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/receipt/[address]/route";
import { TakeItWithYou } from "@/components/slides/TakeItWithYou";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import { receiptPath } from "@/lib/card/paths";
import { buildPrompt } from "@/lib/receipt/prompt";
import { ReceiptSchema } from "@/lib/receipt/types";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";

const DEMO = BAKED_DEMO_WALLETS[0] as string;

/** Sends a same-origin path, as the browser would, to the route handler. */
function callRoute(relative: string): Promise<Response> {
  const url = new URL(relative, "http://localhost");
  const match = /^\/api\/receipt\/([^/]+)$/.exec(url.pathname);
  if (match === null) throw new Error(`not a receipt route: ${url.pathname}`);
  const address = decodeURIComponent(match[1] as string);
  return GET(new Request(url), { params: Promise.resolve({ address }) });
}

const routeFetch: typeof fetch = async (input) => callRoute(String(input));

beforeEach(() => {
  setCacheForTesting(createMemoryCache(), "memory");
});

afterEach(() => {
  cleanup();
  resetCacheForTesting();
});

describe("TakeItWithYou links resolve on the receipt route", () => {
  it.each([
    ["md", "text/markdown"],
    ["json", "application/json"],
  ] as const)("receiptPath(%s) is /api/receipt/<address>?format=%s and answers with a file", async (format, type) => {
    const path = receiptPath(DEMO, format);
    expect(path).toBe(`/api/receipt/${DEMO}?format=${format}`);
    const res = await callRoute(path);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain(type);
    expect(res.headers.get("content-disposition")).toMatch(new RegExp(`^attachment; filename="receipt-.+\\.${format}"$`));
  });

  it("the rendered download rows point at those same URLs", () => {
    render(<TakeItWithYou address={DEMO} fetchImpl={routeFetch} clipboard={null} />);
    expect(screen.getByRole("link", { name: /download the file/i }).getAttribute("href")).toBe(receiptPath(DEMO, "md"));
    expect(screen.getByRole("link", { name: /download the data/i }).getAttribute("href")).toBe(receiptPath(DEMO, "json"));
  });

  it("copies buildPrompt of the receipt the route serves", async () => {
    const served = ReceiptSchema.parse(await (await callRoute(receiptPath(DEMO, "json"))).json());
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => undefined);
    render(<TakeItWithYou address={DEMO} fetchImpl={routeFetch} clipboard={{ writeText }} />);
    fireEvent.click(screen.getByRole("button", { name: /copy a prompt for an ai/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Copy the prompt" }));
    expect(writeText).toHaveBeenCalledWith(buildPrompt(served));
  });
});

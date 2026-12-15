// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EndRow } from "@/components/slides/EndRow";
import { ShareActions, clearSessionShareIds, rememberedShareId } from "@/components/slides/ShareActions";
import { xPostText } from "@/lib/card/copy";
import { genericCardModel } from "@/lib/card/model";
import { SHARING_OFF_NOTICE } from "@/lib/slides/copy";

const ADDRESS = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";

afterEach(() => {
  cleanup();
  clearSessionShareIds();
});

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}
const getJobId = async (): Promise<string> => "job-1";

describe("ShareActions", () => {
  // R3 minor: the Share button spans the column at 375.
  it("makes the Share button full width", () => {
    render(<ShareActions getJobId={getJobId} />);
    expect(screen.getByRole("button", { name: "Share" }).className).toContain("w-full");
  });

  it("posts the job id, copies the share URL and offers the download link", async () => {
    const fetchImpl = vi.fn(async () => response({ shareId: "abc123" })) as unknown as typeof fetch;
    const writeText = vi.fn(async () => {});
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={{ writeText }} webShare={null} origin="https://wrapped.test" address={ADDRESS} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(screen.getByText("Link copied.")).toBeTruthy());
    const call = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect(call[0]).toBe("/api/share");
    expect(JSON.parse(String(call[1].body))).toEqual({ jobId: "job-1" });
    expect(writeText).toHaveBeenCalledWith("https://wrapped.test/s/abc123");
    // Wave 2: the Share button itself says the link was copied; no field when the copy worked.
    expect(screen.getByTestId("share-primary").textContent).toBe("Link copied");
    expect(screen.queryByLabelText("Share link")).toBeNull();
    // R2-06: Download saves the 4:5 poster, not the 1200x630 link preview. Wave 2: it lives under "More".
    fireEvent.click(screen.getByRole("button", { name: /More/ }));
    expect(screen.getByRole("link", { name: "Download the image" }).getAttribute("href")).toBe("/s/abc123/poster-image");
  });

  it("shows the URL when the clipboard API is missing", async () => {
    const fetchImpl = vi.fn(async () => response({ shareId: "abc123" })) as unknown as typeof fetch;
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={null} origin="https://wrapped.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    const input = (await screen.findByLabelText("Share link")) as HTMLInputElement;
    expect(input.value).toBe("https://wrapped.test/s/abc123");
    expect(screen.queryByText("Link copied.")).toBeNull();
  });

  it("shows the URL when the clipboard write is refused", async () => {
    const fetchImpl = vi.fn(async () => response({ shareId: "abc123" })) as unknown as typeof fetch;
    const writeText = vi.fn(async () => {
      throw new Error("denied");
    });
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={{ writeText }} origin="https://wrapped.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(await screen.findByLabelText("Share link")).toBeTruthy();
  });

  it("switches to the sharing-off notice when the server answers CACHE_UNAVAILABLE", async () => {
    const fetchImpl = vi.fn(async () => response({ error: { code: "CACHE_UNAVAILABLE", message: "off" } }, 503)) as unknown as typeof fetch;
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={null} origin="https://wrapped.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(await screen.findByText(SHARING_OFF_NOTICE)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  });

  it("says so, and keeps the button, on any other failure", async () => {
    const fetchImpl = vi.fn(async () => response({ error: { code: "INTERNAL_ERROR", message: "x" } }, 500)) as unknown as typeof fetch;
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={null} origin="https://wrapped.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(await screen.findByText(/could not make a link/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Share" })).toBeTruthy();
  });

  it("renders the notice at once when sharing is known to be off, and nothing without a job", () => {
    render(<ShareActions getJobId={getJobId} initiallyOff />);
    expect(screen.getByText(SHARING_OFF_NOTICE)).toBeTruthy();
    cleanup();
    const { container } = render(<ShareActions getJobId={null} />);
    expect(container.textContent).toBe("");
  });
});

describe("the answer to a tap on Share is brought into view", () => {
  // jsdom has no layout and no scrollIntoView, so the test pins the call: the card slide scrolls at 375x812 and the
  // status line used to land under the footer (video rehearsal, problem 1).
  const original = Object.getOwnPropertyDescriptor(Element.prototype, "scrollIntoView");
  const scrollIntoView = vi.fn(function (this: Element): string {
    return this.textContent ?? "";
  });

  function renderAndShare(fetchImpl: typeof fetch, clipboard: { readonly writeText: (text: string) => Promise<void> } | null): void {
    scrollIntoView.mockClear();
    Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: scrollIntoView });
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={clipboard} origin="https://wrapped.test" />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
  }

  afterEach(() => {
    if (original === undefined) {
      Reflect.deleteProperty(Element.prototype, "scrollIntoView");
    } else {
      Object.defineProperty(Element.prototype, "scrollIntoView", original);
    }
  });

  it("scrolls to the copied line", async () => {
    renderAndShare(vi.fn(async () => response({ shareId: "abc123" })) as unknown as typeof fetch, { writeText: async () => {} });
    await screen.findByText("Link copied.");
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
    expect(scrollIntoView.mock.results[0]?.value).toContain("Link copied.");
  });

  it("scrolls to the link field when the clipboard is missing", async () => {
    renderAndShare(vi.fn(async () => response({ shareId: "abc123" })) as unknown as typeof fetch, null);
    await screen.findByLabelText("Share link");
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
    expect(scrollIntoView.mock.results[0]?.value).toContain("Copy");
  });

  it("scrolls to the error line", async () => {
    renderAndShare(vi.fn(async () => response({ error: { code: "INTERNAL_ERROR", message: "x" } }, 500)) as unknown as typeof fetch, null);
    await screen.findByText(/could not make a link/);
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
    expect(scrollIntoView.mock.results[0]?.value).toContain("could not make a link");
  });
});

describe("R2-05: the link field, one id per report, Web Share", () => {
  it("shows the link in a contained, truncated field with a Copy button that copies and says Copied", async () => {
    const fetchImpl = vi.fn(async () => response({ shareId: "abc123" })) as unknown as typeof fetch;
    const refuse = async (text: string): Promise<void> => {
      throw new Error(`denied: ${text}`);
    };
    const writeText = vi.fn(refuse);
    const clipboard = { writeText };
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={clipboard} webShare={null} origin="https://wrapped.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    const input = (await screen.findByLabelText("Share link")) as HTMLInputElement;
    expect(input.className).toContain("truncate");
    expect(input.className).toContain("min-w-0");
    // UIUX-03: the ellipsis sits at the start, so a narrow field still shows the share id instead of only the origin.
    expect(input.getAttribute("dir")).toBe("rtl");
    expect(input.value).toBe("https://wrapped.test/s/abc123");
    expect(input.parentElement?.className).toContain("min-w-0");
    // Wave 2: the three actions keep their places; the field shows under them.
    expect(screen.getByTestId("share-primary")).toBeTruthy();
    writeText.mockImplementation(async () => {});
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
    expect(writeText).toHaveBeenLastCalledWith("https://wrapped.test/s/abc123");
    expect(screen.getByText("Link copied.")).toBeTruthy();
  });

  it("reuses the share id for the same report within the session: one POST for two taps across a replay", async () => {
    const fetchImpl = vi.fn(async () => response({ shareId: "abc123" })) as unknown as typeof fetch;
    const first = render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={null} webShare={null} origin="https://wrapped.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByLabelText("Share link");
    expect(rememberedShareId("job-1")).toBe("abc123");
    first.unmount();
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={null} webShare={null} origin="https://wrapped.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    const input = (await screen.findByLabelText("Share link")) as HTMLInputElement;
    expect(input.value).toBe("https://wrapped.test/s/abc123");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("a different report gets its own id", async () => {
    const fetchImpl = vi.fn(async () => response({ shareId: `id${fetchCount()}xyz` })) as unknown as typeof fetch;
    let n = 0;
    function fetchCount(): number {
      n += 1;
      return n;
    }
    render(<ShareActions getJobId={async () => "job-a"} fetchImpl={fetchImpl} clipboard={null} webShare={null} origin="https://wrapped.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByLabelText("Share link");
    cleanup();
    render(<ShareActions getJobId={async () => "job-b"} fetchImpl={fetchImpl} clipboard={null} webShare={null} origin="https://wrapped.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByLabelText("Share link");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(rememberedShareId("job-a")).not.toBe(rememberedShareId("job-b"));
  });

  it("opens the Web Share sheet where it exists; a dismissed sheet copies nothing and leaves Share to tap again", async () => {
    const fetchImpl = vi.fn(async () => response({ shareId: "abc123" })) as unknown as typeof fetch;
    const webShare = vi.fn(async () => {
      throw new DOMException("dismissed", "AbortError");
    });
    const writeText = vi.fn(async () => {});
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={{ writeText }} webShare={webShare} canShare={null} origin="https://wrapped.test" address={ADDRESS} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(webShare).toHaveBeenCalledWith({ title: expect.any(String), url: "https://wrapped.test/s/abc123" }));
    expect(writeText).not.toHaveBeenCalled();
    expect(await screen.findByRole("button", { name: "Share" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /More/ }));
    expect(screen.getByRole("link", { name: "Download the image" }).getAttribute("href")).toBe("/s/abc123/poster-image");
  });

  it("shares the poster image itself where the browser can share files", async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) =>
      String(input) === "/api/share" ? response({ shareId: "abc123" }) : new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), { status: 200, headers: { "content-type": "image/png" } }),
    ) as unknown as typeof fetch;
    const webShare = vi.fn(async () => {});
    const canShare = vi.fn(() => true);
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={null} webShare={webShare} canShare={canShare} origin="https://wrapped.test" address={ADDRESS} />);
    fireEvent.click(screen.getByTestId("share-primary"));
    await waitFor(() => expect(webShare).toHaveBeenCalledTimes(1));
    const calls = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) => String(c[0]));
    expect(calls).toEqual(["/api/share", "/s/abc123/poster-image"]);
    const data = (webShare.mock.calls[0] as unknown as [{ url: string; files: File[] }])[0];
    expect(data.url).toBe("https://wrapped.test/s/abc123");
    expect(data.files).toHaveLength(1);
    expect(data.files[0]?.type).toBe("image/png");
  });

  it("shares the link when the browser cannot share files", async () => {
    const fetchImpl = vi.fn(async (input: RequestInfo | URL) =>
      String(input) === "/api/share" ? response({ shareId: "abc123" }) : new Response(new Uint8Array([1]), { status: 200 }),
    ) as unknown as typeof fetch;
    const webShare = vi.fn(async () => {});
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={null} webShare={webShare} canShare={() => false} origin="https://wrapped.test" address={ADDRESS} />);
    fireEvent.click(screen.getByTestId("share-primary"));
    await waitFor(() => expect(webShare).toHaveBeenCalledWith({ title: expect.any(String), url: "https://wrapped.test/s/abc123" }));
  });
});

describe("the sharing-off notice promises only what renders", () => {
  it("pins the text and renders no download element beside it", () => {
    expect(SHARING_OFF_NOTICE).toBe("Sharing is off right now, so there is no link to copy. Take a screenshot of this slide to keep it.");
    const { container } = render(<ShareActions getJobId={null} initiallyOff />);
    const hasDownloadElement = container.querySelector("a[download], [download]") !== null;
    const promisesDownload = /download/i.test(SHARING_OFF_NOTICE);
    expect(container.textContent).toContain(SHARING_OFF_NOTICE);
    expect(promisesDownload && !hasDownloadElement).toBe(false);
  });

  // W1.4: with an address the receipt block leads and Share drops one visual rank: outlined, not filled.
  describe("with the receipt block", () => {

    // Wave 2 share-loop: Share leads, filled; the receipt rows moved under "More", closed by default.
    it("leads with a filled Share; the receipt rows sit under More, closed by default", () => {
      const { container } = render(<ShareActions getJobId={getJobId} address={ADDRESS} />);
      const share = screen.getByTestId("share-primary");
      expect(share.className).toContain("bg-[color:var(--ink)]");
      expect(container.querySelector("[data-slot=take-it-with-you]")).toBeNull();
      const more = screen.getByRole("button", { name: /More/ });
      expect(more.getAttribute("aria-expanded")).toBe("false");
      fireEvent.click(more);
      expect(more.getAttribute("aria-expanded")).toBe("true");
      const block = container.querySelector("[data-slot=take-it-with-you]");
      expect(block).not.toBeNull();
      expect((share.compareDocumentPosition(block as Node) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0).toBe(true);
    });

    it("keeps the receipt block when sharing is off, and Share still shares the wallet's own link", async () => {
      const writeText = vi.fn(async () => {});
      const { container } = render(<ShareActions getJobId={getJobId} address={ADDRESS} initiallyOff clipboard={{ writeText }} webShare={null} origin="https://wrapped.test" />);
      fireEvent.click(screen.getByRole("button", { name: /More/ }));
      expect(container.querySelector("[data-slot=take-it-with-you]")).not.toBeNull();
      // With a link to share, the notice ("no link to copy") would not be true, so it does not show.
      expect(screen.queryByText(SHARING_OFF_NOTICE)).toBeNull();
      fireEvent.click(screen.getByTestId("share-primary"));
      await waitFor(() => expect(writeText).toHaveBeenCalledWith(`https://wrapped.test/w/${ADDRESS}`));
    });

    it("works with no wallet connected and no job (demo): Share copies the deck link, no POST", async () => {
      const fetchImpl = vi.fn() as unknown as typeof fetch;
      const writeText = vi.fn(async () => {});
      const { container } = render(<ShareActions getJobId={null} address={ADDRESS} fetchImpl={fetchImpl} clipboard={{ writeText }} webShare={null} origin="https://wrapped.test" />);
      fireEvent.click(screen.getByTestId("share-primary"));
      await waitFor(() => expect(writeText).toHaveBeenCalledWith(`https://wrapped.test/w/${ADDRESS}`));
      expect(fetchImpl).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: /More/ }));
      expect(container.querySelector("[data-slot=take-it-with-you]")).not.toBeNull();
      // No job, so no poster to make: no download promised.
      expect(screen.queryByText("Download the image")).toBeNull();
    });

    it("falls back to the deck link when the share request fails", async () => {
      const fetchImpl = vi.fn(async () => response({ error: { code: "INTERNAL_ERROR", message: "x" } }, 500)) as unknown as typeof fetch;
      const writeText = vi.fn(async () => {});
      render(<ShareActions getJobId={getJobId} address={ADDRESS} fetchImpl={fetchImpl} clipboard={{ writeText }} webShare={null} origin="https://wrapped.test" />);
      fireEvent.click(screen.getByTestId("share-primary"));
      await waitFor(() => expect(writeText).toHaveBeenCalledWith(`https://wrapped.test/w/${ADDRESS}`));
    });

    it("orders the three actions Share, Post on X, Challenge a friend, then More", () => {
      const model = { ...genericCardModel(), address: ADDRESS };
      render(<ShareActions getJobId={getJobId} address={ADDRESS} model={model} origin="https://wrapped.test" />);
      const order = [screen.getByTestId("share-primary"), screen.getByTestId("post-on-x"), screen.getByTestId("challenge-friend"), screen.getByRole("button", { name: /More/ })];
      for (let i = 1; i < order.length; i += 1) {
        expect((order[i - 1] as Node).compareDocumentPosition(order[i] as Node) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
      }
      for (const el of order.slice(0, 3)) expect(el.className).toContain("min-h-12");
      expect(screen.getByTestId("challenge-friend").getAttribute("href")).toBe(`/vs?a=${ADDRESS}`);
      const x = new URL(screen.getByTestId("post-on-x").getAttribute("href") ?? "");
      expect(x.origin + x.pathname).toBe("https://x.com/intent/post");
      expect(x.searchParams.get("url")).toBe(`https://wrapped.test/w/${ADDRESS}`);
      expect(x.searchParams.get("text")).toBe(xPostText(model));
      expect(screen.getByTestId("post-on-x").getAttribute("target")).toBe("_blank");
    });

    it("Post on X links the share page once Share made one", async () => {
      const model = { ...genericCardModel(), address: ADDRESS };
      const fetchImpl = vi.fn(async () => response({ shareId: "abc123" })) as unknown as typeof fetch;
      render(<ShareActions getJobId={getJobId} address={ADDRESS} model={model} fetchImpl={fetchImpl} clipboard={{ writeText: async () => {} }} webShare={null} origin="https://wrapped.test" />);
      fireEvent.click(screen.getByTestId("share-primary"));
      await waitFor(() => expect(new URL(screen.getByTestId("post-on-x").getAttribute("href") ?? "").searchParams.get("url")).toBe("https://wrapped.test/s/abc123"));
    });
  });
});

describe("wave 2: the card's More hosts the end row", () => {
  it("the shell's end row steps aside while the card is on screen; Replay and Try another wallet live in More", async () => {
    const onWatchAgain = vi.fn();
    const shell = render(<EndRow onWatchAgain={onWatchAgain} />);
    expect(screen.getByTestId("end-actions")).toBeTruthy();
    const card = render(<ShareActions getJobId={null} address={ADDRESS} />);
    await waitFor(() => expect(screen.queryByTestId("end-actions")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: /More/ }));
    const more = screen.getByTestId("end-actions-more");
    expect(more.querySelector('a[href="/?focus=address"]')?.textContent).toBe("Try another wallet");
    fireEvent.click(screen.getByRole("button", { name: "Replay" }));
    expect(onWatchAgain).toHaveBeenCalledTimes(1);
    // The card leaves (Replay goes back to slide 1): the shell's row comes back.
    card.unmount();
    await waitFor(() => expect(screen.getByTestId("end-actions")).toBeTruthy());
    shell.unmount();
  });
});

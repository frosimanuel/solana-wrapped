// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShareActions, clearSessionShareIds, rememberedShareId } from "@/components/slides/ShareActions";
import { SHARING_OFF_NOTICE } from "@/lib/slides/copy";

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
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={{ writeText }} origin="https://wrapped.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(screen.getByText("Link copied.")).toBeTruthy());
    const call = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect(call[0]).toBe("/api/share");
    expect(JSON.parse(String(call[1].body))).toEqual({ jobId: "job-1" });
    expect(writeText).toHaveBeenCalledWith("https://wrapped.test/s/abc123");
    // R2-06: Download saves the 4:5 poster, not the 1200x630 link preview.
    expect(screen.getByRole("link", { name: "Download" }).getAttribute("href")).toBe("/s/abc123/poster-image");
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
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
    // The Share button gives its place to the field, so the row does not grow under the card.
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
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

  it("opens the Web Share sheet where it exists, and keeps the link field even when the sheet is dismissed", async () => {
    const fetchImpl = vi.fn(async () => response({ shareId: "abc123" })) as unknown as typeof fetch;
    const webShare = vi.fn(async () => {
      throw new DOMException("dismissed", "AbortError");
    });
    const writeText = vi.fn(async () => {});
    render(<ShareActions getJobId={getJobId} fetchImpl={fetchImpl} clipboard={{ writeText }} webShare={webShare} origin="https://wrapped.test" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(await screen.findByLabelText("Share link")).toBeTruthy();
    expect(webShare).toHaveBeenCalledWith(expect.objectContaining({ url: "https://wrapped.test/s/abc123" }));
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Download" }).getAttribute("href")).toBe("/s/abc123/poster-image");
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
    const ADDRESS = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";

    it("puts the receipt rows first and Share under them, outlined", () => {
      const { container } = render(<ShareActions getJobId={getJobId} address={ADDRESS} />);
      const block = container.querySelector("[data-slot=take-it-with-you]");
      const share = screen.getByRole("button", { name: "Share" });
      expect(block).not.toBeNull();
      expect((block as Node).compareDocumentPosition(share) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
      expect(share.className).toContain("border-2");
      expect(share.className).not.toContain("bg-[color:var(--ink)]");
    });

    it("keeps the receipt block when sharing is off, above the notice", () => {
      const { container } = render(<ShareActions getJobId={getJobId} address={ADDRESS} initiallyOff />);
      expect(container.querySelector("[data-slot=take-it-with-you]")).not.toBeNull();
      expect(screen.getByText(SHARING_OFF_NOTICE)).toBeTruthy();
    });

    it("keeps the receipt block with no job to share (demo)", () => {
      const { container } = render(<ShareActions getJobId={null} address={ADDRESS} />);
      expect(container.querySelector("[data-slot=take-it-with-you]")).not.toBeNull();
      expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
    });
  });
});

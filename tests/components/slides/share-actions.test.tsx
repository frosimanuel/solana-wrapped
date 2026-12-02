// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShareActions } from "@/components/slides/ShareActions";
import { SHARING_OFF_NOTICE } from "@/lib/slides/copy";

afterEach(cleanup);

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}
const getJobId = async (): Promise<string> => "job-1";

describe("ShareActions", () => {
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
    expect(screen.getByRole("link", { name: "Download" }).getAttribute("href")).toBe("/s/abc123/opengraph-image");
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
  const scrollIntoView = vi.fn(function (this: Element, _options?: ScrollIntoViewOptions): string {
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
    expect(scrollIntoView.mock.results[0]?.value).toBe("Link copied.");
  });

  it("scrolls to the link field when the clipboard is missing", async () => {
    renderAndShare(vi.fn(async () => response({ shareId: "abc123" })) as unknown as typeof fetch, null);
    await screen.findByLabelText("Share link");
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
    expect(scrollIntoView.mock.results[0]?.value).toContain("Copy this link");
  });

  it("scrolls to the error line", async () => {
    renderAndShare(vi.fn(async () => response({ error: { code: "INTERNAL_ERROR", message: "x" } }, 500)) as unknown as typeof fetch, null);
    await screen.findByText(/could not make a link/);
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
    expect(scrollIntoView.mock.results[0]?.value).toContain("could not make a link");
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
});

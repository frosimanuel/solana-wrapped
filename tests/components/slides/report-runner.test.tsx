// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import demoReport from "@/fixtures/report/demo-report.json";
import { ERROR_COPY, RATE_LIMIT_LONG_COPY, type ErrorCase } from "@/lib/slides/copy";
import { EXAMPLE_WALLET_HREF } from "@/lib/slides/demo";
import type { PollOptions, PollOutcome } from "@/lib/slides/report-client";
import { reportSchema } from "@/lib/report/types";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/wallet/WalletProvider", () => ({
  useWallet: () => ({ wallets: [], address: null, connect: vi.fn(), disconnect: vi.fn(), error: null }),
  useOptionalWallet: () => null,
}));

const runReportJob = vi.fn<(options: PollOptions) => Promise<PollOutcome>>();
vi.mock("@/lib/slides/report-client", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/slides/report-client")>();
  return { ...original, runReportJob: (options: PollOptions) => runReportJob(options) };
});

import { ReportRunner } from "@/components/slides/ReportRunner";

const ADDRESS = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const report = reportSchema.parse(demoReport);

beforeEach(() => {
  runReportJob.mockReset();
  push.mockReset();
});
afterEach(cleanup);

describe("ReportRunner", () => {
  it("shows the loading lines with the real counts while the job runs", async () => {
    runReportJob.mockImplementation(async ({ onProgress }) => {
      onProgress?.({ jobId: "j", current: "fetch-events", done: 1, total: 6, counts: { transactions: 321 }, slow: false });
      return new Promise<PollOutcome>(() => {});
    });
    render(<ReportRunner address={ADDRESS} />);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("found 321 so far"));
  });

  function runUntilMetrics(): void {
    runReportJob.mockImplementation(async ({ onProgress }) => {
      onProgress?.({ jobId: "j", current: "metrics", done: 4, total: 6, counts: {}, slow: false });
      return new Promise<PollOutcome>(() => {});
    });
  }

  // Layout lane (2026-12-09): live, the line read "Reading..." then "Checking which tokens survived..." then "Reading...
  // (found 40 so far)". The line only moves forward within one run.
  // Layout lane: /w/0x... showed the generic "does not look like a wallet" and still POSTed /api/report/start.
  it("an Ethereum address in the URL gets the landing's Ethereum message and never starts a job", () => {
    render(<ReportRunner address={"0x" + "a".repeat(40)} />);
    expect(runReportJob).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("That looks like an Ethereum address. Paste a Solana address.");
  });

  it("a syntactically invalid address in the URL never starts a job", () => {
    render(<ReportRunner address="notanaddress" />);
    expect(runReportJob).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain(ERROR_COPY["invalid-address"].title);
  });

  it("never moves the status line backwards within a run", async () => {
    runReportJob.mockImplementation(async ({ onProgress }) => {
      onProgress?.({ jobId: "j", current: "metrics", done: 4, total: 6, counts: {}, slow: false });
      onProgress?.({ jobId: "j", current: "fetch-events", done: 1, total: 6, counts: { transactions: 40 }, slow: false });
      return new Promise<PollOutcome>(() => {});
    });
    render(<ReportRunner address={ADDRESS} />);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("survived"));
    expect(screen.getByRole("status").textContent).not.toContain("Reading your transactions");
  });

  it("a wallet the job knows has no tokens never reads 'Checking which tokens survived'", async () => {
    runReportJob.mockImplementation(async ({ onProgress }) => {
      onProgress?.({ jobId: "j", current: "metrics", done: 4, total: 6, counts: { transactions: 3, swaps: 0, tokens: 0 }, slow: false });
      return new Promise<PollOutcome>(() => {});
    });
    render(<ReportRunner address={ADDRESS} />);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Writing your punchlines"));
    expect(screen.getByRole("status").textContent).not.toContain("survived");
  });

  it("shows the comparison line with the real sample size when the compare stage runs", async () => {
    runUntilMetrics();
    render(<ReportRunner address={ADDRESS} sampleWallets={300} />);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Comparing you with 300 wallets"));
  });

  it("never shows the comparison line below 100 wallets, or without a sample", async () => {
    runUntilMetrics();
    const { unmount } = render(<ReportRunner address={ADDRESS} sampleWallets={99} />);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("survived"));
    expect(screen.getByRole("status").textContent).not.toContain("Comparing you");
    unmount();
    render(<ReportRunner address={ADDRESS} />);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("survived"));
    expect(screen.getByRole("status").textContent).not.toContain("Comparing you");
  });

  it("shows the taking-longer note when progress says slow", async () => {
    runReportJob.mockImplementation(async ({ onProgress }) => {
      onProgress?.({ jobId: "j", current: "price", done: 3, total: 6, counts: {}, slow: true });
      return new Promise<PollOutcome>(() => {});
    });
    render(<ReportRunner address={ADDRESS} />);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("longer than usual"));
  });

  it("renders the deck for a finished job", async () => {
    runReportJob.mockResolvedValue({ kind: "done", report, jobId: "j", cached: false });
    render(<ReportRunner address={ADDRESS} />);
    await waitFor(() => expect(screen.getByText("Your Solana year, wrapped")).toBeTruthy());
  });

  // Layout lane, item 10: browser Back went to the landing and Forward reopened the deck at slide 1. The screen key rides
  // in the URL (?at=<key>, history.replaceState, no new history entry), so Forward and a refresh open the same screen.
  it("keeps the current screen in the URL and reopens on it", async () => {
    window.history.replaceState(null, "", `/w/${ADDRESS}`);
    try {
      runReportJob.mockResolvedValue({ kind: "done", report, jobId: "j", cached: false });
      const { unmount } = render(<ReportRunner address={ADDRESS} />);
      await waitFor(() => expect(screen.getByTestId("slide-body")).toBeTruthy());
      const firstKey = screen.getByTestId("slide-body").textContent;
      fireEvent.click(screen.getByRole("button", { name: /^Slide 2 of/ }));
      const at = new URLSearchParams(window.location.search).get("at");
      expect(at).not.toBeNull();
      expect(window.location.pathname).toBe(`/w/${ADDRESS}`);
      const there = screen.getByTestId("slide-body").getAttribute("data-field");
      unmount();
      render(<ReportRunner address={ADDRESS} />);
      await waitFor(() => expect(screen.getByTestId("slide-body")).toBeTruthy());
      expect(screen.getByRole("button", { name: new RegExp(`^Slide 2 of`) }).getAttribute("aria-current")).toBe("step");
      expect(screen.getByTestId("slide-body").getAttribute("data-field")).toBe(there);
      expect(screen.getByTestId("slide-body").textContent).not.toBe(firstKey);
      // Back on the first screen the parameter goes away.
      fireEvent.click(screen.getByRole("button", { name: "Previous slide" }));
      expect(new URLSearchParams(window.location.search).get("at")).toBeNull();
    } finally {
      window.history.replaceState(null, "", "/");
    }
  });

  it("drops the fixed wallet chip and offers the motion switch in the Method drawer", async () => {
    runReportJob.mockResolvedValue({ kind: "done", report, jobId: "j", cached: false });
    render(<ReportRunner address={ADDRESS} />);
    await waitFor(() => expect(screen.getByTestId("slide-body")).toBeTruthy());
    expect(document.querySelector(".fixed.top-2.left-2")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "How we computed this" }));
    expect(screen.getByRole("button", { name: /Motion: / })).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("gives the Deck the card model, so the card slide shows the card face and not the fallback rows", async () => {
    window.localStorage.setItem("sw:reduce-motion", "1");
    runReportJob.mockResolvedValue({ kind: "done", report, jobId: "j", cached: false });
    render(<ReportRunner address={ADDRESS} />);
    await waitFor(() => expect(screen.getByTestId("slide-body")).toBeTruthy());
    fireEvent.keyDown(window, { key: "End" });
    // Wave 3 (deck-utility): the utility screen is last now; the card is one step back.
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByRole("region", { name: "Your card" })).toBeTruthy();
    window.localStorage.clear();
  });

  const mapped: readonly (readonly [ErrorCase, string])[] = [
    ["invalid-address", "INVALID_ADDRESS"],
    ["not-a-wallet", "NOT_A_WALLET_PROGRAM"],
    ["job-expired", "JOB_NOT_FOUND"],
    ["not-ready", "REPORT_NOT_READY"],
    ["budget-exhausted", "BUDGET_EXHAUSTED"],
    ["wallet-too-large", "WALLET_TOO_LARGE"],
    ["busy", "CACHE_UNAVAILABLE"],
    ["jobs-off", "JOBS_UNAVAILABLE"],
    ["offline", "NETWORK"],
    ["unknown", "INTERNAL_ERROR"],
  ];
  it.each(mapped)("renders the %s state", async (error, code) => {
    runReportJob.mockResolvedValue({ kind: "error", error, code, jobId: null });
    render(<ReportRunner address={ADDRESS} />);
    expect(await screen.findByText(ERROR_COPY[error].title)).toBeTruthy();
    expect(screen.getByRole("button", { name: ERROR_COPY[error].action })).toBeTruthy();
  });

  it("sends a too-large wallet to the demo instead of retrying", async () => {
    runReportJob.mockResolvedValue({ kind: "error", error: "wallet-too-large", code: "WALLET_TOO_LARGE", jobId: "job-1" });
    render(<ReportRunner address={ADDRESS} />);
    fireEvent.click(await screen.findByRole("button", { name: ERROR_COPY["wallet-too-large"].action }));
    expect(push).toHaveBeenCalledWith(EXAMPLE_WALLET_HREF);
    expect(runReportJob).toHaveBeenCalledTimes(1);
  });

  it("counts down a short Retry-After on a disabled button, then resumes the same job", async () => {
    runReportJob.mockResolvedValueOnce({ kind: "error", error: "rate-limit", code: "RATE_LIMITED", retryAfterSeconds: 1, jobId: "job-9" });
    runReportJob.mockImplementationOnce(() => new Promise<PollOutcome>(() => {}));
    render(<ReportRunner address={ADDRESS} />);
    const waiting = await screen.findByRole("button", { name: "Retry in 1s" });
    expect((waiting as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(await screen.findByRole("button", { name: ERROR_COPY["rate-limit"].action }, { timeout: 3000 }));
    await waitFor(() => expect(runReportJob).toHaveBeenCalledTimes(2));
    expect(runReportJob.mock.calls[1]?.[0].resumeJobId).toBe("job-9");
  });

  it("sends a long Retry-After to the example wallet instead of a retry that would fail", async () => {
    runReportJob.mockResolvedValueOnce({ kind: "error", error: "rate-limit", code: "RATE_LIMITED", retryAfterSeconds: 2400, jobId: "job-9" });
    render(<ReportRunner address={ADDRESS} />);
    expect(await screen.findByText(/about 40 minutes/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: RATE_LIMIT_LONG_COPY.action }));
    expect(push).toHaveBeenCalledWith(EXAMPLE_WALLET_HREF);
    expect(runReportJob).toHaveBeenCalledTimes(1);
  });

  it("keeps waiting on the same job after a stall", async () => {
    runReportJob.mockResolvedValueOnce({ kind: "stalled", jobId: "job-3" });
    runReportJob.mockImplementationOnce(() => new Promise<PollOutcome>(() => {}));
    render(<ReportRunner address={ADDRESS} />);
    fireEvent.click(await screen.findByRole("button", { name: ERROR_COPY.slow.action }));
    await waitFor(() => expect(runReportJob).toHaveBeenCalledTimes(2));
    expect(runReportJob.mock.calls[1]?.[0].resumeJobId).toBe("job-3");
  });

  it("sends the budget and jobs-off cases to the demo, and address errors back to the landing", async () => {
    runReportJob.mockResolvedValueOnce({ kind: "error", error: "jobs-off", code: "JOBS_UNAVAILABLE", jobId: null });
    render(<ReportRunner address={ADDRESS} />);
    fireEvent.click(await screen.findByRole("button", { name: ERROR_COPY["jobs-off"].action }));
    expect(push).toHaveBeenCalledWith(EXAMPLE_WALLET_HREF);
    cleanup();
    runReportJob.mockResolvedValueOnce({ kind: "error", error: "invalid-address", code: "INVALID_ADDRESS", jobId: null });
    render(<ReportRunner address={ADDRESS} />);
    fireEvent.click(await screen.findByRole("button", { name: ERROR_COPY["invalid-address"].action }));
    expect(push).toHaveBeenCalledWith("/");
  });

  it("'not a wallet' offers to paste a wallet and lands on the address field, not 'Try again' on the same address", async () => {
    runReportJob.mockResolvedValueOnce({ kind: "error", error: "not-a-wallet", code: "NOT_A_WALLET_PROGRAM", jobId: "job-1" });
    render(<ReportRunner address={ADDRESS} />);
    const button = await screen.findByRole("button", { name: "Paste a wallet address" });
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    fireEvent.click(button);
    expect(push).toHaveBeenCalledWith("/?focus=address");
    expect(runReportJob).toHaveBeenCalledTimes(1);
  });

  it("sends the missing-key state to the example wallet, since a retry cannot succeed", async () => {
    runReportJob.mockResolvedValueOnce({ kind: "error", error: "missing-key", code: "MISSING_KEY", jobId: null });
    render(<ReportRunner address={ADDRESS} />);
    fireEvent.click(await screen.findByRole("button", { name: ERROR_COPY["missing-key"].action }));
    expect(push).toHaveBeenCalledWith(EXAMPLE_WALLET_HREF);
    expect(runReportJob).toHaveBeenCalledTimes(1);
  });

  it("aborts the job when it unmounts", async () => {
    let signal: AbortSignal | undefined;
    runReportJob.mockImplementation(async (options) => {
      signal = options.signal;
      return new Promise<PollOutcome>(() => {});
    });
    const view = render(<ReportRunner address={ADDRESS} />);
    await act(async () => {});
    view.unmount();
    expect(signal?.aborted).toBe(true);
  });
});

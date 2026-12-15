// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CardSlide } from "@/components/slides/CardSlide";
import { IntroSlide } from "@/components/slides/IntroSlide";
import { displayablePrimaryName, fetchPrimaryName, PrimaryNameProvider } from "@/components/slides/primary-name";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { reportSchema, type Report } from "@/lib/report/types";
import { cardModelForReport } from "@/lib/card/slide-model";
import { toSlideViewModel, type CardSlide as CardView, type IntroSlide as IntroView } from "@/lib/slides/view-model";

afterEach(cleanup);

const ADDRESS = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";

function fixtureReport(): Report {
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${ADDRESS}.json`, "utf8")) as unknown) as Report;
}

function introView(): IntroView {
  const report = fixtureReport();
  const view = toSlideViewModel(report).slides.find((s): s is IntroView => s.key === "intro");
  if (view === undefined || view.data === null) throw new Error("no intro");
  return view;
}

function answering(body: unknown, status = 200): typeof fetch {
  return vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
}

describe("displayablePrimaryName", () => {
  it("keeps a short .sns name and drops anything else", () => {
    expect(displayablePrimaryName("toly.sns")).toBe("toly.sns");
    expect(displayablePrimaryName(null)).toBeNull();
    expect(displayablePrimaryName("toly.sol")).toBeNull();
    expect(displayablePrimaryName("<b>x</b>.sns")).toBeNull();
    expect(displayablePrimaryName("a.b.sns")).toBeNull();
    expect(displayablePrimaryName(`${"a".repeat(21)}.sns`)).toBeNull();
    expect(displayablePrimaryName(`${"a".repeat(20)}.sns`)).toBe(`${"a".repeat(20)}.sns`);
  });
});

describe("fetchPrimaryName", () => {
  it("asks our route for the wallet and returns the name", async () => {
    const fetchImpl = answering({ name: "couponvault.sns" });
    expect(await fetchPrimaryName(ADDRESS, fetchImpl)).toBe("couponvault.sns");
    expect(fetchImpl).toHaveBeenCalledWith(`/api/sns/primary/${ADDRESS}`, expect.objectContaining({ signal: expect.anything() }));
  });

  it("returns null for no name, an error status, bad JSON or a network failure", async () => {
    expect(await fetchPrimaryName(ADDRESS, answering({ name: null }))).toBeNull();
    expect(await fetchPrimaryName(ADDRESS, answering({ name: "x.sns" }, 500))).toBeNull();
    const badJson = vi.fn(async () => new Response("<html>", { status: 200 })) as unknown as typeof fetch;
    expect(await fetchPrimaryName(ADDRESS, badJson)).toBeNull();
    const offline = vi.fn(async () => {
      throw new TypeError("offline");
    }) as unknown as typeof fetch;
    expect(await fetchPrimaryName(ADDRESS, offline)).toBeNull();
  });

  it("gives up after its 1.5 s budget", async () => {
    vi.useFakeTimers();
    try {
      const hanging = vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(new DOMException("timeout", "TimeoutError")));
          }),
      ) as unknown as typeof fetch;
      const pending = fetchPrimaryName(ADDRESS, hanging);
      await vi.advanceTimersByTimeAsync(1600);
      expect(await pending).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("the cover shows the primary name only when there is one", () => {
  it("adds the name before the short address", () => {
    const view = introView();
    const { container } = render(
      <SettleProvider settled>
        <PrimaryNameProvider name="couponvault.sns">
          <IntroSlide view={view} />
        </PrimaryNameProvider>
      </SettleProvider>,
    );
    const name = container.querySelector("[data-slot='intro-primary-name']");
    expect(name?.textContent).toBe("couponvault.sns · ");
    expect(name?.className).toContain("normal-case");
    expect(name?.parentElement?.textContent).toContain(view.data?.shortAddress ?? "missing");
  });

  it("shows nothing new without a name (no provider, or null)", () => {
    const view = introView();
    const bare = render(
      <SettleProvider settled>
        <IntroSlide view={view} />
      </SettleProvider>,
    );
    const bareText = bare.container.textContent;
    expect(bare.container.querySelector("[data-slot='intro-primary-name']")).toBeNull();
    cleanup();
    const withNull = render(
      <SettleProvider settled>
        <PrimaryNameProvider name={null}>
          <IntroSlide view={view} />
        </PrimaryNameProvider>
      </SettleProvider>,
    );
    expect(withNull.container.querySelector("[data-slot='intro-primary-name']")).toBeNull();
    expect(withNull.container.textContent).toBe(bareText);
  });
});

describe("the card on screen matches the shared PNG's name line", () => {
  function renderCard(name: string | null): HTMLElement {
    const report = fixtureReport();
    const view = toSlideViewModel(report).slides.find((s): s is CardView => s.key === "card");
    if (view === undefined || view.data === null) throw new Error("no card");
    const { container } = render(
      <SettleProvider settled>
        <PrimaryNameProvider name={name}>
          <CardSlide view={view} model={cardModelForReport(report)} />
        </PrimaryNameProvider>
      </SettleProvider>,
    );
    return container;
  }

  it("shows the name in place of the short address", () => {
    const meta = renderCard("couponvault.sns").querySelector(".card-v3-meta");
    expect(meta?.textContent).toContain("couponvault.sns");
    expect(meta?.textContent).not.toContain("5FZf");
  });

  it("keeps the short address without a name", () => {
    const meta = renderCard(null).querySelector(".card-v3-meta");
    expect(meta?.textContent).toContain("5FZf");
  });
});

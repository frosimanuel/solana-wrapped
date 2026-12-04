// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-var", className: "font-cls" }) }));

import NotFound from "@/app/not-found";
import ShareGone from "@/app/s/[shareId]/not-found";
import { BEATS } from "@/lib/motion/beats";

afterEach(cleanup);

function delayOf(el: Element | null): string {
  return (el as HTMLElement).style.getPropertyValue("--d");
}

describe.each([
  ["app/not-found.tsx", NotFound, "That page is gone.", "/", /back to your year/i],
  ["app/s/[shareId]/not-found.tsx", ShareGone, "That card is gone.", "/", /make yours/i],
] as const)("%s: two staged beats, CSS only", (file, Page, headline, href, actionName) => {
  it("stages the line at 120 ms and the one action at 440 ms", () => {
    const { container } = render(<Page />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(headline);
    const line = container.querySelector("[data-slot=gone-line]");
    const action = container.querySelector("[data-slot=gone-action]");
    expect(line?.getAttribute("data-m")).toBe("rise");
    expect(delayOf(line)).toBe(String(BEATS.notFound.lineStartMs));
    expect(action?.getAttribute("data-m")).toBe("rise");
    expect(delayOf(action)).toBe(String(BEATS.notFound.actionStartMs));
    expect(line?.contains(screen.getByRole("heading", { level: 1 }))).toBe(true);
  });

  it("has exactly one action, which leads home", () => {
    const { container } = render(<Page />);
    const links = Array.from(container.querySelectorAll("[data-slot=gone-action] a"));
    expect(links).toHaveLength(1);
    expect(screen.getByRole("link", { name: actionName }).getAttribute("href")).toBe(href);
  });

  it("sits in the Stage and Band, and the file imports no motion library", () => {
    const { container } = render(<Page />);
    expect(container.querySelector("[data-testid=stage]")).not.toBeNull();
    expect(container.querySelector("[data-testid=backdrop]")).not.toBeNull();
    const source = readFileSync(file, "utf8");
    expect(source).not.toMatch(/from "motion|framer-motion|motion\/react/);
    expect(source).not.toContain('"use client"');
  });
});

describe("attribution rule on the not-found pages", () => {
  it("the app 404 shows no data, so no attribution; the share 404 keeps its existing one", () => {
    render(<NotFound />);
    expect(screen.queryByText(/Powered by/i)).toBeNull();
    cleanup();
    render(<ShareGone />);
    expect(screen.getByLabelText(/Powered by CoinGecko API/i)).toBeTruthy();
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema, type Report } from "@/lib/report/types";
import { perpsLine } from "@/lib/slides/copy";
import { toSlideViewModel, type SlideView, type SlideViewModel } from "@/lib/slides/view-model";

// R1-07 (D-070): on DNfu's cut deck the busiest screen said "January 16: 45 trades, about $101K moved, at its peak around
// 02:00 UTC." and the rhythm screen right after repeated it; the small print repeated the receipt's fees and failed
// count and the busiest screen's "45 trades in one day". Each fact is said by one screen.
function load(prefix: string): Report {
  const address = BAKED_DEMO_WALLETS.find((a) => a.startsWith(prefix));
  if (address === undefined) throw new Error(`no baked wallet ${prefix}`);
  return reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8")));
}

function slide<K extends SlideView["key"]>(vm: SlideViewModel, key: K): Extract<SlideView, { key: K }> | undefined {
  return vm.slides.find((s): s is Extract<SlideView, { key: K }> => s.key === key);
}

/** 5FZf with a richer small print: free tokens priced and Perps transactions, so the ticker keeps two new facts. */
function withPerps(report: Report, count: number): Report {
  const copy = structuredClone(report);
  if (copy.coverage === undefined) throw new Error("fixture has no coverage");
  copy.coverage = { ...copy.coverage, perpsTxCount: count };
  return copy;
}

describe("the rhythm sentence with the busiest screen in the deck", () => {
  it("5FZf (heavy): busiest and rhythm both shown, the rhythm sentence names no busiest-day fact", () => {
    const vm = toSlideViewModel(load("5FZf"));
    const busiest = slide(vm, "busiest");
    const rhythm = slide(vm, "rhythm");
    expect(busiest?.data).not.toBeNull();
    const sentence = rhythm?.data?.sentence ?? "";
    expect(sentence).not.toMatch(/busiest/i);
    expect(sentence).not.toContain(busiest?.data?.dateLabel ?? "unreachable");
    expect(sentence).toBe("You traded on 62 of 317 days. Your longest break was 8 weeks.");
  });

  it("FKey (degen, no busiest screen): the rhythm sentence keeps the busiest day", () => {
    const vm = toSlideViewModel(load("FKey"));
    expect(slide(vm, "busiest")).toBeUndefined();
    expect(slide(vm, "rhythm")?.data?.sentence).toContain("Your busiest was December 2");
  });
});

describe("the small print says only what no earlier screen said", () => {
  it.each(["5FZf", "FKey", "28K7", "HfzG"])("%s: no fees, no failed count (the receipt rows), and no busiest day when its screen is shown", (prefix) => {
    const vm = toSlideViewModel(withPerps(load(prefix), 4));
    const facts = slide(vm, "ticker")?.data?.facts ?? [];
    expect(facts.join(" ")).not.toMatch(/network fees|failed attempt/);
    if (slide(vm, "busiest") !== undefined) expect(facts.join(" ")).not.toMatch(/trades in one day/);
    // R2-07: the rhythm screen names the busiest day when the busiest screen is out, so the small print never does.
    if (slide(vm, "rhythm") !== undefined) expect(facts.join(" ")).not.toMatch(/trades in one day/);
  });

  it("R2-07 (3h65 shape): rhythm names the busiest day, no busiest screen, and the small print does not say it again", () => {
    const base = withPerps(load("FKey"), 4);
    const rich: Report = { ...base, extras: { ...base.extras!, airdrops: { count: 20, valueUsd: 714 } } };
    const vm = toSlideViewModel(rich);
    expect(slide(vm, "busiest")).toBeUndefined();
    expect(slide(vm, "rhythm")?.data?.sentence).toContain("Your busiest was");
    const facts = slide(vm, "ticker")?.data?.facts ?? [];
    expect(facts.length).toBeGreaterThanOrEqual(2);
    expect(facts.join(" ")).not.toMatch(/trades in one day/);
  });

  it("5FZf with Perps: two new facts remain, so the ticker stays without the busiest day", () => {
    const vm = toSlideViewModel(withPerps(load("5FZf"), 4));
    expect(slide(vm, "busiest")).toBeDefined();
    expect(slide(vm, "ticker")?.data?.facts).toEqual(["216 free tokens landed in your wallet.", perpsLine(4)]);
  });

  it("5FZf without Perps: one new fact left, the ticker is skipped and the deck stays at the floor", () => {
    const vm = toSlideViewModel(load("5FZf"));
    expect(slide(vm, "ticker")).toBeUndefined();
    expect(vm.slides.filter((s) => s.key !== "percentile").length).toBeGreaterThanOrEqual(10);
  });
});

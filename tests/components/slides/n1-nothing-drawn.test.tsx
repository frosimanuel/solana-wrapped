// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BusiestSlide } from "@/components/slides/BusiestSlide";
import { Day1Slide } from "@/components/slides/Day1Slide";
import { LongHoldSlide } from "@/components/slides/LongHoldSlide";
import { RhythmSlide } from "@/components/slides/RhythmSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { busiestView, day1View, longHoldView, rhythmView } from "./n1-fixtures";

afterEach(cleanup);

/**
 * D-068: nothing drawn by code is shown; every visual is a generated object. A decorative shape is an empty,
 * aria-hidden element painted with an inline background (the coral beat bar was one). The rhythm calendar is data,
 * not decoration: its dots are the wallet's real days, so it has children and is allowed.
 */
function drawnShapes(container: HTMLElement): readonly HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('[aria-hidden="true"]')).filter((el) => {
    const isEmpty = el.children.length === 0 && (el.textContent ?? "").trim() === "";
    const isPainted = el.style.background !== "" || el.style.backgroundColor !== "";
    return isEmpty && isPainted;
  });
}

const SCREENS = [
  ["DAY1", <Day1Slide key="d" view={day1View} />],
  ["BUSIEST", <BusiestSlide key="b" view={busiestView} />],
  ["LONGHOLD", <LongHoldSlide key="l" view={longHoldView} />],
  ["RHYTHM", <RhythmSlide key="r" view={rhythmView} />],
] as const;

describe("N1 screens draw no decoration (D-068)", () => {
  for (const [name, node] of SCREENS) {
    it(`${name} settled has no painted empty shape`, () => {
      const { container } = render(<SettleProvider settled>{node}</SettleProvider>);
      expect(drawnShapes(container)).toEqual([]);
    });
  }
});

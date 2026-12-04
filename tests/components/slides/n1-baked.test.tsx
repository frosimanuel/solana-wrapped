// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import thinJson from "@/fixtures/report/HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS.json";
import { shortDate } from "@/components/slides/N1Parts";
import { BusiestSlide } from "@/components/slides/BusiestSlide";
import { Day1Slide } from "@/components/slides/Day1Slide";
import { RhythmSlide } from "@/components/slides/RhythmSlide";
import { SettleProvider } from "@/components/stage/SettleProvider";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel, type SlideView } from "@/lib/slides/view-model";

afterEach(cleanup);

function slide<K extends SlideView["key"]>(json: unknown, key: K): Extract<SlideView, { key: K }> {
  const report = reportSchema.parse(json);
  const found = toSlideViewModel(report, report.extras).slides.find((s) => s.key === key);
  if (found === undefined) throw new Error(`${key} missing`);
  return found as Extract<SlideView, { key: K }>;
}
function settled(node: React.ReactNode) {
  return render(<SettleProvider settled>{node}</SettleProvider>);
}

describe("N1 screens on baked wallets, settled values equal the view's", () => {
  it("BUSIEST on 5FZf: count hero, date, UTC hour, sentence", () => {
    const v = slide(mihaoJson, "busiest");
    const { container } = settled(<BusiestSlide view={v} />);
    expect(container.querySelector(".type-hero")?.textContent).toBe(v.hero?.text);
    expect(container.textContent).toContain(shortDate(v.data!.dateLabel));
    expect(container.textContent).toContain(v.data!.sentence);
    if (v.data!.hourLabel !== null) expect(container.textContent).toContain("UTC");
  });
  it("DAY1 on FKey: date hero, token, sentence", () => {
    const v = slide(fkeyJson, "day1");
    const { container } = settled(<Day1Slide view={v} />);
    expect(container.querySelector(".type-hero")?.textContent).toBe(v.hero?.text);
    expect(container.textContent).toContain(v.data!.token.symbol);
    expect(container.textContent).toContain(v.data!.sentence);
  });
  for (const [name, json] of [["5FZf", mihaoJson], ["HfzG thin", thinJson]] as const) {
    it(`RHYTHM on ${name}: one dot per real day, lit dots are exactly the active days`, () => {
      const v = slide(json, "rhythm");
      const { container } = settled(<RhythmSlide view={v} />);
      const dots = Array.from(container.querySelectorAll<HTMLElement>("[data-day]"));
      const span = (Date.parse(v.data!.windowEnd) - Date.parse(v.data!.windowStart)) / 86_400_000 + 1;
      expect(dots).toHaveLength(span);
      const lit = dots.filter((d) => d.dataset.lit === "true").map((d) => d.dataset.day);
      expect(lit).toEqual(v.data!.days.map((d) => d.date).sort());
      expect(lit).toHaveLength(v.data!.activeDays);
      expect(container.querySelector(".type-hero")?.textContent).toBe(v.hero?.text);
    });
  }
});

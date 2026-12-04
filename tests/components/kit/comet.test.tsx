import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Comet } from "@/components/kit";

/** Viewbox units are the spec's own: 680 x 170, head r=48 (docs/design/wrapped-direction.md section 5). */
function html(seed = 1, settled = false): string {
  return renderToStaticMarkup(<Comet seed={seed} settled={settled} />);
}

type Pt = readonly [number, number];

function tailPoints(markup: string): Pt[] {
  const d = /<path d="([^"]+)" fill="currentColor"[^>]*data-comet="tail"/.exec(markup)?.[1] ?? "";
  const nums = d.match(/-?\d+(?:\.\d+)?/g) ?? [];
  const pts: Pt[] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) pts.push([Number(nums[i]), Number(nums[i + 1])]);
  return pts;
}

describe("Comet shape (K1)", () => {
  it("has a full round head with r=48", () => {
    const m = /<circle[^>]*data-comet="head"[^>]*>/.exec(html());
    expect(m).not.toBeNull();
    expect(m?.[0]).toContain('r="48"');
  });

  it("the tail starts clearly narrower than the head", () => {
    const pts = tailPoints(html());
    expect(pts.length).toBeGreaterThan(10);
    const first = pts[0] as Pt;
    const last = pts[pts.length - 1] as Pt;
    const width = Math.hypot(first[0] - last[0], first[1] - last[1]);
    expect(width).toBeGreaterThan(20);
    expect(width).toBeLessThan(96 * 0.7);
  });

  it("the tail ends in a single point, not a blob", () => {
    const pts = tailPoints(html());
    const n = (pts.length - 1) / 2;
    const tipUpper = pts[Math.floor(n)] as Pt;
    const tipLower = pts[Math.ceil(n)] as Pt;
    expect(Math.hypot(tipUpper[0] - tipLower[0], tipUpper[1] - tipLower[1])).toBeLessThan(0.5);
    const maxX = Math.max(...pts.map((p) => p[0]));
    expect(tipUpper[0]).toBeGreaterThan(maxX - 1);
    expect(tipUpper[0] - 56).toBeGreaterThan(540);
  });

  it("uses no round linecap and no stroke on the visible shapes", () => {
    const markup = html();
    expect(markup).not.toContain('stroke-linecap="round"');
    const visible = markup.replace(/<mask[\s\S]*?<\/mask>/, "");
    expect(visible).not.toContain("stroke=");
  });

  it("the tail is a gentle arc, not a hook", () => {
    for (const seed of [1, 2, 3, 4, 11]) {
      const pts = tailPoints(html(seed));
      const ys = pts.map((p) => p[1]);
      const span = Math.max(...ys) - Math.min(...ys);
      expect(span, `seed ${seed}`).toBeLessThan(100);
      const xs = pts.slice(0, (pts.length - 1) / 2 + 1).map((p) => p[0]);
      for (let i = 1; i < xs.length; i += 1) expect(xs[i] as number).toBeGreaterThanOrEqual(xs[i - 1] as number);
    }
  });

  it("is aria-hidden and keeps pathLength=1 draw-on", () => {
    expect(html()).toContain('aria-hidden="true"');
    expect(html()).toContain('pathLength="1"');
  });

  it("debris dots are seeded and flat", () => {
    expect(html(1)).toBe(html(1));
    expect(html(1)).not.toBe(html(2));
    expect(html().match(/data-comet="debris"/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });

  it("reduced motion: settled is the final frame with no animation class", () => {
    expect(html(1, true)).not.toContain("kit-anim");
    expect(html(1, true)).toContain('data-comet="head"');
    expect(html(1, true)).toContain('data-comet="tail"');
  });

  it("css: reduced motion kills the anims and pause stops them", () => {
    const css = readFileSync(join(process.cwd(), "components/kit/kit.css"), "utf8");
    expect(css).toMatch(/\[data-paused="true"\] \.kit-anim\s*\{\s*animation-play-state: paused/);
    expect(css).toMatch(/\[data-reduced-motion="true"\] \.kit-anim\s*\{\s*animation: none/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.kit-anim\s*\{\s*animation: none/);
  });
});

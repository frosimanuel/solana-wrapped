import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Prod check (Dec 14): on desktop the head to head scrolls inside the phone frame, and the browser's default scrollbar
// drew a light track down the frame's right edge, which shows in the demo video. The scroll box keeps its scroll but
// draws a thin scrollbar in the line colour on a clear track.
describe("the head to head scroll box", () => {
  const source = readFileSync(join(process.cwd(), "components/versus/VersusView.tsx"), "utf8");
  const scrollBox = source.split("\n").find((line) => line.includes('data-slot="versus"')) ?? "";

  it("still scrolls inside the frame", () => {
    expect(scrollBox).toContain("overflow-y-auto");
  });
  it("draws a thin scrollbar in the line colour on a clear track", () => {
    expect(scrollBox).toContain("[scrollbar-width:thin]");
    expect(scrollBox).toContain("[scrollbar-color:var(--color-line)_transparent]");
  });
});

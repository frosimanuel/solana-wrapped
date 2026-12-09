import { describe, expect, it } from "vitest";
import { LOADING_NOTE } from "@/lib/slides/copy";

// R2 timed busy wallets on production at 76 to 111 s; the note promised "up to a minute".
describe("the loading note's promise", () => {
  it("covers the slowest measured busy wallet (111 s)", () => {
    expect(LOADING_NOTE).toContain("Busy wallets can take up to two minutes.");
    expect(LOADING_NOTE).not.toContain("up to a minute");
  });
});

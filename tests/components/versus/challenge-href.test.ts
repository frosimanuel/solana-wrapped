import { describe, expect, it } from "vitest";
import { challengeHref } from "@/components/slides/EndRow";

describe("challengeHref", () => {
  it("prefills the deck's wallet", () => {
    expect(challengeHref("/w/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ")).toBe("/vs?a=5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ");
  });
  it("falls back to the empty form anywhere else", () => {
    expect(challengeHref("/s/abc")).toBe("/vs");
    expect(challengeHref(null)).toBe("/vs");
  });
});

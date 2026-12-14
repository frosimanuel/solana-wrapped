import { describe, expect, it } from "vitest";
import { exampleOpponentPath } from "@/components/versus/VersusForm";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const FKEY = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const OTHER = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";

describe("exampleOpponentPath", () => {
  it("plays a filled-in wallet against the first example wallet", () => {
    expect(exampleOpponentPath(OTHER, [MIHAO, FKEY])).toBe(`/vs/${OTHER}/${MIHAO}`);
  });
  it("picks the other example when the wallet is the first example itself", () => {
    expect(exampleOpponentPath(MIHAO, [MIHAO, FKEY])).toBe(`/vs/${MIHAO}/${FKEY}`);
  });
  it("offers nothing without a valid wallet or without examples", () => {
    expect(exampleOpponentPath("", [MIHAO, FKEY])).toBeNull();
    expect(exampleOpponentPath("hello", [MIHAO, FKEY])).toBeNull();
    expect(exampleOpponentPath(OTHER, null)).toBeNull();
  });
});

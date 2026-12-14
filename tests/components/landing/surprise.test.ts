import { describe, expect, it } from "vitest";
import { pickSurprise } from "@/components/landing/surprise";

const POOL = ["a", "b", "c", "d"];

describe("pickSurprise", () => {
  it("indexes the choices uniformly by the injected random", () => {
    expect(pickSurprise(POOL, null, () => 0)).toBe("a");
    expect(pickSurprise(POOL, null, () => 0.26)).toBe("b");
    expect(pickSurprise(POOL, null, () => 0.5)).toBe("c");
    expect(pickSurprise(POOL, null, () => 0.99)).toBe("d");
  });

  it("never returns the previous pick while another wallet exists", () => {
    for (const previous of POOL) {
      for (const r of [0, 0.2, 0.5, 0.7, 0.999]) {
        const pick = pickSurprise(POOL, previous, () => r);
        expect(pick).not.toBeNull();
        expect(pick).not.toBe(previous);
      }
    }
  });

  it("returns the only wallet when the pool is one and it equals the previous pick", () => {
    expect(pickSurprise(["a"], "a", () => 0.7)).toBe("a");
  });

  it("ignores a previous pick that is not in the pool", () => {
    expect(pickSurprise(POOL, "zzz", () => 0)).toBe("a");
  });

  it("returns null for an empty pool", () => {
    expect(pickSurprise([], null, () => 0.3)).toBeNull();
    expect(pickSurprise([], "a", () => 0.3)).toBeNull();
  });
});

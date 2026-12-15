import { describe, expect, it } from "vitest";
import { looksLikeSnsName, parseSnsName } from "@/lib/solana/sns-name";

describe("parseSnsName", () => {
  it("lowercases, trims and reads a typed .sol", () => {
    expect(parseSnsName("Toly.SOL ")).toEqual({ ok: true, label: "toly", typedTld: ".sol" });
  });

  it("reads .sns", () => {
    expect(parseSnsName("bonfida.sns")).toEqual({ ok: true, label: "bonfida", typedTld: ".sns" });
  });

  it.each(["", ".sns", ".sol", "a.b.sns", "a b.sns", "toly", "a/b.sns", "a?b.sns", "a#b.sns"])("rejects %j", (input) => {
    expect(parseSnsName(input)).toEqual({ ok: false });
  });

  it("accepts a 64-character label and rejects 65", () => {
    expect(parseSnsName(`${"a".repeat(64)}.sns`).ok).toBe(true);
    expect(parseSnsName(`${"a".repeat(65)}.sns`)).toEqual({ ok: false });
  });
});

describe("looksLikeSnsName", () => {
  it("is true for .sns and .sol in any case, with whitespace", () => {
    expect(looksLikeSnsName(" Toly.SNS")).toBe(true);
    expect(looksLikeSnsName("toly.sol")).toBe(true);
  });

  it("is false for addresses and bare words", () => {
    expect(looksLikeSnsName("Fw1ETanDZafof7xEULsnq9UY6o71Tpds89tNwPkWLb1v")).toBe(false);
    expect(looksLikeSnsName("toly")).toBe(false);
  });
});

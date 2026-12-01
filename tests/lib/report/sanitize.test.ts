import { describe, expect, it } from "vitest";
import { sanitizeLabel } from "@/lib/report/sanitize";

describe("sanitizeLabel", () => {
  it("keeps a normal name", () => {
    expect(sanitizeLabel("Dogwifhat")).toBe("Dogwifhat");
  });
  it("strips the right-to-left override and other bidi controls", () => {
    expect(sanitizeLabel("‮gnp.exe")).toBe("gnp.exe");
    expect(sanitizeLabel("a⁦b⁩c‎d‏e")).toBe("abcde");
  });
  it("strips control and zero-width characters", () => {
    expect(sanitizeLabel("A\u0000B\u0007C​D‌E﻿F⁠G\u007FH")).toBe("ABCDEFGH");
  });
  it("removes embedded URLs, including ones hidden by zero-width characters", () => {
    expect(sanitizeLabel("Claim https://evil.example/x now")).toBe("Claim now");
    expect(sanitizeLabel("Visit www.scam.io/free")).toBe("Visit");
    expect(sanitizeLabel("ht​tps://evil.example OK")).toBe("OK");
    expect(sanitizeLabel("Send to claim-sol.xyz")).toBe("Send to");
  });
  it("collapses whitespace", () => {
    expect(sanitizeLabel("  a \n\t  b   c ")).toBe("a b c");
  });
  it("truncates a 60-character name to 24 characters with an ellipsis", () => {
    const out = sanitizeLabel("A".repeat(60));
    expect([...out]).toHaveLength(24);
    expect(out.endsWith("…")).toBe(true);
  });
  it("does not truncate at exactly 24", () => {
    expect(sanitizeLabel("B".repeat(24))).toBe("B".repeat(24));
  });
  it("keeps emoji and never splits a surrogate pair when truncating", () => {
    expect(sanitizeLabel("\u{1F680} MOON \u{1F415}")).toBe("\u{1F680} MOON \u{1F415}");
    const out = sanitizeLabel("\u{1F680}".repeat(40));
    expect([...out]).toHaveLength(24);
    expect(out).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
  });
  it("falls back to a neutral label when nothing is left", () => {
    expect(sanitizeLabel("‮​")).toBe("Unnamed token");
    expect(sanitizeLabel("https://evil.example")).toBe("Unnamed token");
  });
});

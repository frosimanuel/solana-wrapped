import { describe, expect, it } from "vitest";
import { DEFAULT_SITE_URL, resolveSiteUrl } from "@/lib/site-url";

describe("resolveSiteUrl", () => {
  it("prefers NEXT_PUBLIC_SITE_URL", () => {
    const url = resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://wrapped.example", VERCEL_URL: "x.vercel.app" });
    expect(url.href).toBe("https://wrapped.example/");
  });

  it("falls back to https on VERCEL_URL, which is a bare hostname", () => {
    expect(resolveSiteUrl({ VERCEL_URL: "solana-wrapped-abc.vercel.app" }).href).toBe(
      "https://solana-wrapped-abc.vercel.app/",
    );
  });

  it("ignores empty strings and ends on localhost", () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "", VERCEL_URL: "" }).href).toBe(`${DEFAULT_SITE_URL}/`);
  });
});

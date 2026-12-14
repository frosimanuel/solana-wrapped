import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";

describe("next.config tracing (HIGH-1)", () => {
  it.each(["/api/report/start", "/api/report/[id]", "/api/share", "/api/receipt/[address]", "/w/[address]/receipt"])("ships fixtures/report with %s", (route) => {
    expect(nextConfig.outputFileTracingIncludes?.[route]).toContain("./fixtures/report/**/*");
  });
});

describe("next.config headers (MEDIUM-4)", () => {
  async function headerMap(): Promise<Record<string, string>> {
    const rules = await nextConfig.headers?.();
    const all = (rules ?? []).find((r) => r.source === "/:path*");
    return Object.fromEntries((all?.headers ?? []).map((h) => [h.key, h.value]));
  }
  it("sets the five safe headers on every path", async () => {
    const h = await headerMap();
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["Permissions-Policy"]).toBe("camera=(), microphone=(), geolocation=()");
    expect(h["Content-Security-Policy"]).toBeTypeOf("string");
  });
  it("CSP denies framing and does not touch script-src or default-src", async () => {
    const csp = (await headerMap())["Content-Security-Policy"] ?? "";
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toMatch(/connect-src 'self' /);
    expect(csp).toMatch(/style-src 'self' 'unsafe-inline'/);
    expect(csp).not.toMatch(/script-src|default-src/);
  });
});

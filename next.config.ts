import type { NextConfig } from "next";

// No script-src or default-src on purpose: Next injects inline scripts and a nonce setup is a bigger change.
// The directives below do not touch scripts. connect-src covers the app's own API and the Solana RPC and
// websocket endpoints the wallet adapters use; token logos are external images, so img-src stays open.
const CSP = [
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  "connect-src 'self' https://*.solana.com wss://*.solana.com https://*.helius-rpc.com wss://*.helius-rpc.com",
  "style-src 'self' 'unsafe-inline'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: CSP },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
] as const;

const nextConfig: NextConfig = {
  // The share card reads fonts and the attribution logo with fs at request time; the path is built
  // from variables, so tracing cannot see it. Ship both folders with the card routes.
  outputFileTracingIncludes: {
    "/s/[shareId]/opengraph-image": ["./public/fonts/**/*", "./public/brand/**/*"],
    "/s/[shareId]/twitter-image": ["./public/fonts/**/*", "./public/brand/**/*"],
    // loadDemoReport reads fixtures/report/<address>.json at a runtime-built path; tracing cannot see it.
    // Without the files in the function, a demo address would fall through to a live job (HIGH-1).
    "/api/report/start": ["./fixtures/report/**/*"],
    "/api/report/[id]": ["./fixtures/report/**/*"],
    "/api/share": ["./fixtures/report/**/*"],
    "/api/receipt/[address]": ["./fixtures/report/**/*"],
    "/w/[address]/receipt": ["./fixtures/report/**/*"],
    "/api/mcp": ["./fixtures/report/**/*"],
    // The export zip reads the report fixtures (as the receipt does) and two published files from public/.
    "/w/[address]/export/everything.zip": ["./fixtures/report/**/*", "./public/llms.txt", "./public/schema/**/*"],
    "/w/[address]/export": ["./fixtures/report/**/*"],
    "/w/[address]/books/ledger.csv": ["./fixtures/report/**/*"],
  },
  async headers() {
    return [{ source: "/:path*", headers: [...SECURITY_HEADERS] }];
  },
  /* config options here */
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

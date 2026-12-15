import type { Metadata } from "next";
import { resolveSiteUrl } from "@/lib/site-url";
import { fontVariables } from "@/lib/slides/fonts";
import { Providers } from "./providers";
import "./globals.css";
import { BRAND_NAME } from "@/lib/content/brand";

// Wave 4 (landing-rebrand): the landing's headline and subline, then the one thing to do. Kept in step with
// components/landing/subline.ts by tests/app/landing-og.test.tsx.
const DESCRIPTION =
  "Your Solana trades, priced. All of it yours. Helius shows what you did. CoinGecko shows what it was worth, before and after. Paste any wallet and take the data anywhere.";
const SOCIAL_TITLE = "Not another 2026 Wrapped";

// D-035: the image comes from app/opengraph-image.tsx and app/twitter-image.tsx (file convention). metadataBase makes
// its URL absolute from NEXT_PUBLIC_SITE_URL or Vercel's VERCEL_URL, so no new env var is required.
export const metadata: Metadata = {
  metadataBase: resolveSiteUrl(process.env),
  title: BRAND_NAME,
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: BRAND_NAME, title: SOCIAL_TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: SOCIAL_TITLE, description: DESCRIPTION },
};

// The attribution lives where the design puts it: inside every slide, on the share card and in the landing footer.
export default function RootLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { resolveSiteUrl } from "@/lib/site-url";
import { fontVariables } from "@/lib/slides/fonts";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: resolveSiteUrl(process.env),
  title: "Solana Wrapped",
  description:
    "Paste any Solana wallet and see its year: the sells you regret, the tokens that died, and how you rank against other wallets.",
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

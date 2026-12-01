import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Attribution } from "@/components/Attribution";
import { Providers } from "./providers";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Solana Wrapped",
  description: "A year in review for any Solana wallet, long tail included.",
};

export default function RootLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>
          {children}
          <footer className="px-4 py-6 text-center">
            <Attribution />
          </footer>
        </Providers>
      </body>
    </html>
  );
}

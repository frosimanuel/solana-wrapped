import type { Metadata } from "next";
import { VersusRunner } from "@/components/versus/VersusRunner";
import { fontVariables } from "@/lib/slides/fonts";
import { BRAND_NAME } from "@/lib/content/brand";

interface PageProps {
  readonly params: Promise<{ a: string; b: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { a, b } = await params;
  const title = `${a.slice(0, 4)}...${a.slice(-4)} vs ${b.slice(0, 4)}...${b.slice(-4)}: ${BRAND_NAME} head to head`;
  return { title, description: "Two Solana wallets, one 2026, played round by round. Powered by CoinGecko API." };
}

export default async function VersusPage({ params }: PageProps): Promise<React.JSX.Element> {
  const { a, b } = await params;
  return (
    <main id="main" className={`${fontVariables} flex flex-1 flex-col font-sans`}>
      <VersusRunner a={decodeURIComponent(a)} b={decodeURIComponent(b)} />
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { servedDemoWallets } from "@/components/landing/demo-wallets";
import { Attribution } from "@/components/landing/Attribution";
import "@/components/landing/night-controls.css";
import { Stage } from "@/components/stage/Stage";
import { VersusForm } from "@/components/versus/VersusForm";
import { fontVariables } from "@/lib/slides/fonts";

export const metadata: Metadata = {
  title: "Head to head: your Solana year vs a friend's",
  description: "Two wallets, one 2026, same rules. Trades, profit, best trade, graveyard and more, round by round.",
};

interface PageProps {
  readonly searchParams: Promise<{ a?: string | string[] }>;
}

export default async function VersusStartPage({ searchParams }: PageProps): Promise<React.JSX.Element> {
  const { a } = await searchParams;
  const initialA = typeof a === "string" ? a : "";
  const samples = servedDemoWallets();
  const first = samples[0];
  const second = samples[1];
  const samplePair: readonly [string, string] | null = first !== undefined && second !== undefined ? [first, second] : null;
  return (
    <main id="main" className={`${fontVariables} flex flex-1 flex-col font-sans`}>
      <Stage field="night">
        <div data-night-controls="" className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 pt-8 pb-8">
          <Link href="/" className="type-tag">
            Solana Wrapped
          </Link>
          <h1 className="type-display-word text-[clamp(36px,12cqi,56px)] leading-[0.9]">Head to head</h1>
          <p className="type-sentence max-w-[32ch]">
            Your 2026 against a friend&apos;s. Trades, profit, the trade that got away, the graveyard. Round by round.
          </p>
          <VersusForm initialA={initialA} samplePair={samplePair} />
          <footer className="mt-auto flex flex-col gap-1 pt-4">
            <Attribution />
            <p className="type-footer">Public on-chain data. Not financial advice.</p>
          </footer>
        </div>
      </Stage>
    </main>
  );
}

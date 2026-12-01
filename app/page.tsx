import { AttributionLink } from "@/components/slides/AttributionLink";
import { LandingForm } from "@/components/slides/LandingForm";

export default function Home(): React.JSX.Element {
  return (
    <>
      <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 py-12">
        <h1 className="font-display text-3xl tracking-tight">Your Solana year, wrapped</h1>
        <p className="text-md text-text-2">
          Paste any wallet and see its 2026: the sells you regret, the tokens that died, and how you rank against other wallets.
        </p>
        <LandingForm />
      </main>
      <footer className="flex flex-col items-center gap-1 px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <AttributionLink />
        <p className="text-xs text-text-2">For fun, not financial advice. Public on-chain data only.</p>
      </footer>
    </>
  );
}

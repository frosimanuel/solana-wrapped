import { AddressForm } from "@/components/AddressForm";
import { ConnectButton } from "@/components/wallet/ConnectButton";

export default function Home(): React.JSX.Element {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Solana Wrapped</h1>
      <p className="text-muted-foreground">
        Your 2026 on Solana, including the tokens that died and the sells you regret.
      </p>
      <AddressForm />
      <ConnectButton />
    </main>
  );
}

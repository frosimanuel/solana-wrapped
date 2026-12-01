import { Attribution } from "@/components/Attribution";

export default async function WalletPage({
  params,
}: {
  params: Promise<{ address: string }>;
}): Promise<React.JSX.Element> {
  const { address } = await params;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-12">
      <p className="break-all font-mono text-sm">{address}</p>
      <p className="text-muted-foreground">Report coming.</p>
      <Attribution />
    </main>
  );
}

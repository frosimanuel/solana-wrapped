"use client";

import { createSolanaRpc, type Address, type Signature } from "@solana/kit";
import { useState } from "react";
import { BUTTON_CLASS, readShareId, rememberShareId, rememberedShareId } from "@/components/slides/ShareActions";
import { useGetJobId } from "@/components/slides/share-context";
import { useOptionalWallet, type WalletContextValue } from "@/components/wallet/WalletProvider";
import { DEVNET_RPC_URL, MINT_CHAIN } from "@/lib/solana/mint/core";
import { mintCollectible, type MintOutcome } from "@/lib/solana/mint/flow";
import { explorerAddressUrl, explorerTxUrl } from "@/lib/solana/mint/metadata";

/** Where a judge or a user gets free devnet SOL (the RPC faucet is closed: docs/research/cnft-spike.md). */
export const DEVNET_FAUCET_URL = "https://faucet.solana.com";

const LINK_CLASS = "type-tag underline underline-offset-4 text-[color:var(--ink)]";
const CONFIRM_TRIES = 20;
const CONFIRM_WAIT_MS = 1500;

type Phase = { readonly kind: "idle" } | { readonly kind: "working" } | MintOutcome;

async function shareIdFor(jobId: string): Promise<string> {
  const remembered = rememberedShareId(jobId);
  if (remembered !== null) return remembered;
  const response = await fetch("/api/share", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId }) });
  const shareId = readShareId(await response.json().catch(() => null));
  if (!response.ok || shareId === null) throw new Error("no share");
  rememberShareId(jobId, shareId);
  return shareId;
}

async function fetchName(url: string): Promise<string> {
  const response = await fetch(url);
  const body: unknown = await response.json().catch(() => null);
  const name = typeof body === "object" && body !== null ? (body as { name?: unknown }).name : undefined;
  if (!response.ok || typeof name !== "string") throw new Error("no metadata");
  return name;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * "Keep it on-chain": mints this card as a Metaplex Core collectible on devnet, signed and paid by the reader's own
 * wallet (about 0.0035 devnet SOL). Devnet only: the blockhash and the send both use the devnet RPC, so no mainnet
 * transaction can come out of it. The image and JSON are this card's share routes.
 */
export function OnchainCollectible(): React.JSX.Element | null {
  const wallet = useOptionalWallet();
  const getJobId = useGetJobId();
  if (wallet === null || getJobId === null) return null;
  return <MintPanel wallet={wallet} getJobId={getJobId} />;
}

function MintPanel({ wallet, getJobId }: { readonly wallet: WalletContextValue; readonly getJobId: () => Promise<string> }): React.JSX.Element {
  const { wallets, address, connect, signTransaction } = wallet;
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });

  async function onMint(): Promise<void> {
    if (address === null || signTransaction === null) return;
    setPhase({ kind: "working" });
    const rpc = createSolanaRpc(DEVNET_RPC_URL);
    const outcome = await mintCollectible({
      payer: address as Address,
      origin: window.location.origin,
      getShareId: async () => shareIdFor(await getJobId()),
      fetchName,
      getBalance: async (payer) => (await rpc.getBalance(payer, { commitment: "confirmed" }).send()).value,
      getLatestBlockhash: async () => (await rpc.getLatestBlockhash({ commitment: "confirmed" }).send()).value,
      signTransaction,
      sendTransaction: async (base64) =>
        rpc.sendTransaction(base64 as Parameters<typeof rpc.sendTransaction>[0], { encoding: "base64", preflightCommitment: "confirmed" }).send(),
      confirm: async (signature) => {
        for (let i = 0; i < CONFIRM_TRIES; i += 1) {
          const { value } = await rpc.getSignatureStatuses([signature as Signature]).send();
          const status = value[0];
          if (status?.err) return false;
          if (status?.confirmationStatus === "confirmed" || status?.confirmationStatus === "finalized") return true;
          await sleep(CONFIRM_WAIT_MS);
        }
        return false;
      },
    });
    setPhase(outcome);
  }

  let body: React.ReactNode;
  if (phase.kind === "minted" || phase.kind === "sent") {
    body = (
      <p className="type-body">
        {phase.kind === "minted" ? "Minted on devnet. " : "Sent to devnet, still confirming. "}
        <a href={explorerAddressUrl(phase.asset)} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
          See the collectible
        </a>{" "}
        <a href={explorerTxUrl(phase.signature)} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
          Transaction
        </a>
      </p>
    );
  } else if (address === null) {
    body =
      wallets.length === 0 ? (
        <p className="type-body">Connect a Solana wallet like Phantom to mint this card as a devnet collectible.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="type-body">Mint this card on devnet with</span>
          {wallets.map((w) => (
            <button key={w.name} type="button" className={LINK_CLASS} onClick={() => void connect(w.name)}>
              {w.name}
            </button>
          ))}
        </div>
      );
  } else if (signTransaction === null) {
    body = <p className="type-body">This wallet can&apos;t sign devnet transactions here. Try Phantom or Solflare.</p>;
  } else {
    body = (
      <div className="flex flex-col gap-2">
        <button type="button" className={BUTTON_CLASS} disabled={phase.kind === "working"} onClick={() => void onMint()}>
          {phase.kind === "working" ? "Check your wallet" : "Mint it on devnet"}
        </button>
        {phase.kind === "no-sol" ? (
          <p role="alert" className="type-body">
            This wallet needs about 0.004 devnet SOL (free, not real money).{" "}
            <a href={DEVNET_FAUCET_URL} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
              Get some at the Solana faucet
            </a>
            , then try again.
          </p>
        ) : null}
        {phase.kind === "rejected" ? <p role="alert" className="type-body">Nothing was signed, so nothing was minted.</p> : null}
        {phase.kind === "no-share" ? <p role="alert" className="type-body">Sharing is off right now, and the collectible needs the share card.</p> : null}
        {phase.kind === "failed" ? <p role="alert" className="type-body">Devnet didn&apos;t take it. Nothing was charged on mainnet. Try again.</p> : null}
      </div>
    );
  }

  return (
    <section data-slot="mint-collectible" data-chain={MINT_CHAIN} aria-label="Devnet collectible" className="flex flex-col gap-2 border-t-2 border-[color:var(--ink)] pt-3">
      <h3 className="type-tag">Keep it on-chain</h3>
      {body}
    </section>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { describeAddressError, parseWalletAddress } from "@/lib/solana/address";

export function AddressForm(): React.JSX.Element {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const parsed = parseWalletAddress(value);
    if (!parsed.ok) {
      setError(describeAddressError(parsed.reason));
      return;
    }
    setError(null);
    router.push(`/w/${parsed.address}`);
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full flex-col gap-3">
      <label htmlFor="address" className="text-sm font-medium">
        Solana wallet address
      </label>
      <input
        id="address"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Paste any address"
        autoComplete="off"
        spellCheck={false}
        className="h-11 w-full rounded-md border border-input bg-background px-3 font-mono text-sm"
      />
      {error !== null ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg">
        Show my year
      </Button>
    </form>
  );
}

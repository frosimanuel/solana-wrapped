"use client";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { ProvenanceView } from "@/lib/slides/view-model";

export interface ProvenanceDrawerProps {
  readonly title: string;
  readonly provenance: ProvenanceView;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/** Same shadcn Sheet at every width (decision: no vaul). Radix returns focus to the trigger on close. */
export function ProvenanceDrawer({ title, provenance, open, onOpenChange }: ProvenanceDrawerProps): React.JSX.Element {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>How we computed this</SheetTitle>
          <SheetDescription>{title}</SheetDescription>
        </SheetHeader>
        <p className="text-md">{provenance.summary}</p>
        <ul className="flex flex-col gap-3">
          {provenance.entries.map((entry) => (
            <li key={`${entry.source}:${entry.endpoint}`} className="rounded-tile border border-line bg-bg p-3 text-sm">
              <p className="font-semibold">{entry.source === "coingecko" ? "CoinGecko" : "Helius"}</p>
              <p className="font-mono break-all text-text-2">{entry.endpoint}</p>
              {entry.method ? <p className="mt-1">{entry.method}</p> : null}
              {entry.window ? <p className="text-text-2">{entry.window}</p> : null}
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

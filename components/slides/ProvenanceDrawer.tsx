"use client";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { METHOD_BEATS } from "@/components/slides/method-beats";
import { SOL_PROVENANCE_LINE, type PROFIT_LABELS } from "@/lib/slides/copy";
import type { ProvenanceView } from "@/lib/slides/view-model";

export interface ProvenanceDrawerProps {
  readonly title: string;
  /** The plain source line of the slide ("Trades from Solana... Prices from CoinGecko..."). It leads the drawer (motion.md 3.2). */
  readonly source?: string;
  readonly provenance: ProvenanceView;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** Motion switch. `device` means the OS already asks for reduced motion: shown off and disabled. */
  readonly motion?: { readonly state: "on" | "off" | "device"; readonly onToggle: () => void };
  /** Anything the page wants inside the drawer (the wallet chip). */
  readonly extra?: React.ReactNode;
  /** The card screen's "why" line (`archetype.why`): the rule that picked the title, with the real numbers. */
  readonly archetypeWhy?: string;
  /** The three named profit figures (`SlideViewModel.profitLabels`) with what each one means. */
  readonly profitLabels?: typeof PROFIT_LABELS;
}

const MOTION_LABEL = { on: "Motion: On", off: "Motion: Off", device: "Motion: Off by your device" } as const;

/** Same shadcn Sheet at every width (decision: no vaul). Radix returns focus to the trigger on close. */
export function ProvenanceDrawer({ title, source, provenance, open, onOpenChange, motion, extra, archetypeWhy, profitLabels }: ProvenanceDrawerProps): React.JSX.Element {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>How we computed this</SheetTitle>
          <SheetDescription>{title}</SheetDescription>
        </SheetHeader>
        {source === undefined || source === "" ? null : (
          <p data-testid="drawer-source" className="text-meta text-text-2">
            {source}
          </p>
        )}
        <p className="text-body">{provenance.summary}</p>
        <ul className="flex flex-col border-b border-line">
          {provenance.entries.map((entry) => (
            <li key={`${entry.source}:${entry.endpoint}`} className="flex flex-col gap-1 border-t border-line py-3 text-meta">
              <p className="text-label font-semibold tracking-[0.08em] uppercase">{entry.source === "coingecko" ? "CoinGecko" : "Helius"}</p>
              <p className="break-all text-text-2">{entry.endpoint}</p>
              {entry.method ? <p>{entry.method}</p> : null}
              {entry.window ? <p className="text-text-2">{entry.window}</p> : null}
            </li>
          ))}
        </ul>
        {provenance.notes !== undefined && provenance.notes.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-label font-semibold tracking-[0.08em] uppercase">What to keep in mind</p>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-meta">
              {provenance.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {archetypeWhy === undefined || archetypeWhy === "" ? null : (
          <p data-testid="drawer-archetype-why" className="text-body">
            {archetypeWhy}
          </p>
        )}
        {profitLabels === undefined ? null : (
          <div data-testid="drawer-profit-labels" className="flex flex-col gap-2">
            <p className="text-label font-semibold tracking-[0.08em] uppercase">Three different profit figures</p>
            <ul className="flex flex-col border-b border-line">
              {Object.values(profitLabels).map((entry) => (
                <li key={entry.label} className="flex flex-col gap-1 border-t border-line py-3 text-meta">
                  <p className="font-semibold">{entry.label}</p>
                  <p className="text-text-2">{entry.method}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div data-testid="drawer-method-beats" className="flex flex-col gap-2">
          <p className="text-label font-semibold tracking-[0.08em] uppercase">How the rest of the story is made</p>
          <p className="text-meta text-text-2">{SOL_PROVENANCE_LINE}</p>
          <ul className="flex flex-col border-b border-line">
            {METHOD_BEATS.map((beat) => (
              <li key={beat.id} className="flex flex-col gap-1 border-t border-line py-3 text-meta">
                <p className="font-semibold">{beat.name}</p>
                {beat.entries.map((entry) => (
                  <div key={`${entry.source}:${entry.endpoint}`} className="flex flex-col gap-1">
                    <p className="break-all text-text-2">
                      {entry.source === "coingecko" ? "CoinGecko" : "Helius"}: {entry.endpoint}
                    </p>
                    {entry.method ? <p>{entry.method}</p> : null}
                    {entry.window ? <p className="text-text-2">{entry.window}</p> : null}
                  </div>
                ))}
              </li>
            ))}
          </ul>
        </div>
        {motion === undefined ? null : (
          <button
            type="button"
            disabled={motion.state === "device"}
            onClick={motion.onToggle}
            className="inline-flex h-11 items-center self-start text-label font-semibold tracking-[0.08em] uppercase underline-offset-4 hover:underline disabled:no-underline disabled:opacity-60"
          >
            {MOTION_LABEL[motion.state]}
          </button>
        )}
        {extra === undefined || extra === null ? null : <div className="border-t border-line pt-3">{extra}</div>}
      </SheetContent>
    </Sheet>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { DeathTable } from "@/components/autopsy/DeathTable";
import { Comet } from "@/components/kit";
import { Attribution } from "@/components/landing/Attribution";
import "@/components/landing/night-controls.css";
import "@/components/autopsy/autopsy.css";
import { Stage } from "@/components/stage/Stage";
import { exclusionSentence, METHOD_URL, NOT_KEPT_NOTE, plural, walletSource } from "@/lib/autopsy/copy";
import { DEMO_POOL } from "@/lib/report/demo-pool";
import { TOKEN_DEATHS_DATA_PATH, TOKEN_DEATHS_SCHEMA_PATH, tokenDeathsSchema } from "@/lib/autopsy/schema";
import { fontVariables } from "@/lib/slides/fonts";
import rawDataset from "@/public/data/token-deaths.v1.json";
import { BRAND_NAME } from "@/lib/content/brand";

export const metadata: Metadata = {
  title: "The Autopsy: when Solana tokens stopped trading",
  description: "A small public dataset of token deaths, with the rule, the source and what it cannot tell you.",
};

export default function AutopsyPage(): React.JSX.Element {
  const dataset = tokenDeathsSchema.parse(rawDataset);
  const { rule, tokens } = dataset;
  const hasUnkeptPeak = tokens.some((t) => t.peakVolumeUsd === null);
  return (
    <main id="main" className={`${fontVariables} flex flex-1 flex-col font-sans`}>
      <Stage field="night" frame="sheet">
        <div
          data-night-controls=""
          data-slot="autopsy"
          className="relative flex min-h-0 flex-1 flex-col gap-6 overflow-x-hidden overflow-y-auto px-4 pt-8 pb-8 [container-type:inline-size] sm:px-6 md:px-10 md:pt-10"
        >
          <span data-slot="autopsy-comet" aria-hidden="true" className="pointer-events-none absolute top-10 -right-24 z-0">
            <Comet settled width={420} seed={9} angle={24} color="var(--accent-2)" />
          </span>
          <header className="relative z-10 flex flex-col gap-3">
            <Link href="/" className="type-tag self-start underline-offset-4 hover:underline">
              {BRAND_NAME}
            </Link>
            <h1 className="type-display-word text-[clamp(44px,14cqi,88px)] leading-[0.88]">The Autopsy</h1>
          </header>
          <p className="type-sentence relative z-10 max-w-[44ch]">
            {plural(tokens.length, "Solana token", "Solana tokens")} that stopped trading, found through{" "}
            {walletSource(dataset.source.demoWallets, DEMO_POOL.length)} and saved CoinGecko daily candles: a token dies on
            its last day with at least ${rule.volumeThresholdUsd} of trading, once {rule.silenceDays} quiet days follow. It is far
            too small to say how often Solana tokens die.{" "}
            <a href={METHOD_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
              Method and limits
            </a>
          </p>
          <div className="relative z-10">
            <DeathTable tokens={tokens} />
          </div>
          {/* Wave 2: the table leads; what was left out, and what a "not kept" peak means, follow it. Same words, new place. */}
          <div data-slot="autopsy-disclosure" className="relative z-10 flex max-w-[64ch] flex-col gap-2 border-l-2 border-[color:var(--accent-2)] pl-3 opacity-85">
            {hasUnkeptPeak ? (
              <p data-slot="autopsy-not-kept" className="type-footer">
                {NOT_KEPT_NOTE}
              </p>
            ) : null}
            <p data-slot="autopsy-exclusions" className="type-footer">
              {exclusionSentence(dataset)}
            </p>
          </div>
          <ul data-slot="autopsy-files" className="relative z-10 flex flex-wrap gap-x-6 gap-y-2 type-tag">
            <li>
              <a href={TOKEN_DEATHS_DATA_PATH} download className="underline underline-offset-4">
                Download the data (JSON)
              </a>
            </li>
            <li>
              <a href={TOKEN_DEATHS_SCHEMA_PATH} className="underline underline-offset-4">
                Schema (JSON Schema)
              </a>
            </li>
            <li>
              <a href={METHOD_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                Method and limits
              </a>
            </li>
          </ul>
          <footer className="relative z-10 mt-auto flex flex-col gap-1 border-t border-[color-mix(in_srgb,var(--ink)_20%,transparent)] pt-4">
            <Attribution />
            <p className="type-footer">
              Built from saved CoinGecko responses, no live calls. Generated {dataset.generatedAt.slice(0, 10)}. Not financial
              advice.
            </p>
          </footer>
        </div>
      </Stage>
    </main>
  );
}

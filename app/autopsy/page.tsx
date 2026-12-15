import type { Metadata } from "next";
import Link from "next/link";
import { DeathTable } from "@/components/autopsy/DeathTable";
import { Attribution } from "@/components/landing/Attribution";
import "@/components/landing/night-controls.css";
import { Stage } from "@/components/stage/Stage";
import { exclusionSentence, METHOD_URL, plural } from "@/lib/autopsy/copy";
import { TOKEN_DEATHS_DATA_PATH, TOKEN_DEATHS_SCHEMA_PATH, tokenDeathsSchema } from "@/lib/autopsy/schema";
import { fontVariables } from "@/lib/slides/fonts";
import rawDataset from "@/public/data/token-deaths.v1.json";

export const metadata: Metadata = {
  title: "The Autopsy: when Solana tokens stopped trading",
  description: "A small public dataset of token deaths, with the rule, the source and what it cannot tell you.",
};

export default function AutopsyPage(): React.JSX.Element {
  const dataset = tokenDeathsSchema.parse(rawDataset);
  const { rule, tokens } = dataset;
  const fromCandles = tokens.filter((t) => t.evidence === "candles").length;
  return (
    <main id="main" className={`${fontVariables} flex flex-1 flex-col font-sans`}>
      <Stage field="night">
        <div data-night-controls="" className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 pt-8 pb-8 sm:px-6">
          <Link href="/" className="type-tag">
            Solana Wrapped
          </Link>
          <h1 className="type-display-word text-[clamp(36px,12cqi,56px)] leading-[0.9]">The Autopsy</h1>
          <p className="type-sentence max-w-[44ch]">
            A token dies on its last day with at least ${rule.volumeThresholdUsd} of trading, counted in CoinGecko&apos;s daily
            candles, once {rule.silenceDays} quiet days follow. These {plural(tokens.length, "token", "tokens")} are only the ones
            our {plural(dataset.source.demoWallets, "demo wallet", "demo wallets")} traded, so this is not a picture of Solana as a
            whole. Days lived counts from the first time we saw a token, so it may be older than it reads. For {fromCandles} of them we re-ran the
            rule on saved candles; the rest are dates our December 4 demo run recorded from candles we did not keep, so their peak
            volume is unknown.
          </p>
          <p className="type-footer">{exclusionSentence(dataset)}</p>
          <DeathTable tokens={tokens} />
          <ul className="flex flex-col gap-2 type-footer">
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
          <footer className="mt-auto flex flex-col gap-1 pt-4">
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

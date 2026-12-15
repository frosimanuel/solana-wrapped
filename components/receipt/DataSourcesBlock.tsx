import { CoinGeckoMark } from "@/components/CoinGeckoMark";
import { ATTRIBUTION_PREFIX, ATTRIBUTION_URL } from "@/lib/content/attribution";
import type { DataSourceRow } from "@/lib/receipt/data-sources";
import { DEFAULT_LOCALE, receiptStrings, type Locale } from "@/lib/receipt/i18n";

function RowList({ rows }: { readonly rows: readonly DataSourceRow[] }): React.JSX.Element {
  return (
    <ul className="receipt-sources">
      {rows.map((row) => (
        <li key={`${row.endpoint}:${row.produced}`}>
          <code className="receipt-path">{row.endpoint}</code>
          <span className="receipt-prose">{row.produced}</span>
          {row.paths.length === 0 ? null : <span className="receipt-path">{row.paths.join(" · ")}</span>}
        </li>
      ))}
    </ul>
  );
}

/**
 * "Data sources" on the receipt page: which CoinGecko and Helius endpoint produced what for this wallet (lib/receipt/data-sources.ts),
 * CoinGecko first. Server-rendered, no client code. Carries the CoinGecko attribution from lib/content/attribution.ts.
 */
export function DataSourcesBlock({ rows, locale = DEFAULT_LOCALE }: { readonly rows: readonly DataSourceRow[]; readonly locale?: Locale }): React.JSX.Element {
  const t = receiptStrings(locale).dataSources;
  const coingecko = rows.filter((r) => r.provider === "CoinGecko");
  const helius = rows.filter((r) => r.provider === "Helius");
  return (
    <section aria-labelledby="receipt-sources" data-slot="receipt-sources" className="receipt-section">
      <h2 id="receipt-sources" className="receipt-h2">
        {t.heading}
      </h2>
      <p className="receipt-prose receipt-quiet">{t.intro}</p>
      {coingecko.length === 0 ? null : (
        <>
          <h3 className="receipt-h3">{t.coingeckoHeading}</h3>
          <RowList rows={coingecko} />
        </>
      )}
      {helius.length === 0 ? null : (
        <>
          <h3 className="receipt-h3">{t.heliusHeading}</h3>
          <RowList rows={helius} />
        </>
      )}
      <a href={ATTRIBUTION_URL} target="_blank" rel="noopener noreferrer" className="receipt-sources-attr">
        <span>{ATTRIBUTION_PREFIX}</span>
        <CoinGeckoMark alt="CoinGecko API" />
      </a>
    </section>
  );
}

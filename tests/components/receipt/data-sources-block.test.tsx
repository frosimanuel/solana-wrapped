import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DataSourcesBlock } from "@/components/receipt/DataSourcesBlock";
import { ATTRIBUTION_URL } from "@/lib/content/attribution";
import { buildDataSources } from "@/lib/receipt/data-sources";
import { loadReport, MIHAO } from "../../lib/receipt/fixtures";

describe("DataSourcesBlock", () => {
  it("renders the heading, CoinGecko before Helius, code endpoints and the attribution link", () => {
    const rows = buildDataSources(loadReport(MIHAO), "en");
    const html = renderToStaticMarkup(<DataSourcesBlock rows={rows} locale="en" />);
    expect(html).toContain("Data sources");
    expect(html).toContain(`href="${ATTRIBUTION_URL.replace(/&/g, "&amp;")}"`);
    expect(html).toContain("Powered by");
    expect(html).toContain('alt="CoinGecko API"');
    expect(html).toContain("<code");
    expect(html).toContain("onchain/networks/solana/tokens/{mint}/ohlcv/day");
    expect(html.indexOf("CoinGecko</h3>")).toBeLessThan(html.indexOf("Helius</h3>"));
    expect(html).toContain("60 of 161");
  });

  it("renders in Spanish", () => {
    const rows = buildDataSources(loadReport(MIHAO), "es");
    expect(renderToStaticMarkup(<DataSourcesBlock rows={rows} locale="es" />)).toContain("Fuentes de datos");
  });
});

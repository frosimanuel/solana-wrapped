import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ATTRIBUTION_TEXT, Attribution } from "./Attribution";

describe("Attribution", () => {
  it("renders the exact text and links to CoinGecko", () => {
    expect(ATTRIBUTION_TEXT).toBe("Data by CoinGecko");
    const html = renderToStaticMarkup(<Attribution />);
    expect(html).toContain("Data by CoinGecko");
    expect(html).toContain('href="https://www.coingecko.com/"');
  });
});

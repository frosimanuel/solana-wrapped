import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ATTRIBUTION_TEXT, ATTRIBUTION_URL } from "@/lib/content/attribution";
import { Attribution } from "./Attribution";

describe("Attribution", () => {
  it("renders the exact text and links to CoinGecko", () => {
    const html = renderToStaticMarkup(<Attribution />);
    expect(html).toContain(ATTRIBUTION_TEXT);
    // Static markup escapes `&` in attribute values.
    const escapedUrl = ATTRIBUTION_URL.replace(/&/g, "&amp;");
    expect(html).toContain(`href="${escapedUrl}"`);
  });
});

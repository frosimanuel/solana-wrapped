import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { COINGECKO_MARK_LIGHT_SRC, CoinGeckoMark } from "@/components/CoinGeckoMark";

// style.md, Banned: the lockup is never recoloured; on an inverted slide it sits on a small paper plate.
describe("CoinGeckoMark", () => {
  it("is bare on paper and a paper plate under the dark scope, with no ink plate anywhere", () => {
    const html = renderToStaticMarkup(<CoinGeckoMark alt="CoinGecko API" />);
    expect(html).toContain("dark:bg-paper");
    expect(html).not.toContain("bg-ink");
    expect(html).toContain(`src="${COINGECKO_MARK_LIGHT_SRC}"`);
  });

  it("points at the unmodified official light-background kit file", () => {
    const bytes = readFileSync(`public${COINGECKO_MARK_LIGHT_SRC}`);
    const sha = createHash("sha256").update(bytes).digest("hex");
    expect(sha).toBe("73dc208d54f1b99cd5410fde396dfc24211a0b69c4f66c24759d8534a3a531a2");
  });
});

import { describe, expect, it } from "vitest";
import { onlySwapped, rankCandidates } from "@/lib/report/graveyard";

// Review 5: a Kamino lender's graveyard read "10 of 2 stopped trading": 10 airdropped look-alikes it never swapped were
// judged against the 2 tokens it traded. The graveyard judges swapped tokens only.
describe("onlySwapped", () => {
  const tokens = [
    { mint: "JUP", usdTraded: 500 },
    { mint: "JUPC-spam", usdTraded: 0 },
    { mint: "USDC", usdTraded: 480 },
    { mint: "JHUB-spam", usdTraded: 0 },
  ];
  it("keeps only the mints the wallet swapped, in their order", () => {
    expect(onlySwapped(tokens, new Set(["JUP", "USDC"])).map((t) => t.mint)).toEqual(["JUP", "USDC"]);
  });
  it("so the graveyard's candidates never outnumber the traded tokens", () => {
    const ranked = rankCandidates(onlySwapped(tokens, new Set(["JUP", "USDC"])));
    expect(ranked.inCap).toHaveLength(2);
  });
  it("an empty swap set leaves nothing to judge", () => {
    expect(onlySwapped(tokens, new Set())).toEqual([]);
  });
});

// D-062 names-only pass: patches symbols and adds the call to the meta, nothing else.
import { describe, expect, it } from "vitest";
import { nameFixture } from "../../scripts/name-fixtures";
import { shortMint, unnamedMints } from "@/lib/report/stages/names";

const M = "353bt7pHmW4mUXzaPvq3WGCpfaJMNoSHRtpKsqdbpump";

function report(): Record<string, unknown> {
  return { address: "x", extras: { lastSwap: { date: "2026-12-01", token: { symbol: shortMint(M), mint: M } } }, punchlines: { a: [] } };
}
function meta(): Record<string, unknown> {
  return { address: "x", calls: { coingecko: 25, helius: 16 }, byStage: { price: { "coingecko:x": 1 } }, credits: { coingecko: 25, helius: 120 } };
}

function client(): { helius: { getAssetBatch: (m: readonly string[]) => Promise<Record<string, { symbol: string; name: string }>> }; calls: () => number } {
  let n = 0;
  return {
    calls: () => n,
    helius: {
      async getAssetBatch(mints) {
        n += 1;
        return Object.fromEntries(mints.map((m) => [m, { symbol: "Thalie", name: "Thalie Mae" }]));
      },
    },
  };
}

describe("nameFixture", () => {
  it("names the token, adds one helius call to the meta (calls.helius and byStage.render) and leaves credits alone", async () => {
    const c = client();
    const out = await nameFixture(report(), meta(), c.helius, c.calls);
    expect(unnamedMints(out.report)).toEqual([]);
    expect(out.before).toBe(1);
    expect(out.after).toBe(0);
    expect(out.calls).toBe(1);
    expect(out.meta).toMatchObject({ calls: { coingecko: 25, helius: 17 }, byStage: { render: { "helius:getAssetBatch": 1 } }, credits: { coingecko: 25, helius: 120 } });
  });

  it("a report with only native SOL makes no call and leaves the meta byte-identical", async () => {
    const c = client();
    const r = { extras: { holdings: { top: [{ token: { symbol: shortMint("11111111111111111111111111111111"), mint: "11111111111111111111111111111111" } }] } } };
    const out = await nameFixture(r, meta(), c.helius, c.calls);
    expect(out.calls).toBe(0);
    expect(JSON.stringify(out.meta)).toBe(JSON.stringify(meta()));
    expect(JSON.stringify(out.report)).toContain('"SOL"');
  });
});

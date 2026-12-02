import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { WalletEvent } from "@/lib/events/types";
import { toPnlEvents } from "@/lib/report/stages/pnl-adapter";
import { swapReferencesByMint } from "@/lib/report/stages/swap-references";
import { fixture, solSeries } from "../pricing/helpers";

const ART = "J1cnn2hiyNiPLwxUeNe64AZb5prG62W1gyv85nv9zvMM";
const UBERCAT = "G14DVXfTwWgb3iHNi1225TZytasEve9hM9CtvQnvFT3w";
// Real normalized events (wallet FKeyMdbp, 2026-10-02/03): 5 successful pump.fun swaps in two tokens.
const events = JSON.parse(readFileSync("fixtures/events/fkey-art-ubercat-swaps.json", "utf8")) as WalletEvent[];
const sol = solSeries(Object.entries(fixture<{ daily: Record<string, number> }>("sol-usd-daily-2026-10.json").daily));

describe("swapReferencesByMint", () => {
  it("prices each SOL-leg swap per token in USD at that day's SOL close", () => {
    const refs = swapReferencesByMint(toPnlEvents(events), sol);
    const art = refs.get(ART) ?? [];
    const uber = refs.get(UBERCAT) ?? [];
    expect(art).toHaveLength(2);
    expect(uber).toHaveLength(3);
    // Buy 3YwqVR on 2026-10-02: 1.49634848 SOL for 24,702,214.937114 Art at SOL 118.51155.
    const buy = art.find((r) => r.timestamp === Date.parse("2026-10-02T16:03:00Z") / 1000) ?? art[0];
    expect(buy?.usd).toBeCloseTo((1.49634848 * 118.51155465981594) / 24702214.937114, 12);
  });

  it("never keys SOL itself and skips swaps with no cash leg or an unpriced SOL day", () => {
    const refs = swapReferencesByMint(toPnlEvents(events), sol);
    expect(refs.has("So11111111111111111111111111111111111111112")).toBe(false);
    expect(swapReferencesByMint(toPnlEvents(events), null).size).toBe(0);
  });
});

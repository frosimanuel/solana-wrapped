// Final critic round 4: R4-01 (a sale never before its buy), R4-05 (card names the graveyard's stones).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildSharePayload } from "@/lib/card/share-payload";
import { displayLabel, fitLabel } from "@/lib/content/token-label";
import { buyDateOf, reconcileReport } from "@/lib/report/consistency";
import { winLoss } from "@/lib/report/stages/summarize";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";
import type { Ledger } from "@/lib/report/pricing/types";

function baked(address: string): Report {
  const file = path.resolve(process.cwd(), "fixtures/report", `${address}.json`);
  return reportSchema.parse(JSON.parse(readFileSync(file, "utf8")));
}

const DAY = 86_400;
const T0 = Date.UTC(2026, 3, 17) / 1000;

function ledgerWith(buys: readonly number[], sellAt: number): Ledger {
  const evidence = [{ blockTime: sellAt, proceedsUsd: 50, basisUsd: 100 }];
  return {
    buys: buys.map((blockTime) => ({ mint: "M", blockTime, signature: `s${blockTime}`, costUsd: 100 })),
    sells: [],
    perToken: new Map([["M", { tradedUsd: 150 }]]),
    biggest: { winEvidence: [], lossEvidence: evidence },
  } as unknown as Ledger;
}

describe("R4-01: boughtAt is the latest buy on or before the sale", () => {
  it("a sale before every buy has no buy date (POPCAT: sold April 17, bought May 16)", () => {
    const half = winLoss(ledgerWith([T0 + 29 * DAY], T0), "M" as never, "loss");
    expect(half?.soldAt).toBe("2026-04-17");
    expect(half?.boughtAt).toBeNull();
    expect(half?.holdDays).toBe(0);
  });

  it("picks the latest buy before the sale, not the first buy", () => {
    const half = winLoss(ledgerWith([T0 - 30 * DAY, T0 - 3 * DAY, T0 + 29 * DAY], T0), "M" as never, "loss");
    expect(half?.boughtAt).toBe("2026-04-14");
    expect(half?.holdDays).toBe(3);
  });
});

describe("R4-01: consistency and render guard", () => {
  const address = BAKED_DEMO_WALLETS[0] as string;

  function withBackwardsLoss(): Report {
    const r = baked(address);
    const loss = r.extras?.loss ?? { token: { symbol: "POPCAT", mint: "PopM" }, holdDays: 3, lossUsd: 500, realized: true };
    const extras = { ...(r.extras as NonNullable<Report["extras"]>), loss: { ...loss, boughtAt: "2026-05-16", soldAt: "2026-04-17", holdDays: 29 } };
    return { ...r, extras };
  }

  it("buyDateOf drops a buy after the sale and keeps a sane one", () => {
    expect(buyDateOf({ boughtAt: "2026-05-16", soldAt: "2026-04-17" })).toBeUndefined();
    expect(buyDateOf({ boughtAt: "2026-04-10", soldAt: "2026-04-17" })).toBe("2026-04-10");
    expect(buyDateOf({ boughtAt: "2026-04-10" })).toBe("2026-04-10");
    expect(buyDateOf({ soldAt: "2026-04-17" })).toBeUndefined();
  });

  it("reconcileReport blanks the impossible buy date and keeps the sale", () => {
    const loss = reconcileReport(withBackwardsLoss()).extras?.loss;
    expect(loss?.boughtAt).toBeUndefined();
    expect(loss?.soldAt).toBe("2026-04-17");
    expect(loss?.holdDays).toBe(0);
  });

  it("the Trades slide says only when it was sold", () => {
    const model = toSlideViewModel(withBackwardsLoss());
    const trades = model.slides.find((s) => s.key === "trades");
    if (trades?.key !== "trades" || trades.data?.loss == null) throw new Error("no loss half");
    expect(trades.data.loss.when).toBe("sold April 17");
    expect(trades.data.loss.detail).not.toMatch(/bought|held/);
  });
});

describe("R4-05: the card names the stones in the graveyard's order", () => {
  it("every baked wallet: card symbols are the first stones of the graveyard screen", () => {
    for (const address of BAKED_DEMO_WALLETS) {
      const report = baked(address);
      const vm = toSlideViewModel(reportSchema.parse(report));
      const grave = vm.slides.find((s) => s.key === "graveyard");
      const stones = grave?.key === "graveyard" ? (grave.data?.tombstones ?? []) : [];
      if (stones.length === 0) continue;
      const payload = buildSharePayload(report, 0);
      // R4-07: the payload stores each stone's report-wide label (unmasked, D-061); shown, it reads as the stone does.
      const expected = stones.slice(0, 3).map((t) => t.token.symbol);
      expect(payload.graveyard.symbols.map((x) => fitLabel(displayLabel(x), 12))).toEqual(expected);
    }
  });
});

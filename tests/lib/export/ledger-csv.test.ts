import { describe, expect, it } from "vitest";
import { csvCell, isPriced, LEDGER_CSV_COLUMNS, ledgerCsvFilename, ledgerToCsv } from "@/lib/export/ledger-csv";
import { LEDGER_COST_BASIS_METHOD, ledgerSchema, type Ledger, type LedgerPosition } from "@/lib/ledger/types";
import { parseCsv } from "../../helpers/csv";

function position(patch: Partial<LedgerPosition>): LedgerPosition {
  return {
    mint: "So11111111111111111111111111111111111111112",
    symbol: "SOL",
    source: "pricing-ledger",
    boughtQty: null,
    boughtUsd: null,
    buys: null,
    soldQty: null,
    soldUsd: null,
    sells: null,
    swaps: null,
    volumeUsd: null,
    avgCostUsd: null,
    heldQty: null,
    holdingValueUsd: null,
    realizedUsd: null,
    unrealizedUsd: null,
    pnlUsd: null,
    firstActivity: null,
    lastActivity: null,
    deathDate: null,
    status: "unknown",
    ...patch,
  };
}

function ledger(positions: readonly LedgerPosition[]): Ledger {
  return ledgerSchema.parse({
    schemaVersion: 1,
    address: "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
    year: 2026,
    lastSyncedAt: "2026-12-10T00:00:00.000Z",
    source: "pricing-ledger",
    costBasisMethod: LEDGER_COST_BASIS_METHOD,
    positions,
    dailyRows: [],
    solHold: null,
    coverage: null,
    provenance: { trades: "t", prices: "p", deathDates: "d" },
  });
}

describe("ledgerToCsv", () => {
  it("writes the header and one row per position, nulls as empty cells, numbers at full precision", () => {
    const priced = position({ swaps: 12, buys: 7, sells: 5, volumeUsd: 1234.5678901, boughtUsd: 600.1, soldUsd: 634.4678901, pnlUsd: -3.25, realizedUsd: -3.25, firstActivity: "2026-02-01", lastActivity: "2026-03-04", status: "closed" });
    const dead = position({ mint: "Dead1111111111111111111111111111111111111111", symbol: "RIP", source: "report", swaps: 3, deathDate: "2026-05-06", status: "dead" });
    const csv = ledgerToCsv(ledger([priced, dead]));
    expect(csv.endsWith("\r\n")).toBe(true);
    const rows = parseCsv(csv);
    expect(rows[0]).toEqual([...LEDGER_CSV_COLUMNS]);
    expect(rows).toHaveLength(3);
    const byName = (row: readonly string[]): Record<string, string> => Object.fromEntries(LEDGER_CSV_COLUMNS.map((c, i) => [c, row[i] ?? ""]));
    const first = byName(rows[1] ?? []);
    expect(first).toMatchObject({ swaps: "12", buys: "7", sells: "5", volume_usd: "1234.5678901", pnl_usd: "-3.25", priced: "true", first_traded: "2026-02-01", last_traded: "2026-03-04", died: "", held_qty: "" });
    const second = byName(rows[2] ?? []);
    expect(second).toMatchObject({ symbol: "RIP", source: "report", priced: "false", swaps: "3", died: "2026-05-06", status: "dead", volume_usd: "", bought_usd: "", pnl_usd: "" });
  });

  it("quotes commas, quotes and line breaks, and defuses a symbol a spreadsheet would run as a formula", () => {
    expect(csvCell('A,"B"')).toBe('"A,""B"""');
    expect(csvCell("line\nbreak")).toBe('"line\nbreak"');
    expect(csvCell("=HYPERLINK(\"x\")")).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell("@SUM")).toBe("'@SUM");
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell(-1.5)).toBe("-1.5");
    expect(csvCell(null)).toBe("");
    const rows = parseCsv(ledgerToCsv(ledger([position({ symbol: "=cmd|' /C calc'!A0, evil" })])));
    expect(rows[1]?.[1]).toBe("'=cmd|' /C calc'!A0, evil");
  });

  it("priced means the ledger holds a dollar figure for the token, nothing else", () => {
    expect(isPriced(position({}))).toBe(false);
    expect(isPriced(position({ swaps: 4 }))).toBe(false);
    expect(isPriced(position({ volumeUsd: 0 }))).toBe(true);
    expect(isPriced(position({ soldUsd: 1 }))).toBe(true);
  });

  it("names the file with the short address", () => {
    expect(ledgerCsvFilename("5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ")).toBe("solwrap-books-5FZf-ftiJ.csv");
  });
});

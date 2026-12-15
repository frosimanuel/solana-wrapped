import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as ledgerCsv } from "@/app/w/[address]/books/ledger.csv/route";
import { GET as ledgerJson } from "@/app/w/[address]/books/ledger.json/route";
import { GET as receiptGet } from "@/app/api/receipt/[address]/route";
import { GET as zipGet } from "@/app/w/[address]/export/everything.zip/route";
import { resetCacheForTesting, setCacheForTesting } from "@/lib/cache";
import { createMemoryCache } from "@/lib/cache/memory";
import { csvRecord, LEDGER_CSV_COLUMNS } from "@/lib/export/ledger-csv";
import { readStoredZip } from "@/lib/export/zip";
import { ledgerSchema, type Ledger } from "@/lib/ledger/types";
import { BAKED_DEMO_WALLETS } from "@/lib/report/constants";
import { parseCsv } from "../../helpers/csv";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
/** Valid, never baked, not cached: no report at all. */
const NO_REPORT = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";

const ctx = (address: string): { params: Promise<{ address: string }> } => ({ params: Promise.resolve({ address }) });
const req = (url: string): Request => new Request(`https://example.test${url}`);

let fetchSpy: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  setCacheForTesting(createMemoryCache(), "memory");
  fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("no provider calls from an export"));
});
afterEach(() => {
  resetCacheForTesting();
  fetchSpy.mockRestore();
});

async function jsonLedger(address: string): Promise<Ledger> {
  const res = await ledgerJson(req(`/w/${address}/books/ledger.json`), ctx(address));
  expect(res.status).toBe(200);
  return ledgerSchema.parse(await res.json());
}

/** The cell text the CSV must hold for a ledger value: empty for null, String() otherwise, formula guard on text. */
function expectedCell(value: string | number | boolean | null): string {
  if (value === null) return "";
  if (typeof value !== "string") return String(value);
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

describe("GET /w/<address>/books/ledger.csv", () => {
  it.each([...BAKED_DEMO_WALLETS])("%s: one row per ledger.json position, same order, every cell equal to the ledger field", async (address) => {
    const ledger = await jsonLedger(address);
    const res = await ledgerCsv(req(`/w/${address}/books/ledger.csv`), ctx(address));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("content-disposition")).toContain(`solwrap-books-${address.slice(0, 4)}-${address.slice(-4)}.csv`);
    const rows = parseCsv(await res.text());
    expect(rows[0]).toEqual([...LEDGER_CSV_COLUMNS]);
    expect(rows.slice(1)).toHaveLength(ledger.positions.length);
    ledger.positions.forEach((p, i) => {
      const record = csvRecord(p);
      expect(rows[i + 1]).toEqual(LEDGER_CSV_COLUMNS.map((c) => expectedCell(record[c])));
    });
    // Straight copies: the identity, count and date columns are the ledger's own fields.
    expect(rows.slice(1).map((r) => r[0])).toEqual(ledger.positions.map((p) => p.mint));
    expect(rows.slice(1).map((r) => r[LEDGER_CSV_COLUMNS.indexOf("swaps")])).toEqual(ledger.positions.map((p) => (p.swaps === null ? "" : String(p.swaps))));
    expect(rows.slice(1).map((r) => r[LEDGER_CSV_COLUMNS.indexOf("died")])).toEqual(ledger.positions.map((p) => p.deathDate ?? ""));
  });

  it("baked wallets keep counts and volume, not per-swap money: no bought, sold or profit cell is filled", async () => {
    const res = await ledgerCsv(req(`/w/${MIHAO}/books/ledger.csv`), ctx(MIHAO));
    const rows = parseCsv(await res.text()).slice(1);
    for (const col of ["bought_usd", "sold_usd", "pnl_usd", "realized_usd", "held_qty"] as const) {
      expect(rows.every((r) => r[LEDGER_CSV_COLUMNS.indexOf(col)] === "")).toBe(true);
    }
  });

  it("404s a wallet with no finished report, without a provider call", async () => {
    const res = await ledgerCsv(req(`/w/${NO_REPORT}/books/ledger.csv`), ctx(NO_REPORT));
    expect(res.status).toBe(404);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("GET /w/<address>/export/everything.zip", () => {
  it("holds README.txt plus every export, each byte-equal to its own download", async () => {
    const res = await zipGet(req(`/w/${MIHAO}/export/everything.zip`), ctx(MIHAO));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    expect(res.headers.get("content-disposition")).toContain("solwrap-5FZf-ftiJ.zip");
    const entries = readStoredZip(new Uint8Array(await res.arrayBuffer()));
    const dir = "solwrap-5FZf-ftiJ/";
    expect(entries.map((e) => e.name)).toEqual(
      ["README.txt", "receipt.md", "receipt.json", "books/ledger.json", "books/ledger.csv", "ai-prompt.txt", "mcp.txt", "schema/receipt.v1.json", "llms.txt"].map((n) => dir + n),
    );
    const text = (name: string): string => new TextDecoder().decode(entries.find((e) => e.name === dir + name)?.data);

    const md = await (await receiptGet(req(`/api/receipt/${MIHAO}?format=md`), ctx(MIHAO))).text();
    const json = await (await receiptGet(req(`/api/receipt/${MIHAO}?format=json`), ctx(MIHAO))).text();
    expect(text("receipt.md")).toBe(md);
    expect(text("receipt.json")).toBe(json);
    expect(text("books/ledger.csv")).toBe(await (await ledgerCsv(req(""), ctx(MIHAO))).text());
    expect(JSON.parse(text("books/ledger.json"))).toEqual(await jsonLedger(MIHAO));
    expect(text("mcp.txt")).toMatch(/^claude mcp add --transport http solwrap https?:\/\/[^ ]+\/api\/mcp\n/);
    expect(text("ai-prompt.txt")).toContain(md.trim().slice(0, 200));
    expect(JSON.parse(text("schema/receipt.v1.json"))).toHaveProperty("$schema");
    expect(text("llms.txt").length).toBeGreaterThan(100);

    const readme = text("README.txt");
    for (const name of ["receipt.md", "receipt.json", "books/ledger.json", "books/ledger.csv", "ai-prompt.txt", "mcp.txt", "schema/receipt.v1.json", "llms.txt"]) {
      expect(readme).toContain(`\n${name}\n`);
    }
    expect(readme).toContain(MIHAO);
    expect(readme).toMatch(/Helius: every swap/);
    expect(readme).toMatch(/CoinGecko API: daily prices/);
    expect(readme).toMatch(/CoinGecko API: the last day each dead token traded/);
    expect(readme).toContain("Powered by CoinGecko API");
    // Honest about a baked wallet: no per-swap amounts.
    expect(readme).toContain("not the amount and price of each swap");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("400s a non-address and 404s a wallet with no finished report", async () => {
    expect((await zipGet(req(""), ctx("not-a-wallet"))).status).toBe(400);
    expect((await zipGet(req(""), ctx(NO_REPORT))).status).toBe(404);
  });
});

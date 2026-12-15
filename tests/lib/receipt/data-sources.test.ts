import { describe, expect, it } from "vitest";
import { buildDataSources, type DataSourceRow } from "@/lib/receipt/data-sources";
import type { Locale } from "@/lib/receipt/i18n";
import type { Report } from "@/lib/report/types";
import { loadReport, MIHAO, WALLETS } from "./fixtures";

/** Reads a path the rows name: dotted, `.length`, and `[key=value]` array filters. */
function read(report: Report, path: string): unknown {
  let cur: unknown = report;
  for (const part of path.split(".")) {
    const m = /^(\w+)\[(\w+)=(\w+)\]$/.exec(part);
    if (m !== null) {
      const arr = (cur as Record<string, unknown>)[m[1] as string] as readonly Record<string, unknown>[];
      cur = arr.filter((e) => String(e[m[2] as string]) === m[3]);
      continue;
    }
    if (part === "length" && Array.isArray(cur)) {
      cur = cur.length;
      continue;
    }
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

/** `sections[kind=graveyard].tokens.length` sums over every matching section. */
function readNumber(report: Report, path: string): number | null {
  if (path.startsWith("sections[kind=graveyard]")) {
    return report.sections.reduce((n, s) => (s.kind === "graveyard" ? n + s.tokens.length : n), 0);
  }
  const v = read(report, path);
  return typeof v === "number" ? v : null;
}

function digitsIn(text: string): number[] {
  return (text.match(/\d[\d.,   ]*\d|\d/g) ?? []).map((m) => Number(m.replace(/[^\d]/g, "")));
}

function allowed(report: Report, row: DataSourceRow): Set<number> {
  const out = new Set<number>();
  for (const p of row.paths) {
    const n = readNumber(report, p);
    if (n !== null) out.add(n);
  }
  const c = report.coverage;
  const isBudgetRow = row.paths.includes("coverage.pricingBudgetHit");
  if (isBudgetRow && c !== undefined) out.add(c.tokensRequested - c.tokensPriced - c.tokensFailed);
  return out;
}

const LOCALES: readonly Locale[] = ["en", "es"];

describe("buildDataSources on the baked wallets", () => {
  it.each(WALLETS.flatMap((w) => LOCALES.map((l) => [w, l] as const)))("%s (%s): every number is the report field it names", (address, locale) => {
    const report = loadReport(address);
    const rows = buildDataSources(report, locale);
    expect(rows.length).toBeGreaterThan(3);
    for (const row of rows) {
      const ok = allowed(report, row);
      for (const n of digitsIn(row.produced)) expect(ok, `${row.endpoint}: ${row.produced}`).toContain(n);
      // A sentence with digits must name where they came from.
      if (digitsIn(row.produced).length > 0) expect(row.paths.length).toBeGreaterThan(0);
    }
  });

  it("lists CoinGecko rows before Helius rows", () => {
    for (const address of WALLETS) {
      const providers = buildDataSources(loadReport(address), "en").map((r) => r.provider);
      const firstHelius = providers.indexOf("Helius");
      expect(providers.slice(firstHelius).every((p) => p === "Helius")).toBe(true);
      expect(providers[0]).toBe("CoinGecko");
    }
  });

  it("mihao: 60 of 161 priced, 101 not looked up because of the call budget", () => {
    const report = loadReport(MIHAO);
    const price = buildDataSources(report, "en").find((r) => r.endpoint.endsWith("/ohlcv/day") && r.produced.includes("161"));
    expect(price?.produced).toContain("60 of 161");
    expect(price?.produced).toContain("101 more tokens were not looked up because of our per-wallet call budget");
    expect(price?.produced).not.toContain("no price history");
  });

  it("does not mention the budget when the report says it was not hit", () => {
    const base = loadReport(WALLETS.find((w) => w !== MIHAO) as string);
    expect(base.coverage?.pricingBudgetHit).toBe(false);
    const text = buildDataSources(base, "en").map((r) => r.produced).join(" ");
    expect(text).not.toContain("call budget");
  });
});

describe("buildDataSources omits what the report lacks", () => {
  it("drops rows whose data is absent", () => {
    const report = loadReport(MIHAO);
    const extras = { ...report.extras!, tokenFacts: undefined, peerBest: undefined, holdings: undefined, solYear: undefined, nfts: undefined };
    const rows = buildDataSources({ ...report, extras }, "en");
    const endpoints = rows.map((r) => r.endpoint);
    expect(endpoints).not.toContain("onchain/networks/solana/tokens/{mint}/info");
    expect(endpoints).not.toContain("onchain/networks/solana/tokens/{mint}/top_traders");
    expect(endpoints).not.toContain("onchain/wallets/{address}/balances");
    expect(endpoints).not.toContain("coins/solana/market_chart/range");
    expect(endpoints).not.toContain("getAssetsByOwner");
  });

  it("returns no rows for a report with no coverage and no extras", () => {
    const report = loadReport(MIHAO);
    const bare: Report = { ...report, sections: [], coverage: undefined, extras: undefined };
    const rows = buildDataSources(bare, "en");
    expect(rows).toEqual([]);
  });

  it("shows no pool rows when tokensPoolFilled is absent or 0", () => {
    const report = loadReport(MIHAO);
    for (const filled of [undefined, 0]) {
      const patched = { ...report, coverage: { ...report.coverage!, tokensPoolFilled: filled } };
      const text = buildDataSources(patched, "en").map((r) => r.endpoint).join(" ");
      expect(text).not.toContain("/pools");
    }
  });

  it("shows the pool OHLCV rows with the count when tokensPoolFilled is 3", () => {
    const report = loadReport(MIHAO);
    const patched = { ...report, coverage: { ...report.coverage!, tokensPoolFilled: 3 } };
    const rows = buildDataSources(patched, "en");
    const pool = rows.find((r) => r.endpoint === "onchain/networks/solana/pools/{pool}/ohlcv/day");
    expect(pool?.produced).toContain("3 tokens");
    expect(pool?.paths).toEqual(["coverage.tokensPoolFilled"]);
    expect(rows.some((r) => r.endpoint === "onchain/networks/solana/tokens/{mint}/pools")).toBe(true);
  });

  it("names the failed-token count when CoinGecko has no history for some", () => {
    const report = loadReport(MIHAO);
    const patched = { ...report, coverage: { ...report.coverage!, tokensFailed: 4, pricingBudgetHit: false } };
    const row = buildDataSources(patched, "en").find((r) => r.produced.includes("no price history"));
    expect(row?.produced).toContain("4 tokens have no price history");
    expect(row?.produced).not.toContain("call budget");
  });
});

describe("buildDataSources in Spanish", () => {
  it("renders Spanish sentences with the same numbers", () => {
    const report = loadReport(MIHAO);
    const en = buildDataSources(report, "en");
    const es = buildDataSources(report, "es");
    expect(es.map((r) => r.endpoint)).toEqual(en.map((r) => r.endpoint));
    expect(es.map((r) => digitsIn(r.produced))).toEqual(en.map((r) => digitsIn(r.produced)));
    expect(es.find((r) => r.produced.includes("60 de 161"))).toBeDefined();
    expect(es.map((r) => r.produced).join(" ")).toContain("presupuesto de llamadas");
  });
});

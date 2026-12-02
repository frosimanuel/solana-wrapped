import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BAKED_DEMO_WALLETS, readLimits } from "@/lib/report/constants";

const ADDRESS_FILE = /^([1-9A-HJ-NP-Za-km-z]{32,44})\.json$/;

describe("BAKED_DEMO_WALLETS (D-035)", () => {
  it("lists exactly the wallet reports committed under fixtures/report", () => {
    const dir = path.resolve(process.cwd(), "fixtures/report");
    // fixtures/report also holds demo-report.json, demo-extras.json and <address>.meta.json: not wallets.
    const committed = readdirSync(dir)
      .map((name) => ADDRESS_FILE.exec(name)?.[1])
      .filter((address): address is string => address !== undefined)
      .sort();
    expect([...BAKED_DEMO_WALLETS].sort()).toEqual(committed);
  });

  it("is the default when DEMO_WALLETS is unset", () => {
    expect(readLimits({}).demoWallets).toEqual([...BAKED_DEMO_WALLETS]);
  });

  it("is switched off by an explicitly empty value", () => {
    expect(readLimits({ DEMO_WALLETS: "" }).demoWallets).toEqual([]);
    expect(readLimits({ DEMO_WALLETS: "  " }).demoWallets).toEqual([]);
  });

  it("is replaced, not extended, by a set value", () => {
    expect(readLimits({ DEMO_WALLETS: "A1, B2" }).demoWallets).toEqual(["A1", "B2"]);
  });
});

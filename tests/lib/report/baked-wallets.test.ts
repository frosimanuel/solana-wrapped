import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BAKED_DEMO_WALLETS, readLimits } from "@/lib/report/constants";
import { DEMO_POOL } from "@/lib/report/demo-pool";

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

  it("is DEMO_POOL's addresses, in order", () => {
    expect([...BAKED_DEMO_WALLETS]).toEqual(DEMO_POOL.map((e) => e.address));
  });
});

describe("readLimits().demoWallets is additive (D-085)", () => {
  const POOL = [...BAKED_DEMO_WALLETS];
  const THIN = POOL[3] as string;

  it("is the pool when DEMO_WALLETS is unset", () => {
    expect(readLimits({}).demoWallets).toEqual(POOL);
  });

  it("adds nothing for an empty or blank value (the old 'none' switch is gone)", () => {
    expect(readLimits({ DEMO_WALLETS: "" }).demoWallets).toEqual(POOL);
    expect(readLimits({ DEMO_WALLETS: "  " }).demoWallets).toEqual(POOL);
    expect(readLimits({ DEMO_WALLETS: " , ,," }).demoWallets).toEqual(POOL);
  });

  it("still serves all four when production's stale value lists the old three", () => {
    const oldThree = POOL.filter((a) => a !== THIN).join(",");
    const served = readLimits({ DEMO_WALLETS: oldThree }).demoWallets;
    expect(served).toEqual(POOL);
    expect(served).toContain(THIN);
  });

  it("appends extra wallets after the pool, trimmed", () => {
    expect(readLimits({ DEMO_WALLETS: "A1, B2" }).demoWallets).toEqual([...POOL, "A1", "B2"]);
  });

  it("does not repeat a wallet that is already in the pool or listed twice", () => {
    const served = readLimits({ DEMO_WALLETS: `${POOL[0]},A1,A1, ${POOL[2]}` }).demoWallets;
    expect(served).toEqual([...POOL, "A1"]);
  });
});

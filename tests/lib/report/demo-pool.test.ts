import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_POOL } from "@/lib/report/demo-pool";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";
import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";
import { parseWalletAddress } from "@/lib/solana/address";

const DIR = path.resolve(process.cwd(), "fixtures/report");

function personaSlide(address: string): { archetypeId: string; why: string } {
  const report = reportSchema.parse(JSON.parse(readFileSync(path.join(DIR, `${address}.json`), "utf8")));
  const slide = toSlideViewModel(report).slides.find((s) => s.key === "persona");
  if (slide === undefined || slide.key !== "persona") throw new Error(`no persona slide for ${address}`);
  const data = slide.data as { archetype: { id: string }; why: string };
  return { archetypeId: data.archetype.id, why: data.why };
}

describe("DEMO_POOL (D-085)", () => {
  it("has unique, valid addresses", () => {
    const addresses = DEMO_POOL.map((e) => e.address);
    expect(new Set(addresses).size).toBe(addresses.length);
    for (const address of addresses) expect(parseWalletAddress(address).ok).toBe(true);
  });

  it("has a committed report and meta file for every entry", () => {
    for (const { address } of DEMO_POOL) {
      expect(existsSync(path.join(DIR, `${address}.json`))).toBe(true);
      expect(existsSync(path.join(DIR, `${address}.meta.json`))).toBe(true);
    }
  });

  it("leads with the landing's example wallet", () => {
    expect(DEMO_POOL[0]?.address).toBe(EXAMPLE_WALLET_ADDRESS);
  });

  it("features exactly two wallets", () => {
    expect(DEMO_POOL.filter((e) => e.featured)).toHaveLength(2);
  });

  for (const entry of DEMO_POOL) {
    describe(`${entry.address.slice(0, 4)}...`, () => {
      const slide = personaSlide(entry.address);

      it("names the persona the baked deck picks", () => {
        expect(slide.archetypeId).toBe(entry.persona);
      });

      it("only uses ticker-like words the deck's own persona screen states", () => {
        const tickers = entry.line.match(/\b[A-Z]{3,}\b/g) ?? [];
        for (const ticker of tickers) expect(slide.why).toContain(ticker);
      });

      it("states no number", () => {
        expect(entry.line).not.toMatch(/\d/);
      });
    });
  }
});

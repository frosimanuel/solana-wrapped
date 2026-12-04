import { describe, expect, it } from "vitest";
import hfzgJson from "@/fixtures/report/HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS.json";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import wallet28Json from "@/fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json";
import mihaoJson from "@/fixtures/report/5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json";
import { reportSchema, type Report } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

// D-058: one owner per fact, on the card too. The moment under the chips never restates a chip: a chip "11 trades"
// and a moment "11 trades in 2026 so far." said the same thing twice on the thin wallet.
const WALLETS: ReadonlyArray<readonly [string, Report]> = [
  ["5FZf", reportSchema.parse(mihaoJson)],
  ["FKey", reportSchema.parse(fkeyJson)],
  ["28K7", reportSchema.parse(wallet28Json)],
  ["HfzG (thin)", reportSchema.parse(hfzgJson)],
];

/** "11 trades" and "11 trade" are the same fact: number plus a singular noun. */
function numberNouns(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/(\d[\d,.]*%?)\s+([A-Za-z]+)/g)) {
    out.push(`${m[1] ?? ""} ${(m[2] ?? "").toLowerCase().replace(/s$/, "")}`);
  }
  return out;
}

describe("the card never says a fact twice (D-058)", () => {
  for (const [name, report] of WALLETS) {
    it(`${name}: no row repeats another row's number and noun`, () => {
      const card = toSlideViewModel(report).slides.find((s) => s.key === "card");
      if (card?.key !== "card" || card.data === null) throw new Error(`${name} has no card data`);
      const rows = [...card.data.chips.map((c) => c.text), card.data.moment].filter((r) => r !== "");
      const seen = new Set<string>();
      for (const row of rows) {
        const own = new Set(numberNouns(row));
        for (const fact of own) {
          expect(seen.has(fact), `"${fact}" appears twice on the card of ${name}: ${JSON.stringify(rows)}`).toBe(false);
        }
        for (const fact of own) seen.add(fact);
      }
    });
  }
});

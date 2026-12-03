import { describe, expect, it } from "vitest";
import fkeyJson from "@/fixtures/report/FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND.json";
import { buildCardModel } from "@/lib/card/model";
import { formatSolGap, roundSolFigures } from "@/lib/content/sol-figures";
import type { SharePayload } from "@/lib/api/share-card";
import { reportSchema } from "@/lib/report/types";
import { toSlideViewModel } from "@/lib/slides/view-model";

// The baked report is only a structural shell; every SOL number below is synthetic.
const shell = reportSchema.parse(fkeyJson);

function viewFor(yours: number, held: number) {
  const solStory = { ...shell.extras!.solStory!, yourResultUsd: yours, holdSolResultUsd: held };
  const slide = toSlideViewModel(shell, { ...shell.extras!, solStory }).slides.find((s) => s.key === "what-if");
  if (!slide || slide.key !== "what-if" || !slide.data?.sol) throw new Error("what-if slide missing");
  return { sol: slide.data.sol, punchlines: slide.punchlines };
}

function cardFor(yours: number, held: number) {
  const base: SharePayload = {
    address: "Hq48aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaacR3e",
    year: 2026,
    generatedAt: "2026-12-01T12:00:00Z",
    graveyard: { count: 1, symbols: ["AAA"] },
    bestMoment: null,
    percentileMethod: null,
    topToken: null,
    createdAt: 1,
    tradeCount: 40,
    moments: { sol: { yourResultUsd: yours, holdSolResultUsd: held } },
  };
  return buildCardModel(base);
}

describe("roundSolFigures", () => {
  it("computes the difference from the rounded rows", () => {
    expect(roundSolFigures(100.6, -167.6)).toEqual({ yours: 101, held: -168, diff: 269, cents: false, display: "compact" });
  });
});

describe("one rounded SOL difference on slide, punchline and card", () => {
  it("raw 268.2 rounds to 268 but the rows 101 and -168 give 269: all three places say $269", () => {
    const { sol, punchlines } = viewFor(100.6, -167.6);
    expect(sol.yours).toBe("+$101");
    expect(sol.ifSol).toBe("-$168");
    expect(sol.differenceAmount).toBe("$269");
    const sentence = punchlines.find((p) => p.id === "pnl-beat-sol");
    expect(sentence?.text).toContain("$269");
    expect(sentence?.text).not.toContain("$268");
    const card = cardFor(100.6, -167.6);
    expect(card.moment).toBe("sol");
    expect(card.headline).toBe("$269");
  });

  it("the behind direction matches too: -100.6 vs 167.6 gives $269 in the lost-to-SOL punchline", () => {
    const { sol, punchlines } = viewFor(-100.6, 167.6);
    expect(sol.differenceAmount).toBe("$269");
    expect(punchlines.find((p) => p.id === "pnl-lost-to-sol")?.text).toContain("$269");
    expect(cardFor(-100.6, 167.6).headline).toBe("Behind SOL");
  });

  it("a shown difference of zero is a tie on the slide and on the card", () => {
    const { sol } = viewFor(100.004, 100.001);
    expect(sol.tie).toBe(true);
    expect(cardFor(100.004, 100.001).headline).toBe("Even");
  });

  it("slide tie and card Even agree on every pair, including the band under $25 and opposite directions", () => {
    const pairs: ReadonlyArray<readonly [number, number]> = [
      [100.004, 100.001],
      [-238, -226],
      [220.4, 200.1],
      [157, -146],
      [4.996, -0.004],
      [-100.6, 167.6],
      [100.6, -167.6],
    ];
    for (const [yours, held] of pairs) {
      const isCardEven = cardFor(yours, held).headline === "Even";
      expect({ pair: [yours, held], tie: viewFor(yours, held).sol.tie }).toEqual({ pair: [yours, held], tie: isCardEven });
    }
  });
});

describe("the {vsSol} punchline field follows the Difference row's precision", () => {
  it("cents when a figure is under $10: -0.28 vs 237.38 reads $237.66 in the row and the punchline", () => {
    const { sol, punchlines } = viewFor(-0.28, 237.38);
    expect(sol.differenceAmount).toBe("$237.66");
    const line = punchlines.find((p) => p.id === "pnl-lost-to-sol");
    expect(line?.text).toContain("$237.66 better off");
    expect(formatSolGap(-0.28, 237.38)).toBe("$237.66");
  });

  it("whole dollars when every figure is $10 or more: 100.6 vs -167.6 reads $269 in both", () => {
    const { sol, punchlines } = viewFor(100.6, -167.6);
    expect(sol.differenceAmount).toBe("$269");
    expect(punchlines.find((p) => p.id === "pnl-beat-sol")?.text).toContain("$269");
    expect(formatSolGap(100.6, -167.6)).toBe("$269");
  });
});

/** What a reader sees: the three row strings parsed back to signed numbers (K and M expanded). */
function shownNumber(text: string): number {
  const match = /^([+-]?)\$([\d,.]+)([KM]?)$/.exec(text);
  if (!match) throw new Error(`cannot parse ${text}`);
  const unit = match[3] === "K" ? 1000 : match[3] === "M" ? 1_000_000 : 1;
  const magnitude = Number(match[2]!.replace(/,/g, "")) * unit;
  return match[1] === "-" ? -magnitude : magnitude;
}

describe("the three SOL rows add up exactly as shown", () => {
  it("mihao (5244.75 vs -3713.55) steps up to whole dollars instead of 5.2K, -3.7K, 9K", () => {
    const { sol } = viewFor(5244.750688547574, -3713.549903119277);
    expect([sol.yours, sol.ifSol, sol.differenceSigned]).toEqual(["+$5,245", "-$3,714", "+$8,959"]);
    expect(sol.differenceAmount).toBe("$8,959");
    expect(formatSolGap(5244.750688547574, -3713.549903119277)).toBe("$8,959");
  });

  it("keeps the compact format (from $100K) when it already adds up", () => {
    const { sol } = viewFor(250_000, -150_000);
    expect([sol.yours, sol.ifSol, sol.differenceSigned]).toEqual(["+$250K", "-$150K", "+$400K"]);
  });

  it("the {vsSol} punchline and the card headline carry the Difference row's string", () => {
    const { sol, punchlines } = viewFor(5244.75, -3713.55);
    expect(punchlines.find((p) => p.id === "pnl-beat-sol")?.text).toContain(sol.differenceAmount);
    expect(cardFor(5244.75, -3713.55).headline).toBe(sol.differenceAmount);
  });

  const cases: ReadonlyArray<readonly [string, number, number]> = [
    ["baked 28K", 157.33712289014784, -111.20384244553956],
    ["baked FKey (cents)", -237.38396684827288, 0.28079377124088817],
    ["baked mihao", 5244.750688547574, -3713.549903119277],
    ["exact tie", 1234.5, 1234.5],
    ["cents on both sides", 3.456, 1.2],
    ["sign flip, positive to negative", 12.4, -9.6],
    ["sign flip, negative to positive", -4000.4, 3999.6],
    ["both negative", -5250, -3740],
    ["both positive, thousands", 15400, 6200],
    ["millions", 2_340_000, -1_160_000],
    ["rounding boundary", 999.5, -0.5],
    ["just under 10", 9.999, 10.001],
  ];
  it.each(cases)("%s: yours minus held equals the difference, as printed", (_name, yours, held) => {
    const { sol } = viewFor(yours, held);
    const diff = sol.differenceSigned === "$0" || sol.differenceSigned === "$0.00" ? 0 : shownNumber(sol.differenceSigned);
    const shownYours = shownNumber(sol.yours);
    const shownHeld = shownNumber(sol.ifSol);
    expect(Math.abs(shownYours - shownHeld - diff)).toBeLessThan(0.005);
  });

  it("holds over a sweep of pseudo-random pairs", () => {
    let seed = 7;
    const next = (): number => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 300; i += 1) {
      const scale = 10 ** Math.floor(next() * 7);
      const yours = (next() - 0.5) * 2 * scale;
      const held = (next() - 0.5) * 2 * scale;
      const { sol } = viewFor(yours, held);
      const diff = sol.differenceSigned === "$0" || sol.differenceSigned === "$0.00" ? 0 : shownNumber(sol.differenceSigned);
      const sum = shownNumber(sol.yours) - shownNumber(sol.ifSol);
      expect(Math.abs(sum - diff), `${yours} vs ${held}`).toBeLessThan(0.005);
    }
  });
});

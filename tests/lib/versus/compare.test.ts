import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { reportSchema, type Report } from "@/lib/report/types";
import { compareFigures, compareReports, ROUND_IDS, versusPath } from "@/lib/versus/compare";

const MIHAO = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
const SMALL_WIN = "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K";
const LOSER = "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS";

function load(address: string): Report {
  const raw: unknown = JSON.parse(readFileSync(path.join(process.cwd(), "fixtures/report", `${address}.json`), "utf8"));
  return reportSchema.parse(raw);
}

function withMetrics(report: Report, metrics: Readonly<Record<string, number | boolean>>): Report {
  return { ...report, metrics: { ...report.metrics, ...metrics } };
}

describe("compareReports", () => {
  it("plays every round in a fixed order with a value and a source for each side", () => {
    const result = compareReports(load(MIHAO), load(SMALL_WIN));
    expect(result.rounds.map((r) => r.id)).toEqual(ROUND_IDS.filter((id) => result.rounds.some((r) => r.id === id)));
    for (const round of result.rounds) {
      expect(round.a.text.length).toBeGreaterThan(0);
      expect(round.b.text.length).toBeGreaterThan(0);
      expect(["a", "b", "tie"]).toContain(round.winner);
      expect(round.sources.length).toBeGreaterThan(0);
      expect(round.line.length).toBeGreaterThan(0);
    }
  });

  it("counts the scoreboard from the rounds and names the overall winner", () => {
    const result = compareReports(load(MIHAO), load(LOSER));
    const aWins = result.rounds.filter((r) => r.winner === "a").length;
    const bWins = result.rounds.filter((r) => r.winner === "b").length;
    expect(result.score).toEqual({ a: aWins, b: bWins });
    expect(result.winner).toBe(aWins > bWins ? "a" : aWins < bWins ? "b" : "tie");
    expect(result.winner).toBe("a");
  });

  it("is symmetric: swapping the wallets swaps every winner", () => {
    const ab = compareReports(load(MIHAO), load(SMALL_WIN));
    const ba = compareReports(load(SMALL_WIN), load(MIHAO));
    const flip = (w: "a" | "b" | "tie"): "a" | "b" | "tie" => (w === "tie" ? "tie" : w === "a" ? "b" : "a");
    expect(ba.rounds.map((r) => r.winner)).toEqual(ab.rounds.map((r) => flip(r.winner)));
    expect(ba.score).toEqual({ a: ab.score.b, b: ab.score.a });
  });

  it("a lower graveyard wins the graveyard round", () => {
    const base = load(SMALL_WIN);
    const result = compareFigures(withMetrics(base, { "graveyard.deadCount": 1 }), withMetrics(base, { "graveyard.deadCount": 6 }));
    expect(result.rounds.find((r) => r.id === "graveyard")?.winner).toBe("a");
  });

  it("a decided round hands out its award and a tie hands out nothing", () => {
    const base = load(SMALL_WIN);
    const decided = compareFigures(withMetrics(base, { "graveyard.deadCount": 1 }), withMetrics(base, { "graveyard.deadCount": 6 }));
    const graveyard = decided.rounds.find((r) => r.id === "graveyard");
    expect(graveyard?.award).toBe("Clean Hands");
    expect(graveyard?.roast).toBe("Graveyard Keeper");
    const tied = compareReports(base, base);
    expect(tied.rounds.every((r) => r.award === null && r.roast === null)).toBe(true);
  });

  it("equal values tie and give the round to nobody", () => {
    const base = load(SMALL_WIN);
    const result = compareReports(base, base);
    expect(result.rounds.every((r) => r.winner === "tie")).toBe(true);
    expect(result.winner).toBe("tie");
  });

  it("a wallet with no winning trade loses the best-trade round to one that has one", () => {
    const result = compareReports(load(SMALL_WIN), load(LOSER));
    const best = result.rounds.find((r) => r.id === "best-trade");
    expect(best?.winner).toBe("a");
    expect(best?.b.text).toBe("No winning trade");
  });

  it("skips a round that neither report can answer", () => {
    const base = load(LOSER);
    const stripped: Report = { ...base, metrics: Object.fromEntries(Object.entries(base.metrics ?? {}).filter(([k]) => k !== "graveyard.deadCount")) };
    const result = compareFigures(stripped, stripped);
    expect(result.rounds.some((r) => r.id === "graveyard")).toBe(false);
  });

  it("carries each wallet's persona and short handle", () => {
    const result = compareReports(load(MIHAO), load(SMALL_WIN));
    expect(result.a.handle).toBe("5FZf...ftiJ");
    expect(result.a.persona === null || result.a.persona.length > 0).toBe(true);
  });
});

describe("versusPath", () => {
  it("builds the shareable path for two wallets", () => {
    expect(versusPath(MIHAO, LOSER)).toBe(`/vs/${MIHAO}/${LOSER}`);
  });
  it("roasts the money rounds only when the other side lost money, so a roast never says something false", () => {
    const base = load(SMALL_WIN);
    const bothUp = compareFigures(withMetrics(base, { "pnl.totalUsd": 9000, "pnl.vsSolUsd": 8000 }), withMetrics(base, { "pnl.totalUsd": 4000, "pnl.vsSolUsd": 3000 }));
    expect(bothUp.rounds.find((r) => r.id === "year-result")).toMatchObject({ winner: "a", award: "Bag Secured", roast: null });
    expect(bothUp.rounds.find((r) => r.id === "vs-sol")).toMatchObject({ winner: "a", award: "Beat the Index", roast: null });
    const loserDown = compareFigures(withMetrics(base, { "pnl.totalUsd": 9000, "pnl.vsSolUsd": 8000 }), withMetrics(base, { "pnl.totalUsd": -400, "pnl.vsSolUsd": -300 }));
    expect(loserDown.rounds.find((r) => r.id === "year-result")?.roast).toBe("Exit Liquidity");
    expect(loserDown.rounds.find((r) => r.id === "vs-sol")?.roast).toBe("Should Have Held SOL");
  });

  it("a winner who left nothing on the table is not said to have sold too early", () => {
    const base = load(SMALL_WIN);
    const zero = compareFigures(withMetrics(base, { "counterfactual.missedUsd": 0 }), withMetrics(base, { "counterfactual.missedUsd": 9672 }));
    const round = zero.rounds.find((r) => r.id === "left-on-table");
    expect(round?.line).toBe(`${zero.a.handle} left nothing on the table.`);
    expect(round?.roast).toBe("Biggest Fumble");
    const some = compareFigures(withMetrics(base, { "counterfactual.missedUsd": 300 }), withMetrics(base, { "counterfactual.missedUsd": 9672 }));
    expect(some.rounds.find((r) => r.id === "left-on-table")?.line).toBe(`${some.a.handle} sold too early for less.`);
  });
});

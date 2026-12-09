import { describe, expect, it } from "vitest";
import { pickArchetype, type ArchetypeInput } from "@/lib/slides/archetype";

// Minimal synthetic inputs: every field starts at "no rule fires", each test turns one rule on.
const BASE: ArchetypeInput = {
  tradeCount: 10,
  activeDays: 10,
  tokenCount: 3,
  deadCount: 0,
  checkedCount: 3,
  win: null,
  counterfactuals: [],
};

function input(patch: Partial<ArchetypeInput>): ArchetypeInput {
  return { ...BASE, ...patch };
}

const missed = (multiple: number, extra: object = {}): ArchetypeInput["counterfactuals"][number] => ({
  kind: "missed",
  priced: true,
  token: { symbol: "WIF" },
  multiple,
  missedUsd: 100,
  daysBetween: 4,
  ...extra,
});
const dodged = (dropPct: number, extra: object = {}): ArchetypeInput["counterfactuals"][number] => ({
  kind: "dodged",
  priced: true,
  token: { symbol: "BONK" },
  dropPct,
  savedUsd: 50,
  ...extra,
});
const win = (multiple: number, holdDays: number, realized = true): NonNullable<ArchetypeInput["win"]> => ({
  token: { symbol: "TARD" },
  realized,
  holdDays,
  multiple,
});

describe("pickArchetype: each rule on a minimal input", () => {
  it("1 The One That Got Away", () => {
    const a = pickArchetype(input({ counterfactuals: [missed(12.2)] }));
    expect(a.id).toBe("got-away");
    expect(a.title).toBe("The One That Got Away");
    // R2-07: What if just said when and how far; the reason calls back without restating it.
    expect(a.why).toBe("Why: WIF, the one you let go too early.");
  });
  it("2 The Sniper", () => {
    const a = pickArchetype(input({ win: win(3.55, 0) }));
    expect(a.id).toBe("sniper");
    expect(a.why).toBe("Why: you made 3.6x on T*RD and sold it the same day you bought it.");
  });
  it("3 The Escape Artist", () => {
    const a = pickArchetype(input({ counterfactuals: [dodged(78)] }));
    expect(a.id).toBe("escape-artist");
    expect(a.why).toBe("Why: BONK, the sale that came just in time.");
  });
  it("4 The Gravedigger", () => {
    const a = pickArchetype(input({ deadCount: 3, checkedCount: 6, tokenCount: 6 }));
    expect(a.id).toBe("gravedigger");
    expect(a.why).toBe("Why: 3 of the 6 tokens we checked have stopped trading.");
  });
  it("5 The Grinder", () => {
    const a = pickArchetype(input({ tradeCount: 200, activeDays: 10 }));
    expect(a.id).toBe("grinder");
    expect(a.why).toBe("Why: 200 trades over 10 days of trading, about 20 a day on average.");
  });
  it("6 The Token Tourist", () => {
    const a = pickArchetype(input({ tradeCount: 30, tokenCount: 10, activeDays: 30 }));
    expect(a.id).toBe("token-tourist");
    expect(a.why).toBe("Why: 10 different tokens in 30 trades.");
  });
  it("fallback The Quiet One", () => {
    const a = pickArchetype(BASE);
    expect(a.id).toBe("quiet-one");
    expect(a.title).toBe("The Quiet One");
  });
});

describe("pickArchetype: boundaries", () => {
  it("got away: multiple >= 10 fires, 9.99 does not", () => {
    expect(pickArchetype(input({ counterfactuals: [missed(10)] })).id).toBe("got-away");
    expect(pickArchetype(input({ counterfactuals: [missed(9.99)] })).id).toBe("quiet-one");
  });
  it("got away ignores unpriced rows and dodged rows", () => {
    expect(pickArchetype(input({ counterfactuals: [missed(50, { priced: false })] })).id).toBe("quiet-one");
  });
  it("got away picks the sale with the most dollars missed", () => {
    const a = pickArchetype(input({ counterfactuals: [missed(40, { missedUsd: 10, token: { symbol: "A" } }), missed(11, { missedUsd: 900, token: { symbol: "B" } })] }));
    expect(a.why).toContain("B");
  });
  it("sniper: hold <= 1 day and multiple >= 2", () => {
    expect(pickArchetype(input({ win: win(2, 1) })).id).toBe("sniper");
    expect(pickArchetype(input({ win: win(2, 1.01) })).id).toBe("quiet-one");
    expect(pickArchetype(input({ win: win(1.99, 0) })).id).toBe("quiet-one");
  });
  it("sniper needs a realized win", () => {
    expect(pickArchetype(input({ win: win(5, 0, false) })).id).toBe("quiet-one");
  });
  it("escape artist: drop >= 50 fires, 49.9 does not", () => {
    expect(pickArchetype(input({ counterfactuals: [dodged(50)] })).id).toBe("escape-artist");
    expect(pickArchetype(input({ counterfactuals: [dodged(49.9)] })).id).toBe("quiet-one");
  });
  it("escape artist: a dodged row that stopped trading has no drop and does not fire", () => {
    expect(pickArchetype(input({ counterfactuals: [{ kind: "dodged", priced: true, token: { symbol: "X" }, savedUsd: 80 }] })).id).toBe("quiet-one");
  });
  it("gravedigger: dead >= 3 and share >= 0.4", () => {
    expect(pickArchetype(input({ deadCount: 3, checkedCount: 7 })).id).toBe("gravedigger"); // 0.4286
    expect(pickArchetype(input({ deadCount: 4, checkedCount: 10 })).id).toBe("gravedigger"); // exactly 0.4
    expect(pickArchetype(input({ deadCount: 3, checkedCount: 8 })).id).toBe("quiet-one"); // 0.375
    expect(pickArchetype(input({ deadCount: 2, checkedCount: 2 })).id).toBe("quiet-one"); // dead < 3
  });
  it("grinder: trades per active day >= 20", () => {
    expect(pickArchetype(input({ tradeCount: 20, activeDays: 1 })).id).toBe("grinder");
    expect(pickArchetype(input({ tradeCount: 199, activeDays: 10 })).id).toBe("quiet-one");
    expect(pickArchetype(input({ tradeCount: 5, activeDays: 0 })).id).toBe("quiet-one");
  });
  it("grinder why never says more than the data holds", () => {
    expect(pickArchetype(input({ tradeCount: 205, activeDays: 10 })).why).toContain("about 21 a day on average");
  });
  it("R2-01: an average is never worded as a floor (4DaB: 791 trades over 21 days, busiest day 115)", () => {
    const why = pickArchetype(input({ tradeCount: 791, activeDays: 21 })).why;
    expect(why).toBe("Why: 791 trades over 21 days of trading, about 38 a day on average.");
    expect(why).not.toContain("at least");
  });
  it("R2-07: the gravedigger names the graveyard's stones instead of repeating its N of M count", () => {
    const named = pickArchetype(input({ deadCount: 24, checkedCount: 25, tokenCount: 826, deadNames: ["Q1", "XXX", "K8O5", "BOMP(P)"] }));
    expect(named.why).toBe("Why: Q1, XXX, K8O5 and 21 more of your tokens stopped trading.");
    const exact = pickArchetype(input({ deadCount: 3, checkedCount: 6, tokenCount: 6, deadNames: ["A", "B", "C"] }));
    expect(exact.why).toBe("Why: A, B and C all stopped trading.");
    const unnamed = pickArchetype(input({ deadCount: 3, checkedCount: 6, tokenCount: 6, deadNames: ["A"] }));
    expect(unnamed.why).toBe("Why: 3 of the 6 tokens we checked have stopped trading.");
  });
  it("tourist: tokens >= 10 and tokens/trades >= 0.3", () => {
    expect(pickArchetype(input({ tradeCount: 33, tokenCount: 10, activeDays: 33 })).id).toBe("token-tourist"); // 0.303
    expect(pickArchetype(input({ tradeCount: 34, tokenCount: 10, activeDays: 34 })).id).toBe("quiet-one"); // 0.294
    expect(pickArchetype(input({ tradeCount: 20, tokenCount: 9, activeDays: 20 })).id).toBe("quiet-one"); // tokens < 10
  });
  it("needs no extras: null fields never fire a rule", () => {
    expect(pickArchetype({ ...BASE, activeDays: null, tokenCount: null, deadCount: null, checkedCount: null }).id).toBe("quiet-one");
  });
});

describe("pickArchetype: order of precedence", () => {
  const everything = input({
    tradeCount: 400,
    activeDays: 10,
    tokenCount: 20,
    deadCount: 10,
    checkedCount: 20,
    win: win(5, 0),
    counterfactuals: [missed(12), dodged(90)],
  });
  it("got away beats everything", () => {
    expect(pickArchetype(everything).id).toBe("got-away");
  });
  it("then sniper", () => {
    expect(pickArchetype({ ...everything, tradeCount: 100, counterfactuals: [dodged(90)] }).id).toBe("sniper");
  });
  it("a quick win at grinder pace is not a sniper: the wallet falls through to the next rule", () => {
    // Cented-like: ~900 trades a day, one same-day 5x among them. One quick win is not a pattern at that pace.
    const busy = input({ tradeCount: 9000, activeDays: 10, win: win(5, 0) });
    expect(pickArchetype(busy).id).toBe("grinder");
    expect(pickArchetype({ ...busy, counterfactuals: [dodged(90)] }).id).toBe("escape-artist");
  });
  it("sniper still fires just under grinder pace", () => {
    expect(pickArchetype(input({ tradeCount: 199, activeDays: 10, win: win(5, 0) })).id).toBe("sniper");
  });
  it("then escape artist", () => {
    expect(pickArchetype({ ...everything, counterfactuals: [dodged(90)], win: null }).id).toBe("escape-artist");
  });
  it("then gravedigger", () => {
    expect(pickArchetype({ ...everything, counterfactuals: [], win: null }).id).toBe("gravedigger");
  });
  it("then grinder", () => {
    expect(pickArchetype({ ...everything, counterfactuals: [], win: null, deadCount: 0 }).id).toBe("grinder");
  });
  it("then tourist", () => {
    expect(pickArchetype({ ...everything, counterfactuals: [], win: null, deadCount: 0, tradeCount: 40 }).id).toBe("token-tourist");
  });
});

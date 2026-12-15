import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  GRAVEYARD_TOKEN_CAP,
  deadTokenPercent,
  deathDate,
  rankCandidates,
  tokenStatus,
  type Candle,
} from "@/lib/report/graveyard";

function loadHomeless(): readonly Candle[] {
  const raw = JSON.parse(readFileSync("fixtures/coingecko/ohlcv-day-dead-HOMELESS.json", "utf8"));
  return raw.data.attributes.ohlcv_list as Candle[];
}

const DAY = 86400;
function candle(day: string, volume: number): Candle {
  const ts = Date.parse(`${day}T00:00:00Z`) / 1000;
  return [ts, 1, 1, 1, 1, volume];
}
const AS_OF = new Date("2026-12-01T12:00:00Z");

describe("graveyard death date", () => {
  it("HOMELESS at $100 dies 2026-01-17, 318 days dead as of 2026-12-01", () => {
    const r = deathDate(loadHomeless(), { thresholdUsd: 100, asOf: AS_OF });
    expect(r.kind).toBe("dead");
    expect(r.deathDate).toBe("2026-01-17");
    expect(r.daysSilent).toBe(318);
    expect(r.lastQualifyingVolumeUsd).toBeCloseTo(191.61, 2);
  });

  it("HOMELESS at $10, $1, $1000 gives 2026-02-13, 2026-09-14, 2025-11-04", () => {
    const c = loadHomeless();
    expect(deathDate(c, { thresholdUsd: 10, asOf: AS_OF }).deathDate).toBe("2026-02-13");
    expect(deathDate(c, { thresholdUsd: 1, asOf: AS_OF }).deathDate).toBe("2026-09-14");
    expect(deathDate(c, { thresholdUsd: 1000, asOf: AS_OF }).deathDate).toBe("2025-11-04");
  });

  it("a $0.01 floor calls HOMELESS alive (7 days silent)", () => {
    const r = deathDate(loadHomeless(), { thresholdUsd: 0.01, asOf: AS_OF });
    expect(r.kind).toBe("alive");
    expect(r.lastQualifyingDay).toBe("2026-11-24");
    expect(r.daysSilent).toBe(7);
  });

  it("exactly 30 days silent is dead, 29 is alive", () => {
    const dead = deathDate([candle("2026-11-01", 500)], { thresholdUsd: 100, asOf: AS_OF });
    const alive = deathDate([candle("2026-11-02", 500)], { thresholdUsd: 100, asOf: AS_OF });
    expect(dead.kind).toBe("dead");
    expect(dead.daysSilent).toBe(30);
    expect(alive.kind).toBe("alive");
    expect(alive.daysSilent).toBe(29);
  });

  it("empty candles are unknown; candles all under the floor are dust with no date", () => {
    expect(deathDate([], { thresholdUsd: 100, asOf: AS_OF }).kind).toBe("unknown");
    const dust = deathDate([candle("2026-05-01", 99.99)], { thresholdUsd: 100, asOf: AS_OF });
    expect(dust.kind).toBe("dust");
    expect(dust.deathDate).toBeNull();
  });

  it("sorts newest-first input before scanning", () => {
    const asc = [candle("2026-01-01", 500), candle("2026-02-01", 500)];
    const desc = [...asc].reverse();
    expect(deathDate(desc, { thresholdUsd: 100, asOf: AS_OF }).lastQualifyingDay).toBe("2026-02-01");
  });

  it("ignores candles after asOf and counts the asOf day", () => {
    const asOf = new Date("2026-06-10T08:00:00Z");
    const c = [candle("2026-06-10", 500), candle("2026-06-11", 9999)];
    const r = deathDate(c, { thresholdUsd: 100, asOf });
    expect(r.kind).toBe("alive");
    expect(r.lastQualifyingDay).toBe("2026-06-10");
    expect(r.daysSilent).toBe(0);
  });
});

describe("tokenStatus", () => {
  it("HOMELESS asOf 2026-02-10 is a zombie, diedOn 2025-11-19, revivedOn 2026-01-17", () => {
    const s = tokenStatus({
      candles: loadHomeless(),
      asOf: new Date("2026-02-10T00:00:00Z"),
      firstInteraction: new Date("2025-12-01T00:00:00Z"),
    });
    expect(s.status).toBe("zombie");
    expect(s.diedOn).toBe("2025-11-19");
    expect(s.revivedOn).toBe("2026-01-17");
    expect(s.silentDays).toBe(59);
  });

  it("the same gap becomes previousDeaths[0] once the token is dead", () => {
    const s = tokenStatus({
      candles: loadHomeless(),
      asOf: AS_OF,
      firstInteraction: new Date("2025-12-01T00:00:00Z"),
    });
    expect(s.status).toBe("dead");
    expect(s.diedOn).toBe("2026-01-17");
    expect(s.daysDead).toBe(318);
    expect(s.previousDeaths.some((d) => d.diedOn === "2025-11-19" && d.revivedOn === "2026-01-17")).toBe(true);
  });

  it("died twice keeps the latest death and lists the first", () => {
    const c = [candle("2026-01-01", 500), candle("2026-03-01", 500), candle("2026-03-02", 500)];
    const s = tokenStatus({ candles: c, asOf: AS_OF, firstInteraction: new Date("2026-01-01T00:00:00Z") });
    expect(s.status).toBe("dead");
    expect(s.diedOn).toBe("2026-03-02");
    expect(s.previousDeaths).toEqual([{ diedOn: "2026-01-01", revivedOn: "2026-03-01", silentDays: 59 }]);
  });

  it("a gap that ended before the user first touched the token is not a zombie", () => {
    const steady: Candle[] = [];
    for (let d = Date.parse("2026-03-01T00:00:00Z"); d <= Date.parse("2026-11-30T00:00:00Z"); d += 20 * DAY * 1000) {
      steady.push(candle(new Date(d).toISOString().slice(0, 10), 500));
    }
    const s = tokenStatus({
      candles: [candle("2026-01-01", 500), ...steady, candle("2026-11-30", 500)],
      asOf: AS_OF,
      firstInteraction: new Date("2026-06-01T00:00:00Z"),
    });
    expect(s.status).toBe("alive");
  });

  it("single qualifying candle on the graduation day is diedOnGraduationDay", () => {
    const raw = JSON.parse(readFileSync("fixtures/coingecko/token-info-graduated.json", "utf8"));
    const completedAt = new Date(raw.data.attributes.launchpad_details.completed_at as string);
    const s = tokenStatus({
      candles: [[Math.floor(completedAt.getTime() / 1000 / DAY) * DAY, 1, 1, 1, 1, 400]],
      asOf: new Date("2027-01-15T00:00:00Z"),
      firstInteraction: completedAt,
      launchpadCompletedAt: completedAt,
    });
    expect(s.status).toBe("dead");
    expect(s.diedOnGraduationDay).toBe(true);
  });

  it("tokens outside the cap are unpriced regardless of candles", () => {
    const s = tokenStatus({ candles: loadHomeless(), asOf: AS_OF, firstInteraction: AS_OF, inCap: false });
    expect(s.status).toBe("unpriced");
    expect(s.diedOn).toBeNull();
  });
});

describe("rankCandidates and dead-token percent", () => {
  it("keeps the top 25 by traded USD, ties by mint, the rest are overflow", () => {
    expect(GRAVEYARD_TOKEN_CAP).toBe(25);
    const tokens = Array.from({ length: 30 }, (_, i) => ({ mint: `m${String(i).padStart(2, "0")}`, usdTraded: i < 2 ? 500 : i }));
    const { inCap, overCap } = rankCandidates(tokens);
    expect(inCap).toHaveLength(25);
    expect(overCap).toHaveLength(5);
    expect(inCap[0]!.mint).toBe("m00");
    expect(inCap[1]!.mint).toBe("m01");
    expect(inCap[2]!.usdTraded).toBe(29);
    expect(overCap.every((t) => t.usdTraded <= 6)).toBe(true);
  });

  it("deadTokenPercent excludes unknown and unpriced, counts zombies as not dead, null when nothing judged", () => {
    const r = deadTokenPercent(["dead", "alive", "zombie", "dust", "unknown", "unpriced"]);
    expect(r).toEqual({ count: 1, judged: 4, percent: 25 });
    expect(deadTokenPercent(["unknown", "unpriced"])).toBeNull();
  });
});

describe("tokenStatus: a wallet trade after the death date means not dead for this wallet (judge pass Dec 15, same rule as /autopsy)", () => {
  const c = [candle("2026-05-01", 500), candle("2026-05-03", 500)];

  it("a death before the wallet's last trade: not dead, no death date", () => {
    const s = tokenStatus({ candles: c, asOf: AS_OF, firstInteraction: new Date("2026-05-04T10:00:00Z"), lastInteraction: new Date("2026-05-05T09:00:00Z") });
    expect(s.status).toBe("alive");
    expect(s.diedOn).toBeNull();
    expect(s.daysDead).toBeNull();
  });

  it("a wallet trade fewer than 30 days before asOf means the token is not dead", () => {
    const s = tokenStatus({ candles: c, asOf: AS_OF, firstInteraction: new Date("2026-05-04T10:00:00Z"), lastInteraction: new Date("2026-11-20T09:00:00Z") });
    expect(s.status).toBe("alive");
    expect(s.diedOn).toBeNull();
  });

  it("a last trade on or before the candle death changes nothing", () => {
    const s = tokenStatus({ candles: c, asOf: AS_OF, firstInteraction: new Date("2026-05-01T10:00:00Z"), lastInteraction: new Date("2026-05-02T09:00:00Z") });
    expect(s.status).toBe("dead");
    expect(s.diedOn).toBe("2026-05-03");
    const sameDay = tokenStatus({ candles: c, asOf: AS_OF, firstInteraction: new Date("2026-05-01T10:00:00Z"), lastInteraction: new Date("2026-05-03T23:00:00Z") });
    expect(sameDay.status).toBe("dead");
    expect(sameDay.diedOn).toBe("2026-05-03");
  });
});

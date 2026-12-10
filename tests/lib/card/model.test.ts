import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildSharePayload, type ShareMoments, type SharePayload } from "@/lib/api/share-card";
import { ATTRIBUTION_TEXT } from "@/lib/content/attribution";
import { buildCardModel, cardTokensText, genericCardModel, TOKENS_LINE_SHORT_MAX_CHARS } from "@/lib/card/model";
import { rankText } from "@/lib/slides/copy";
import { reportSchema, type Report } from "@/lib/report/types";

const demo = JSON.parse(readFileSync("fixtures/report/demo-report.json", "utf8")) as Report;
export const demoPayload: SharePayload = buildSharePayload(demo, 1_764_590_400_000);

function fixturePayload(address: string): SharePayload {
  return buildSharePayload(reportSchema.parse(JSON.parse(readFileSync(`fixtures/report/${address}.json`, "utf8"))), 1_764_590_400_000);
}
const WALLET_28K = fixturePayload("28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K");
const WALLET_FKEY = fixturePayload("FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND");

function withMoments(base: SharePayload, moments: ShareMoments): SharePayload {
  return { ...base, moments };
}

function payload(over: Partial<SharePayload>): SharePayload {
  return {
    address: "Hq48aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaacR3e",
    year: 2026,
    generatedAt: "2026-12-01T12:00:00Z",
    graveyard: { count: 0, symbols: [] },
    bestMoment: null,
    percentileMethod: null,
    topToken: null,
    createdAt: 1,
    ...over,
  };
}

describe("buildCardModel on the demo payload", () => {
  const m = buildCardModel(demoPayload);
  it("leads with the graveyard (3 dead) because the demo sample has no method and carries no extras", () => {
    expect(m.kind).toBe("report");
    expect(m.moment).toBe("graveyard");
    expect(m.headline).toBe("3");
    expect(m.label).toBe("dead tokens in your wallet's year");
  });
  it("shortens the address to 4 + ellipsis + 4", () => {
    expect(m.handle).toBe(`${demo.address.slice(0, 4)}…${demo.address.slice(-4)}`);
    expect(m.handle.length).toBe(9);
  });
  it("has the trade count and the result (sold plus still held), never a loss, never a loss", () => {
    expect(m.lines.map((l) => l.text)).toEqual(["1,284 trades", "+$1,400 result, sold plus still held"]);
    expect(m.lines[1]?.tone).toBe("gain");
  });
  it("lists up to three graveyard symbols and the attribution constant", () => {
    expect(m.tokens.length).toBeLessThanOrEqual(3);
    expect(m.tokens[0]).toBe("PEPE2");
    expect(m.attribution).toBe(ATTRIBUTION_TEXT);
    expect(m.year).toBe("2026 so far");
    expect(m.alt).toContain(ATTRIBUTION_TEXT);
  });
});

describe("edge payloads", () => {
  it("no trades and no data gives a quiet report card, not a crash", () => {
    const m = buildCardModel(payload({ tradeCount: 0 }));
    expect(m.kind).toBe("report");
    expect(m.headline).toBe("No trades yet");
    expect(m.lines).toEqual([]);
    expect(m.tokens).toEqual([]);
  });
  it("hides the percentile under 5 swaps and falls back to the swap count", () => {
    const m = buildCardModel(payload({ tradeCount: 3, percentile: { metric: "volume", percentile: 99, sampleSize: 800 } }));
    expect(m.headline).toBe("3");
    expect(m.label).toBe("trades in 2026 so far");
  });
  it("a wallet cut at the transaction cap names its real window, never 'the year' (R2: busy wallets cover early January)", () => {
    const cut = { truncatedAt: "2026-01-04T08:00:00Z" };
    const swaps = buildCardModel(payload({ ...cut, tradeCount: 4800 }));
    expect(swaps.label).toBe("trades from Jan 1 to Jan 4");
    const grave = buildCardModel(payload({ ...cut, graveyard: { count: 7, symbols: ["AAA"] } }));
    expect(grave.label).toBe("dead tokens you traded from Jan 1 to Jan 4");
    expect(grave.period).toBe("Jan 1 to Jan 4");
  });
  it("with only missing optional fields (truncated coverage) uses the graveyard", () => {
    const m = buildCardModel(payload({ graveyard: { count: 7, symbols: ["AAA", "BBB", "CCC"] } }));
    expect(m.headline).toBe("7");
    expect(m.label).toBe("dead tokens in your wallet's year");
    expect(m.tokens).toEqual(["AAA", "BBB", "CCC"]);
  });
  it("truncates very long token symbols and caps the list at three", () => {
    const m = buildCardModel(payload({ tradeCount: 50, graveyard: { count: 9, symbols: ["SUPERCALIFRAGILISTIC", "B", "", "C", "D"] } }));
    expect(m.tokens).toEqual(["SUPERCA...", "B", "C"]);
  });
  it("formats huge counts compactly and shows no loss figure on the card", () => {
    const big = buildCardModel(payload({ tradeCount: 2_500_000_000, realizedPnlUsd: -4_200_000_000_000 }));
    expect(big.headline).toBe("2.5B");
    expect(big.lines.map((l) => l.text)).toEqual([]);
    const gain = buildCardModel(payload({ tradeCount: 12, realizedPnlUsd: 3.456 }));
    expect(gain.lines.map((l) => l.text)).toContain("+$3.46 realized");
    const tiny = buildCardModel(payload({ tradeCount: 12, realizedPnlUsd: 0.004 }));
    expect(tiny.lines.map((l) => l.text)).not.toContain("break-even realized");
  });
  it("carries the best moment as a truncated sentence, null when absent", () => {
    expect(buildCardModel({ ...demoPayload, bestMoment: "You sold WIF 4 days before a 10x." }).bestMoment).toBe("You sold WIF 4 days before a 10x.");
    expect(buildCardModel(payload({ tradeCount: 9, bestMoment: "You sold WIF 4 days before a 10x." })).bestMoment).toBe("You sold WIF 4 days before a 10x.");
    expect(buildCardModel(payload({ tradeCount: 9, bestMoment: null })).bestMoment).toBeNull();
    expect(buildCardModel(payload({ tradeCount: 9, bestMoment: "   " })).bestMoment).toBeNull();
    const long = buildCardModel(payload({ tradeCount: 9, bestMoment: "x".repeat(400) })).bestMoment;
    expect(long?.length).toBe(100);
    expect(long?.endsWith("...")).toBe(true);
  });
  it("the generic model has no best moment", () => {
    expect(genericCardModel().bestMoment).toBeNull();
  });
  it("never exposes more than the shortened address, even for odd input", () => {
    const m = buildCardModel(payload({ address: "<script>x</script>1234567890abcdefghijk" }));
    expect(m.handle.length).toBeLessThanOrEqual(9);
    expect(m.handle).not.toMatch(/[<>/]/);
  });
  it("the generic model has the wordmark story and no user data", () => {
    const g = genericCardModel();
    expect(g.kind).toBe("generic");
    expect(g.headline).toBe("A Solana year in review");
    expect(g.handle).toBe("");
    expect(g.attribution).toBe(ATTRIBUTION_TEXT);
  });
  it("a malformed payload degrades to the generic model", () => {
    expect(buildCardModel({} as unknown as SharePayload).kind).toBe("generic");
  });
});

describe("moment picker, the two baked wallets", () => {
  const onlyWin = (p: SharePayload): SharePayload => ({ ...p, moments: p.moments?.win === undefined ? undefined : { win: p.moments.win } });
  const noMoments = (p: SharePayload): SharePayload => ({ ...p, moments: undefined });

  it("28K7 (dodged TARD, 3.6x win, 5 dead, real 300-wallet sample) leads with the dodge in dollars", () => {
    const m = buildCardModel(WALLET_28K);
    expect(m.moment).toBe("dodged");
    expect(m.headline).toBe("$339");
    // What if says "You sold T*RD EB8y before it fell 78%" for the same sale; the card says the same, without the number (D-058).
    // 28K7 holds two TARD mints, so the name carries the mint suffix the screens show (R4-07).
    expect(m.label).toBe("saved by selling T*RD EB8y on October 6, before it fell");
    expect(m.bestMoment).toBeNull();
  });
  it("28K7 with hideAmounts shows the fall in percent and no dollar sign anywhere", () => {
    const m = buildCardModel(WALLET_28K, { hideAmounts: true });
    expect(m.headline).toBe("-78%");
    const text = [m.headline, m.label, ...m.lines.map((l) => l.text), m.bestMoment ?? ""].join("|");
    expect(text).not.toContain("$");
  });
  it("28K7 without the dodge falls to the win: dollars by default, the ratio when hidden", () => {
    const m = buildCardModel(onlyWin(WALLET_28K));
    expect(m.moment).toBe("win");
    expect(m.headline).toBe("$313");
    expect(m.label).toBe("profit on T*RD EB8y, 3.6x what you paid");
    expect(buildCardModel(onlyWin(WALLET_28K), { hideAmounts: true }).headline).toBe("3.6x");
  });
  it("FKey (a loss year, one dodged token that died, 3 dead, ranked on the real 300-wallet sample) leads with the dodge, never the rank or the loss", () => {
    const m = buildCardModel(WALLET_FKEY);
    expect(m.moment).toBe("dodged");
    expect(m.headline).toBe("$77.53");
    // Sold October 3, the last day with $100+ volume: the sale was on its last real trading day, not "before" it.
    expect(m.label).toBe("saved by selling ÜBERCAT on October 3, on its last real trading day");
    expect(m.lines.map((l) => l.text).join("|")).not.toMatch(/-\$|realized/);
    expect(buildCardModel(WALLET_FKEY, { hideAmounts: true }).headline).toBe("Dodged");
  });
  it("FKey with no counterfactual moment leads with the graveyard", () => {
    const m = buildCardModel(noMoments(WALLET_FKEY));
    expect(m.moment).toBe("graveyard");
    expect(m.headline).toBe("3");
    expect(m.tokens).toEqual(["ART", "ÜBERCAT", "AI"]);
  });
  // Protects: the card never shows a rank from a placeholder sample.
  it("neither wallet's rank is shown when the report marks the sample as the placeholder", () => {
    for (const p of [WALLET_28K, WALLET_FKEY]) {
      const placeholder = { ...p, percentileMethod: "placeholder", moments: undefined, graveyard: { count: 0, symbols: [] } };
      expect(buildCardModel(placeholder).moment).not.toBe("percentile");
    }
  });
  // Protects: the baked fixtures carry no rank since D-036 (sample under 100), so the card never leads with one.
  it("the baked wallets carry no rank while the sample is under 100 wallets", () => {
    for (const p of [WALLET_28K, WALLET_FKEY]) {
      expect(p.percentile).toBeUndefined();
      const m = buildCardModel({ ...p, moments: undefined, graveyard: { count: 0, symbols: [] } });
      expect(m.moment).not.toBe("percentile");
    }
  });
  // Protects: with a real 300-wallet sample the card leads with the same rank phrasing as the deck (rankText).
  it("with a real sample the card shows each wallet's rank, phrased like the deck", () => {
    const samples = [
      { p: WALLET_28K, percentile: 83.67, top: "Top 16%" },
      { p: WALLET_FKEY, percentile: 82, top: "Top 18%" },
    ];
    for (const { p, percentile, top } of samples) {
      const ranked = {
        ...p,
        percentile: { metric: "Volume", percentile, sampleSize: 300 },
        percentileMethod: "coingecko-wallet-trades-v1",
        moments: undefined,
        graveyard: { count: 0, symbols: [] },
      };
      const m = buildCardModel(ranked);
      const pct = Math.max(1, Math.round(100 - percentile));
      expect(m.moment).toBe("percentile");
      expect(m.headline).toBe(rankText(pct));
      expect(m.headline).toBe(top);
      expect(m.label).toBe("of 300 sampled wallets, by trading volume");
    }
  });
});

function noMomentsBase(p: SharePayload): SharePayload {
  return { ...p, moments: undefined, graveyard: { count: 1, symbols: ["AAA"] } };
}

describe("moment picker, each branch", () => {
  const base = noMomentsBase(WALLET_28K);
  const bare = payload({ tradeCount: 40, graveyard: { count: 1, symbols: ["AAA"] } });
  const missed = { symbol: "WIF", multiple: 3.4, soldAt: "2026-03-14", missedUsd: 520 };
  const dodged = { symbol: "RUGGY", soldAt: "2026-08-01", dropPct: 91, savedUsd: 480, died: false };
  const win = { symbol: "TARD", multiple: 3.55, profitUsd: 313 };
  const sol = { yourResultUsd: 157, holdSolResultUsd: -146 };
  const sample = { percentile: 80, metric: "volume", sampleSize: 1000 };

  it("1. a missed sale at 2x or more beats everything else", () => {
    const m = buildCardModel(withMoments(base, { missed, dodged, win, sol }));
    expect(m.moment).toBe("missed");
    expect(m.headline).toBe("3.4x");
    expect(m.label).toBe("WIF rose 3.4x after you sold it on March 14, about $520 more");
    expect(buildCardModel(withMoments(base, { missed }), { hideAmounts: true }).label).toBe("WIF rose 3.4x after you sold it on March 14");
  });
  it("a missed sale under 2x does not lead", () => {
    expect(buildCardModel(withMoments(bare, { missed: { ...missed, multiple: 1.9 } })).moment).toBe("swaps");
  });
  it("2. a dodged sale comes next: dollars saved, or the fall in percent when amounts are hidden", () => {
    const m = buildCardModel(withMoments(base, { dodged, win }));
    expect(m.moment).toBe("dodged");
    expect(m.headline).toBe("$480");
    expect(m.label).toBe("saved by selling RUGGY on August 1, before it fell");
    // A measured fall says "fell" even when volume then dried up: the What if hero says the same for that sale.
    expect(buildCardModel(withMoments(base, { dodged: { ...dodged, died: true } })).label).toMatch(/before it fell$/);
    const stoppedOnly = { symbol: dodged.symbol, soldAt: dodged.soldAt, savedUsd: dodged.savedUsd, died: true };
    expect(buildCardModel(withMoments(base, { dodged: stoppedOnly })).label).toMatch(/before it stopped trading$/);
    const lastDay = { ...stoppedOnly, diedAt: dodged.soldAt };
    expect(buildCardModel(withMoments(base, { dodged: lastDay })).label).toMatch(/, on its last real trading day$/);
    const hidden = buildCardModel(withMoments(base, { dodged }), { hideAmounts: true });
    expect(hidden.headline).toBe("-91%");
    expect(hidden.label).toBe("RUGGY fell after you sold it on August 1");
  });
  it("a dodged token that died with no price drop says so in words", () => {
    const m = buildCardModel(withMoments(bare, { dodged: { symbol: "GONE", soldAt: "2026-08-01", died: true } }));
    expect(m.headline).toBe("Dodged");
    expect(m.label).toMatch(/stopped trading within 30 days/);
  });
  it("3. the biggest win leads at 2x or more, not below", () => {
    expect(buildCardModel(withMoments(bare, { win })).moment).toBe("win");
    expect(buildCardModel(withMoments(bare, { win: { ...win, multiple: 1.9 } })).moment).toBe("swaps");
  });
  it("4. three dead tokens lead, two do not", () => {
    expect(buildCardModel({ ...bare, graveyard: { count: 3, symbols: ["A", "B", "C"] } }).moment).toBe("graveyard");
    expect(buildCardModel({ ...bare, graveyard: { count: 2, symbols: ["A", "B"] } }).moment).toBe("swaps");
  });
  it("5. the SOL comparison: ahead shows the gap, behind and level use words, hidden amounts use words", () => {
    const ahead = buildCardModel(withMoments(bare, { sol }));
    expect(ahead.moment).toBe("sol");
    expect(ahead.headline).toBe("$303");
    expect(ahead.label).toBe("ahead of just holding SOL over the same stretch");
    expect(buildCardModel(withMoments(bare, { sol }), { hideAmounts: true }).headline).toBe("Ahead of SOL");
    expect(buildCardModel(withMoments(bare, { sol: { yourResultUsd: -238, holdSolResultUsd: -226 } })).headline).toBe("Even");
    expect(buildCardModel(withMoments(bare, { sol: { yourResultUsd: -300, holdSolResultUsd: -100 } })).headline).toBe("Behind SOL");
  });
  it("6. the percentile leads only with a real sample and a top-half rank", () => {
    const real = { ...bare, percentile: sample, percentileMethod: "pool-trades" };
    const m = buildCardModel(real);
    expect(m.moment).toBe("percentile");
    expect(m.headline).toBe("Top 20%");
    expect(m.label).toBe("of 1,000 sampled wallets, by trading volume");
    expect(buildCardModel({ ...real, percentileMethod: "placeholder" }).moment).toBe("swaps");
    expect(buildCardModel({ ...real, percentileMethod: null }).moment).toBe("swaps");
    expect(buildCardModel({ ...real, percentile: { ...sample, percentile: 20 } }).moment).toBe("swaps");
    expect(buildCardModel({ ...real, percentile: { ...sample, percentile: 50 } }).headline).toBe("Top 50%");
    expect(buildCardModel({ ...real, tradeCount: 3 }).moment).toBe("swaps");
  });
  it("the option overrides the payload's method", () => {
    const real = { ...bare, percentile: sample, percentileMethod: "placeholder" };
    expect(buildCardModel(real, { percentileMethod: "pool-trades" }).moment).toBe("percentile");
  });
  it("hideAmounts drops the realized-gain line and the punchline, which can carry a dollar figure", () => {
    const p = { ...bare, realizedPnlUsd: 900, bestMoment: "Your best moment: $313 on a single trade." };
    const shown = buildCardModel(p);
    expect(shown.lines.map((l) => l.text)).toContain("+$900 realized");
    expect(shown.bestMoment).toContain("$313");
    const hidden = buildCardModel(p, { hideAmounts: true });
    expect(hidden.lines).toEqual([]);
    expect(hidden.lines.map((l) => l.text).join("|")).not.toContain("$");
    expect(hidden.bestMoment).toBeNull();
  });
});

describe("buildSharePayload moments", () => {
  it("picks the biggest priced missed sale, a realized win and the SOL story; a dodged sale What if does not show is left out", () => {
    const report = reportSchema.parse({
      ...JSON.parse(readFileSync("fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json", "utf8")),
      extras: {
        ...JSON.parse(readFileSync("fixtures/report/28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K.json", "utf8")).extras,
        counterfactuals: [
          { kind: "missed", token: { symbol: "A" }, soldAt: "2026-03-01", multiple: 2.5, missedUsd: 10, priced: true },
          { kind: "missed", token: { symbol: "B" }, soldAt: "2026-03-02", multiple: 4.1, missedUsd: 30, priced: true },
          { kind: "missed", token: { symbol: "C" }, soldAt: "2026-03-03", multiple: 9, priced: false },
          { kind: "dodged", token: { symbol: "D" }, soldAt: "2026-04-01", dropPct: 60, savedUsd: 20, priced: true },
          { kind: "dodged", token: { symbol: "E" }, soldAt: "2026-04-02", diedAt: "2026-04-10", savedUsd: 90, priced: true },
        ],
      },
    });
    const m = buildSharePayload(report, 1).moments;
    expect(m?.missed).toEqual({ symbol: "B", multiple: 4.1, soldAt: "2026-03-02", missedUsd: 30 });
    // What if leads with the missed sales, so the dodged ones are on no screen: the card may not lead with them (R3).
    expect(m?.dodged).toBeUndefined();
    // Stored unmasked (D-061) with the mint suffix: 28K7 holds two TARD mints (R4-07).
    expect(m?.win?.symbol).toBe("TARD EB8y");
    expect(m?.sol?.holdSolResultUsd).toBeLessThan(0);
  });
  it("omits moments for a report with no extras", () => {
    expect(buildSharePayload(demo, 1).moments).toBeUndefined();
  });
});

describe("dead-token line counts the names it does not show (lane F9)", () => {
  const win = { symbol: "WIF", multiple: 3.5, profitUsd: 313 };
  const base = payload({ tradeCount: 40, graveyard: { count: 5, symbols: ["TARD", "PLAGUENUT"] } });
  it("ends with +N when fewer names than the count are shown", () => {
    const m = buildCardModel({ ...base, moments: { win } });
    expect(cardTokensText(m)).toBe("5 dead tokens: T*RD, PLAGUENUT +3");
  });
  it("adds nothing when every dead token is named", () => {
    const m = buildCardModel({ ...base, graveyard: { count: 2, symbols: ["TARD", "PLAGUENUT"] }, moments: { win } });
    expect(cardTokensText(m)).toBe("2 dead tokens: T*RD, PLAGUENUT");
  });
  it("shows fewer names rather than wrapping, and counts the rest", () => {
    const long = ["AAAAAAAAAA", "BBBBBBBBBB", "CCCCCCCCCC"];
    const m = buildCardModel({ ...base, graveyard: { count: 5, symbols: long }, moments: { win } });
    const text = cardTokensText(m) ?? "";
    expect(text.length).toBeLessThanOrEqual(36);
    expect(text).toMatch(/\+\d$/);
  });
  it("the short line (phones under 720 tall) shows fewer names and still counts the rest", () => {
    const m = buildCardModel({ ...base, moments: { win } });
    expect(cardTokensText(m, TOKENS_LINE_SHORT_MAX_CHARS)).toBe("5 dead tokens: T*RD +4");
  });
});

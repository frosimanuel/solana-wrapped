import { DUST_USD, NATIVE_SOL_MINT, YEAR_START_DAY } from "./constants";
import { createCoverageCollector, entry } from "./coverage";
import { dayOfDate, dayOfUnix } from "./dates";
import { closeUsd, openingPrice, solUsd } from "./lookup";
import { feesProvenance, realizedProvenance, unrealizedProvenance } from "./provenance";
import { isCashMint, priceSwap } from "./swap-price";
import type {
  BuyRecord,
  Ledger,
  Leg,
  Mint,
  PnlEvent,
  PricingInputs,
  Realization,
  SellRecord,
  SwapEvent,
  TokenPnl,
} from "./types";

const MAX_DECIMALS = 12;
const RESIDUE_USD = 1e-9;
const YEAR_START_UNIX = Date.parse(`${YEAR_START_DAY}T00:00:00Z`) / 1000;

interface TokenState {
  mint: Mint;
  qty: number;
  avgCost: number;
  unknownQty: number;
  realized: number;
  buys: number;
  sells: number;
  tradedUsd: number;
  realizations: Realization[];
}

function isValidLeg(leg: Leg): boolean {
  const amountOk = Number.isFinite(leg.amount) && leg.amount > 0;
  const decimalsOk = Number.isInteger(leg.decimals) && leg.decimals >= 0 && leg.decimals <= MAX_DECIMALS;
  const mintOk = typeof leg.mint === "string" && leg.mint.length > 0 && leg.mint !== NATIVE_SOL_MINT;
  return amountOk && decimalsOk && mintOk;
}

function invalidReason(event: PnlEvent, asOfUnix: number): string | null {
  const timeOk = Number.isFinite(event.blockTime) && event.blockTime >= YEAR_START_UNIX && event.blockTime <= asOfUnix;
  if (!timeOk) return "outside the 2026 window or after as-of";
  if (!Number.isFinite(event.feeLamports) || event.feeLamports < 0) return "invalid fee";
  if (event.kind === "swap") {
    if (!isValidLeg(event.legIn) || !isValidLeg(event.legOut)) return "invalid leg (mint, amount or decimals)";
    if (event.legIn.mint === event.legOut.mint) return "both legs are the same mint";
    return null;
  }
  return isValidLeg(event.leg) ? null : "invalid leg (mint, amount or decimals)";
}

function dedupeKey(event: PnlEvent): string {
  if (event.kind === "swap") return event.signature;
  return `${event.kind}:${event.signature}:${event.leg.mint}`;
}

function stateOf(states: Map<Mint, TokenState>, mint: Mint): TokenState {
  const existing = states.get(mint);
  if (existing !== undefined) return existing;
  const created: TokenState = {
    mint,
    qty: 0,
    avgCost: 0,
    unknownQty: 0,
    realized: 0,
    buys: 0,
    sells: 0,
    tradedUsd: 0,
    realizations: [],
  };
  states.set(mint, created);
  return created;
}

function applyBuy(state: TokenState, amount: number, usd: number): void {
  state.avgCost = (state.qty * state.avgCost + usd) / (state.qty + amount);
  state.qty += amount;
}

function settleResidue(state: TokenState): void {
  const isEmpty = state.qty <= 0 || state.qty * state.avgCost < RESIDUE_USD;
  if (isEmpty) {
    state.qty = 0;
    state.avgCost = 0;
  }
}

/** Spec 4: moving-average cost basis, cash legs excluded. Pure and deterministic. */
export function computeLedger(events: readonly PnlEvent[], inputs: PricingInputs, asOf: Date): Ledger {
  const coverage = createCoverageCollector();
  const asOfUnix = asOf.getTime() / 1000;
  const asOfDay = dayOfDate(asOf);
  const asOfIso = asOf.toISOString();

  const valid: PnlEvent[] = [];
  for (const event of events) {
    const reason = invalidReason(event, asOfUnix);
    if (reason !== null) {
      coverage.add(entry({ kind: "invalid-event", signature: event.signature, reason }));
      continue;
    }
    valid.push(event);
  }
  const sorted = [...valid].sort((a, b) => {
    if (a.blockTime !== b.blockTime) return a.blockTime - b.blockTime;
    if (a.signature < b.signature) return -1;
    if (a.signature > b.signature) return 1;
    return 0;
  });

  const states = new Map<Mint, TokenState>();
  const seen = new Set<string>();
  const realizations: Realization[] = [];
  const sells: SellRecord[] = [];
  const buys: BuyRecord[] = [];
  const realizedNotes = new Set<string>();
  const openingDay = inputs.openingDay ?? YEAR_START_DAY;
  const openingLabel = openingDay === YEAR_START_DAY ? "Jan 1" : openingDay;
  let feeLamportsTotal = 0;
  let feesPaidUsd = 0;
  let transfersOutUsd = 0;
  let anyFee = false;

  function sellUnits(
    state: TokenState,
    event: PnlEvent,
    amount: number,
    valueUsd: number | null,
  ): void {
    const day = dayOfUnix(event.blockTime);
    const fromKnown = Math.min(amount, state.qty);
    const unitPx = valueUsd === null ? null : valueUsd / amount;
    if (fromKnown > 0 && unitPx !== null) {
      const proceeds = fromKnown * unitPx;
      const basis = fromKnown * state.avgCost;
      const r: Realization = {
        mint: state.mint,
        signature: event.signature,
        blockTime: event.blockTime,
        qty: fromKnown,
        proceedsUsd: proceeds,
        basisUsd: basis,
        pnlUsd: proceeds - basis,
        basisKind: "average",
      };
      state.realizations.push(r);
      realizations.push(r);
      state.realized += r.pnlUsd;
    }
    if (fromKnown > 0) {
      state.qty -= fromKnown;
      settleResidue(state);
    }
    let rest = amount - fromKnown;
    if (rest <= 0) return;

    const fromUnknown = Math.min(rest, state.unknownQty);
    if (fromUnknown > 0) {
      state.unknownQty -= fromUnknown;
      rest -= fromUnknown;
      if (unitPx !== null) {
        coverage.add(
          entry({
            kind: "no-basis",
            mint: state.mint,
            signature: event.signature,
            day,
            qty: fromUnknown,
            proceedsUsd: fromUnknown * unitPx,
            reason: "units held with no known basis",
          }),
        );
      }
    }
    if (rest <= 0 || unitPx === null) return;

    const opening = openingPrice(inputs.series.get(state.mint), inputs.sol, openingDay);
    if (opening.kind === "unpriced") {
      coverage.add(
        entry({
          kind: "no-basis",
          mint: state.mint,
          signature: event.signature,
          day,
          qty: rest,
          proceedsUsd: rest * unitPx,
          reason: opening.reason,
        }),
      );
      return;
    }
    const proceeds = rest * unitPx;
    const basis = rest * opening.usd;
    const r: Realization = {
      mint: state.mint,
      signature: event.signature,
      blockTime: event.blockTime,
      qty: rest,
      proceedsUsd: proceeds,
      basisUsd: basis,
      pnlUsd: proceeds - basis,
      basisKind: "opening",
      openingPrice: opening,
    };
    state.realizations.push(r);
    realizations.push(r);
    state.realized += r.pnlUsd;
    realizedNotes.add(`opening balance valued at ${openingLabel}`);
    if (opening.kind === "substitute") {
      realizedNotes.add(`opening price taken from the first available candle (${opening.substituteDay}) where ${openingLabel} had none`);
    }
  }

  function processSwap(swap: SwapEvent): void {
    const price = priceSwap(swap, inputs);
    const out = isCashMint(swap.legOut.mint) ? null : swap.legOut;
    const incoming = isCashMint(swap.legIn.mint) ? null : swap.legIn;
    if (out === null && incoming === null) return;
    const day = dayOfUnix(swap.blockTime);
    if (price.priceDisagreement) realizedNotes.add("token-for-token swap legs disagreed by more than 25%; the sold leg set the value");

    if (price.valueUsd === null) {
      coverage.add(
        entry({
          kind: "unpriced-swap",
          mint: (out ?? incoming)?.mint ?? null,
          signature: swap.signature,
          day,
          qty: (out ?? incoming)?.amount ?? null,
          reason: price.detail,
        }),
      );
      if (out !== null) {
        const state = stateOf(states, out.mint);
        const fromKnown = Math.min(out.amount, state.qty);
        state.qty -= fromKnown;
        settleResidue(state);
        state.unknownQty -= Math.min(out.amount - fromKnown, state.unknownQty);
      }
      if (incoming !== null) stateOf(states, incoming.mint).unknownQty += incoming.amount;
      return;
    }

    const value = price.valueUsd;
    if (out !== null) {
      const state = stateOf(states, out.mint);
      sells.push({
        mint: out.mint,
        signature: swap.signature,
        blockTime: swap.blockTime,
        qty: out.amount,
        unitPriceUsd: value / out.amount,
        proceedsUsd: value,
      });
      state.sells += 1;
      state.tradedUsd += value;
      sellUnits(state, swap, out.amount, value);
    }
    if (incoming !== null) {
      const state = stateOf(states, incoming.mint);
      buys.push({
        mint: incoming.mint,
        signature: swap.signature,
        blockTime: swap.blockTime,
        qty: incoming.amount,
        unitPriceUsd: value / incoming.amount,
        costUsd: value,
        paidMint: swap.legOut.mint,
      });
      state.buys += 1;
      state.tradedUsd += value;
      applyBuy(state, incoming.amount, value);
    }
  }

  for (const event of sorted) {
    const key = dedupeKey(event);
    if (seen.has(key)) {
      coverage.add(entry({ kind: "duplicate-signature", signature: event.signature, reason: "same signature seen twice" }));
      continue;
    }
    seen.add(key);

    const day = dayOfUnix(event.blockTime);
    if (event.feeLamports > 0) anyFee = true;
    feeLamportsTotal += event.feeLamports;
    if (event.feeLamports > 0) {
      const sol = solUsd(inputs.sol, day);
      if (sol.kind === "unpriced") {
        coverage.addFeeDayUnpriced();
      } else {
        feesPaidUsd += (event.feeLamports / 1e9) * sol.usd;
      }
    }

    if (event.kind === "swap") {
      processSwap(event);
      continue;
    }
    if (isCashMint(event.leg.mint)) continue;
    const state = stateOf(states, event.leg.mint);
    const leg = event.leg;
    if (event.kind === "transfer_in") {
      const lookup = closeUsd(inputs.series.get(leg.mint), day, inputs.sol);
      if (lookup.kind === "unpriced") {
        state.unknownQty += leg.amount;
        coverage.add(
          entry({ kind: "no-basis", mint: leg.mint, signature: event.signature, day, qty: leg.amount, reason: lookup.reason }),
        );
        continue;
      }
      applyBuy(state, leg.amount, leg.amount * lookup.usd);
      if (event.isAirdrop) realizedNotes.add("airdrop valued at receipt");
      continue;
    }
    // transfer_out: the basis leaves with the units, nothing is realized.
    const fromKnown = Math.min(leg.amount, state.qty);
    state.qty -= fromKnown;
    settleResidue(state);
    state.unknownQty -= Math.min(leg.amount - fromKnown, state.unknownQty);
    const lookup = closeUsd(inputs.series.get(leg.mint), day, inputs.sol);
    if (lookup.kind !== "unpriced") transfersOutUsd += leg.amount * lookup.usd;
  }

  // Unrealized, dust, per-token output.
  const requestDay = dayOfDate(inputs.requestTime ?? asOf);
  const isAsOfCurrent = requestDay <= asOfDay;
  const perToken = new Map<Mint, TokenPnl>();
  let unrealizedTotal = 0;
  let stillHolding = 0;
  let usesCandle = false;

  for (const state of states.values()) {
    const series = inputs.series.get(state.mint);
    const hasHistory = series !== undefined && series.candles.size > 0;
    if (!hasHistory) {
      coverage.add(entry({ kind: "no-price-history", mint: state.mint, reason: "CoinGecko has no daily price history for this token" }));
    }

    let valuedAt: TokenPnl["valuedAt"] = "none";
    let price: number | null = null;
    if (state.qty > 0) {
      const current = inputs.currentPrices.get(state.mint);
      const currentOk = isAsOfCurrent && current !== undefined && current !== null && Number.isFinite(current) && current > 0;
      if (currentOk) {
        price = current;
        valuedAt = "current";
      } else {
        const candle = closeUsd(series, asOfDay, inputs.sol);
        if (candle.kind === "unpriced") {
          valuedAt = "unpriced";
        } else {
          price = candle.usd;
          valuedAt = "candle";
          usesCandle = true;
        }
      }
    }

    const holdingValue = price === null ? null : state.qty * price;
    const unrealized = price === null ? null : state.qty * (price - state.avgCost);
    const dust = holdingValue !== null && holdingValue < DUST_USD;
    if (state.qty > 0 && !dust) stillHolding += 1;
    if (unrealized !== null && !dust) unrealizedTotal += unrealized;
    if (valuedAt === "unpriced") {
      coverage.add(
        entry({
          kind: "unpriced-holding",
          mint: state.mint,
          qty: state.qty,
          reason: "no current price and no recent candle",
        }),
      );
    }

    const openingOnly = state.realizations.length > 0 && state.realizations.every((r) => r.basisKind === "opening");
    perToken.set(state.mint, {
      mint: state.mint,
      realizedUsd: state.realized,
      unrealizedUsd: unrealized,
      qty: state.qty,
      unknownQty: state.unknownQty,
      avgCostUsd: state.avgCost,
      buys: state.buys,
      sells: state.sells,
      tradedUsd: state.tradedUsd,
      realizations: state.realizations,
      openingOnly,
      dust,
      valuedAt,
      currentPriceUsd: price,
      holdingValueUsd: holdingValue,
    });
  }

  const realizedTotal = realizations.reduce((sum, r) => sum + r.pnlUsd, 0);
  const totalPnl = realizedTotal + unrealizedTotal;

  const byMagnitude = (a: Realization, b: Realization): number => Math.abs(b.pnlUsd) - Math.abs(a.pnlUsd);
  const ranked = [...perToken.values()].filter((t) => t.realizations.length > 0);
  const better = (a: TokenPnl, b: TokenPnl): number => {
    if (a.realizedUsd !== b.realizedUsd) return b.realizedUsd - a.realizedUsd;
    if (a.tradedUsd !== b.tradedUsd) return b.tradedUsd - a.tradedUsd;
    if (a.mint < b.mint) return -1;
    if (a.mint > b.mint) return 1;
    return 0;
  };
  const best = [...ranked].sort(better)[0];
  const worst = [...ranked].sort((a, b) => better(b, a))[0];
  const winToken = best !== undefined && best.realizedUsd > 0 ? best : null;
  const lossToken = worst !== undefined && worst.realizedUsd < 0 ? worst : null;
  const evidence = (token: TokenPnl | null): Realization[] =>
    token === null ? [] : [...token.realizations].sort(byMagnitude).slice(0, 3);
  const bestRealization = [...realizations].sort((a, b) => b.pnlUsd - a.pnlUsd)[0] ?? null;
  const worstRealization = [...realizations].sort((a, b) => a.pnlUsd - b.pnlUsd)[0] ?? null;

  const feeNotes = anyFee ? [] : ["no fee data came with these events"];
  return {
    perToken,
    realizations,
    sells,
    buys,
    totals: {
      realizedUsd: realizedTotal,
      unrealizedUsd: unrealizedTotal,
      totalPnlUsd: totalPnl,
      feesPaidSol: feeLamportsTotal / 1e9,
      feesPaidUsd,
      totalPnlAfterFeesUsd: totalPnl - feesPaidUsd,
      transfersOutUsd,
      stillHolding,
    },
    biggest: {
      winToken: winToken === null ? null : winToken.mint,
      lossToken: lossToken === null ? null : lossToken.mint,
      winEvidence: evidence(winToken),
      lossEvidence: evidence(lossToken),
      bestRealization: bestRealization !== null && bestRealization.pnlUsd > 0 ? bestRealization : null,
      worstRealization: worstRealization !== null && worstRealization.pnlUsd < 0 ? worstRealization : null,
    },
    coverage: coverage.build(!anyFee),
    provenance: {
      realizedPnl: realizedProvenance(asOfIso, [...realizedNotes]),
      unrealizedPnl: unrealizedProvenance(asOfIso, usesCandle, []),
      feesPaid: feesProvenance(asOfIso, feeNotes),
    },
  };
}

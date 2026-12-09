import { describe, expect, it } from "vitest";
import type { HeliusFullTransaction } from "@/lib/clients/helius";
import { slimTransaction } from "@/lib/report/stages/helius-fetch";
import { JUPITER_PERPS_PROGRAM, normalizeTransactions, type NormalizeInput } from "@/lib/report/stages/normalize";

// The deck never said a wallet traded Jupiter Perps. Normalize counts the wallet's own successful transactions that
// invoke the Perps program (transactions, not positions: an open request and a close request look alike here).
const WALLET = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";
const KEEPER = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
const PERPS = "PERPHjGBqRHArX4DySjwM6UJHiR3sWAatqfdBS2qQJu";
const SYSTEM = "11111111111111111111111111111111";
const ODD_MINT = "Ez2zVjw85tZan1ycnJ5PywNNxR6Gm4jbXQtZKyQNu3Lv";

interface TxSpec {
  readonly sig: string;
  readonly payer: string;
  readonly walletSigns: boolean;
  readonly programs: readonly string[];
  readonly innerPrograms?: readonly string[];
  readonly failed?: boolean;
  readonly walletLamports: readonly [number, number];
  readonly tokenIn?: string;
}

function tx(spec: TxSpec): NormalizeInput {
  const walletIsPayer = spec.payer === WALLET;
  const accountKeys = walletIsPayer
    ? [{ pubkey: WALLET, signer: true }]
    : [{ pubkey: spec.payer, signer: true }, { pubkey: WALLET, signer: spec.walletSigns }];
  const walletIndex = walletIsPayer ? 0 : 1;
  const pre = accountKeys.map(() => 5_000_000_000);
  const post = [...pre];
  pre[walletIndex] = spec.walletLamports[0];
  post[walletIndex] = spec.walletLamports[1];
  const tokenBalance = spec.tokenIn === undefined ? [] : [{ accountIndex: 2, mint: spec.tokenIn, owner: WALLET, uiTokenAmount: { amount: "1000000", decimals: 6 } }];
  const full: HeliusFullTransaction = {
    slot: 1,
    blockTime: 1_770_000_000,
    transaction: {
      signatures: [spec.sig],
      message: { accountKeys, instructions: spec.programs.map((programId) => ({ programId })) },
    },
    meta: {
      err: spec.failed === true ? { InstructionError: [0, "Custom"] } : null,
      fee: 5000,
      preBalances: pre,
      postBalances: post,
      preTokenBalances: [],
      postTokenBalances: tokenBalance,
      innerInstructions: spec.innerPrograms === undefined ? [] : [{ instructions: spec.innerPrograms.map((programId) => ({ programId })) }],
    },
  };
  return { tx: full, parsed: null };
}

const PERPS_OPEN = tx({ sig: "open1", payer: WALLET, walletSigns: true, programs: [PERPS], walletLamports: [5_000_000_000, 3_999_995_000] });
const PERPS_INNER = tx({ sig: "inner1", payer: WALLET, walletSigns: true, programs: [SYSTEM], innerPrograms: [PERPS], walletLamports: [5_000_000_000, 4_999_995_000] });
const PERPS_FAILED = tx({ sig: "failed1", payer: WALLET, walletSigns: true, programs: [PERPS], failed: true, walletLamports: [5_000_000_000, 4_999_995_000] });
const UNRELATED = tx({ sig: "transfer1", payer: WALLET, walletSigns: true, programs: [SYSTEM], walletLamports: [5_000_000_000, 3_999_995_000] });
// The keeper executes the wallet's request and pays out; the wallet did not sign it, so it is not counted.
const KEEPER_PAYOUT = tx({ sig: "keeper1", payer: KEEPER, walletSigns: false, programs: [PERPS], walletLamports: [5_000_000_000, 5_000_000_000], tokenIn: ODD_MINT });

describe("Jupiter Perps transaction count", () => {
  it("names the Jupiter Perpetuals program id", () => {
    expect(JUPITER_PERPS_PROGRAM).toBe(PERPS);
  });

  it("counts the wallet's successful Perps transactions, not a failed one and not an unrelated one", () => {
    const result = normalizeTransactions([PERPS_OPEN, PERPS_FAILED, UNRELATED], WALLET);
    expect(result.perpsTxCount).toBe(1);
  });

  it("counts a Perps call that appears only among inner instructions", () => {
    expect(normalizeTransactions([PERPS_INNER], WALLET).perpsTxCount).toBe(1);
  });

  it("does not count a keeper's Perps transaction the wallet did not sign", () => {
    expect(normalizeTransactions([KEEPER_PAYOUT], WALLET).perpsTxCount).toBe(0);
  });

  it("is zero for a wallet with no Perps activity", () => {
    expect(normalizeTransactions([UNRELATED], WALLET).perpsTxCount).toBe(0);
  });

  it("never calls a token paid out by the Perps program a free token", () => {
    const [event] = normalizeTransactions([KEEPER_PAYOUT], WALLET).events;
    expect(event?.kind).toBe("transfer_in");
  });

  it("counts the same from the slim projection the cache keeps", () => {
    const inputs = [PERPS_OPEN, PERPS_INNER, PERPS_FAILED, UNRELATED, KEEPER_PAYOUT];
    const slim = inputs.map((i) => ({ tx: slimTransaction(i.tx, WALLET), parsed: null }));
    expect(normalizeTransactions(slim, WALLET).perpsTxCount).toBe(2);
  });
});

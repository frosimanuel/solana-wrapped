import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fullTransactionSchema } from "@/lib/clients/helius";
import { normalizeTransactions } from "@/lib/report/stages/normalize";

// R4b: SOL to mSOL and back through Marinade (39 conversions on an LST wallet) were read as "unrecognized exchange",
// never as swaps, so the deck said the wallet made no trades. A liquid-staking conversion is a priced token exchange.
// No Marinade transaction is in the fixtures, so the test takes a real SOL-for-token swap and runs it through the
// Marinade program instead of the pump.fun AMM, with no Parsed Events label.
const HQ48 = "Hq48KhQV8qCL8YFHBL2eqgKTH1WvLXJCMpDJaTtfcR3e";
const PUMP_AMM = "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA";
const MARINADE = "MarBmsSgKXdrN1egZf5sqe1TMai9K1rChYNDJgjq7aD";
const SPL_STAKE_POOL = "SPoo1Ku8WFXoNDMHPsrGSTSG1Y47rzgn41SLUNakuHy";

function viaProgram(programId: string): ReturnType<typeof fullTransactionSchema.parse> {
  const envelope = JSON.parse(readFileSync("fixtures/helius/hq48-pumpswap-full.json", "utf8")) as { result: { data: unknown[] } };
  const raw = envelope.result.data.find((t) => JSON.stringify(t).includes("4zq78ukh"));
  if (raw === undefined) throw new Error("fixture swap missing");
  return fullTransactionSchema.parse(JSON.parse(JSON.stringify(raw).replaceAll(PUMP_AMM, programId)));
}

describe("liquid-staking conversions are swaps", () => {
  it("the fixture swap no longer names the pump.fun AMM once re-labelled", () => {
    expect(JSON.stringify(viaProgram(MARINADE))).not.toContain(PUMP_AMM);
  });
  it("SOL out, token in through Marinade is a swap labelled marinade", () => {
    const [event] = normalizeTransactions([{ tx: viaProgram(MARINADE), parsed: null }], HQ48).events;
    expect(event?.kind).toBe("swap");
    if (event?.kind === "swap") {
      expect(event.protocol).toBe("marinade");
      expect(event.tokenIn?.mint).toBe("So11111111111111111111111111111111111111112");
    }
  });
  it("the same through the SPL stake pool program (Jito, Blaze and other LSTs) is a swap", () => {
    const [event] = normalizeTransactions([{ tx: viaProgram(SPL_STAKE_POOL), parsed: null }], HQ48).events;
    expect(event?.kind).toBe("swap");
    if (event?.kind === "swap") expect(event.protocol).toBe("spl_stake_pool");
  });
});

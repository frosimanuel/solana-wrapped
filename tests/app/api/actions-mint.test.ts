import {
  generateKeyPairSigner,
  getCompiledTransactionMessageDecoder,
  getTransactionDecoder,
  type Blockhash,
} from "@solana/kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SharePayload } from "@/lib/api/share-card";
import { ACTION_CORS_HEADERS } from "@/lib/solana/actions/headers";
import { MPL_CORE_PROGRAM_ADDRESS } from "@/lib/solana/mint/core";

const loadSharePayload = vi.fn();
vi.mock("@/lib/card/load", () => ({ loadSharePayload: (id: string) => loadSharePayload(id) }));
vi.mock("@solana/kit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@solana/kit")>();
  return {
    ...actual,
    createSolanaRpc: () => ({
      getLatestBlockhash: () => ({
        send: async () => ({
          value: { blockhash: "4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi", lastValidBlockHeight: BigInt(10) },
        }),
      }),
    }),
  };
});

import { GET as getActionsJson, OPTIONS as optionsActionsJson } from "@/app/actions.json/route";
import { GET, OPTIONS, POST } from "@/app/api/actions/mint/[shareId]/route";

const SHARE_ID = "abcdefgh12";
const PAYLOAD = {
  address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
  year: 2026,
  generatedAt: "2026-12-01T00:00:00Z",
  tradeCount: 37,
  graveyard: { count: 6, symbols: ["WIF", "BONK"] },
  bestMoment: null,
  percentileMethod: null,
  topToken: null,
  createdAt: 1,
  archetype: { id: "quiet-one", title: "The Quiet One" },
} as SharePayload;

const ctx = (id: string = SHARE_ID): { params: Promise<{ shareId: string }> } => ({ params: Promise.resolve({ shareId: id }) });
const post = (body: unknown): Request =>
  new Request("http://localhost/api/actions/mint/x", { method: "POST", body: JSON.stringify(body) });

function expectCors(res: Response): void {
  for (const [name, value] of Object.entries(ACTION_CORS_HEADERS)) expect(res.headers.get(name)).toBe(value);
}

beforeEach(() => {
  loadSharePayload.mockReset();
  loadSharePayload.mockResolvedValue(PAYLOAD);
});

describe("/actions.json", () => {
  it("maps share pages to the mint action, with CORS", async () => {
    const res = getActionsJson();
    expectCors(res);
    expect(await res.json()).toEqual({ rules: [{ pathPattern: "/s/*", apiPath: "/api/actions/mint/*" }] });
    expectCors(optionsActionsJson());
  });
});

describe("mint action route", () => {
  it("OPTIONS answers the preflight with CORS", () => {
    const res = OPTIONS();
    expect(res.status).toBe(204);
    expectCors(res);
  });

  it("GET returns the action description with CORS", async () => {
    const res = await GET(new Request("http://localhost/x"), ctx());
    expect(res.status).toBe(200);
    expectCors(res);
    const body = await res.json();
    expect(body.type).toBe("action");
    expect(body.icon).toMatch(new RegExp(`/s/${SHARE_ID}/opengraph-image$`));
    expect(body.links.actions[0].href).toMatch(new RegExp(`/api/actions/mint/${SHARE_ID}$`));
  });

  it("GET for an unknown share is a 404 { message } with CORS", async () => {
    loadSharePayload.mockResolvedValue(null);
    const res = await GET(new Request("http://localhost/x"), ctx());
    expect(res.status).toBe(404);
    expectCors(res);
    expect(typeof (await res.json()).message).toBe("string");
  });

  it("POST returns a transaction whose fee payer is the account and which calls the Core program", async () => {
    const account = await generateKeyPairSigner();
    const res = await POST(post({ account: account.address }), ctx());
    expect(res.status).toBe(200);
    expectCors(res);
    const body = await res.json();
    expect(body.type).toBe("transaction");
    const bytes = Uint8Array.from(Buffer.from(body.transaction, "base64"));
    const tx = getTransactionDecoder().decode(bytes);
    const message = getCompiledTransactionMessageDecoder().decode(tx.messageBytes);
    expect(message.staticAccounts[0]).toBe(account.address);
    expect(message.staticAccounts).toContain(MPL_CORE_PROGRAM_ADDRESS);
    expect(tx.signatures[account.address]).toBeNull();
    expect(message.lifetimeToken).toBe("4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi" as Blockhash);
  });

  it("POST with a bad account is a 400 with CORS and loads nothing", async () => {
    for (const body of [{ account: "not-an-address" }, {}, null]) {
      const res = await POST(post(body), ctx());
      expect(res.status).toBe(400);
      expectCors(res);
    }
    expect(loadSharePayload).not.toHaveBeenCalled();
  });

  it("POST for an unknown share is a 404", async () => {
    loadSharePayload.mockResolvedValue(null);
    const account = await generateKeyPairSigner();
    const res = await POST(post({ account: account.address }), ctx());
    expect(res.status).toBe(404);
    expectCors(res);
  });

  it("POST with a malformed share id is a 404", async () => {
    const account = await generateKeyPairSigner();
    const res = await POST(post({ account: account.address }), ctx("../x"));
    expect(res.status).toBe(404);
  });
});

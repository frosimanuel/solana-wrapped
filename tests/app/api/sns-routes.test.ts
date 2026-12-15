import type { Address } from "@solana/kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryCache } from "@/lib/cache/memory";
import type { Cache } from "@/lib/cache/types";
import { SNS_ROOT_DOMAIN_ACCOUNT, type SnsRpc } from "@/lib/solana/sns";
import { addressBytes, fakeRpc, registryBytes, reverseData } from "../../lib/solana/sns-fixtures";

let cache: Cache;
let rpc: SnsRpc;
vi.mock("@/lib/cache", () => ({ getCache: () => cache }));
vi.mock("@/lib/solana/sns-rpc", () => ({ createSnsRpc: () => rpc, snsRpcUrl: () => "http://rpc.test" }));

import { GET as resolveGet } from "@/app/api/sns/resolve/route";
import { GET as primaryGet } from "@/app/api/sns/primary/[address]/route";

const BONFIDA_DOMAIN = "Crf8hzfthWGbGbLTVCiqRqV5MVnbpHB1L9KQMd6gsinb" as Address;
const BONFIDA_REVERSE = "DqgmWxe2PPrfy45Ja3UPyFGwcbRzkRuwXt3NyxjX8krg" as Address;
const BONFIDA_PRIMARY_PDA = "Fr1TcmHD8FWssXcJwvSH2pzT14xn21KSQqTytmtXzws8" as Address;
const WALLET = "Fw1ETanDZafof7xEULsnq9UY6o71Tpds89tNwPkWLb1v" as Address;
const TOLY_DOMAIN = "FX1APjKbFu6M8GKb3dGXcZLXjxX4fGaYwvHqb5Vaee8q" as Address;

const failingRpc: SnsRpc = {
  getAccounts: async () => {
    throw new Error("rpc down");
  },
  getLargestTokenAccount: async () => null,
};

const resolveReq = (name: string): Request => new Request(`http://localhost/api/sns/resolve?name=${encodeURIComponent(name)}`);
const primaryCtx = (address: string): { params: Promise<{ address: string }> } => ({ params: Promise.resolve({ address }) });
const primaryReq = (address: string): Request => new Request(`http://localhost/api/sns/primary/${address}`);

beforeEach(() => {
  cache = createMemoryCache();
  rpc = fakeRpc(new Map());
});

describe("GET /api/sns/resolve", () => {
  it("answers 400 for something that is not a name", async () => {
    const res = await resolveGet(resolveReq("hello"));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ kind: "invalid" });
  });

  it("answers 200 found with moved:false for a .sns name", async () => {
    rpc = fakeRpc(new Map([[BONFIDA_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, WALLET)]]));
    const res = await resolveGet(resolveReq("Bonfida.sns"));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ kind: "found", address: WALLET, name: "bonfida.sns", typed: "bonfida.sns", moved: false });
  });

  it("flags moved:true and answers with the .sns name for a typed .sol", async () => {
    rpc = fakeRpc(new Map([[BONFIDA_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, WALLET)]]));
    const res = await resolveGet(resolveReq("bonfida.sol"));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ kind: "found", name: "bonfida.sns", typed: "bonfida.sol", moved: true });
  });

  it("answers 404 when the name does not exist", async () => {
    const res = await resolveGet(resolveReq("nobody-here.sns"));
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ kind: "not-found", name: "nobody-here.sns" });
  });

  it("answers 422 when the name is owned by a program account", async () => {
    rpc = fakeRpc(new Map([[TOLY_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, BONFIDA_DOMAIN)]]));
    const res = await resolveGet(resolveReq("toly.sns"));
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ kind: "not-a-wallet" });
  });

  it("answers 502 when the rpc throws", async () => {
    rpc = failingRpc;
    const res = await resolveGet(resolveReq("bonfida.sol"));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ kind: "error", typed: "bonfida.sol", moved: true });
  });
});

describe("GET /api/sns/primary/[address]", () => {
  it("answers name:null for an invalid address without calling the rpc", async () => {
    const fake = fakeRpc(new Map());
    rpc = fake;
    const res = await primaryGet(primaryReq("nope"), primaryCtx("nope"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ name: null });
    expect(fake.calls).toHaveLength(0);
  });

  it("answers the primary name when found", async () => {
    const primary = new Uint8Array(33);
    primary.set(addressBytes(BONFIDA_DOMAIN), 1);
    rpc = fakeRpc(
      new Map([
        [BONFIDA_PRIMARY_PDA, primary],
        [BONFIDA_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, WALLET)],
        [BONFIDA_REVERSE, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, WALLET, reverseData("bonfida"))],
      ]),
    );
    const res = await primaryGet(primaryReq(WALLET), primaryCtx(WALLET));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ name: "bonfida.sns" });
  });

  it("answers 200 with name:null when the rpc throws", async () => {
    rpc = failingRpc;
    const res = await primaryGet(primaryReq(WALLET), primaryCtx(WALLET));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ name: null });
  });
});

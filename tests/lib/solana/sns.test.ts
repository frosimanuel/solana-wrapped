import { getProgramDerivedAddress, getUtf8Encoder, type Address } from "@solana/kit";
import { describe, expect, it } from "vitest";
import {
  CENTRAL_STATE_DOMAIN_RECORDS,
  NAME_TOKENIZER_ADDRESS,
  REVERSE_LOOKUP_CLASS,
  SNS_ROOT_DOMAIN_ACCOUNT,
  SnsDataError,
  deriveDomainAddress,
  deriveNameAddress,
  derivePrimaryAddress,
  isWalletAddress,
  lookupPrimaryName,
  resolveSnsLabel,
} from "@/lib/solana/sns";
import { addressBytes, fakeRpc, registryBytes, reverseData, tokenAccountBytes } from "./sns-fixtures";

// Values below were returned by the official @solana-name-service/sns-sdk-kit 1.0.1 (run outside the repo):
// getSnsDomainAddress({domain}), getReverseAddressFromDomainAddress, getRecordV2Address and
// PrimaryDomainState.getAddress(NAME_OFFERS_ADDRESS, wallet). The two owners come from the SDK's mainnet resolve().
const BONFIDA_DOMAIN = "Crf8hzfthWGbGbLTVCiqRqV5MVnbpHB1L9KQMd6gsinb" as Address;
const TOLY_DOMAIN = "FX1APjKbFu6M8GKb3dGXcZLXjxX4fGaYwvHqb5Vaee8q" as Address;
const BONFIDA_REVERSE = "DqgmWxe2PPrfy45Ja3UPyFGwcbRzkRuwXt3NyxjX8krg" as Address;
const BONFIDA_SOL_RECORD_V2 = "ETARvCjLwjyM6Jux1ndxuXuYEYy56Nf5uvU3abL1WyW6" as Address;
const BONFIDA_OWNER = "Fw1ETanDZafof7xEULsnq9UY6o71Tpds89tNwPkWLb1v" as Address;
const BONFIDA_PRIMARY_PDA = "Fr1TcmHD8FWssXcJwvSH2pzT14xn21KSQqTytmtXzws8" as Address;
const TOLY_OWNER = "86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY" as Address;

const utf8 = getUtf8Encoder();

type Seed = NonNullable<Parameters<typeof getProgramDerivedAddress>[0]>["seeds"][number];

async function pda(program: Address, seeds: Seed[]): Promise<Address> {
  const [address] = await getProgramDerivedAddress({ programAddress: program, seeds });
  return address;
}

const nftRecordOf = (domain: Address): Promise<Address> => pda(NAME_TOKENIZER_ADDRESS, [utf8.encode("nft_record"), addressBytes(domain)]);
const mintOf = (domain: Address): Promise<Address> => pda(NAME_TOKENIZER_ADDRESS, [utf8.encode("tokenized_name"), addressBytes(domain)]);

describe("derivations (pinned to the official SDK)", () => {
  it("derives the domain accounts", async () => {
    expect(await deriveDomainAddress("bonfida")).toBe(BONFIDA_DOMAIN);
    expect(await deriveDomainAddress("toly")).toBe(TOLY_DOMAIN);
  });

  it("derives the reverse-lookup account of a domain", async () => {
    expect(await deriveNameAddress(BONFIDA_DOMAIN, undefined, REVERSE_LOOKUP_CLASS)).toBe(BONFIDA_REVERSE);
  });

  it("derives the SOL record v2 account", async () => {
    expect(await deriveNameAddress("\x02SOL", BONFIDA_DOMAIN, CENTRAL_STATE_DOMAIN_RECORDS)).toBe(BONFIDA_SOL_RECORD_V2);
  });

  it("derives the primary-name account of a wallet", async () => {
    expect(await derivePrimaryAddress(BONFIDA_OWNER)).toBe(BONFIDA_PRIMARY_PDA);
  });
});

describe("isWalletAddress", () => {
  it("accepts a base58 address and rejects other input", () => {
    expect(isWalletAddress(BONFIDA_OWNER)).toBe(true);
    expect(isWalletAddress("toly.sns")).toBe(false);
    expect(isWalletAddress("")).toBe(false);
  });
});

describe("resolveSnsLabel", () => {
  it("is not-found when the domain account does not exist", async () => {
    const rpc = fakeRpc(new Map());
    expect(await resolveSnsLabel(rpc, "bonfida")).toEqual({ kind: "not-found", name: "bonfida.sns" });
  });

  it("returns the registry owner of a plain name", async () => {
    const rpc = fakeRpc(new Map([[BONFIDA_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, BONFIDA_OWNER)]]));
    expect(await resolveSnsLabel(rpc, "bonfida")).toEqual({ kind: "found", address: BONFIDA_OWNER, name: "bonfida.sns" });
    expect(rpc.calls[0]?.[0]).toBe(BONFIDA_DOMAIN);
    expect(rpc.calls[0]).toHaveLength(4);
  });

  it("is not-a-wallet when the owner is an off-curve program account", async () => {
    const rpc = fakeRpc(new Map([[TOLY_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, BONFIDA_DOMAIN)]]));
    expect(await resolveSnsLabel(rpc, "toly")).toEqual({ kind: "not-a-wallet", name: "toly.sns" });
  });

  it("returns the NFT holder of a tokenized name", async () => {
    const nftRecord = await nftRecordOf(TOLY_DOMAIN);
    const mint = await mintOf(TOLY_DOMAIN);
    const tokenAccount = BONFIDA_REVERSE;
    const rpc = fakeRpc(
      new Map([
        [TOLY_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, BONFIDA_OWNER)],
        [nftRecord, new Uint8Array([2])],
        [tokenAccount, tokenAccountBytes(TOLY_OWNER, BigInt(1))],
      ]),
      new Map([[mint, tokenAccount]]),
    );
    expect(await resolveSnsLabel(rpc, "toly")).toEqual({ kind: "found", address: TOLY_OWNER, name: "toly.sns" });
  });

  it("throws when a tokenized name has no holder", async () => {
    const nftRecord = await nftRecordOf(TOLY_DOMAIN);
    const rpc = fakeRpc(
      new Map([
        [TOLY_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, BONFIDA_OWNER)],
        [nftRecord, new Uint8Array([2])],
      ]),
    );
    await expect(resolveSnsLabel(rpc, "toly")).rejects.toBeInstanceOf(SnsDataError);
  });

  describe("SOL record v2", () => {
    function recordV2(stalenessId: Address, roaId: Address, content: Address): Uint8Array {
      const header = new Uint8Array(8);
      const view = new DataView(header.buffer);
      view.setUint16(0, 1, true);
      view.setUint16(2, 1, true);
      view.setUint32(4, 32, true);
      const data = new Uint8Array(8 + 96);
      data.set(header, 0);
      data.set(addressBytes(stalenessId), 8);
      data.set(addressBytes(roaId), 40);
      data.set(addressBytes(content), 72);
      return registryBytes(CENTRAL_STATE_DOMAIN_RECORDS, BONFIDA_OWNER, data);
    }

    it("uses the record target when staleness id is the owner and the RoA matches", async () => {
      const rpc = fakeRpc(
        new Map([
          [BONFIDA_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, BONFIDA_OWNER)],
          [BONFIDA_SOL_RECORD_V2, recordV2(BONFIDA_OWNER, TOLY_OWNER, TOLY_OWNER)],
        ]),
      );
      expect(await resolveSnsLabel(rpc, "bonfida")).toEqual({ kind: "found", address: TOLY_OWNER, name: "bonfida.sns" });
    });

    it("ignores a stale record (staleness id is not the current owner)", async () => {
      const rpc = fakeRpc(
        new Map([
          [BONFIDA_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, BONFIDA_OWNER)],
          [BONFIDA_SOL_RECORD_V2, recordV2(TOLY_OWNER, TOLY_OWNER, TOLY_OWNER)],
        ]),
      );
      expect(await resolveSnsLabel(rpc, "bonfida")).toEqual({ kind: "found", address: BONFIDA_OWNER, name: "bonfida.sns" });
    });

    it("throws when the right of association does not match the content", async () => {
      const rpc = fakeRpc(
        new Map([
          [BONFIDA_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, BONFIDA_OWNER)],
          [BONFIDA_SOL_RECORD_V2, recordV2(BONFIDA_OWNER, BONFIDA_OWNER, TOLY_OWNER)],
        ]),
      );
      await expect(resolveSnsLabel(rpc, "bonfida")).rejects.toBeInstanceOf(SnsDataError);
    });
  });

  // SOL record v1 needs an Ed25519 signature by the owner over hex(target || record address). Not built here: it would
  // need a signing key and a faked payload, so that path is left uncovered rather than faked.
});

describe("lookupPrimaryName", () => {
  const wallet = BONFIDA_OWNER;
  const primaryData = (nameAccount: Address): Uint8Array => {
    const out = new Uint8Array(33);
    out.set(addressBytes(nameAccount), 1);
    return out;
  };

  it("is null when the wallet has no primary account", async () => {
    expect(await lookupPrimaryName(fakeRpc(new Map()), wallet)).toBeNull();
  });

  it("is null when the chosen name's registry account is gone", async () => {
    const rpc = fakeRpc(new Map([[BONFIDA_PRIMARY_PDA, primaryData(BONFIDA_DOMAIN)]]));
    expect(await lookupPrimaryName(rpc, wallet)).toBeNull();
  });

  it("is null when the name now belongs to another wallet (stale)", async () => {
    const rpc = fakeRpc(
      new Map([
        [BONFIDA_PRIMARY_PDA, primaryData(BONFIDA_DOMAIN)],
        [BONFIDA_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, TOLY_OWNER)],
        [BONFIDA_REVERSE, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, TOLY_OWNER, reverseData("bonfida"))],
      ]),
    );
    expect(await lookupPrimaryName(rpc, wallet)).toBeNull();
  });

  it("returns <label>.sns for a top-level name", async () => {
    const rpc = fakeRpc(
      new Map([
        [BONFIDA_PRIMARY_PDA, primaryData(BONFIDA_DOMAIN)],
        [BONFIDA_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, wallet)],
        [BONFIDA_REVERSE, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, wallet, reverseData("bonfida"))],
      ]),
    );
    expect(await lookupPrimaryName(rpc, wallet)).toBe("bonfida.sns");
  });

  it("is null when the reverse record is missing", async () => {
    const rpc = fakeRpc(
      new Map([
        [BONFIDA_PRIMARY_PDA, primaryData(BONFIDA_DOMAIN)],
        [BONFIDA_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, wallet)],
      ]),
    );
    expect(await lookupPrimaryName(rpc, wallet)).toBeNull();
  });

  it("joins a subdomain with its parent, dropping the subdomain's leading NUL", async () => {
    const sub = TOLY_DOMAIN;
    const parent = BONFIDA_DOMAIN;
    const subReverse = await deriveNameAddress(sub, parent, REVERSE_LOOKUP_CLASS);
    const parentReverse = await deriveNameAddress(parent, undefined, REVERSE_LOOKUP_CLASS);
    const rpc = fakeRpc(
      new Map([
        [BONFIDA_PRIMARY_PDA, primaryData(sub)],
        [sub, registryBytes(parent, wallet)],
        [subReverse, registryBytes(parent, wallet, reverseData("\0sub"))],
        [parentReverse, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, wallet, reverseData("bonfida"))],
      ]),
    );
    expect(await lookupPrimaryName(rpc, wallet)).toBe("sub.bonfida.sns");
  });

  it("uses the NFT holder instead of the registry owner for a tokenized name", async () => {
    const nftRecord = await nftRecordOf(BONFIDA_DOMAIN);
    const mint = await mintOf(BONFIDA_DOMAIN);
    const tokenAccount = TOLY_DOMAIN;
    const rpc = fakeRpc(
      new Map([
        [BONFIDA_PRIMARY_PDA, primaryData(BONFIDA_DOMAIN)],
        [BONFIDA_DOMAIN, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, TOLY_OWNER)],
        [nftRecord, new Uint8Array([2])],
        [tokenAccount, tokenAccountBytes(wallet, BigInt(1))],
        [BONFIDA_REVERSE, registryBytes(SNS_ROOT_DOMAIN_ACCOUNT, TOLY_OWNER, reverseData("bonfida"))],
      ]),
      new Map([[mint, tokenAccount]]),
    );
    expect(await lookupPrimaryName(rpc, wallet)).toBe("bonfida.sns");
  });
});

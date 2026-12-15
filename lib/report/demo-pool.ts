import type { ArchetypeId } from "@/lib/slides/archetype";

/**
 * One wallet in the landing's demo pool (D-085). Every entry has a committed report at fixtures/report/<address>.json,
 * baked through `pnpm demo:bake`, so a pick paints from the file and spends no provider call (D-014).
 */
export interface DemoPoolEntry {
  readonly address: string;
  /**
   * The persona the baked deck picks for this wallet (lib/slides/archetype.ts). The landing shows its title; a test
   * holds it equal to the deck's own pick, so a re-bake that changes the persona fails instead of mislabelling.
   */
  readonly persona: ArchetypeId;
  /**
   * One line, in the third person, saying what the deck's persona screen says about this wallet. It restates no number
   * the deck does not show and adds no fact the deck lacks (tests/lib/report/demo-pool.test.ts).
   */
  readonly line: string;
  /** Shown as its own chip on the landing. The rest are reachable through "Surprise me". */
  readonly featured: boolean;
}

/**
 * The demo pool lives in code, not in an env var, so the landing and the report route always serve the same list
 * (D-085, superseding the override half of D-035). `DEMO_WALLETS` can only add wallets to it.
 *
 * No entry carries a `.sol` name: on 2026-12-14 none of the first four addresses owned an SNS domain
 * (sdk-proxy.sns.id `/domains/<address>` returned an empty list for each). The four heavy wallets added on 2026-12-15
 * were NOT SNS-checked. A name is a claim, so a name goes here only once it is checked to resolve to the address.
 *
 * The first entry is the landing's lead example (lib/slides/demo.ts EXAMPLE_WALLET_ADDRESS, the sample line).
 */
export const DEMO_POOL: readonly DemoPoolEntry[] = [
  {
    address: "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ",
    persona: "got-away",
    line: "Let go of MIHAO too early.",
    featured: true,
  },
  {
    address: "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
    persona: "token-tourist",
    line: "A new token every few trades.",
    featured: false,
  },
  {
    address: "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
    persona: "sniper",
    line: "Bought and sold the same day.",
    featured: true,
  },
  {
    address: "HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS",
    persona: "quiet-one",
    line: "Every trade was one token.",
    featured: false,
  },
  {
    address: "6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe",
    persona: "got-away",
    line: "Let go of ZCAT too early.",
    featured: false,
  },
  {
    address: "3YNcxtK6X1yfRRtrvXNeUgit2dNLg3qziWn6ikSrBB3N",
    persona: "got-away",
    line: "Let go of TESTICLE too early.",
    featured: false,
  },
  {
    address: "HEHuAEtncBvNrojE3UBUpnWN8R6UWfqBTbra8vjXpmpb",
    persona: "quiet-one",
    line: "Busy, but none of the louder patterns fit.",
    featured: false,
  },
  {
    address: "5anmkDHciDB9uVfMVNy1pckYyow3pe7wyhV5bWzwCG6J",
    persona: "escape-artist",
    line: "Sold MOGZ just in time.",
    featured: false,
  },
];

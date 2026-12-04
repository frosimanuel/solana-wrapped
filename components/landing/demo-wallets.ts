import { EXAMPLE_WALLET_ADDRESS } from "@/lib/slides/demo";

/**
 * The three wallets baked into fixtures/report/ (docs/plans/wave-b.md). Only these may be linked as chips: any other
 * address starts a paid live job. The first is the example wallet the error screens already use.
 */
export const DEMO_WALLET_ADDRESSES: readonly string[] = [
  EXAMPLE_WALLET_ADDRESS,
  "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND",
  "28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K",
];

import demoReport from "@/fixtures/report/demo-report.json";

/**
 * The synthetic dev fixture's address. `?demo=1` renders it with no network call, and only outside production
 * (see app/w/[address]/page.tsx). Nothing user-facing links to it: fabricated results are not shown to judges.
 */
export const DEMO_ADDRESS: string = demoReport.address;
export const DEMO_HREF = `/w/${DEMO_ADDRESS}?demo=1`;

/**
 * The example wallet the landing and the error screens link to: the first address in `DEMO_WALLETS` (.env.example),
 * mihao (5FZf...ftiJ, D-033): a real wallet with a 12.2x missed sell, baked in fixtures/report/ and served in every cache mode (D-014).
 * Hardcoded because `DEMO_WALLETS` is a server-only variable. To switch examples, change this one constant.
 */
export const EXAMPLE_WALLET_ADDRESS = "5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ";
export const EXAMPLE_WALLET_HREF = `/w/${EXAMPLE_WALLET_ADDRESS}`;

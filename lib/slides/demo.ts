import demoReport from "@/fixtures/report/demo-report.json";

/**
 * The synthetic dev fixture's address. `?demo=1` renders it with no network call, and only outside production
 * (see app/w/[address]/page.tsx). Nothing user-facing links to it: fabricated results are not shown to judges.
 */
export const DEMO_ADDRESS: string = demoReport.address;
export const DEMO_HREF = `/w/${DEMO_ADDRESS}?demo=1`;

/**
 * The example wallet the landing and the error screens link to: the first address in `DEMO_WALLETS` (.env.example),
 * a real wallet whose report is baked in fixtures/report/ and served in every cache mode (D-014).
 * Hardcoded because `DEMO_WALLETS` is a server-only variable. To switch examples, change this one constant.
 */
export const EXAMPLE_WALLET_ADDRESS = "FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND";
export const EXAMPLE_WALLET_HREF = `/w/${EXAMPLE_WALLET_ADDRESS}`;

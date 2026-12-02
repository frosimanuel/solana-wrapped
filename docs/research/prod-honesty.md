# Production honesty check

Run 2026-12-02 against https://solana-wrapped-rosy.vercel.app (serving d66b5c9). Script: `scripts/check-prod-honesty.sh`
(`pnpm check:prod-honesty`). Anonymous HTTP only. It touches baked wallets and static pages, so it spends no provider
calls. Rerun on Dec 11 and Dec 14.

| Check | Result | Evidence |
|---|---|---|
| 1 No visible placeholder percentile (FKey, 28K) | PASS | `jq -e` true for both; each has 1 percentile section, hidden |
| 2 Landing has no `DemoWaLLet`; example link is a DEMO_WALLETS wallet; baked path | PASS | link `/w/FKeyMdbp...`; `POST /api/report/start` returns the deterministic demo jobId, so no job started |
| 3 No "nothing is stored"; retention matches D-014 | PASS | report page requires "7 days" and "90 days" ("Your report is kept 7 days, a share link 90 days"); share gone page requires "90 days" only ("This link works for 90 days"), since f2e74fe drops the report sentence there |
| 4 `?demo=1` never shows `DemoMint` | PASS | the route ignores `demo=1` in production (`app/w/[address]/page.tsx:22`); HTML has no fixture marker |

`pnpm smoke:prod`: 10/10 passed.

Notes
- The landing page carries no retention copy; check 3 asserts retention on the report page and the share 404 page.
- The unknown share page `/s/smoke-unknown-0000` returns HTTP 200, not 404 (the script prints a NOTE).
- Check 4 passes trivially in production because `?demo=1` is disabled there; it would catch a regression of that guard.
- `smoke:prod` POSTs `/api/share` once per run, which writes one share row (no provider cost).
- shellcheck is not installed on this machine; `bash -n` passes.

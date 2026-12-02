# Production honesty check

First run 2026-12-02 against https://solana-wrapped-rosy.vercel.app (serving d66b5c9). Script: `scripts/check-prod-honesty.sh`
(`pnpm check:prod-honesty`). Anonymous HTTP only. It touches baked wallets and static pages, so it spends no provider
calls. Rerun on Dec 11 and Dec 14.

**Status re-check, 2026-12-02 (lane 25, GET requests only, the script itself was not run because it POSTs
`/api/report/start`):** the script now covers three wallets (FKey, 28K, mihao; `2a7533b`). Re-doing its checks 1, 3 and 4 and the
landing half of check 2 with GET gave the same results as the table below: no `DemoWaLLet` on landing, the example link is
`/w/5FZf...ftiJ` (mihao, D-033, not FKey), all three reports return no placeholder percentile, retention copy "7 days" and
"90 days" on the report page, share 404 for an unknown id with "90 days", `?demo=1` shows no `DemoMint`. One row changed in
meaning: check 1 passes because the percentile is now real (`placeholder: false`, `hidden: false` on all three, a 300-wallet
sample), not because it is hidden. D-036 will hide it again once its rebuild is live; production still showed it on this date.
Not re-checked: the POST half of check 2 (deterministic demo jobId); `smoke:prod` was not run.

| Check | Result | Evidence |
|---|---|---|
| 1 No visible placeholder percentile (FKey, 28K) | PASS (first run) | `jq -e` true for both; each had 1 percentile section, hidden. Superseded: on 2026-12-02 re-check all three wallets show `placeholder: false, hidden: false` (real sample), see the status block |
| 2 Landing has no `DemoWaLLet`; example link is a DEMO_WALLETS wallet; baked path | PASS | link `/w/FKeyMdbp...` on the first run, `/w/5FZf...ftiJ` on the re-check; `POST /api/report/start` returns the deterministic demo jobId, so no job started |
| 3 No "nothing is stored"; retention matches D-014 | PASS | report page requires "7 days" and "90 days" ("Your report is kept 7 days, a share link 90 days"); share gone page requires "90 days" only ("This link works for 90 days"), since f2e74fe drops the report sentence there |
| 4 `?demo=1` never shows `DemoMint` | PASS | the route ignores `demo=1` in production (`app/w/[address]/page.tsx:22`); HTML has no fixture marker |

`pnpm smoke:prod`: 10/10 passed.

Notes
- The landing page carries no retention copy; check 3 asserts retention on the report page and the share 404 page.
- The unknown share page `/s/smoke-unknown-0000` returns HTTP 200, not 404 (the script prints a NOTE).
- Check 4 passes trivially in production because `?demo=1` is disabled there; it would catch a regression of that guard.
- `smoke:prod` POSTs `/api/share` once per run, which writes one share row (no provider cost).
- shellcheck is not installed on this machine; `bash -n` passes.

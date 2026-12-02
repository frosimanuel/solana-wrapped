# Secret scan (pre-scan on 5a28c8d)

Date: 2026-12-02. This is a pre-scan (D-034): problems surface while they are cheap. The submitted commit gets the same one-command rerun.

## Rerun

```
lockf -k /tmp/orca-heavy.lock bash scripts/secret-scan.sh     # full scan, about 30 s
bash scripts/secret-scan.sh --self-test                        # only the planted-key proof
bash scripts/secret-scan.sh --no-prod                          # offline
```

Exit 0 = complete and clean. Exit 1 = at least one hit. Exit 2 = scan incomplete (missing `.env`, production unreachable, self-test failed); never a pass. Output carries scope, pattern name, file, short commit hashes and counts. Matched text is never printed or written, and no URL from `.env` is echoed.

## Scope

- Tracked files, as they are on disk (487 files, including `docs/research/evidence/`, `fixtures/**/*.meta.json`, `data/**`).
- Full history: `git log --all -p`, every added and removed line (157 commits, all refs).
- Built output if it already exists (`.next`, `out`, `dist`, never built by the script). Present here: `.next` dev output, 513 files. A production client build was not present, so rerun after `pnpm build` on the submitted commit.
- Production: the landing page, report page links, robots, and every JS, CSS and source map chunk reachable from them on https://solana-wrapped-rosy.vercel.app (19 resources).
- Real values: `.env` is loaded with `set -a; source .env; set +a`; every value of a name matching KEY, TOKEN, SECRET, PASSWORD, URL or DSN (except `NEXT_PUBLIC_*`, length 12 or more) is compared in memory, plus its percent-encoded form and any query-string or password component of a URL value. Two values were compared (CoinGecko and Helius).
- Patterns: CoinGecko `CG-` keys, Helius `api-key=` and `api_key=` query strings and RPC URLs with a key, UUIDs assigned to a key name, Upstash and `KV_REST_API_TOKEN` assignments, Redis URLs with passwords, Vercel tokens (`vercel_blob_rw_`, `vcp_`, `VERCEL_TOKEN`), JWTs, private key blocks, AWS, GitHub and `sk-` keys, Solana secret-key arrays, generic `api_key`/`secret`/`password`/`*_token` string assignments.

## Result on 5a28c8d (main)

0 hits in every scope, exit 0. The first draft flagged 9 groups, all false positives, and the patterns were tightened rather than allowlisted:
- `TOKEN = "..."` constants in three tests are Solana token mints (public addresses); bare `token` was removed from the generic pattern.
- UUIDs near the word "helius" or "rpc" in `docs/research/helius-probe-2026-12-01.md` and the Run L18 jsonl are job ids; the heuristic now only fires on a UUID assigned to a key name.

## Proof the scan can fail

`--self-test` runs at the start of every full scan. It builds a throwaway git repo under `$TMPDIR` (outside the checkout; for this run `/private/tmp/claude-501/-Users-cube-casa-solana-wrapped/53d10ebd-0f95-4564-9be3-96468b6b997f/scratchpad/final-scan/`), plants a random fake CoinGecko key that is committed and then deleted (history only), a fake Helius `?api-key=` URL in the tree, and a fake `.env` value in the tree and history. It requires exit 1, a hit for each plant at the right file, and that none of the planted values appears in the report. Result: `self-test PASS`. Limit: the self-test does not exercise the production fetch; a prod fetch that returns nothing exits 2, but a leak in a chunk is only proven findable by the same regexes the tree scan uses.

## Production honesty

- `bash scripts/check-prod-honesty.sh`: exit 0, 14 PASS, `failed checks: 0`.
- `BASE_URL=https://solana-wrapped-rosy.vercel.app pnpm smoke:prod`: exit 0, 10/10 checks passed.

## Not covered

Unreachable git objects (dangling blobs), Vercel dashboard env vars and deployment logs, and the Upstash console. Rotating keys after the contest is still the safest close.

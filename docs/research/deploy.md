# Vercel deploy (skeleton), 2026-12-01

Source: CLI runs on 2026-12-01 from `main` HEAD `7b09e8d` (committed tree only, via `git archive`). Nothing here holds a secret value.

## Project
- Team: `frosimanuels-projects` (Hobby). Project `solana-wrapped`, id `prj_W8LqpXMc0A2vgzPArSaNW4tdJQKd`, region `iad1`, framework Next.js, Node 26.x.
- Git: connected to `frosimanuel/solana-wrapped` (`vercel git connect` reported "already connected"). Production branch `main`.
- Production alias (the one judges use, `NEXT_PUBLIC_SITE_URL`): `https://solana-wrapped-rosy.vercel.app`. Second alias: `https://solana-wrapped-frosimanuels-projects.vercel.app` (behind Vercel Authentication, see Protection).
- Deployments (production, all Ready): first `dpl_G4mbVL3yeCAAP8msQLVXQ7cTqZ7r` (`solana-wrapped-cqhgsfbw4-...`, built 28 s); an earlier one `solana-wrapped-1o230trb2-...` appeared 4 min before the CLI deploy (not started by the CLI run; most likely the Git connection building `main`); current: `solana-wrapped-9i9c3zvt3-frosimanuels-projects.vercel.app`, deployed after `NEXT_PUBLIC_SITE_URL` was set. Get the current id with `vercel inspect <url>`.

## Env var names (values never recorded)
| Name | Production | Preview | Development |
|---|---|---|---|
| `COINGECKO_API_KEY` | yes | yes | no |
| `HELIUS_API_KEY` | yes | yes | no |
| `NEXT_PUBLIC_SOLANA_CLUSTER` (`mainnet-beta`; not in local `.env`, taken from `.env.example`) | yes | yes | no |
| `NEXT_PUBLIC_SITE_URL` (production alias, https, no trailing slash) | yes | yes | no |
| `DEMO_WALLETS` (5FZfE9Zp... mihao, the lead example per D-033, then FKeyMdbp... and 28K7hJPL...; set on Production 2026-12-02 before `2a7533b` deployed) | yes | yes | no |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `KV_REST_API_READ_ONLY_TOKEN`, `KV_URL`, `REDIS_URL` (Upstash integration) | yes | yes | yes |

Limiter and breaker names (`START_LIMIT_PER_HOUR`, `STEP_LIMIT_PER_HOUR`, `DAILY_COINGECKO_CALL_BUDGET`, `JUDGING_WEEK_RESERVE`) are not set: code defaults apply. The Preview values are all-branches. Values are stored as Vercel secrets (hidden).

## Upstash
`vercel integration add upstash/upstash-kv --no-env-pull --no-claim` provisioned resource `upstash-kv-crimson-cable` (store `store_zBptbzcwRVstIBG2`) on billing plan **Free**, no prompt, no card, connected to the project for all three environments. `lib/cache` reads the `KV_REST_API_*` pair, so the app runs in **redis** mode (verified: start, step, report, share all worked in production). Bare `vercel integration add upstash` fails with "multiple products"; the product slug is needed.

## Deployment protection
Project setting `ssoProtection: all_except_custom_domains`, no password protection, no trusted IPs. Effect, measured anonymously: the production alias answers 200; the per-deployment URLs and the team alias answer 302 (login). Previews are therefore protected, which is wanted. Judges and the submission must use the `solana-wrapped-rosy.vercel.app` alias only. A custom domain would be unprotected as well.

## Auto-deploy and rollback
- Push to `main` builds and promotes a production deployment; any other branch or PR builds a Preview. No GitHub Actions in this repo.
- Manual deploy of a clean tree: `git archive HEAD | tar -x -C <dir>`, `vercel link --yes --project solana-wrapped` there, `vercel deploy --prod --yes`.
- Rollback: `vercel rollback <deployment-url>` (Hobby supports rolling back to the previous production deployment) or `vercel promote <older-deployment-url>`. Record the last green deployment in `docs/STATUS.md`.
- `vercel link` writes `.env.local` with an OIDC token into the directory; it is gitignored, delete it after linking.

## Hobby plan terms (finish map F item 5)
Hackathon or commercial-use wording on the Hobby plan is unconfirmed [HOST]. A plan suspension would take the live URL down. Read the Vercel fair-use terms before Dec 9; the fallback is Pro, which costs money and is cube's decision. Not changed here.

## Exit gate (anonymous, `curl`, 2026-12-01, alias above)
| Check | Result | Time |
|---|---|---|
| `GET /` | 200 text/html | 0.67 s |
| `GET /w/FKeyMdbp...?demo=1` | 200 text/html (page renders; whether fixtures are baked at HEAD was not checked) | 1.33 s |
| `POST /api/report/start` (FKeyMdbp...) | 202 `{jobId}` | 0.66 s |
| `POST /api/report/<id>/step` x6 | 200 each, status `done` at step 6; 0.37 to 4.19 s per step; 17 CoinGecko + 16 Helius calls | |
| `GET /api/report/<id>` | 200 application/json | 0.32 s |
| `GET /api/report/<address>` before any job | 404 JOB_NOT_FOUND (expected) | 0.52 s |
| `POST /api/share` | 200 `{shareId}` | 0.35 s |
| `GET /s/<shareId>` | 200 text/html | 0.45 s |
| `GET /s/<shareId>/opengraph-image` | 200 image/png, 70,568 B | 1.24 s |
| `pnpm smoke:prod` (cached wallet) | 8/8 pass | 0.2 to 0.35 s each |

Build log (`vercel inspect <url> --logs`, first deployment): no errors; two Turbopack warnings "Dynamic filesystem access causes tracing of the whole project"; neither the CoinGecko nor the Helius key value appears in it (grep for the literal values, 0 hits).

## Smoke script
`BASE_URL=https://solana-wrapped-rosy.vercel.app pnpm smoke:prod` (optional `SMOKE_ADDRESS`, `SMOKE_MAX_STEPS`). Anonymous, no keys; exit 1 on any failed check. Spends about 17 CoinGecko calls only when the wallet has no cached report.

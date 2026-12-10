<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
# AGENTS.md — solana-wrapped

Hackathon entry (CoinGecko API x Superteam, Consumer Apps), deadline Dec 15 2026 23:59 UTC.
Authority order: `docs/VISION.md` > orchestrator docs (`CLAUDE.md`, `docs/DECISIONS.md`, `docs/STATUS.md`)
> subagent output. English only, no em dashes.

Gates are separate and hold only when they ran; report each with the `pwd` and branch of the same shell:

```bash
lockf -k /tmp/orca-heavy.lock pnpm typecheck
lockf -k /tmp/orca-heavy.lock pnpm test      # vitest
pnpm lint
lockf -k /tmp/orca-heavy.lock pnpm build
```

A fix is live only when `git status -sb` shows no "ahead", the Vercel deployment for that hash is Ready,
and `pnpm smoke:prod` plus `pnpm check:prod-honesty` pass.

- Keys: `set -a; source .env; set +a`, never printed or logged, never `cat .env`. CoinGecko and Helius are
  server-side only; `NEXT_PUBLIC_*` never holds a key.
- Never `git checkout/restore/mv/stash/reset/rebase`, never `git add -A`. Push only after independent
  verification; paths outside your own are read-only.
- Heavy commands (tsc, full vitest, `next build`, repo-wide eslint) run under
  `lockf -k /tmp/orca-heavy.lock` in the background. Kill any dev server you start.
- Paper trail moves in the same turn: cube input to `docs/VISION.md`, decisions to `docs/DECISIONS.md`
  (`## D-0xx` with What / Why / Rules out, reversals as new entries), movement to `docs/STATUS.md`,
  cube-only items to `docs/WAITING-ON-CUBE.md`. Never ask cube in session.
- Stack (D-007) and the data split (D-006) are locked: Helius is the transaction truth, CoinGecko the price
  truth, every Helius use justified in `docs/research/why-both.md`. CoinGecko attribution on every surface
  that shows data (`lib/content/attribution.ts`).
- Never start or stop EC2, never add GitHub Actions; Vercel Hobby and Upstash free only. Baked fixtures
  store rendered text: `pnpm demo:rerender` after a copy change, `pnpm demo:bake` only for data (spends credits).
- Read first: `CLAUDE.md`, `docs/VISION.md`, `docs/DECISIONS.md`, `docs/STATUS.md`, the latest
  `.claude/handoffs/*.md`, `docs/plans/next-lanes.md`, `docs/WAITING-ON-CUBE.md`.

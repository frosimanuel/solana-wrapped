# Hosting limits that shape the design (read from official docs, 2026-12-01)

Facts only, from a web-fetch lane reading the pages named below. Numbers quoted as printed; "not stated"
means the page did not say. Re-check before deploy if a page is older than the deploy date.

## Vercel Functions, Node.js runtime, Next.js App Router route handlers
- Max duration: **Hobby 300 s** (default and max). Pro 300 s default, 800 s max, 1,800 s in beta.
  Set per route with `export const maxDuration = N` in `route.ts`. Numbers are "with fluid compute enabled",
  which is on by default for new projects.
- Memory: Hobby 2 GB / 1 vCPU. Pro up to 4 GB / 2 vCPU.
- Source: https://vercel.com/docs/functions/limitations and
  https://vercel.com/docs/functions/configuring-functions/duration (both updated 2026-08-24).
- **Design consequence.** The step-job design in plan §5.2 stays, but for honesty of progress and for
  the 3 req/s limiter, not because of a hard 10 s wall. A single step may run tens of seconds safely.

## Vercel Hobby plan
- 1,000,000 function invocations/month, 100 GB fast data transfer, 1,000,000 CDN requests, 4 CPU-hours
  active CPU, 360 GB-hours provisioned memory, 45 min max per build, 100 deployments/day.
- Commercial or hackathon use wording: not stated on the pages read.
- Source: https://vercel.com/docs/plans/hobby (2026-11-12), https://vercel.com/docs/limits (2026-09-16).

## Upstash Redis via the Vercel Marketplace
- Listed as "Upstash for Redis", type "Vercel Native", plans Free / Pay as You Go / Fixed.
- Free tier: 250 MB data (one table says 256 MB), 10 GB bandwidth/month, **500K commands/month**,
  10 MB max request size.
- Env var names injected by the integration: **not stated** on the pages read. The guide uses
  `Redis.fromEnv()` from `@upstash/redis`, which per that library's documented behavior reads
  `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`. Plan §5.4 guessed `KV_REST_API_URL` /
  `KV_REST_API_TOKEN` (the older Vercel KV names).
- Source: https://vercel.com/marketplace/upstash, https://upstash.com/docs/redis/overall/pricing,
  https://upstash.com/docs/redis/howto/vercelintegration.
- **Design consequence.** The redis adapter accepts both variable pairs and `.env.example` lists both,
  names only. Budget: 500K commands/month is plenty for a demo but the sampler warm-up must not write
  per-candle keys; keep the per-(mint, month) envelope from plan §5.3.

## `ImageResponse` from `next/og`, Next.js 16
- Max bundle 500 KB including JSX, CSS, fonts and images. Fonts: ttf, otf, woff; the docs example reads
  a ttf from the filesystem with `node:fs/promises` at module scope (implies Node runtime; runtime support
  not stated explicitly). Static opengraph images max 8 MB, twitter 5 MB.
- Source: https://nextjs.org/docs/app/api-reference/functions/image-response (2026-08-06),
  https://nextjs.org/docs/app/api-reference/file-conventions/metadata/opengraph-image (2026-11-18).
- **Design consequence.** One subsetted ttf under ~150 KB, no raster assets in the OG bundle, Node runtime
  for `opengraph-image.tsx`.

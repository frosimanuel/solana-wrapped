# Motion asset pipeline (D-064)

Generates the short iridescent-object clips used by `components/motion/MotionObject.tsx`. Offline only: the app never calls a model at runtime.

## Key
`GEMINI_API_KEY` in your shell or `.env` (name only in `.env.example`). It travels only in the `x-goog-api-key` header, never in a URL, never logged. The Google project behind the key needs billing on; on the free tier every call returns HTTP 429 "limit: 0" and costs nothing.

## Models
- Stills: `gemini-3.1-flash-image` through `models/<id>:generateContent` (`imageConfig` aspect ratio and size).
- Clips: `gemini-omni-1.2-flash` through `POST /v1beta/interactions`, first frame plus last frame as two images, 3 to 10 s, 9:16, 720p. Veo 3.1 Preview was shut down on 2026-10-22. The model makes native audio (stripped in post) and adds a SynthID watermark.

## Prices (https://aistudio.google.com/docs/pricing, read 2026-12-04)
Image 1K $0.067. Video $12 per 1M output tokens at 5,792 tokens per second at 720p (about $0.07 per second). Input $1.50 per 1M tokens. A 6 s two-frame clip is about $0.43; the whole pilot (4 stills, 2 clips) is about $1.67. The spend cap is $12, enforced in the manifest ledger.

## Run
```
pnpm motion:pilot                      # dry run: lists every call and the estimate, spends nothing
pnpm motion:pilot --run --budget 12    # real run; refuses if the estimate exceeds the budget or the cap
```
Stages: firsts, lasts, clips, post. Each CLI is also runnable alone: `generate-still.ts`, `generate-clip.ts`, `postprocess.ts`, `check-green.ts` (all dry by default, `--run` to spend). `picks.json` maps a base still id to the winning variant letter (default `a`) so a clip starts from the frame you chose.

## Post-processing
Audio stripped. H.264 mp4 and VP9 webm at 540x960, crf raised in steps until each is under 700 KB. A poster (last frame, webp) is cut. Assets enter `manifest.json` only if the green check passes.

## Green check
No green or teal anywhere: hue 65 to 170 at saturation above 25% on visible pixels (V at least 0.12), at most 0.0005 of pixels per sampled frame. Never relaxed; a failing clip is regenerated.

## Manifest
`manifest.json` is zod-validated: ledger (every call, cost, status), assets, prices with their source, cap. The committed manifest holds only real generations; a test fails if a stand-in entry appears. `MotionObject` renders nothing for an id with no entry, so that screen shows only the aura.

## Local stand-ins
For exercising the component before billing: set `MOTION_WORK_DIR`, `MOTION_MANIFEST` and `MOTION_PUBLIC_DIR` to throwaway locations. `public/motion/standin/` is excluded in `.git/info/exclude`; `/dev/motion?standin=1` loads it. Never commit it.

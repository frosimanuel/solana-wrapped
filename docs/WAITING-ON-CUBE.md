# Waiting on cube

One list for everything only cube can do, grouped by the piece it unblocks. Each group has a "ready when" note so cube
can resolve a whole group in one sitting once the work around it has landed (VISION 2026-12-02 01:20 UTC). The
orchestrator parks questions here instead of asking in session; `docs/STATUS.md › Waiting on cube` points here.

How to answer: tick the item, add the date and a one-line answer under it. The orchestrator folds answers into
`docs/VISION.md` (as a cube input) and `docs/DECISIONS.md` (as a decision), then removes the item.

## Do these three first (Dec 4, ~19:20 UTC)
Every screen today shows its type over an empty middle reserved for generated art (D-068 hides everything not
generated). Nothing fills it until one of the first two is done.
**Dec 9: cube chose art via OpenAI (Codex). Items 1 and 2 below are superseded by that: the Gemini billing item is no
longer needed, and the Codex sign-in is now a device login (auth-check on the VPS failed 401 on Dec 9; a device code was
sent to the coordinator).**
1. ~~**`codex logout` then `codex login`**~~ (superseded by "art via OpenAI", Dec 9) in your own terminal (Tooling group below). Unblocks the Codex frames.
   Check with `pnpm tsx scripts/art/frames/runner.ts --auth-check`.
2. ~~**A billed key for `GEMINI_API_KEY`**~~ (superseded by "art via OpenAI", Dec 9) (first item of the next group). Unblocks the moving 3D objects (D-064).
3. **Vercel `DEMO_WALLETS`** (Design and product group). Needed before the Wave C push serves the fourth demo wallet.

## Busy wallets (D-091)
Ready when: the `fix/busy-wallets` PR is merged and deployed.
- [ ] **Vercel production env `BUSY_WALLET_TX_CAP=10000`**, then one busy wallet through the app. Check the job's public
      diagnostics (no error, fetch-events under about 50 s, Helius calls about 220) and that the deck's cut line reads
      "10,000 transactions". Unset it to roll back; running jobs keep the cap they started with.
- [ ] **Optional: `DAILY_HELIUS_CALL_BUDGET`** above 2,000 if the Helius plan's credits allow it: each 10,000-transaction
      report spends about 220 calls, so about nine of them a day trip the breaker for every new wallet.
- [ ] **Infisical access on the VPS, or a Vercel preview bypass token.** The busy-wallets lane had neither, so new fetch
      code could only be exercised on production after merge (two of three allowed real runs used on today's code).

## Accounts, spend and keys
Ready when: now. Nothing in the repo depends on the order.
- [x] **Done (Dec 9): free Upstash space.** The coordinator deleted the 164 `helius:txs:v1:*` keys from the Mac. Dec 9: cube approved deleting `helius:txs:v1:*` only; the VPS has no
      Upstash credentials, so it runs from the Mac (count before and after). D-071 moved the cached Helius months to `helius:txs:v2`. The old
      `helius:txs:v1:*` keys are unused, never expire, and busy months there can be up to about 10 MB each against the
      free tier's 256 MB. In the Upstash console (Data Browser), delete keys matching `helius:txs:v1:*`. Nothing breaks if
      you skip it until storage fills.
- **Optional (Dec 5): Juice-1 trial.** Only if you want a second design opinion on layout and type. Create the account
  at tryjuice.ai yourself, add a small credit balance (suggest a US$10 cap, about 5 to 10 pages), and export
  `JUICE_API_KEY` in your shell (never in `.env` committed files, never on Vercel). It does not unblock the art; the three
  items above do.
- [x] ~~**Blocks the art (D-064): turn on billing for the Google project behind `GEMINI_API_KEY`.** The key is on the free
      tier: every image or video generation call returns HTTP 429 with a quota of 0 (lane MO, then the orchestrator
      with one call to `gemini-3.1-flash-lite-image`, Dec 4 ~18:12 UTC). In Google AI Studio, open the key's project and
      set up billing (pay as you go). A budget alert of about US$40 is enough. MO's dry run estimates the pilot (two
      clips) at US$1.67, about US$0.43 per 6 s clip, and the P1 lane is capped at US$25 with retries included. Every run
      refuses to go over its `--budget`. Nothing else changes: same key, same shell variable. Note: Veo is gone from the model list; the video model is `gemini-omni-1.2-flash`.
      **Re-checked Dec 4 18:38 UTC after cube said billing is on for BET and production:** still 429, and the quota IDs
      it names are the free-tier ones (`GenerateRequestsPerDayPerProjectPerModel-FreeTier`). Billing is per project, so the
      key exported in this shell is not from BET's billed project. Either (a) turn on billing for the project that owns
      this key (keeps hackathon spend apart from BET), or (b) in AI Studio create a new key inside the billed project and
      export it as `GEMINI_API_KEY` in this shell. To see which key you have, compare `echo ${GEMINI_API_KEY: -4}` in
      your own terminal with the key list in AI Studio. Never paste the key in chat.~~ Superseded Dec 9 by "art via OpenAI".
- [x] Vercel Hobby terms for a hackathon entry (finish map F.5): fine as is, or say "go Pro", before Dec 9. **Dec 9: cube:
      stays on cube's account as it is, no Pro.**
- [ ] Spend alerts on the CoinGecko and Helius dashboards. Suggested thresholds (`docs/research/cost-model.md`):
      CoinGecko 4,500 calls per day and 150,000 for Dec 1 to 31; Helius 20,000 credits per day and 500,000 per month;
      Upstash 250,000 commands per month. Also watch Vercel Hobby's 1M invocations and 4 CPU-hours per month.
- [ ] CoinGecko dashboard credit delta for: the Dec 1 probe (123 calls), the Dec 1 and 2 report runs, the Dec 2 sampler run (01:22 to 01:44 UTC,
      1,847 calls by its own ledger), and the 100-call
      slice at 00:58:00 to 00:59:33 UTC on Dec 2 (`docs/research/sampler-measurements.md`). This confirms one credit
      per call; until then the docs say "calls", not "credits" (D-018).
- [ ] CoinGecko plan quotas (daily and monthly) as your dashboard shows them. The cost model used our own ceilings.
- [ ] Helius dashboard: credits for one wallet run (read before and after one `pnpm smoke` on `28K7…`; the baked metas
      record 120 and exclude Parsed Events), and the value you want for `DAILY_HELIUS_CALL_BUDGET` (default 2000).
- [ ] Which Helius plan you run, and whether a judge can run the app with a Free key (readme-refresh checked the public
      plan page; confirm from your dashboard).
- [ ] Vercel Firewall rate-limit rule on `/api/*` if Hobby allows it; otherwise the app's limiter is the only gate.
      Optional for judging week: `START_LIMIT_PER_HOUR=3`.
- [ ] Upstash free-tier limits as shown in your console.
- [ ] Key rotation for both providers after Dec 22 (public repo, D-022).

## Data: sample, wallets, cNFT
Ready when: `sampler-run-300` and `wallet-scout` have reported (see `docs/research/wallet-scout.md` and the sampler doc).
- [ ] Blink for the devnet card mint (Dec 15, solana-native lane). The code is on branch `solana/blink` (`actions.json`
      plus GET/POST `/api/actions/mint/[shareId]`), held off `main` because it is only proven in a devnet simulation.
      Two things only you can do: (1) fund a throwaway devnet key at https://faucet.solana.com (the RPC airdrop on
      `api.devnet.solana.com` answers 410 "faucet is closed"), so one real signed mint proves it end to end; (2) say
      "ship the Blink", after which it deploys and `https://dial.to/?action=solana-action:<prod>/api/actions/mint/<shareId>&cluster=devnet`
      is checked. Unfurling on X also needs registration in the Dialect registry (https://dial.to/register).
- [ ] Demo pool (D-085, Dec 14): the brief wanted 2 to 3 named wallets people recognise and a pool of 6 to 8. The VPS has
      no provider keys, so the pool is the four wallets already baked, none with a `.sol` name. To grow it: pick the
      wallets (for a named one, check its `.sol` name resolves to the address, e.g. `curl -s
      https://sdk-proxy.sns.id/resolve/<name>`), bake each where the keys live (`pnpm demo:bake --out <dir> --promote
      <address>`), then add a `DEMO_POOL` entry. Each bake spends calls (the four baked ones cost 6 to 136 CoinGecko calls).
- [ ] After the D-085 deploy: optional, clear `DEMO_WALLETS` on Vercel Production (it now only adds wallets, so the stale
      three-wallet value is harmless), and add HfzG to `WALLETS` in `scripts/check-prod-honesty.sh` (not before the
      deploy: on the current production it would start a paid job).
- [ ] AWS: start the dev server (EC2 `i-097a8a3a83507d0c3`, us-east-2) for the 1,000-wallet sample, or say "run it
      local overnight". The orchestrator never starts EC2 (D-025). The Orca runtime there did not answer on Dec 1
      night, and the AWS MCP connector needs a fresh sign-in in claude.ai connector settings if you want it used.
- [ ] Confirm D-025: 300 wallets tonight at 3 requests per second, the full 1,000 by Dec 8.
- [ ] Percentile top-up (D-036): the 300-wallet sample was about 80% bot dust (241 of 300 under $1 per trade), so the
      rank hides until 100 wallets pass the new rule; 59 do today. Estimate: 41 more at about 105 calls each, roughly
      4,300 CoinGecko calls (cap 8,000 a day, 6,202 used on Dec 2, so from Dec 3 00:00 UTC). The 373 unprobed
      candidates would yield only about 42 at the observed rate, so it may stop short of 100 and need a second run with
      more candidates. Say "top it up" (command in `docs/research/sampler-run-300.md`, D-036 section) or leave the
      slide out of the submission.
- [ ] Which wallet to feature on the landing and in the video: one of your own (public data), or a stranger's public
      wallet shown by short address only, from the wallet-scout shortlist. Includes permission to keep showing
      `28K7…RV8K` as a demo wallet.
      Data for the choice (Dec 3): Fk42…bQo8 now shows a 16.4x miss through the engine but a thin report (1 of 4
      tokens priced, 5 active days, no graveyard) next to mihao's 133 tokens (`docs/research/fk42-recheck.md`).
- [ ] cNFT: confirm D-026 (not built for the submission, named as "next" in README and video). Say "build it" by
      Dec 10 if you disagree; the spike's conditional go is parked, not lost.
- [ ] NFT screen (D-086), added Dec 14: patch the four demo fixtures with real NFT data. No Helius key on the VPS, so the
      screen is skipped on the demo path until this runs. From a machine with `.env` (4 Helius calls, no CoinGecko call,
      nothing else in the fixtures changes but `extras.nfts`, punchlines and metrics; each wallet has its own budget of
      3 calls):
      `set -a; source .env; set +a; SMOKE_LIVE=1 pnpm demo:bake --nfts-only --out /tmp/nft-bake --promote
      28K7hJPL1KQx1ioTa2tUwA5Kzie9C5dCkFTDTuMYRV8K 5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ
      FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS`
      (one line). It must exit 0 and print no `FAILED` line: a failed DAS call writes and promotes nothing for that
      wallet, so rerun just that address. Then run `pnpm test tests/lib/slides/deck-real.test.ts` and commit
      `fixtures/report/*.json`. A wallet holding fewer than three NFTs keeps its deck unchanged. For a wallet that holds
      three or more, the test "no NFT screen in a baked deck" fails by design: drop that wallet from it and pin its new
      deck instead (that is the point of the patch). The run also confirms live that `collection_metadata.name` comes
      back (unprobed).

## Design and product
Ready when: the six-slide deck is on production (slide-model-7 plus the deck visual pass in `docs/plans/next-lanes.md`).
- [ ] **Positioning call (Dec 15, wave 2): the deck is the product, the receipt is the proof.** Texts now lead with
  the finding (the costliest sale with its chart, the dead tokens with their dates, head to head). The receipt, schema,
  `llms.txt` and MCP get one short section lower down instead of the opening. This shifts emphasis away from the earlier
  "the receipt is the house" line. "Not another 2026 Wrapped" stays as the kicker (cube, Dec 15, in `docs/VISION.md`).
  Confirm the receipt-as-proof emphasis, and it goes into `docs/VISION.md`.
- [ ] Confirm D-023: the seven slides and their order in `docs/design/screens.md` section 1.
- [ ] Share card amounts: dollar figures are shown by default; `hideAmounts` exists, default false (D-027). Flip it?
- [ ] Tone on the graveyard and what-if slides (screens.md section 8): deadpan as written, or softer.
- [ ] ux-flows section 9, defaults applied unless you say otherwise: Q1 deep links shipped (Phantom and Solflare,
      formats verified in `3eab028`); Q2 retention wording says reports are kept 7 days and share links 90 days;
      Q3 full address kept in the share payload and disclosed; Q4 no 1080x1920 story card; Q5 no `.sol` names;
      Q6 no "Skip to end" control.
- [ ] Open the Earn submit form once (login) and paste the real field names and limits into
      `docs/plans/submission.md` section 1.
- [ ] v2 motion defaults (D-040, from lane 28's open questions). These apply unless you say otherwise:
  - The reader drives the story; no Autoplay switch.
  - No guess-before-reveal on What if.
  - No sound.
  - The `motion` library (~34 KB gz) on the report route, for the wipe and the count.
  - The reduce-motion toggle is remembered in the browser.
  - Finger-follow drag waits for a second pass.
  - Desktop gets a centered stage.
  Flip any of them with one line.
- [ ] v2 spec choices made without a source (D-042, `docs/design/motion.md` section 13). These apply unless you say
      otherwise:
  - **Card:** the card keeps the missed sale, the same one as slide 1 and What if.
  - **Layout:**
    - At 1280, a centered phone-ratio stage.
    - At 375, a long slide scrolls with a "More" cue rather than shrinking.
  - **Background band:** it drifts 24 px over 12 s.
  - **Taps and navigation:**
    - A tap settles a screen and the next tap moves on.
    - Going back wipes down.
    - Screens already seen show settled.
  - **What if:** the halves hold 900 ms.
  - **Card face:** a 4:5 face drawn in the page.
  - **Additions:**
    - A "Tap to continue" hint.
    - The connect chip moves into the Method drawer.
    - A sample line on the landing.
  - **Removed:** the old stamp motion on the loss figure.
  - **Money (D-043):** whole dollars under $100K ($65,036 volume, $5,666 best trade), K or M above. Say "K everywhere"
    to go back to $65K-style figures.
  - **From the v2 lanes (Dec 3):**
    - **Navigation:**
      - Replay always wipes forward.
      - Back, End, Home, the segments and swipes move at once; Next, Space, Enter and a tap settle first.
      - Reduced motion mounts every screen settled.
      - A screen counts as seen once you leave it.
    - **Card:**
      - The card face height is `min(409px, 100dvh - 310px)`. The 310 px was measured in the browser so Share stays
        above the end row.
      - The share image waits up to 4 s to decode.
      - The card headline steps down in size at 5 and 10 characters.
      - On screens under 720 px tall (375x667), the card face hides its trades and result rows, so Share stays
        above the fold. The share image itself is unchanged.
    - **Not-found pages:** one action each. The app 404 reads "Back to your year", the share 404 reads "Make yours",
      and "See a demo" is gone.
    - **Desktop landing:** the headline drops to the 40 px `headline` size at 1280. At 96 px it doesn't fit the
      phone-ratio stage. Look at it at sign-off; the other way is a wider landing stage on desktop.

- [ ] **Wrapped direction taste calls (D-047 to D-049, `docs/design/wrapped-direction.md`).** Defaults apply unless you
      say otherwise; best judged at sign-off on the built screens:
  - **Archetype names and tone** on the card (section 9): The One That Got Away, The Sniper, The Escape Artist, The
    Gravedigger, The Grinder, The Token Tourist, fallback The Quiet One. Default: keep.
  - **Field colors per chapter** (section 3): ultraviolet, sun, coral, night, mint, lime; landing and loading night.
    Default: keep.
  - **Setup lines** before each reveal ("First, the receipt.", "One sale, looked at again."). Default: keep; the
    copy lane may refine.
  - **Intro hero** (lane A4, D-050): the first big number is the multiple or drop behind a missed or dodged sale
    when the wallet has one ("12x" for 5FZf), else the trade count. Default: keep. The other choice is always the
    trade count, which repeats the next screen's number.
- [ ] **Taste calls from the v2 screenshot loop** (`docs/design/v2-exit.md`, "Items for cube's eye"). Defaults apply
      unless you say otherwise. Moot with D-047: the side bands at 1280 (the field fills the viewport), the still
      Loading frame (it gets ring motion), and the 40 px desktop landing headline (new landing). The rest stand:
  - **Side bands at 1280:** three flat stripes of paper and ink tone, 22 vh tall (motion.md 4.9). They match the spec;
    they may read as grey blocks. Default: keep.
  - **Period wording:** k28 and fkey read "2026 so far", mihao reads "January 1 to November 13" because its data ends
    on Nov 13. Default: keep both.
  - **Graveyard line:** "Short, bright, memorable." Default: keep.
  - **Method drawer "Motion: On":** a status line, not a control. Default: keep.
  - **Share page at 375:** the card image is small, with text about 11 px. Default: keep; the OG image is clean.
  - **Loading:** a still frame; the screenshot loop saw no motion between 0.7 s and 2.2 s. Default: keep.
  - **The 40 px desktop landing headline:** already listed above.
  - **Tap hint wording (D-045):** touch reads "Tap to continue", mouse reads "Click or press → to continue". The
    mouse wording was a lane choice with no source. Default: keep.
  - **"Tap" three times on the Intro:** the header copy ends "Tap to see how it went.", the hook ends "Tap to see
    what it cost.", and the first-visit hint says "Tap to continue". Default: keep all three. The alternative is to
    drop the header's sentence.
  - **Card face width:** the card face is narrower than the text column above it. Default: keep.
  - **Intro at 375x667:** the hook keeps the headline size and the screen scrolls with the More cue (D-044). F8's
    smaller-type version was reverted. Default: keep scrolling.
- [ ] Visual sign-off at 100% (D-041). The demo video re-shoot waits on it. **Dec 4: `deb8651` answered "not yet"**
      (D-046: it must look like the genre, not only move like it). Ready again when the D-046 build is live; STATUS
      will say so. The v2 taste calls above may go moot with the new look; they stay until the direction doc lands.

### Wave C (from `docs/plans/wave-c.md` section 10 and its eng review, Dec 4)
Ready when: the three art options have real generated art (needs `codex login`, see Tooling) and the comparison page
is published. STATUS will link it.
- [ ] **Art pick, by Dec 6 (re-based by D-059):** O1 thermal aura, O2 print and photo plates, O3 foil objects, all on
      the dark grain base. It blocks the final look, the art import and the share images. A mix is a valid answer.
- [ ] **Aura look on the slice (D-059):** does the dark grain base with the edge aura (Intro, Totals, Card at 375x812)
      match what you meant by "go back to the reference"? Ready when STATUS links the slice.
- [ ] **Generated vs procedural aura:** the article says the reference team chose real photography over AI imagery. We
      keep Codex-generated plates (D-054) unless you prefer a procedural or shader aura. Default: generated.
- [ ] **Headline face:** Unbounded (wide, rounded, OFL) for headlines and numerals, or keep Bricolage? Default: decide
      on the slice side by side.
- [ ] **Thin wallet floor:** if the baked thin wallet cannot honestly reach 10 screens (no holdings, fewer than 2 market
      facts), accept 9 or add a beat? Default: accept the shorter deck, never pad.
- [ ] **Share colourways:** 2 or 3 color versions of the share poster (plan section 5.2). Wanted at all? They are first
      to cut. Default: build one, add more only if time allows.
- [ ] **Vercel `DEMO_WALLETS` before the Wave C push (2 minutes):** Production and Preview set it to the old three
      wallets. The fourth baked wallet (thin, `HfzGPZXFHfu1qfp73yAhiyY5J4Ah2UR9WoLXPSRpYgMS`) is not served from its
      fixture there, so opening it on production starts a paid live job. Fix: delete `DEMO_WALLETS` in both
      environments (the code default is the baked list, `BAKED_DEMO_WALLETS`), or set it to the four addresses in
      `.env.example`. Until then the landing hides that chip (a code rule, not your action).
- [ ] **Green and lime (D-052.3):** which green you meant. D-059 now drops lime as an accent too; say so if you want it
      back on small shapes.

## Real-phone checks
Ready when: the next push is live on https://solana-wrapped-rosy.vercel.app (wallet flow landed in `3eab028`).
- [ ] iOS Safari and Android Chrome with no wallet app: the landing shows "Paste an address above, or open this page
      in Phantom or Solflare".
- [ ] Tap Phantom, then Solflare, with each app installed: the page opens in the wallet's in-app browser and the
      "or connect a wallet" line appears. Without the app: the link falls back to a store or web page, not a dead end.
- [ ] Connect in the in-app browser: lands on `/w/<address>` once. Back returns to `/` showing "Connected: …",
      "View your report" and "Disconnect", and nothing jumps on its own.
- [ ] Switch accounts inside the wallet while on `/`: the short address updates with no navigation.
- [ ] Devnet wallet: the mainnet-only notice shows, no jump.
- [ ] iPad: it gets the desktop copy today (user-agent check). Say if you want it treated as a phone.
- [ ] Share from a phone: iOS Safari long-press save, Android Chrome share sheet with the image, X intent opens.

## Submission (Dec 12 to 14)
Ready when: README, video and deck are frozen (Dec 12). Draft in `docs/plans/submission.md`.
- [ ] X handle; confirm the posts tag @coingecko_api and @superteam.
- [ ] Team members and the named owner of the entry.
- [ ] Demo video: captions-only or your voiceover (script: `docs/plans/demo-video.md`); shot 13, the wallet click with a
      throwaway wallet, or the paste fallback; the upload to YouTube (unlisted) and its URL in the draft.
- [ ] Prize wallet or payout details if the form asks.
- [ ] CoinGecko account email for the winners' private form.
- [ ] Anything personal to add to or remove from the draft text.

## Tooling
Ready when: any interactive session.
- [ ] **Blocks the art again (D-068): `codex logout`, then `codex login`, in your own terminal.** cube allowed Codex
      image frames on Dec 4 (~18:47 UTC). The stored session is stale: `codex exec` fails with "Failed to refresh token",
      HTTP 401, although `codex login status` says logged in (re-tested 16:50, 17:57 and 18:49 UTC Dec 4). Either this or
      the Google billing item (accounts group) unblocks the art; Google gives real video motion, Codex gives frames.
- [ ] gstack upgrade (`/gstack-upgrade`) in an interactive session.
- [ ] Trust this repo for `/verify`: `~/.claude/skills/gstack/bin/gstack-checks trust` (it runs `pnpm typecheck`, `lint`,
      `build` and the tests). Until then the orchestrator runs those commands directly.
- [ ] D-013, D-014, D-015 override if you disagree with any answer (D-015 changed the attribution text).

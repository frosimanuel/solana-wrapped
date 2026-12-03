# Landing loop (landing-parts lane)

Built on the re-skinned parts (`Input`, `InputLabel`, `InputMessage`, `Button`, `Nav`). `FORM_FIT` is gone.
Style source `docs/design/style.md`; copy from `screens.md` (Landing) and `ux-flows.md` 1.2 and 3.1.

## Layout spec, in words
One idea, left-aligned, anchored top-left inside the gutter (24px at 375, 48px from 768). Top to bottom:
1. Nav: label words "Solana Wrapped" (link home) and "The 2026 edition", one hairline under them.
2. Headline "Your Solana year." at display size (96px at 375, 128px from 768), weight 800, line height 0.9; one
   accent highlighter behind "year." only. "Your Solana" is `relative` so the highlighter never paints over it.
3. One body sentence, max 28ch at 375 and 36ch at 1280.
4. The form: `InputLabel` "Solana wallet", `Input` (hairline rule, placeholder "Paste any address"), error as an
   `InputMessage` meta line under the rule, then one `Button` "Show my year" (ink block, `self-start`).
5. Secondary words: the wallet connect words (read-only `ConnectButton`) and "See an example wallet" as an
   underlined word.
6. Folio at the bottom: CoinGecko lockup (bare, the kit's light-background file; it was on an ink plate before lane 30), then "Public on-chain data. Not financial advice."

## Round 1 (first build on the parts), five things a default shadcn page also has
1. Highlighter block painted over the descenders of "Solana" (later line background over earlier line text). Fixed: wrap "Your Solana" in `relative`.
2. Page 18px taller than the 375x812 viewport, folio below the fold. Fixed: gaps from the steps (16, 8) instead of 24.
3. Example link rendered in uppercase label style inside a meta sentence (two type voices in one line). Fixed: sentence-case underlined word like the connect words.
4. Form label, input, submit all via child-selector overrides. Fixed: parts used directly, `FORM_FIT` deleted.
5. Placeholder "Paste a wallet address" differed from ux-flows 3.1. Fixed: "Paste any address".

## Round 2, candidates re-checked
1. Radius or shadow: none, tested over the whole page including the form.
2. Grey card or tinted surface: none.
3. Centered text: none.
4. Two-button hero: one ink block; connect and example are underlined words.
5. Second face or mono: none; error is a meta line with a 2px ink rule, no red.
List empty.

Not in the shots: the Next dev-tools badge at the bottom-left (dev server only). The "No wallet found / Get Phantom"
lines show because headless Chrome has no wallet extension; `ConnectButton` is read-only for this lane.
Shots: `docs/media/screens/landing-375.png`, `landing-1280.png`, `landing-error-375.png`.

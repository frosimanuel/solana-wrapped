# Solana Wrapped: hackathon context

Handoff from a scratchpad session (2026-12-01). Everything we found before writing code.

## The hackathon

**Long Tail: a CoinGecko API Hackathon on Solana** (CoinGecko API × Superteam Earn)
https://superteam.fun/earn/hackathon/long-tail

- Build window: **Dec 1 to Dec 15 2026, 23:59 UTC**. Results come out Dec 22.
- Four tracks, each paying the same. We are entering **Consumer Apps**:
  https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data

| Place | USDC (cash) | API plan (not cashable) |
|---|---|---|
| 1st | $3,000 | $5,988 |
| 2nd | $2,000 | $5,988 |
| 3rd | $1,250 | $5,988 |
| 4th, 5th | $0 | $1,548 |

### Rules that matter
- **Only new work from Dec 1.** An existing project can enter only with a clearly separate new feature, described in the README.
- **One project per track.** You can enter several tracks with different projects, and win once per track.
- **CoinGecko data must be core.** Other APIs are allowed.
- **Must use Solana:** onchain data, a wallet connection, signing, payments, programs, or Actions/Blinks.
- **Never commit API keys.** A leaked key or fabricated results takes the entry out. The key is in `.env`, which is gitignored.
- AI tools are allowed, but a real person must own the entry.

### Judging
- Usefulness
- CoinGecko data at work
- Execution: it runs end to end from the README
- Solana integration
- Design and a 3-minute demo

Consumer track lens: *could someone new to crypto use it without help?*

### Resources
- Builder Kit, with a reference build per track and setup for Claude Code, Cursor and Codex: https://faint-thicket-5vqq.here.now/
- Telegram: https://t.me/+uEoXo_kXpe84NjM9
- Docs: https://docs.coingecko.com/ (index at https://docs.coingecko.com/llms.txt)
- Set up the CoinGecko MCP server, Docs MCP and Agent Skill (the Builder Kit has the guides).

## The idea

Spotify-Wrapped-style year in review for a Solana wallet. The angle that sets it apart is the **long tail**:

- **Counterfactuals:** "you sold WIF 4 days before a 10x: that cost you $3,200", "if you'd held instead of selling", "your trades vs just holding SOL". A "What If" calculator won "Most Useful" at CoinGecko's 2025 MCP hackathon, so this matches the sponsor's taste.
- **Token graveyard:** tokens you held that are now dead, with real death dates.
- **Real percentile** vs a sampled set of about 1,000 wallets, with the method shown.
- **Punchlines over stats.** Write the moments people screenshot, in plain language with no jargon.
- **Share card** with an OG image, plus an optional **cNFT mint** of your Wrapped.

### Competition
- **Soken Wrapped** (https://soken.dev/wrapped/) already does paste-address, PnL and cards, multi-chain including Solana. **Don't pitch "first Wrapped".** Pitch the long-tail depth. Soken's "top 4%" appears only on a sample card.
- No Phantom, Jupiter or Zerion per-wallet Wrapped was found. This is unverified, so check their X accounts before the demo.
- Expect several Wrapped clones in December. What wins is polish, depth on CoinGecko data, and the demo.

## Data feasibility (researched, partly verified)

Base URL `https://pro-api.coingecko.com/api/v3`, with header `x-cg-pro-api-key`. **The Analyst plan is required.** The public API only reaches back 180 days, so it can't cover 2026.

| Need | Endpoint | Notes |
|---|---|---|
| Wallet trades | `GET /onchain/networks/solana/wallets/{address}/trades` | Solana confirmed in the changelog. `from`+`to` must be sent together, max 30-day window (400 otherwise). `per_page` up to 300. Cursor pagination (`meta.next_cursor`). Gives USD price per swap. Anomalous trades are excluded unless `include_anomalous=true`. |
| Wallet PnL | `GET /onchain/wallets/{address}/pnl?networks=solana` | **All-time only.** Compute 2026 PnL from trades. Cost-basis method is undocumented. |
| Balances / transfers | `/onchain/wallets/{address}/balances`, `/onchain/networks/solana/wallets/{address}/transfers` | Solana added Dec 1 2026. Balances are the current snapshot only. Transfers have a 30-day window. |
| Historical price | `GET /onchain/networks/solana/tokens/{addr}/ohlcv/{day\|hour\|minute\|second}` | Analyst plan or above. `limit` max 1000. Up to 6 months per call, page back with `before_timestamp`. Uses only the token's most liquid pool. There is NO "price at timestamp" endpoint. |
| Pool OHLCV | `GET /onchain/networks/solana/pools/{pool}/ohlcv/{tf}` | History from Sep 2021 on Analyst plan or above. |
| Current prices | `GET /onchain/simple/networks/solana/token_price/{addrs}` | 100 addresses per call. |
| Token info / death | `GET /onchain/networks/solana/tokens/{addr}` | `last_trade_timestamp`, `launchpad_details` (pump.fun). |

- **Dead tokens:** pass `include_inactive_source=true`. Derive the **death date from the last candle with volume above 0**, NOT from `reserve_in_usd`. Reserve stays high on dead pools; checked on LIBRA via the public API.
- **Not usable:** `tokens/multi` is Enterprise only. There is no batch OHLCV.
- **Budget:** about 65–80 calls per wallet, so about 70k for 1,000 wallets. That fits 500k a month at 500 RPM. Cache OHLCV per token across wallets.

### Unknowns: test first with the key
1. How far back Solana wallet trades go. Does January 2026 come back?
2. DEX coverage: pump.fun bonding curve, multi-hop Jupiter swaps (one trade or several legs?), Meteora, how SOL and USDC legs appear.
3. Credit weight per endpoint. Check the dashboard after the first calls.
4. Whether pre-graduation pump.fun tokens have OHLCV.
5. The wallet endpoints are brand new (Solana landed Dec 1), so expect rough edges.

Test wallets: your own, a heavy memecoin trader, and a bot with a huge tx count.

### Fallback if wallet trades fall short
- Use **Helius `getTransactionsForAddress`** (up to 1,000 tx per call, 10 credits per 100 tx). It may need the Developer plan at about $49/month, which is unverified.
- Detect swaps yourself from per-mint net balance deltas, which works across all DEXes. Handle wSOL, fees and Jito tips, LP adds and removes, airdrops (cost basis = price at receipt, labelled as such), and dust spam.
- Price everything with CoinGecko so it stays core.
- Adds about 2 days.

### Solana integration
- **Skip Blinks as the centerpiece:** Phantom dropped Blink support (https://docs.phantom.com/developer-powertools/solana-actions-and-blinks.md). Use a normal share page with OG and Twitter card images.
- **Optional cNFT mint:** Bubblegum v2 via `@metaplex-foundation/mpl-bubblegum` and Umi. A tree for 16,384 mints is about 0.34 SOL, and devnet is free. Metaplex Core at about 0.003 SOL per asset is the no-tree alternative.
- **Wallet connect:** Wallet Standard via `@solana/wallet-adapter-react`, plus a read-only paste-address mode so judges can try any wallet.

## Effort estimate
- With CoinGecko wallet trades working: **about 4–5 days** to polished.
  - Pricing and counterfactuals: about 1.5 days
  - Graveyard and percentile: about 1 day
  - Cards, UI and share: about 1.5 days
  - Demo: about 0.5 days
- With the Helius fallback: about 6–7 days.
- Either way it leaves room for a second entry in another track. Candidates:
  - **Agents:** an agent whose calls are committed onchain (hash plus timestamp) and graded automatically against CoinGecko history.
  - **Analytics:** memecoin "life expectancy" actuarial tables.

## Odds (estimate, not data)
- No submission counts are visible yet.
- A polished, working entry probably has a 15–30% chance of placing top 3 in its track.
- Expected value is roughly $400–500 cash per entry, so it's worth it at a few days of work. Two entries in different tracks raise the odds of winning something.

## Next steps
1. Probe the unknowns above with the key and 3 real wallets, about 1 hour.
2. Lock the scope based on the results: CoinGecko-only or the Helius fallback.
3. Repo, README with run instructions (judges must be able to run it), build in public on X tagging @coingecko_api and @superteam.

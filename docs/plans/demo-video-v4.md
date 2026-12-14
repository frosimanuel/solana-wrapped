# Demo video, v4 (2026-12-14)

Replaces the shot list in `demo-video.md` (v3) for the final cut. v3 is still the reference for capture settings and
the number checks of the mihao deck; every mihao number below is the same one v3 checked. What changed since v3: the
deck has a type screen ("So, who were you this year?"), head to head exists, and the card can be minted on devnet.

Order follows what people share from a year-in-review: a label about themselves, one number they can argue about, and
a fight with a friend. The mint closes the video; it is not the hook.

Hackathon rule: under 3 minutes. This plan runs **2:30**. Hard ceiling 2:45.

Wallets: **mihao** `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ` (report covers Jan 1 to Nov 13) and **FKey**
`FKeyMdbp17V4jcmKUENpA6z33aUrfyVSZ9UMy8tgc4ND`, the pair that "Watch a sample match" opens in production (checked on
the live app on 2026-12-14). Head-to-head numbers below come from
`compareReports` on the committed fixtures (`tests/lib/versus/`).

Before recording: the app with this branch must be live (production or a preview URL). For the mint shot, the
recording wallet needs Phantom in Testnet Mode on Solana devnet and about 0.01 devnet SOL from
https://faucet.solana.com.

| # | Start | s | Screen | Voiceover |
|---|---|---|---|---|
| 1 | 0:00 | 8 | mihao deck, first screen, already open | "This wallet sold some mihao on November 10. Five days later it was up twelve times." |
| 2 | 0:08 | 7 | Landing: paste `5FZf...ftiJ`, press Show my year | "This is Solana Wrapped. Paste any Solana address. No sign-up." |
| 3 | 0:15 | 8 | The receipt: 640 trades on 62 days | "640 trades on 62 days. This report covers January 1 to November 13." |
| 4 | 0:23 | 12 | What if: $9.7K left behind, and the rows against holding SOL | "That early sale left about 9.7 thousand dollars on the table. Every price is a CoinGecko daily close." |
| 5 | 0:35 | 8 | The graveyard, then tap Method for two seconds | "Two of its top tokens stopped trading. Tap Method to see the rule and the source." |
| 6 | 0:43 | 8 | "So, who were you this year?": The One That Got Away | "And the verdict: The One That Got Away." |
| 7 | 0:51 | 6 | Card screen, press "Challenge a friend", then "Watch a sample match" | "Now the part people actually share. Challenge a friend." |
| 8 | 0:57 | 24 | `/vs/5FZf.../FKey...`: the match loads, score 6:2, scroll the rounds | "Two wallets, same rules, eight rounds. mihao wins six to two: more trades, more days, plus 4,552 dollars on the year. But FKey takes Clean Hands with fewer dead tokens, and Diamond Timing with zero dollars left on the table. mihao gets the roast: Biggest Fumble, 9,672 dollars." |
| 9 | 1:21 | 8 | Press "Share the match", then the share image full frame | "One link, one image, with the score and the three lines worth arguing about." |
| 10 | 1:29 | 25 | Back on the card: Keep it on-chain. Connect Phantom, press Mint it on devnet, approve, then open the explorer link | "And if you want to keep it: mint your card as a Metaplex Core asset on Solana devnet. Your wallet signs, we never hold a key." |
| 11 | 1:54 | 12 | GitHub README, "How CoinGecko API is used" table | "CoinGecko is the core: daily token prices value every trade and date every dead token." |
| 12 | 2:06 | 10 | `docs/research/why-both.md`, the pump.fun row | "Helius lists the transactions, because CoinGecko's wallet trades miss some meme-coin swaps." |
| 13 | 2:16 | 14 | End card: live URL, repo URL, Powered by CoinGecko API | "Try your own wallet, then send it to a friend." |

Cut order if it runs long: shot 12 (10 s), then shot 5's Method tap. If the devnet mint can't be recorded, drop shot 10
and end at 2:05; do not show a mocked mint.

Never show or say a rank or percentile: that screen stays hidden.

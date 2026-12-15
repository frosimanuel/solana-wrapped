# Ask transcripts

Real sessions in which an AI answered questions about a wallet's year through production's MCP server
(`https://solana-wrapped-rosy.vercel.app/api/mcp`). `/w/<address>/ask` renders them. Loaded and validated by
`lib/ask/transcripts.ts`.

| File | Wallet | Tool calls |
|---|---|---|
| `5FZfE9ZpV1R5KLdXQkrVsVGwFJrifysCsvZSPmBCftiJ.json` | mihao: history cut at 5,000 transactions on 2026-11-13 | 4 (`get_receipt` ×3, `get_autopsy` ×1) |
| `6rq8QHA89oeaPix1jUP7raHJ9HwNejUVCzwdwmpqcMhe.json` | 6rq8: the full year to 2026-12-15 | 13 (`get_receipt` ×3, `Read` ×8, `explain_field` ×2, one of which returned an error) |

## How they were captured (2026-12-15)

- Claude Code 2.1.322, headless (`claude -p --output-format stream-json --verbose`), model `claude-opus-5-5`.
- A fresh session for each question: no project files, no memory, no other MCP server (`--strict-mcp-config`,
  `--setting-sources ""`, `--no-session-persistence`).
- The only tools were the solana-wrapped MCP server plus Claude Code's `Read`. `Read` is in Claude Code's default
  set, and the 6rq8 runs need it. That receipt is about 100 KB, which is above Claude Code's cap on MCP output, so
  Claude Code saved the tool result to a file and the model read it in chunks. In a first attempt without `Read`,
  all three 6rq8 answers said the receipt could not be read. Those runs are not used.
- Prompt: `My Solana wallet is <address>. <question>`. The three questions:
  - "Where did my money go in 2026?"
  - "Which sale cost me the most, and how do you know?"
  - "Which of my tokens died, and when?"

## What is verbatim

- Verbatim: the prompt, each tool call's name and input, and the final answer (`result.result` of the stream).
- Summarised: tool results, recorded as size, sha256 and the first 240 characters. A full receipt is up to 100 KB.
- Nothing was edited, and every answer was kept.

## How the figures were checked

`lib/ask/figures.ts` maps each figure in an answer to its source: a receipt amount, a limit sentence, or the token
autopsy dataset. `tests/lib/ask/transcripts.test.ts` rebuilds the receipt from `fixtures/report/` and fails if any of
these figures moves.

A few figures are derived. Each was checked by hand:

| Answer | Figure | Source |
|---|---|---|
| mihao, money | about $1,227 | $5,779.34 realized minus $4,552.10 total (`sections[0].realizedPnlUsd`, `extras.pnlTotalUsd`) |
| mihao, money | "+$5.8k" | a rounding of $5,779.34, which the same answer states in full |
| mihao, money | "SOL itself fell 42%" | the receipt's SOL line "**DOWN 42%**: SOL's move, not your chart" |
| mihao, dead tokens | 25 checked, 108 never tested | the receipt's "3 of 25 … of your 25 most traded"; 133 traded (`extras.totals.tokenCount`) minus 25 |
| mihao, dead tokens | first-trade dates for MANDO, CHIMP, PLTR; the $100 / 30-quiet-days rule; `dood` left out | `get_autopsy` (`public/data/token-deaths.v1.json`: `firstSeenDay`, `rule`, `excluded`), not the receipt; the answer says so |
| 6rq8, costliest sale | $887,043 and about $233,567 | a rounding of $887,042.67 (`extras.counterfactuals[11].missedUsd`), and $1,120,609.26 (`extras.sellStats.missedTotalUsd`) minus it |
| 6rq8, dead tokens | 25 checked | the receipt's "2 of 25 … of your 25 most traded" |

No answer states a figure that the receipt or the autopsy dataset does not back.

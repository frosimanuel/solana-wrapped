Source: docs.coingecko.com, fetched 2026-12-01

Note: WebFetch returns summarized pages, so code blocks below are as reported by the fetch tool. Re-check against the live pages before relying on exact flags.

## 1. MCP server variants
Source: https://docs.coingecko.com/ai-integration/mcp-server (also .../claude-code.md)

The docs use "Free (Keyless)" and "Use your API key". They never say "public" or "Analyst".

| Variant | Endpoint | Transport | Auth |
|---|---|---|---|
| Free (keyless) | `https://mcp.api.coingecko.com/mcp` | Streamable HTTP (`/sse` also exists, docs say prefer `/mcp`) | none, shared rate limits |
| Use your API key (remote) | `https://mcp.pro-api.coingecko.com/mcp` | Streamable HTTP (`/sse` fallback) | browser tab to enter key on first connect; in Claude Code run `/mcp` to authenticate |
| Local | npm `@coingecko/coingecko-mcp` | stdio | env vars |

Claude Code commands (verbatim from the page):

```
claude mcp add --transport http \
  coingecko https://mcp.api.coingecko.com/mcp
```
```
claude mcp add --transport http \
  coingecko https://mcp.pro-api.coingecko.com/mcp
```
Local Pro:
```
claude mcp add coingecko \
  -e COINGECKO_PRO_API_KEY=YOUR_API_KEY \
  -e COINGECKO_ENVIRONMENT=pro \
  -- npx -y @coingecko/coingecko-mcp
```
Local Demo:
```
claude mcp add coingecko \
  -e COINGECKO_DEMO_API_KEY=YOUR_API_KEY \
  -e COINGECKO_ENVIRONMENT=demo \
  -- npx -y @coingecko/coingecko-mcp
```
Verify: `claude mcp list`.

Env var names read by the local package: `COINGECKO_PRO_API_KEY`, `COINGECKO_DEMO_API_KEY`, `COINGECKO_ENVIRONMENT` (`pro` or `demo`).

Local `mcpServers` JSON (source: https://raw.githubusercontent.com/coingecko/coingecko-typescript/main/packages/mcp-server/README.md):
```json
{
  "mcpServers": {
    "coingecko_api": {
      "command": "npx",
      "args": ["-y", "@coingecko/coingecko-mcp"],
      "env": {
        "COINGECKO_PRO_API_KEY": "My Pro API Key",
        "COINGECKO_DEMO_API_KEY": "My Demo API Key",
        "COINGECKO_ENVIRONMENT": "pro"
      }
    }
  }
}
```
The same README documents header auth for a self-hosted Streamable HTTP instance of the package (`http://localhost:3000` in its example): headers `x-cg-pro-api-key` and `x-cg-demo-api-key`:
```json
{
  "mcpServers": {
    "coingecko_coingecko_typescript_api": {
      "url": "http://localhost:3000",
      "headers": { "x-cg-pro-api-key": "My Pro API Key" }
    }
  }
}
```
UNVERIFIED: whether the hosted `mcp.pro-api.coingecko.com` accepts the `x-cg-pro-api-key` header. The docs only describe the browser/`/mcp` flow for it. The key-entry flow is not documented as OAuth.

Pro/Analyst key passing: remote hosted = interactive browser entry via `/mcp`; local stdio = `COINGECKO_PRO_API_KEY` env var. No query-param option documented.

Onchain tools: the mcp-server page describes three categories (Real-Time Prices, Market Intelligence, Onchain Analytics: "Token and pool data across DEXes and networks"). It does not name GeckoTerminal, and the individual tool names (pools, OHLCV, wallet trades) are not on the pages fetched. The local package README describes only two generic tools: a docs search tool and a code tool that runs TypeScript SDK code in a sandbox. UNVERIFIED: exact tool names, and whether the tool list differs between free and keyed (the page says keyed gives "access to the full tool set, including premium endpoints on your plan", which implies it does). The page links an "available tools and methods" page that was not in llms.txt and was not fetched.

## 2. Docs MCP
Source: https://docs.coingecko.com/ai-integration/docs-mcp
URL `https://docs.coingecko.com/mcp`, transport http:
```
claude mcp add --transport http \
  coingecko-docs https://docs.coingecko.com/mcp
```
Desktop JSON: `"coingecko-docs": {"command":"npx","args":["mcp-remote","https://docs.coingecko.com/mcp"]}`.

## 3. Agent Skill
Source: https://docs.coingecko.com/ai-integration/agent-skill and .../claude-code.md
- Install: `npx skills add coingecko/skills -g -y` (requires `npm install -g skills` per the page; `npx` may suffice, UNVERIFIED).
- Repo: https://github.com/coingecko/skills
- Location: `-g` = global; the page says "Path varies by agent and OS". Manual alternative: `git clone https://github.com/coingecko/skills.git coingecko-skills` then `mv coingecko-skills ~/.claude/skills/coingecko`. A project-local `.claude/skills/` install is not documented. For project scope, clone into `.claude/skills/coingecko` (inferred, UNVERIFIED), or run without `-g` (UNVERIFIED behaviour).
- Contents: built-in knowledge of the CoinGecko API (endpoints, parameters, common workflows). Page mentions no env vars. It recommends pairing it with the MCP server.

## 4. Rate limits / credits
- Free server: shared rate limits.
- Keyed server: higher limits. "Each tool call the AI makes through MCP triggers one or more API requests, which count toward your plan's rate limit and credits." (mcp-server page)
- No MCP-vs-REST per-call credit costs documented in the pages fetched.
- SDK pages mention 429 handling (`RateLimitError`, `max_retries=2`), nothing numeric.

## Pages that failed
- https://www.npmjs.com/package/@coingecko/coingecko-mcp returned 403. The GitHub README was used instead.
- Not fetched: cli.md, x402.md, the MCP tools list page.

## Recommended `.mcp.json` for this repo

Only the keyed hosted server's header auth and the local stdio server are env-var friendly. The hosted keyed URL's header auth is UNVERIFIED, so the stdio package is the documented path for `${COINGECKO_API_KEY}` substitution.

```json
{
  "mcpServers": {
    "coingecko": {
      "command": "npx",
      "args": ["-y", "@coingecko/coingecko-mcp"],
      "env": {
        "COINGECKO_PRO_API_KEY": "${COINGECKO_API_KEY}",
        "COINGECKO_ENVIRONMENT": "pro"
      }
    },
    "coingecko-docs": {
      "type": "http",
      "url": "https://docs.coingecko.com/mcp"
    }
  }
}
```
Notes:
- If the key is a Demo key, use `COINGECKO_DEMO_API_KEY` and `COINGECKO_ENVIRONMENT: "demo"` instead. UNVERIFIED which tier the key is.
- Alternative (UNVERIFIED header auth on hosted): `{"type":"http","url":"https://mcp.pro-api.coingecko.com/mcp","headers":{"x-cg-pro-api-key":"${COINGECKO_API_KEY}"}}`. Documented flow is `/mcp` interactive auth instead.
- Skill: `npx skills add coingecko/skills -g -y` (global, per docs).

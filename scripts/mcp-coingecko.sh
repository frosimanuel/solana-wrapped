#!/bin/sh
# Starts the CoinGecko MCP server for Claude Code with the Analyst key from the repo's .env.
# The key never appears in .mcp.json or in this file: it is read here at launch time.
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [ -f "$ROOT/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT/.env"
  set +a
fi
: "${COINGECKO_API_KEY:?COINGECKO_API_KEY missing: cp .env.example .env and fill it}"

export COINGECKO_PRO_API_KEY="$COINGECKO_API_KEY"
export COINGECKO_ENVIRONMENT="${COINGECKO_ENVIRONMENT:-pro}"

# npx can take 30-55 s to resolve a package and Claude Code gives an MCP server 30 s to start.
# Reuse the binary already in the npx cache when there is one (same trick as ~/.local/bin/trigger-mcp.sh).
for bin in "$HOME"/.npm/_npx/*/node_modules/.bin/coingecko-mcp*; do
  if [ -x "$bin" ]; then
    exec "$bin" "$@"
  fi
done
exec npx -y @coingecko/coingecko-mcp "$@"

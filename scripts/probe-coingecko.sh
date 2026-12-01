#!/usr/bin/env bash
# Reusable CoinGecko Pro on-chain probe for Solana wallets.
# Usage: COINGECKO_API_KEY=... scripts/probe-coingecko.sh <wallet> [<wallet> ...]
# Writes raw JSON + response headers to ./tmp/cg-probe/NN-<name>.{json,headers}
# The key is read from the environment only; never echoed or written.
set -uo pipefail
: "${COINGECKO_API_KEY:?set COINGECKO_API_KEY in the environment}"
[ "$#" -ge 1 ] || { echo "usage: $0 <wallet> [<wallet> ...]" >&2; exit 2; }

BASE="https://pro-api.coingecko.com/api/v3"
OUT="./tmp/cg-probe"
mkdir -p "$OUT"
N=0

cg() { # cg <name> <path-with-query>
  N=$((N + 1))
  local nn; nn=$(printf %02d "$N")
  local code
  code=$(curl -sS --max-time 30 -o "$OUT/$nn-$1.json" -D "$OUT/$nn-$1.headers" -w '%{http_code}' \
    -H "x-cg-pro-api-key: $COINGECKO_API_KEY" -H "accept: application/json" "$BASE$2")
  echo "$nn $1 HTTP $code $(wc -c < "$OUT/$nn-$1.json") bytes"
  sleep 0.3
}

ts() { # ts YYYY-MM-DD -> unix seconds (UTC), works on macOS and GNU date
  date -u -j -f "%Y-%m-%d %H:%M:%S" "$1 00:00:00" +%s 2>/dev/null || date -u -d "$1" +%s
}

# Wallet trades: 30-day windows (from+to must be sent together, max 30 days)
WINDOWS="2026-11-01 2026-06-01 2026-01-01 2025-12-01 2025-06-01"
for W in "$@"; do
  for D in $WINDOWS; do
    FROM=$(ts "$D"); TO=$((FROM + 29 * 86400))
    cg "trades-${W:0:6}-$D" "/onchain/networks/solana/wallets/$W/trades?from=$FROM&to=$TO&per_page=300"
  done
  FROM=$(ts 2026-11-01); TO=$((FROM + 29 * 86400))
  cg "trades-anom-${W:0:6}" "/onchain/networks/solana/wallets/$W/trades?from=$FROM&to=$TO&per_page=300&include_anomalous=true"
  cg "pnl-${W:0:6}" "/onchain/wallets/$W/pnl?networks=solana"
  cg "balances-${W:0:6}" "/onchain/wallets/$W/balances?networks=solana"
  cg "transfers-${W:0:6}" "/onchain/networks/solana/wallets/$W/transfers?from=$FROM&to=$TO"
done

# Token-level checks: mainstream (WIF), pump.fun graduate; edit to taste
for T in EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm 569Mcff7sfW4C1JryZN67YUYjNfE6zMhX1Sx4co8pump; do
  cg "ohlcv-day-${T:0:6}" "/onchain/networks/solana/tokens/$T/ohlcv/day?limit=365"
  cg "ohlcv-hour-${T:0:6}" "/onchain/networks/solana/tokens/$T/ohlcv/hour?limit=1000"
  cg "token-${T:0:6}" "/onchain/networks/solana/tokens/$T?include_inactive_source=true"
done
cg "simple-price" "/onchain/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"

echo "done: $N calls; raw responses in $OUT"
echo "rate-limit/credit headers seen:"
grep -ihE '^(x-ratelimit|x-cg|ratelimit|retry-after|x-credit)' "$OUT"/*.headers | sort | uniq -c || true

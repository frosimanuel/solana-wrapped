#!/usr/bin/env bash
# Reusable Helius probe for Solana wallets: history depth, 2026 window, token-account filter,
# Parsed Events history and Wallet API balances.
# Usage: HELIUS_API_KEY=... scripts/probe-helius.sh <outdir> <wallet> [<wallet> ...]
# Writes raw response bodies to <outdir>/NN-<name>.json (bodies only, no headers, no URLs).
# The key is read from the environment only; it is passed to curl through a config on stdin
# (not argv) and never echoed or written.
set -uo pipefail
: "${HELIUS_API_KEY:?set HELIUS_API_KEY in the environment}"
[ "$#" -ge 2 ] || { echo "usage: $0 <outdir> <wallet> [<wallet> ...]" >&2; exit 2; }

OUT="$1"; shift
RPC="https://mainnet.helius-rpc.com"
WAPI="https://api.helius.xyz"
mkdir -p "$OUT"
N=0

ts() { # ts YYYY-MM-DD -> unix seconds (UTC), works on macOS and GNU date
  date -u -j -f "%Y-%m-%d %H:%M:%S" "$1 00:00:00" +%s 2>/dev/null || date -u -d "$1" +%s
}

call() { # call <name> <METHOD> <url-without-key> <json-body-or-empty>
  N=$((N + 1))
  local nn; nn=$(printf %02d "$N")
  local sep="?"; case "$3" in *\?*) sep="&" ;; esac
  local url="$3${sep}api-key=$HELIUS_API_KEY"
  local args=(-sS --max-time 90 -o "$OUT/$nn-$1.json" -w '%{http_code} %{time_total}s' -H 'content-type: application/json' -X "$2")
  [ -n "$4" ] && args+=(-d "$4")
  local res
  res=$(printf 'url = "%s"\n' "$url" | curl "${args[@]}" -K - 2>&1)
  echo "$nn $1 HTTP $res $(wc -c < "$OUT/$nn-$1.json" 2>/dev/null) bytes"
  sleep 0.2
}

gtfa() { # gtfa <name> <wallet> <options-json>
  call "$1" POST "$RPC/" "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"getTransactionsForAddress\",\"params\":[\"$2\",$3]}"
}

Y2026=$(ts 2026-01-01)
for W in "$@"; do
  P="${W:0:6}"
  # depth: newest 1000 signatures, no filter
  gtfa "gtfa-sigs-newest-$P" "$W" '{"transactionDetails":"signatures","limit":1000,"sortOrder":"desc"}'
  # 2026 window, signatures only (a full first page means the wallet has more: follow paginationToken)
  gtfa "gtfa-sigs-2026-$P" "$W" "{\"transactionDetails\":\"signatures\",\"limit\":1000,\"sortOrder\":\"asc\",\"filters\":{\"blockTime\":{\"gte\":$Y2026}}}"
  # same window with token accounts that had balance changes (catches airdrops and transfers that do not name the wallet)
  gtfa "gtfa-sigs-2026-tokacc-$P" "$W" "{\"transactionDetails\":\"signatures\",\"limit\":1000,\"sortOrder\":\"asc\",\"filters\":{\"tokenAccounts\":\"balanceChanged\",\"blockTime\":{\"gte\":$Y2026}}}"
  # full transactions, first 100 of 2026 (maxSupportedTransactionVersion 1 is required: v1 transactions exist)
  gtfa "gtfa-full-2026-$P" "$W" "{\"transactionDetails\":\"full\",\"limit\":100,\"sortOrder\":\"asc\",\"encoding\":\"jsonParsed\",\"maxSupportedTransactionVersion\":1,\"filters\":{\"blockTime\":{\"gte\":$Y2026}}}"
  # Parsed Events history (swap summaries) and Wallet API balances
  call "parsed-events-history-$P" POST "$RPC/v1/parsed-events/transaction-history" "{\"address\":\"$W\",\"limit\":100,\"sortOrder\":\"desc\"}"
  call "wallet-api-balances-$P" GET "$WAPI/v1/wallet/$W/balances?limit=100" ""
done

echo "done: $N calls; raw bodies in $OUT"
echo "reminder: grep -rEl '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' \"$OUT\" must print nothing"

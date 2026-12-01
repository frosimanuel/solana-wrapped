---
paths: ["lib/**", "app/api/**", "src/**"]
---

# Data provenance

- Every number shown to the user carries its source: the endpoint, the window, and the cost-basis method where one applies. "Real percentile" means we can show the sample and the method.
- CoinGecko attribution ("Data by CoinGecko") appears on every surface that shows market data, including share cards.
- Every Helius use must be listed and justified in `docs/research/why-both.md`: what CoinGecko could not give us and what we would want from it.
- Cache API responses on disk keyed by (endpoint, params, day) and never re-fetch what is already cached. Cache lives in `data/cache/` (gitignored).
- Never put an API key in client code. `NEXT_PUBLIC_*` variables must never hold a key; CoinGecko and Helius calls happen server-side only.

# CoinGecko brand assets

Official files from the CoinGecko Brand Kit zip ("CG-GT Logos.zip", linked from
https://brand.coingecko.com/resources/brand-kit), downloaded 2026-12-01, copied here unmodified.
Usage rules quoted in `docs/research/coingecko-brand-kit.md` and the decision in `docs/DECISIONS.md` D-015.

- `coingecko-api-lockup.svg`: "CoinGecko API" combination mark, white wordmark, for dark backgrounds.
  Used next to the text "Powered by" wherever data is shown (slides footer, share card, OG image, landing).
- `coingecko-lockup.svg`: plain CoinGecko combination mark, white wordmark, for dark backgrounds. Fallback
  where the API lockup does not fit.

Rules: never recolour, stretch, skew, stack or crop; keep the viewBox ratio; link the logo to
https://www.coingecko.com/en/api/ (the attribution URL constant in `lib/content/attribution.ts`).

- `coingecko-api-lockup-light.svg`: the same "CoinGecko API" combination mark in the kit's light-background
  variant (`CG API/CGAPI-Lockup.svg`, moonnight `#0D1217` wordmark, sha256 `73dc208d...3a531a2`), copied unmodified.
  Used bare on paper slides and on a small paper plate on ink slides (`components/CoinGeckoMark.tsx`). The white
  files above stay for the share card and OG image, which are ink.

/**
 * Public base URL of the deployed app, used as `metadataBase` so the OG and
 * Twitter image URLs are absolute on Vercel. Order: NEXT_PUBLIC_SITE_URL
 * (set by hand), then Vercel's VERCEL_URL (hostname only), then localhost.
 */
export const DEFAULT_SITE_URL = "http://localhost:3000";

export function resolveSiteUrl(env: Readonly<Record<string, string | undefined>>): URL {
  const explicit = env.NEXT_PUBLIC_SITE_URL;
  if (explicit !== undefined && explicit !== "") return new URL(explicit);
  const vercelHost = env.VERCEL_URL;
  if (vercelHost !== undefined && vercelHost !== "") return new URL(`https://${vercelHost}`);
  return new URL(DEFAULT_SITE_URL);
}

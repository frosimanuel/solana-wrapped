// Token names and symbols arrive from untrusted airdrops. Run every one through here before it
// enters a report, the UI, an OG image or a punchline. Output is plain text only.

export const MAX_LABEL_LENGTH = 24;
const FALLBACK_LABEL = "Unnamed token";

// C0/C1 controls, zero-width and joiner characters, LRM/RLM, bidi embeddings/overrides/isolates, BOM.
const INVISIBLE = /[\u0000-\u001F\u007F-\u009F​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;
const SCHEME_URL = /\b[a-z][a-z0-9+.-]*:\/\/\S*/gi;
const WWW_URL = /\bwww\.\S+/gi;
const BARE_DOMAIN =
  /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|io|xyz|net|org|app|fun|gg|co|me|ly|finance|money|site|online|top|click|link|live|club|vip)\b\S*/gi;

export function sanitizeLabel(input: string): string {
  const visible = input.replace(INVISIBLE, "");
  const withoutUrls = visible.replace(SCHEME_URL, " ").replace(WWW_URL, " ").replace(BARE_DOMAIN, " ");
  const collapsed = withoutUrls.replace(/\s+/g, " ").trim();
  if (collapsed === "") return FALLBACK_LABEL;
  const points = [...collapsed];
  if (points.length <= MAX_LABEL_LENGTH) return collapsed;
  return `${points.slice(0, MAX_LABEL_LENGTH - 1).join("")}…`;
}

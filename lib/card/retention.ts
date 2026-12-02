import { REPORT_TTL_SECONDS, SHARE_TTL_SECONDS } from "@/lib/report/constants";

const SECONDS_PER_DAY = 60 * 60 * 24;

/** How long a share link lives: SHARE_TTL_SECONDS (lib/report/constants.ts), 90 days. */
export const SHARE_DAYS = SHARE_TTL_SECONDS / SECONDS_PER_DAY;
/** How long the full report is cached: REPORT_TTL_SECONDS, 7 days. */
export const REPORT_DAYS = REPORT_TTL_SECONDS / SECONDS_PER_DAY;

/** The share page's retention note, in plain words. What a share stores is SharePayload (lib/api/share-card.ts). */
export function retentionCopy(): string {
  return `This link works for ${SHARE_DAYS} days. For that long we keep the short summary behind this card and the wallet address it was made from, and nothing else about you. The full report is kept ${REPORT_DAYS} days; after that, opening it builds it again from fresh data.`;
}

import { formatDuration } from "@/lib/content/format";
import type { CardModel, HeroParts } from "./model";

/**
 * Wave 2 share-loop copy: the card's missed-sale hero and the Post on X text. Every string here is made only from facts
 * the card model already holds (the figure, the multiple, the token, the days); nothing is computed or rounded here.
 */

/** The words under the dollars on a missed-sale card ("$9,672" over "left behind"). Replaces D-072's "12x" hero for `missed`. */
export const MISSED_HERO_LABEL = "left behind";

/** The X post's last sentence on a missed-sale card. A judge is looking at someone else's wallet: no "I", no "my". */
export const X_MISSED_TAIL = "What did you leave?";
/** The X post's last sentence on every other card. */
export const X_OTHER_TAIL = "What's in your wallet?";

/** The X web intent. `text` and `url` are separate params so X appends the link and unfurls it. */
export const X_INTENT_BASE = "https://x.com/intent/post";

/** The share sheet title (Web Share API). */
export const SHARE_TITLE = "A Solana year, wrapped";

/** The three actions under the card, in order (wave 2 brief, item 3). */
export const SHARE_LABEL = "Share";
export const SHARE_WORKING_LABEL = "Making your link...";
export const LINK_COPIED_LABEL = "Link copied";
export const POST_ON_X_LABEL = "Post on X";
export const CHALLENGE_LABEL = "Challenge a friend";
export const MORE_LABEL = "More";
export const DOWNLOAD_IMAGE_LABEL = "Download the image";
export const SHARE_ERROR_TEXT = "We could not make a link just now. Try again in a moment.";

/**
 * The timing clause of the line under the dollars, the what-if slide's own wording (`missedWhen` in
 * lib/slides/view-model.ts): "5 days before it went 12x", "the same day it went 12x", "before it went 12x" with no peak date.
 */
export function missedWhenClause(multiple: string, daysBetween: number | undefined): string {
  const went = `it went ${multiple}`;
  if (daysBetween === undefined || !Number.isFinite(daysBetween)) return `before ${went}`;
  const days = formatDuration(daysBetween);
  if (days === "less than a day") return `the same day ${went}`;
  return `${days} before ${went}`;
}

/** "Sold MIHAO 5 days before it went 12x." A sale split across days says "Sold part of MIHAO ..." (D-037). */
export function missedHeroLine(symbol: string, multiple: string, daysBetween: number | undefined, isSplit: boolean): string {
  const what = isSplit ? `part of ${symbol}` : symbol;
  return `Sold ${what} ${missedWhenClause(multiple, daysBetween)}.`;
}

/** The card's big line as one sentence: "$339 profit on BONK, 3x what you paid"; a figure-less hero is its words. */
export function heroSentence(hero: HeroParts): string {
  return hero.figure === null ? hero.rest : `${hero.figure} ${hero.rest}`;
}

function withStop(text: string): string {
  const clean = text.trim();
  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
}

/**
 * The Post on X text, built only from strings on the card (wave 2, item 3):
 * - a missed sale: its line, then the dollars and their label, then the question
 *   ("Sold MIHAO 5 days before it went 12x. $9,672 left behind. What did you leave?");
 * - any other card: its big line, then "What's in your wallet?".
 * No first person: a judge is often looking at someone else's wallet.
 */
export function xPostText(model: Pick<CardModel, "headline" | "hero">): string {
  const hero = model.hero;
  if (hero !== null && hero.line !== undefined) {
    return `${withStop(hero.line)} ${withStop(heroSentence(hero))} ${X_MISSED_TAIL}`;
  }
  const headline = hero === null ? model.headline : heroSentence(hero);
  return `${withStop(headline)} ${X_OTHER_TAIL}`;
}

/** The X web intent for the text and the link. */
export function xIntentHref(text: string, url: string): string {
  return `${X_INTENT_BASE}?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
}

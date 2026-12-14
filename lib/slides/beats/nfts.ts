/**
 * NFTS: how many NFTs the wallet holds now, and the verified collection that shows up most. Pure; null means skip.
 * It claims nothing about when an NFT arrived or left (DAS carries neither), so no "collected", "let go" or value.
 */
import { formatCount, truncateDisplay } from "@/lib/content/format";
import type { SelectedPunchline } from "@/lib/content/types";
import type { ReportExtras } from "@/lib/report/extras-schema";
import { NFTS_PUNCHLINES } from "@/lib/slides/copy";
import { NFTS_MIN_HELD } from "@/lib/slides/deck-shape";
import { maskSlurs } from "@/lib/content/ticker-guard";
import { longDay } from "./shared";

/** Longest collection name the punchline carries: with a 1,284 count every variant stays under 90 characters (voice rule 9). */
export const NFTS_NAME_MAX = 25;

export interface NftsBeat {
  readonly count: number;
  readonly compressed: number;
  readonly collections: number;
  readonly top: { readonly name: string; readonly count: number } | null;
  /** "December 14", the day the count was read (year only when it is not 2026). */
  readonly asOfLabel: string;
  readonly punchline: SelectedPunchline;
}

/**
 * A link or a bare domain in a collection name ("Visit claim-sol.xyz", "t.me/bot"). DAS "verified" only means the
 * collection's own authority signed, so a spam drop can be the top verified collection and carry a phishing link as its
 * name. Such a name is never shown: the screen falls back to the plain count.
 */
const LINK_IN_NAME = /https?:|www\.|[a-z0-9-]\.[a-z]{2,}(?:\/|\b)/i;

/** The collection name as the screen may show it, or null when it looks like a link. Slurs are masked (D-061). */
export function showableCollectionName(name: string): string | null {
  if (LINK_IN_NAME.test(name)) return null;
  return maskSlurs(name);
}

function fill(template: string, values: Readonly<Record<string, string>>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

function punchlineFor(count: number, top: NftsBeat["top"], largestCollection: number): SelectedPunchline {
  const isTopShort = top !== null && top.count < count;
  const isTopEverything = top !== null && top.count === count;
  const isAllDifferent = top === null && largestCollection <= 1;
  const values = {
    count: formatCount(count),
    topCount: top === null ? "" : formatCount(top.count),
    collection: top === null ? "" : truncateDisplay(top.name, NFTS_NAME_MAX),
  };
  let id = "nfts-plain";
  let template: string = NFTS_PUNCHLINES.plain;
  if (isTopShort) {
    id = "nfts-some-of-them";
    template = NFTS_PUNCHLINES.someOfThem;
  } else if (isTopEverything) {
    id = "nfts-all-of-them";
    template = NFTS_PUNCHLINES.allOfThem;
  } else if (isAllDifferent) {
    id = "nfts-all-different";
    template = NFTS_PUNCHLINES.allDifferent;
  }
  return { id, text: fill(template, values), tone: "neutral", priority: 1, isFallback: false, pool: "nfts" };
}

export function buildNfts(extras: ReportExtras | undefined): NftsBeat | null {
  const nfts = extras?.nfts;
  if (nfts === undefined || nfts.count < NFTS_MIN_HELD) return null;
  const shownName = nfts.topCollection === undefined ? null : showableCollectionName(nfts.topCollection.name);
  const top = nfts.topCollection === undefined || shownName === null ? null : { name: shownName, count: nfts.topCollection.count };
  return {
    count: nfts.count,
    compressed: nfts.compressed,
    collections: nfts.collections,
    top,
    asOfLabel: longDay(nfts.asOf),
    punchline: punchlineFor(nfts.count, top, nfts.largestCollection),
  };
}

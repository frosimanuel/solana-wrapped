/**
 * The share URLs, in one place (R2-06): the share page, its 1200x630 link-preview image (the `opengraph-image` file
 * convention) and the 1080x1350 portrait poster (`app/s/[shareId]/poster-image/route.ts`). There is no `/poster`
 * route: every caller builds the poster URL here.
 */
export function sharePagePath(shareId: string): string {
  return `/s/${encodeURIComponent(shareId)}`;
}

export function shareOgImagePath(shareId: string): string {
  return `${sharePagePath(shareId)}/opengraph-image`;
}

export function sharePosterPath(shareId: string): string {
  return `${sharePagePath(shareId)}/poster-image`;
}

/** W1.4: the receipt file of one wallet's report (`app/api/receipt/[address]/route.ts`, PR #7): markdown or JSON. */
export function receiptPath(address: string, format: "md" | "json"): string {
  return `/api/receipt/${encodeURIComponent(address)}?format=${format}`;
}

/** The deck's card screen for one wallet, where the receipt block lives (`at` is the deck's screen parameter). */
export function cardScreenPath(address: string): string {
  return `/w/${encodeURIComponent(address)}?at=card`;
}

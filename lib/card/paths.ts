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

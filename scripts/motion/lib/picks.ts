/**
 * Variant picks. Prompts name a still by its base id ("gift-first"); picks.json says which variant letter won
 * ("gift-first": "b"). A reference that already ends in -<letter> is used as written. Default pick is "a".
 */
export type Picks = Readonly<Record<string, string>>;

export function resolveStillId(id: string, picks: Picks): string {
  if (/-[a-d]$/.test(id)) return id;
  return `${id}-${picks[id] ?? "a"}`;
}

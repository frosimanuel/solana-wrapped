import { FIELDS, SLIDE_FIELD, SLIDE_ORDER, type FieldName, type FieldSpec } from "@/lib/design/fields";

const FALLBACK_ORDER: readonly FieldName[] = SLIDE_ORDER.map((key) => SLIDE_FIELD[key]);

function isSlideKey(id: string): id is keyof typeof SLIDE_FIELD {
  return Object.prototype.hasOwnProperty.call(SLIDE_FIELD, id);
}

/**
 * The field of a slide. Deck ids come from SLIDE_FIELD. An id the palette does not know (tests, future screens) takes
 * the palette in deck order by position, so neighbors still differ.
 */
export function fieldFor(slideId: string, index: number): FieldName {
  if (isSlideKey(slideId)) return SLIDE_FIELD[slideId];
  const fallback = FALLBACK_ORDER[index % FALLBACK_ORDER.length];
  return fallback === undefined ? "night" : fallback;
}

export function specFor(name: FieldName): FieldSpec {
  return FIELDS[name];
}

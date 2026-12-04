/** PERSONA: the archetype card's title as a beat (docs/design/story-arc.md 3.x). Never skipped: the Quiet One is the fallback. */
import { pickArchetype, type ArchetypeId, type ArchetypeInput } from "@/lib/slides/archetype";

export interface PersonaBeat {
  readonly setup: string;
  readonly id: ArchetypeId;
  readonly title: string;
  /** The title in capitals. Longer than a token hero: check against the type scale. */
  readonly hero: string;
  /** "Why: ..." built from the numbers that triggered the rule. */
  readonly why: string;
}

export function buildPersona(input: ArchetypeInput): PersonaBeat {
  const picked = pickArchetype(input);
  return {
    setup: "So, who were you this year?",
    id: picked.id,
    title: picked.title,
    hero: picked.title.toUpperCase(),
    why: picked.why,
  };
}

import { Row, SlideFrame, Spec } from "@/components/slides/SlideFrame";
import type { IntroSlide as View } from "@/lib/slides/view-model";

/** The dead-token clause of the teaser, the one phrase that gets the accent highlighter (docs/design/screens.md slide 1). */
const DEAD_CLAUSE = /(\d+ of (?:them|the top \d+) didn.t make it\.?|all still trading\.?)$/;

export function splitTeaser(teaser: string): { readonly lead: string; readonly clause: string } {
  const match = DEAD_CLAUSE.exec(teaser);
  if (match === null) return { lead: teaser, clause: "" };
  return { lead: teaser.slice(0, match.index), clause: match[1] ?? "" };
}

export function IntroSlide({ view }: { readonly view: View }): React.JSX.Element {
  const d = view.data;
  const teaser = d ? splitTeaser(d.teaser) : null;
  return (
    <SlideFrame view={{ ...view, punchlines: [] }}>
      {d && teaser ? (
        <>
          <p className="text-[40px] leading-[1] font-extrabold tracking-[-0.03em]">
            {teaser.lead}
            {teaser.clause === "" ? null : <mark className="box-decoration-clone bg-accent px-0.5 text-ink">{teaser.clause}</mark>}
          </p>
          <Spec>
            <Row label="Period" value={d.period} />
            <Row label="Wallet" value={d.shortAddress} />
          </Spec>
        </>
      ) : null}
    </SlideFrame>
  );
}

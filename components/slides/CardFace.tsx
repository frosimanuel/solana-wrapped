import { cardTokensText, TOKENS_LINE_SHORT_MAX_CHARS, type CardLine, type CardModel } from "@/lib/card/model";
import { BEATS } from "@/lib/motion/beats";
import { atStyle } from "@/lib/motion/delays";

/**
 * The face is 4:5 and as tall as the screen allows: motion.md section 6, slide 7. 310 is measured in the browser
 * (frame check, lane V4): the slide body ends 106 px above the bottom on a phone and 138 px on desktop, and the face
 * needs the title row, the 24 px gaps and the 48 px Share button above that line. At 812 tall it is 409 (327 wide),
 * at 667 it is 357. Share stays above the fold.
 */
const FACE_MAX_PX = 409;
const FACE_CHROME_PX = 310;
const FACE_HEIGHT = `min(${FACE_MAX_PX}px, calc(100dvh - ${FACE_CHROME_PX}px))`;

/** The box the face lives in. The turn wrapper takes it, the face fills it, so the turn rotates a box of the final size. */
export const CARD_FACE_BOX = { aspectRatio: "4 / 5", height: FACE_HEIGHT, maxWidth: "100%" } as const satisfies React.CSSProperties;

/**
 * Fit classes for the turn box, measured by lane F2 (docs/design/v2-exit.md M1, m8). The box height above is right at
 * 812 tall. Under 720 tall (375x667) the face plus Share overflowed the body by 36 px, so the face gives up 40 px more.
 * On desktop at 800 tall the body is 18 px short, so under 860 tall the face gives up the same 18 px (plus 4 spare).
 */
export const CARD_FACE_FIT_CLASS =
  "[@media(max-height:720px)]:max-h-[calc(100dvh-350px)] [@media(min-width:768px)_and_(max-height:859px)]:max-h-[calc(100dvh-412px)]";

/** The share image sets the hero by length (lib/card/render.tsx `heroSize`); here the same ladder on the type scale. */
function headlineClass(text: string): string {
  if (text.length <= 5) return "text-display [@media(max-height:720px)]:text-headline";
  if (text.length <= 10) return "text-headline";
  return "text-body";
}

function Line({ line }: { readonly line: CardLine }): React.JSX.Element {
  return <li className="border-t border-line py-2 text-meta font-semibold">{line.text}</li>;
}

/**
 * A DOM render of the card model (`lib/card/model.ts`): the same headline, sentence, lines, tokens, period, handle and
 * attribution that `lib/card/render.tsx` draws into the share image, laid out for the phone. The one accent block sits
 * above the figure, as on the image. Flat ink, radius 0, no gradient, no shadow.
 */
export function CardFace({ model }: { readonly model: CardModel }): React.JSX.Element {
  const hasMoment = model.bestMoment !== null;
  const tokens = cardTokensText(model);
  const tokensShort = cardTokensText(model, TOKENS_LINE_SHORT_MAX_CHARS);
  const hasShortTokens = tokens !== null && tokensShort !== null && tokensShort !== tokens;
  const kicker = model.handle === "" ? "Solana Wrapped" : `Solana Wrapped / ${model.handle}`;
  return (
    <section
      aria-label="Your card"
      className="flex h-full w-full flex-col overflow-hidden border border-line bg-bg px-5 py-4 text-text [@media(max-height:720px)]:px-4 [@media(max-height:720px)]:py-3"
    >
      <div className="flex flex-col gap-0.5 border-b border-line pb-2 text-label font-semibold tracking-[0.08em] uppercase">
        <span className="whitespace-nowrap">{kicker}</span>
        <span className="whitespace-nowrap">{model.period}</span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-center gap-3">
        <div aria-hidden="true" className="h-1.5 w-12 bg-accent" />
        <p
          data-testid="card-face-headline"
          className={`${headlineClass(model.headline)} font-extrabold whitespace-nowrap tabular-nums`}
        >
          {model.headline}
        </p>
        <p
          data-testid="card-face-label"
          data-m="fade"
          style={atStyle(BEATS.card.labelStartMs, BEATS.card.labelFadeMs)}
          className="text-body leading-[1.25]"
        >
          {model.label}
        </p>
        {hasMoment ? <p className="text-meta">{model.bestMoment}</p> : null}
        {model.lines.length === 0 ? null : (
          <ul className="flex flex-col [@media(max-height:720px)]:hidden">
            {model.lines.slice(0, hasMoment ? 1 : 2).map((line) => (
              <Line key={line.text} line={line} />
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-1 border-t border-line pt-2 text-label font-semibold">
        {tokens === null ? null : (
          <p className={`tracking-[0.08em] uppercase${hasShortTokens ? " [@media(max-height:720px)]:hidden" : ""}`}>{tokens}</p>
        )}
        {hasShortTokens ? <p className="hidden tracking-[0.08em] uppercase [@media(max-height:720px)]:block">{tokensShort}</p> : null}
        <p>{model.attribution}</p>
      </div>
    </section>
  );
}

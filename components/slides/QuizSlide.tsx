"use client";

import "./quiz.css";
import { useState } from "react";
import { useBeat } from "@/components/stage/use-beat";
import { ClipBand, clipFor } from "@/components/motion/ClipBand";
import { useMotionPreference } from "@/components/stage/use-motion-preference";
import type { QuizSlide as View } from "@/lib/slides/view-model";
import { TokenLabel } from "@/components/kit/TokenLabel";

const OPTIONS_IN_MS = 450;
const LAND_MS = 200;

type OptionState = "open" | "correct" | "wrong" | "idle";

function landStyle(visible: boolean, settled: boolean, delayMs: number): React.CSSProperties {
  return {
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0)" : "translateY(0.75rem)",
    transition: settled ? "none" : `opacity ${LAND_MS}ms var(--arrival-ease) ${delayMs}ms, transform ${LAND_MS}ms var(--arrival-ease) ${delayMs}ms`,
  };
}

function optionState(revealed: boolean, index: number, correctIndex: number, picked: number | null): OptionState {
  if (!revealed) return "open";
  if (index === correctIndex) return "correct";
  if (index === picked) return "wrong";
  return "idle";
}


/** The quiz's generated clip, or null until it ships. */
const QUIZ_CLIP = clipFor("quiz");
/**
 * QUIZ, pink field, interactive (wave-c.md 2.2). Setup: the short line and the question. Beat: the options rise in. The
 * answer is the hero and stays hidden until the viewer commits: a tap on an option picks it (the choice is final) and
 * reveals the real answer with a right or wrong line; a tap anywhere else settles the screen, which reveals the answer
 * without a verdict. The next tap then advances (the shell). Options carry data-no-advance, so the shell never reads a pick
 * as "next"; once the answer shows they carry data-advance-tap instead, so a tap on a spent option advances too (R4a). With reduced motion the screen mounts settled but does not spoil the answer: it waits for a pick.
 * R1-08 (critic round 1): the answer used to land in its own block under the options, below the More cue at 375x667.
 * It now lands inside the right option (that option fills with ink, and an exact figure such as "471" for a "300 to
 * 499" chip sits at its end), so the answer is where the eye already is, with nothing to scroll to.
 */
export function QuizSlide({ view }: { readonly view: View }): React.JSX.Element | null {
  const { phase, settled, active, requestSettle } = useBeat({ autoSettle: false });
  const { reduced } = useMotionPreference();
  const [picked, setPicked] = useState<number | null>(null);
  const d = view.data;
  if (d === null) return null;

  const revealed = picked !== null || (settled && !reduced);
  const optionsShown = settled || phase !== "setup";
  const verdict = picked === null ? null : picked === d.correctIndex ? "right" : "wrong";
  // A range chip ("300 to 499") gets the exact figure beside it; a chip that already is the answer ("WIF") is enough.
  const answerIsLabel = d.options[d.correctIndex] === d.answer;

  function pick(index: number): void {
    if (picked !== null || revealed) return;
    setPicked(index);
    requestSettle();
  }

  return (
    <div className="relative flex min-h-full flex-1 flex-col justify-center-safe gap-4">
      <p className="type-tag">{view.setup}</p>
      <h2 className="type-headline quiz-question">{d.question}</h2>
      {/* The coin toss (motion-objects.md screen 2): between the question and the answers, in the space they leave. */}
      <ClipBand asset={QUIZ_CLIP} active={active} testId="quiz-clip" className="min-h-0 -mt-4" />
      <div
        data-part="options"
        role="group"
        aria-label="Answers"
        className="flex flex-col gap-3"
        style={landStyle(optionsShown, settled, 0)}
      >
        {d.options.map((option, i) => {
          const state = optionState(revealed, i, d.correctIndex, picked);
          const isAnswer = state === "correct";
          const showsExact = isAnswer && !answerIsLabel;
          return (
            <button
              key={`${i}-${option}`}
              type="button"
              data-option=""
              data-no-advance={revealed ? undefined : ""}
              data-advance-tap={revealed ? "" : undefined}
              data-state={state}
              aria-disabled={revealed ? true : undefined}
              className="quiz-option"
              style={{ transitionDelay: `${i * (OPTIONS_IN_MS / d.options.length)}ms` }}
              onClick={() => pick(i)}
            >
              <span className="min-w-0 break-words" data-part={isAnswer && answerIsLabel ? "answer" : undefined}>
                <TokenLabel text={option} />
              </span>
              {showsExact ? (
                <span data-part="answer" className="quiz-exact ml-auto tabular-nums">
                  {d.answer}
                </span>
              ) : null}
              {state === "correct" ? <span aria-hidden="true" className="quiz-mark">&#10003;</span> : null}
              {state === "correct" ? <span className="sr-only">Correct answer</span> : null}
              {state === "wrong" ? <span aria-hidden="true" className="quiz-mark">&#10005;</span> : null}
              {state === "wrong" ? <span className="sr-only">Your pick</span> : null}
            </button>
          );
        })}
      </div>
      {/* The screen is centered, so a line that appeared out of nothing pushed the question and the options up (jitter
          lane). An invisible copy of the longer verdict holds that space from the first frame; the live verdict lands in
          the same grid cell, so the reveal moves nothing. The answer itself is in the right option (R1-08). */}
      <div className="grid">
        <div aria-hidden="true" data-part="answer-space" data-keep-clear="" className="invisible grid [grid-area:1/1]">
          <p className="type-sentence [grid-area:1/1]">{d.rightLine}</p>
          <p className="type-sentence [grid-area:1/1]">{d.wrongLine}</p>
        </div>
        <div aria-live="polite" className="flex flex-col gap-3 [grid-area:1/1]">
          {revealed ? <p className="sr-only">{`The answer: ${d.answer}`}</p> : null}
          {verdict === null ? null : (
            <p data-result={verdict} className="type-sentence">
              {verdict === "right" ? d.rightLine : d.wrongLine}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

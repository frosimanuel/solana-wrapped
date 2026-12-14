// buildPrompt: a ready-to-paste question set that keeps an assistant inside the receipt. The preamble is fixed wording; the
// receipt itself follows as the markdown document, whose amounts table names the field behind every number.
import { toMarkdown } from "./markdown";
import type { Receipt } from "./types";

export const PROMPT_PREAMBLE =
  "Answer only from this receipt. Cite the field name for every number. If the receipt does not answer a question, say so and name what is missing.";

export const PROMPT_QUESTIONS: readonly string[] = [
  "What did I miss by selling too early, and what did I win?",
  "Which of my tokens died, and when did each one stop trading?",
  "What was my best decision of the year, and what was my worst?",
  "What would simply holding SOL have paid, next to what I actually did?",
  "Where does this receipt have gaps in coverage, and which answers above could they change?",
  "Going only by this receipt, what is one thing I should do differently next year?",
];

export function buildPrompt(receipt: Receipt): string {
  const questions = PROMPT_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join("\n");
  return `${PROMPT_PREAMBLE}\n\n${questions}\n\n---\n\n${toMarkdown(receipt)}`;
}

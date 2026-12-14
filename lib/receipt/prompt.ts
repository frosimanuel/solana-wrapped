// buildPrompt: a ready-to-paste question set that keeps an assistant inside the receipt. The preamble is fixed wording; the
// receipt itself follows as the markdown document, whose amounts table names the field behind every number. The words of
// both come from lib/receipt/i18n.ts, so a Spanish receipt carries a Spanish prompt.
import { DEFAULT_LOCALE, receiptStrings, type Locale } from "./i18n";
import { toMarkdown } from "./markdown";
import type { Receipt } from "./types";

export const PROMPT_PREAMBLE: string = receiptStrings(DEFAULT_LOCALE).prompt.preamble;

export const PROMPT_QUESTIONS: readonly string[] = receiptStrings(DEFAULT_LOCALE).prompt.questions;

export function buildPrompt(receipt: Receipt, locale: Locale = DEFAULT_LOCALE): string {
  const { preamble, questions } = receiptStrings(locale).prompt;
  const numbered = questions.map((q, i) => `${i + 1}. ${q}`).join("\n");
  return `${preamble}\n\n${numbered}\n\n---\n\n${toMarkdown(receipt, locale)}`;
}

// Questions a plan can't answer itself, e.g. which page holds a UI kit page that wasn't found. The plan gives each a
// stable ID and a safe default, and is made again with the user's answers (decisions), so going back or answering
// only plans again.

export type QuestionOption = { value: string; label: string };

export type Question = {
  /** Stable across plans, e.g. `missing-page:Dialog`, so an answer is kept when the plan is made again. */
  id: string;
  /** What kind of question it is, so the UI can show questions of a kind together, e.g. `missing-page`. */
  kind: string;
  title: string;
  options: QuestionOption[];
  /** Whether more than one option can be chosen. */
  multiple: boolean;
  /** What the plan does without an answer, always the safe choice. */
  default: string[];
};

/** Answers by question ID: the values of the options chosen. */
export type Decisions = Record<string, string[]>;

/** The value of the option that skips, e.g. leaves a page out. */
export const SKIP = 'skip';

/**
 * The answer to a question: the decision if its values are among the options, or else the default. An answer from
 * the UI isn't type checked, so it's checked here.
 */
export function answerTo(question: Question, decisions: Decisions): string[] {
  const answer = decisions[question.id];
  const values = new Set(question.options.map((option) => option.value));
  return Array.isArray(answer) &&
    answer.length > 0 &&
    (question.multiple || answer.length === 1) &&
    answer.every((value) => typeof value === 'string' && values.has(value))
    ? answer
    : question.default;
}

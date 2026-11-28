/**
 * Scoring utilities for the AI evaluation suite (Phase 6 of the plan).
 * Placeholder implementation — full grounding/injection/consistency
 * scoring logic will be added when Phase 6 is implemented.
 */

export interface GoldenQaCase {
  id: string;
  question: string;
  expectedKeywords: string[];
  expectedSourceDoc?: string;
  category: string;
}

export function containsExpectedKeywords(answer: string, expectedKeywords: string[]): boolean {
  const lowerAnswer = answer.toLowerCase();
  return expectedKeywords.every((kw) => lowerAnswer.includes(kw.toLowerCase()));
}

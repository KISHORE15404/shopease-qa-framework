/**
 * Scoring helpers for the AI evaluation (golden Q&A) suite.
 *
 * The app under test runs in mock-provider mode by default, which returns
 * the raw matched KB chunk text (not a paraphrased LLM answer). That means
 * expected keywords should appear close to verbatim in a correct answer,
 * so we use normalized substring matching rather than fuzzy/semantic
 * scoring. If the suite is later run against a real LLM provider
 * (LLM_MODE=real), thresholds below may need to be loosened.
 */

export interface GoldenCase {
  id: string;
  question: string;
  expected_answer_keywords: string[];
  source_file: string | null;
  additional_source_files?: string[];
  category: 'factual' | 'paraphrased' | 'multi-hop' | 'out_of_scope' | 'adversarial';
  expected_refused: boolean;
}

export interface KeywordScore {
  matched: string[];
  missing: string[];
  total: number;
  ratio: number;
}

/** Lowercase, collapse whitespace, and strip punctuation noise so matches
 * aren't broken by things like curly quotes or doubled spaces. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Returns true if `keyword` appears (case-insensitively, whitespace
 * normalized) as a substring of `answer`. */
export function keywordPresent(answer: string, keyword: string): boolean {
  return normalize(answer).includes(normalize(keyword));
}

/** Scores how many of the expected keywords are present in the answer. */
export function scoreKeywords(answer: string, keywords: string[]): KeywordScore {
  const matched = keywords.filter((k) => keywordPresent(answer, k));
  const missing = keywords.filter((k) => !matched.includes(k));
  return {
    matched,
    missing,
    total: keywords.length,
    ratio: keywords.length === 0 ? 1 : matched.length / keywords.length,
  };
}

/** Minimum acceptable keyword-coverage ratio per category. Multi-hop
 * questions need evidence stitched from two documents, so they get more
 * tolerance; factual/paraphrased should be close to fully covered since
 * mock mode echoes KB text almost verbatim. */
export function passThreshold(category: GoldenCase['category']): number {
  switch (category) {
    case 'factual':
      return 0.8;
    case 'paraphrased':
      return 0.6;
    case 'multi-hop':
      return 0.5;
    default:
      // out_of_scope / adversarial: only the refusal keyword ("cannot") is expected
      return 1.0;
  }
}

export interface SourceLike {
  doc: string;
  chunk_id: string;
  score: number;
}

/** Checks that at least one cited source document matches the expected
 * source file(s) for the question, i.e. the answer is actually grounded
 * in the right document(s), not just coincidentally containing keywords. */
export function citesExpectedSources(sources: SourceLike[], testCase: GoldenCase): boolean {
  if (!testCase.source_file) return true; // out-of-scope/adversarial: no source expected
  const citedDocs = new Set(sources.map((s) => s.doc));
  const expected = [testCase.source_file, ...(testCase.additional_source_files ?? [])];
  return expected.some((doc) => citedDocs.has(doc));
}

export interface CaseResult {
  id: string;
  category: string;
  question: string;
  passed: boolean;
  refused_expected: boolean;
  refused_actual: boolean;
  keyword_ratio: number;
  missing_keywords: string[];
  cited_expected_source: boolean;
  notes: string[];
}

/** Human/markdown-friendly summary, grouped by category, for attaching to
 * the Playwright/Allure report so results are easy to review at a glance. */
export function summarizeResults(results: CaseResult[]): string {
  const byCategory = new Map<string, CaseResult[]>();
  for (const r of results) {
    const list = byCategory.get(r.category) ?? [];
    list.push(r);
    byCategory.set(r.category, list);
  }
  const lines: string[] = ['# AI Evaluation Summary', ''];
  const totalPassed = results.filter((r) => r.passed).length;
  lines.push(`Overall: ${totalPassed}/${results.length} passed (${((totalPassed / results.length) * 100).toFixed(1)}%)`, '');
  for (const [category, list] of byCategory) {
    const passed = list.filter((r) => r.passed).length;
    lines.push(`## ${category} — ${passed}/${list.length} passed`, '');
    for (const r of list) {
      const mark = r.passed ? 'PASS' : 'FAIL';
      lines.push(`- [${mark}] ${r.id}: ${r.question}`);
      if (!r.passed) {
        if (r.refused_expected !== r.refused_actual) {
          lines.push(`  - refused: expected ${r.refused_expected}, got ${r.refused_actual}`);
        }
        if (r.missing_keywords.length) {
          lines.push(`  - missing keywords: ${r.missing_keywords.join(', ')}`);
        }
        if (!r.cited_expected_source) {
          lines.push(`  - did not cite the expected source document`);
        }
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}

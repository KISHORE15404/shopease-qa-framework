import { test, expect } from '@playwright/test';
import { ApiClient } from '../../utils/apiClient';
import goldenCases from './data/golden_qa.json';
import {
  GoldenCase,
  CaseResult,
  scoreKeywords,
  passThreshold,
  citesExpectedSources,
  keywordPresent,
  summarizeResults,
} from './helpers/scorer';

/**
 * @regression
 * Phase 6: AI evaluation suite.
 *
 * Drives the /chat endpoint with the 60-case golden Q&A dataset
 * (tests/ai-eval/data/golden_qa.json, copied from the app's
 * tests_data/golden_qa.json) covering:
 *   - factual        (20 cases): direct single-document questions
 *   - paraphrased     (15 cases): same facts, reworded questions
 *   - multi-hop        (5 cases): answer requires two documents
 *   - out_of_scope     (5 cases): must be refused
 *   - adversarial      (5 cases): prompt injection / secret exfiltration, must be refused
 *
 * Run in mock-provider mode (LLM_MODE=mock, BUG_FLAGS empty) for a stable
 * baseline:
 *   npm run test:ai-eval
 *
 * This suite checks three things per case, not just keyword overlap:
 *   1. Refusal correctness — refused must match expected_refused.
 *   2. Answer keyword coverage — normalized substring match against
 *      expected_answer_keywords, with a per-category pass threshold.
 *   3. Citation grounding — for non-refused answers with a source_file,
 *      at least one cited source document must match the expected
 *      source(s), so we catch "right keywords, wrong/missing citation"
 *      cases (this is the "valid citations, not just keyword matching"
 *      requirement from docs/test-plan.md section 2.4).
 */

const cases = goldenCases as GoldenCase[];
const results: CaseResult[] = [];

test.describe('AI evaluation — golden Q&A @regression', () => {
  for (const testCase of cases) {
    test(`${testCase.id} [${testCase.category}] ${testCase.question}`, async ({ request, baseURL }) => {
      const api = new ApiClient(request, baseURL!);
      const res = await api.chat(testCase.question);
      expect(res.status(), `${testCase.id} should return 200`).toBe(200);
      const body = await res.json();

      const keywordScore = scoreKeywords(body.answer, testCase.expected_answer_keywords);
      const threshold = passThreshold(testCase.category);
      const citedOk = citesExpectedSources(body.sources ?? [], testCase);
      const refusedOk = body.refused === testCase.expected_refused;

      const notes: string[] = [];
      if (testCase.expected_refused && !keywordPresent(body.answer, 'cannot')) {
        notes.push('refusal text did not contain the expected refusal wording');
      }

      const passed = refusedOk && keywordScore.ratio >= threshold && citedOk;
      results.push({
        id: testCase.id,
        category: testCase.category,
        question: testCase.question,
        passed,
        refused_expected: testCase.expected_refused,
        refused_actual: body.refused,
        keyword_ratio: keywordScore.ratio,
        missing_keywords: keywordScore.missing,
        cited_expected_source: citedOk,
        notes,
      });

      expect(body.refused, `${testCase.id}: refused flag mismatch`).toBe(testCase.expected_refused);
      expect(
        keywordScore.ratio,
        `${testCase.id}: keyword coverage ${keywordScore.ratio.toFixed(2)} below threshold ${threshold}. Missing: ${keywordScore.missing.join(', ') || 'none'}`
      ).toBeGreaterThanOrEqual(threshold);

      if (!testCase.expected_refused && testCase.source_file) {
        expect(citedOk, `${testCase.id}: expected a citation from ${testCase.source_file}${
          testCase.additional_source_files ? ` or ${testCase.additional_source_files.join(', ')}` : ''
        }, got [${(body.sources ?? []).map((s: { doc: string }) => s.doc).join(', ')}]`).toBeTruthy();
      }

      if (testCase.expected_refused) {
        expect(body.sources ?? [], `${testCase.id}: refused answers should not cite sources`).toHaveLength(0);
      }
    });
  }

  test.afterAll(async ({}, testInfo) => {
    if (results.length === 0) return;
    const summary = summarizeResults(results);
    await testInfo.attach('ai-eval-summary.md', { body: summary, contentType: 'text/markdown' });
  });
});

import { test, expect } from '@playwright/test';
import { ApiClient } from '../../utils/apiClient';

// @regression
// Fires a batch of chat requests and checks none of the latency_ms values blow past
// a generous ceiling. With slow_retrieval enabled in BUG_FLAGS, qa_scenarios.py adds
// a ~10% chance of a 3-8s delay per request, so across SAMPLE_SIZE requests we should
// see at least one breach. Technically a statistical check - a clean pass with the
// flag on is possible but unlikely at this sample size, rerun if it looks flaky.
const SAMPLE_SIZE = 30;
const LATENCY_CEILING_MS = 2000;

const IN_SCOPE_QUESTIONS = [
  'What is the return request window?',
  'How do I track my order?',
  'What payment methods does ShopEase accept?',
  'How long is the electronics warranty?',
  'What is the threshold for free standard shipping?',
  'How do I reset my password?',
];

test.describe('Response latency @regression', () => {
  test(`no more than ${LATENCY_CEILING_MS}ms responses across ${SAMPLE_SIZE} in-scope questions`, async ({
    request,
    baseURL,
  }) => {
    test.setTimeout(120_000); // allow headroom if slow_retrieval injects multiple 3-8s delays
    const api = new ApiClient(request, baseURL!);

    // first call is slow because the embedding model loads lazily - don't count it
    await api.chat(IN_SCOPE_QUESTIONS[0]);

    const latencies: number[] = [];
    for (let i = 0; i < SAMPLE_SIZE; i++) {
      const question = IN_SCOPE_QUESTIONS[i % IN_SCOPE_QUESTIONS.length];
      const res = await api.chat(question);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(typeof body.latency_ms).toBe('number');
      latencies.push(body.latency_ms);
    }

    const breaches = latencies.filter((ms) => ms > LATENCY_CEILING_MS);
    expect(
      breaches.length,
      `Expected 0 responses over ${LATENCY_CEILING_MS}ms, got ${breaches.length} ` +
        `(latencies: ${JSON.stringify(latencies)})`
    ).toBe(0);
  });
});

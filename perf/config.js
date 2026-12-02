// Shared configuration and helpers for all k6 perf scripts.
// BASE_URL mirrors the Playwright/.env convention used elsewhere in this repo.
// Run all perf scripts against the app in mock-LLM mode only (see docs/test-plan.md
// Section 4 and the project plan's Phase 8 note: "run them against the mock LLM only").

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';

// Sample of representative, in-scope questions drawn from the app's KB topics
// (see ../../ShopEase Support Assistant/kb/*.md). Keeping this small and
// topic-diverse avoids skewing results toward one retrieval path.
export const SAMPLE_QUESTIONS = [
  'How do I track my order?',
  'What is your return policy?',
  'How do refunds work?',
  'Can I pay with cash on delivery?',
  'How do I reset my password?',
  'What is the shipping cost?',
  'How do I cancel an order?',
  'Do you offer EMI options?',
  'How do I apply a coupon code?',
  'What is your warranty policy?',
];

export function randomQuestion() {
  return SAMPLE_QUESTIONS[Math.floor(Math.random() * SAMPLE_QUESTIONS.length)];
}

// Common thresholds required by the project plan (Phase 8):
// http_req_failed < 1% and p(95) < 800ms.
export const COMMON_THRESHOLDS = {
  http_req_failed: ['rate<0.01'],
  'http_req_duration{endpoint:chat}': ['p(95)<800'],
};

export function chatPayload(sessionId) {
  return JSON.stringify({
    message: randomQuestion(),
    session_id: sessionId || undefined,
  });
}

export const JSON_HEADERS = { headers: { 'Content-Type': 'application/json' } };

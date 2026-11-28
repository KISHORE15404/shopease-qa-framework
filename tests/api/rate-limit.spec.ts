import { test, expect } from '@playwright/test';

/**
 * @security @regression
 * The app enforces RATE_LIMIT_PER_MINUTE requests/minute per IP, shared
 * across ALL routes. Functional/regression test runs use a high limit
 * (see shopease-qa-framework/docs/test-plan.md) so this global limit does
 * not block unrelated tests. To exercise the limit itself, start the app
 * with a small RATE_LIMIT_PER_MINUTE (e.g. 5) and set the same value in
 * EXPECTED_RATE_LIMIT_PER_MINUTE below, then run in isolation:
 *   EXPECTED_RATE_LIMIT_PER_MINUTE=5 npx playwright test tests/api/rate-limit.spec.ts --project=api --workers=1
 */
test.describe.configure({ mode: 'serial' });

const EXPECTED_LIMIT = Number(process.env.EXPECTED_RATE_LIMIT_PER_MINUTE || 20);
const MAX_PRACTICAL_LIMIT = 100; // beyond this, exercising the limit in a short test run isn't practical

test.describe('Rate limiting @security', () => {
  test.skip(
    EXPECTED_LIMIT > MAX_PRACTICAL_LIMIT,
    `RATE_LIMIT_PER_MINUTE configured too high (${EXPECTED_LIMIT}) to exercise quickly. ` +
      'Restart the app with a small RATE_LIMIT_PER_MINUTE (e.g. 5) and set ' +
      'EXPECTED_RATE_LIMIT_PER_MINUTE to match before running this test.'
  );

  test('the (limit+1)th request within a minute is rejected with 429 and Retry-After', async ({ request, baseURL }) => {
    let lastResponse;
    for (let i = 0; i < EXPECTED_LIMIT + 1; i++) {
      lastResponse = await request.get(`${baseURL}/health`);
    }
    expect(lastResponse!.status()).toBe(429);
    expect(lastResponse!.headers()).toHaveProperty('retry-after');
    const body = await lastResponse!.json();
    expect(body.error.code).toBe('rate_limited');
  });
});

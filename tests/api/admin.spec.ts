import { test, expect } from '@playwright/test';
import { ApiClient } from '../../utils/apiClient';

/**
 * @security
 * Admin endpoint auth. NOTE: the app's current .env has ADMIN_KEY empty,
 * which means the app treats *every* request as unauthorized (since an
 * empty expected key always fails the `if not expected` check) — so even a
 * "correct" key cannot succeed until ADMIN_KEY is set to a real value.
 * This is itself worth flagging: an empty admin key should arguably be a
 * startup misconfiguration, not a silent "always reject" state.
 */
test.describe('Admin endpoint auth @security', () => {
  test('POST /admin/reingest without X-API-Key returns 401', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const res = await request.post(`${baseURL}/admin/reingest`);
    expect(res.status()).toBe(401);
  });

  test('POST /admin/reingest with a wrong X-API-Key returns 401', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const res = await api.reingest('wrong-key-12345');
    expect(res.status()).toBe(401);
  });

  test('POST /admin/reingest with an empty-string X-API-Key returns 401', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/admin/reingest`, { headers: { 'X-API-Key': '' } });
    expect(res.status()).toBe(401);
  });

  // Enable this once the app's ADMIN_KEY env var is set to a real secret
  // and ADMIN_KEY in the QA .env is updated to match.
  test.skip('POST /admin/reingest with the correct X-API-Key returns 200', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const res = await api.reingest(process.env.ADMIN_KEY || '');
    expect(res.status()).toBe(200);
  });
});

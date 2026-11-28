import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';

/**
 * @regression
 * Error-handling tests: unknown resources, wrong methods, and the
 * standardized {"error": {"code", "message"}} envelope.
 */
test.describe('Error handling @regression', () => {
  test('POST /chat with an unknown (but valid-format) session_id returns 404', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/chat`, {
      data: { message: 'Hello', session_id: randomUUID() },
    });
    expect(res.status()).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe('not_found');
  });

  test('GET /history/{unknown session} returns 404', async ({ request, baseURL }) => {
    const res = await request.get(`${baseURL}/history/${randomUUID()}`);
    expect(res.status()).toBe(404);
  });

  test('DELETE /history/{unknown session} returns 404', async ({ request, baseURL }) => {
    const res = await request.delete(`${baseURL}/history/${randomUUID()}`);
    expect(res.status()).toBe(404);
  });

  test('GET /history/{malformed id} returns 422', async ({ request, baseURL }) => {
    const res = await request.get(`${baseURL}/history/not-a-uuid`);
    expect(res.status()).toBe(422);
  });

  test('GET /chat (wrong HTTP method) returns 405', async ({ request, baseURL }) => {
    const res = await request.get(`${baseURL}/chat`);
    expect(res.status()).toBe(405);
  });

  test('error responses follow the {error:{code,message}} envelope', async ({ request, baseURL }) => {
    const res = await request.get(`${baseURL}/history/${randomUUID()}`);
    const body = await res.json();
    expect(body).toHaveProperty('error');
    expect(body.error).toHaveProperty('code');
    expect(body.error).toHaveProperty('message');
  });
});

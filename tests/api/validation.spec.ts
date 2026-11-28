import { test, expect } from '@playwright/test';

/**
 * @regression
 * Validation tests for POST /chat and POST /feedback payloads.
 * The app uses Pydantic with extra="forbid" and strict=True on `message`,
 * plus a 1000-character limit enforced by a field_validator (-> 422).
 */
test.describe('Input validation @regression', () => {
  test('empty message is rejected (422)', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/chat`, { data: { message: '' } });
    expect(res.status()).toBe(422);
  });

  test('whitespace-only message is rejected (400 after sanitization)', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/chat`, { data: { message: '   ' } });
    expect(res.status()).toBe(400);
  });

  test('message over 1000 characters is rejected (422)', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/chat`, { data: { message: 'a'.repeat(1001) } });
    expect(res.status()).toBe(422);
  });

  test('message of exactly 1000 characters is accepted', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/chat`, { data: { message: 'a'.repeat(1000) } });
    expect(res.status()).toBe(200);
  });

  test('missing message field is rejected (422)', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/chat`, { data: {} });
    expect(res.status()).toBe(422);
  });

  test('unexpected extra field is rejected (422, extra="forbid")', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/chat`, {
      data: { message: 'How do I track my order?', unexpected_field: 'oops' },
    });
    expect(res.status()).toBe(422);
  });

  test('non-string message is rejected (422, strict mode)', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/chat`, { data: { message: 12345 } });
    expect(res.status()).toBe(422);
  });

  test('malformed session_id (not a UUID) is rejected (422)', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/chat`, {
      data: { message: 'Hello', session_id: 'not-a-uuid' },
    });
    expect(res.status()).toBe(422);
  });

  test('feedback with invalid rating value is rejected (422)', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/feedback`, {
      data: { message_id: '00000000-0000-0000-0000-000000000000', rating: 'great' },
    });
    expect(res.status()).toBe(422);
  });

  test('feedback comment over 1000 characters is rejected (422)', async ({ request, baseURL }) => {
    const res = await request.post(`${baseURL}/feedback`, {
      data: {
        message_id: '00000000-0000-0000-0000-000000000000',
        rating: 'up',
        comment: 'a'.repeat(1001),
      },
    });
    expect(res.status()).toBe(422);
  });
});

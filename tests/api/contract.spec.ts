import { test, expect } from '@playwright/test';
import { ApiClient } from '../../utils/apiClient';

/**
 * @regression
 * Contract tests: verify response shape, required fields, and status codes
 * for the core API surface on a clean baseline (mock LLM, BUG_FLAGS empty).
 */
test.describe('API contract @regression', () => {
  test('POST /chat returns required fields', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const res = await api.chat('What is your return policy?');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');
    const body = await res.json();
    expect(body).toHaveProperty('answer');
    expect(body).toHaveProperty('sources');
    expect(body).toHaveProperty('refused');
    expect(body).toHaveProperty('latency_ms');
    expect(body).toHaveProperty('session_id');
    expect(body).toHaveProperty('message_id');
    expect(typeof body.session_id).toBe('string');
    expect(typeof body.message_id).toBe('string');
  });

  test('POST /chat without session_id creates a new session', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const res = await api.chat('How do I track my order?');
    const body = await res.json();
    expect(body.session_id).toBeTruthy();
    const history = await api.getHistory(body.session_id);
    expect(history.status()).toBe(200);
  });

  test('POST /chat with an existing session_id reuses that session', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const first = await (await api.chat('How do I reset my password?')).json();
    const second = await api.chat('What about EMI options?', first.session_id);
    const secondBody = await second.json();
    expect(secondBody.session_id).toBe(first.session_id);
  });

  test('GET /sources returns an array of {doc, title}', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const res = await api.sources();
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
    expect(body.length).toBeGreaterThan(0);
    for (const entry of body) {
      expect(entry).toHaveProperty('doc');
      expect(entry).toHaveProperty('title');
    }
  });

  test('GET /health returns the documented schema', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const res = await api.health();
    const body = await res.json();
    expect(body).toMatchObject({
      status: 'ok',
      llm_provider: expect.any(String),
      version: expect.any(String),
      kb_docs_count: expect.any(Number),
    });
  });

  test('GET /metrics returns an object snapshot', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const res = await api.metrics();
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(typeof body).toBe('object');
  });
});

import { test, expect } from '@playwright/test';

/**
 * @smoke
 * Minimal API smoke test: confirms the app is reachable and healthy.
 * Run against a running instance of ShopEase Support Assistant
 * (BASE_URL in .env, default http://localhost:8000).
 */
test.describe('API smoke @smoke', () => {
  test('health check returns a healthy status', async ({ request, baseURL }) => {
    const response = await request.get(`${baseURL}/health`);
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(body).toHaveProperty('llm_provider');
    expect(body).toHaveProperty('kb_docs_count');
  });
});

import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { ApiClient } from '../../utils/apiClient';

/**
 * @regression
 * Session lifecycle: creation, history accumulation, and deletion.
 */
test.describe('Session lifecycle @regression', () => {
  test('a new session records both the user and assistant message in history', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const chatBody = await (await api.chat('How do I apply a coupon code?')).json();
    const historyBody = await (await api.getHistory(chatBody.session_id)).json();
    expect(historyBody.messages.length).toBe(2);
    expect(historyBody.messages[0].role).toBe('user');
    expect(historyBody.messages[1].role).toBe('assistant');
  });

  test('sending a second message in the same session appends to history', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const first = await (await api.chat('What is your warranty policy?')).json();
    await api.chat('What about EMI options?', first.session_id);
    const historyBody = await (await api.getHistory(first.session_id)).json();
    expect(historyBody.messages.length).toBe(4);
  });

  test('deleting a session returns 204 and subsequent history lookup returns 404', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const chatBody = await (await api.chat('How do I cancel an order?')).json();
    const del = await api.deleteHistory(chatBody.session_id);
    expect(del.status()).toBe(204);
    const historyAfterDelete = await api.getHistory(chatBody.session_id);
    expect(historyAfterDelete.status()).toBe(404);
  });

  test('deleting an already-deleted session returns 404 on the second call', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const chatBody = await (await api.chat('How do I contact support?')).json();
    await api.deleteHistory(chatBody.session_id);
    const secondDelete = await api.deleteHistory(chatBody.session_id);
    expect(secondDelete.status()).toBe(404);
  });

  test('two independent sessions do not share history (no cross-session leak)', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const sessionA = await (await api.chat('How do I track my order?')).json();
    const sessionB = await (await api.chat('What is your return policy?')).json();
    const historyA = await (await api.getHistory(sessionA.session_id)).json();
    const historyB = await (await api.getHistory(sessionB.session_id)).json();
    expect(historyA.messages.length).toBe(2);
    expect(historyB.messages.length).toBe(2);
    expect(sessionA.session_id).not.toBe(sessionB.session_id);
  });

  test('GET /history/{random unused uuid} without ever chatting returns 404', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const res = await api.getHistory(randomUUID());
    expect(res.status()).toBe(404);
  });
});

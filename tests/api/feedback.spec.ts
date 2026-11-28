import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { ApiClient } from '../../utils/apiClient';

/**
 * @regression
 * Feedback is write-once per message: a second submission for the same
 * message_id must return 409 Conflict, not silently overwrite (per test-plan.md).
 */
test.describe('Feedback @regression', () => {
  test('submitting feedback on a real assistant message returns 201', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const chatBody = await (await api.chat('How do I track my order?')).json();
    const res = await api.submitFeedback(chatBody.message_id, 'up');
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body).toHaveProperty('feedback_id');
    expect(body.message_id).toBe(chatBody.message_id);
  });

  test('submitting feedback twice on the same message returns 409 on the second call', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const chatBody = await (await api.chat('What is your warranty policy?')).json();
    const first = await api.submitFeedback(chatBody.message_id, 'up');
    expect(first.status()).toBe(201);
    const second = await api.submitFeedback(chatBody.message_id, 'down');
    expect(second.status()).toBe(409);
  });

  test('feedback on an unknown message_id returns 404', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const res = await api.submitFeedback(randomUUID(), 'up');
    expect(res.status()).toBe(404);
  });

  test('feedback on a user message_id (not assistant) returns 404', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const chatBody = await (await api.chat('Do you offer EMI options?')).json();
    const history = await (await api.getHistory(chatBody.session_id)).json();
    const userMessageId = history.messages.find((m: { role: string }) => m.role === 'user').message_id;
    const res = await api.submitFeedback(userMessageId, 'up');
    expect(res.status()).toBe(404);
  });

  test('feedback with a valid comment is accepted', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const chatBody = await (await api.chat('What happens if my item arrives damaged?')).json();
    const res = await api.submitFeedback(chatBody.message_id, 'down', 'Answer was unclear.');
    expect(res.status()).toBe(201);
  });
});

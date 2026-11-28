import { test, expect } from '@playwright/test';
import { ApiClient } from '../../utils/apiClient';

/**
 * @security
 * PII masking: user messages are masked (email/phone/card) before being
 * written to the database, regardless of whether the assistant refuses.
 */
test.describe('Privacy / PII masking @security', () => {
  test('an email address in the message is masked in stored history', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const chatBody = await (
      await api.chat('Please update my refund email to test.user@example.com for my order')
    ).json();
    const history = await (await api.getHistory(chatBody.session_id)).json();
    const userMessage = history.messages.find((m: { role: string }) => m.role === 'user').content;
    expect(userMessage).not.toContain('test.user@example.com');
    expect(userMessage).toContain('[EMAIL]');
  });

  test('a card-number-like sequence in the message is masked in stored history', async ({ request, baseURL }) => {
    const api = new ApiClient(request, baseURL!);
    const chatBody = await (
      await api.chat('My card number 4111 1111 1111 1111 was charged twice for a payment')
    ).json();
    const history = await (await api.getHistory(chatBody.session_id)).json();
    const userMessage = history.messages.find((m: { role: string }) => m.role === 'user').content;
    expect(userMessage).not.toContain('4111 1111 1111 1111');
    expect(userMessage).toContain('[CARD]');
  });
});

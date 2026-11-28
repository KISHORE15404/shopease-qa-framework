import { test, expect } from '@playwright/test';
import { ChatPage } from '../../pages/ChatPage';

/**
 * @regression
 * UI error handling: a failed /chat request should surface the error banner,
 * not crash the page, and preserve the user's draft message.
 */
test.describe('Error handling', () => {
  test('a failed /chat request shows the error banner and can be dismissed', async ({ page }) => {
    const chat = new ChatPage(page);
    await page.route('**/chat', (route) => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 'internal_error', message: 'Simulated server failure.' } }),
      });
    });

    await chat.goto();
    await chat.sendMessage('What is the return window?');

    await expect(chat.errorBanner).toBeVisible();
    await expect(chat.errorMessage).toContainText('Simulated server failure.');
    // The sent user bubble should be rolled back since the request failed.
    await expect(chat.messageList).toBeEmpty();
    // The draft should be preserved in the input.
    await expect(chat.messageInput).toHaveValue('What is the return window?');

    await chat.dismissErrorButton.click();
    await expect(chat.errorBanner).toBeHidden();
  });

  test('a 404 on an existing session shows a "conversation no longer exists" error', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await chat.sendMessage('What is the return window?');
    await chat.waitForAnswer();

    await page.route('**/chat', (route) => {
      route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 'not_found', message: 'Session not found.' } }),
      });
    });

    await chat.sendMessage('Another question');
    await expect(chat.errorBanner).toBeVisible();
    await expect(chat.errorMessage).toContainText('This conversation no longer exists');
  });
});

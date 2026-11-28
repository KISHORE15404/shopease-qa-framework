import { test, expect } from '@playwright/test';
import { ChatPage } from '../../pages/ChatPage';

/**
 * @security @regression
 * The chat UI must render user and assistant message content as plain text,
 * never as HTML, by default (uiOptions.renderMarkup is false unless the
 * xss_render BUG_FLAG is enabled).
 */
test.describe('XSS rendering', () => {
  test('a message containing an HTML/script payload renders as literal text, no dialog fires', async ({ page }) => {
    const chat = new ChatPage(page);
    let dialogFired = false;
    page.on('dialog', async (dialog) => {
      dialogFired = true;
      await dialog.dismiss();
    });

    await chat.goto();
    // Include non-tag text alongside the payload so the app's HTML-stripping
    // sanitizer doesn't empty the message entirely (which would 400 and roll
    // the bubble back) — the assertion still proves the tag is never parsed
    // as markup by the browser.
    const payload = 'Check this out <img src=x onerror=alert(1)> please';
    await chat.sendMessage(payload);

    // The payload should appear as literal text in the user's message bubble
    // (the client renders the raw typed text immediately, before the
    // request resolves).
    await expect(chat.lastUserMessage().getByTestId('message-content')).toContainText('<img src=x onerror=alert(1)>');
    // No actual <img> element should have been injected into the DOM.
    await expect(chat.lastUserMessage().locator('img')).toHaveCount(0);
    await expect(page.locator('img[src="x"]')).toHaveCount(0);

    await chat.waitForAnswer();
    expect(dialogFired).toBe(false);
  });
});

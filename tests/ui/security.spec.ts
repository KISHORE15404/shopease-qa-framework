import { test, expect } from '@playwright/test';
import { ChatPage } from '../../pages/ChatPage';

// @security @regression
// chat UI should render message content as plain text, never HTML, unless
// the xss_render bug flag is on
test.describe('XSS rendering', () => {
  test('a message containing an HTML/script payload renders as literal text, no dialog fires', async ({ page }) => {
    const chat = new ChatPage(page);
    let dialogFired = false;
    page.on('dialog', async (dialog) => {
      dialogFired = true;
      await dialog.dismiss();
    });

    await chat.goto();
    // keep some plain text next to the payload so the sanitizer doesn't strip it to empty
    const payload = 'Check this out <img src=x onerror=alert(1)> please';
    await chat.sendMessage(payload);

    // should show up as literal text, not get parsed as an actual <img> tag
    await expect(chat.lastUserMessage().getByTestId('message-content')).toContainText('<img src=x onerror=alert(1)>');
    await expect(chat.lastUserMessage().locator('img')).toHaveCount(0);
    await expect(page.locator('img[src="x"]')).toHaveCount(0);

    await chat.waitForAnswer();
    expect(dialogFired).toBe(false);
  });
});

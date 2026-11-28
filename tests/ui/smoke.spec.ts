import { test, expect } from '@playwright/test';
import { ChatPage } from '../../pages/ChatPage';

/**
 * @smoke
 * Minimal UI smoke test: loads the chat page and confirms the composer
 * and empty state render as expected.
 */
test.describe('UI smoke @smoke', () => {
  test('chat page loads with input ready', async ({ page }) => {
    const chatPage = new ChatPage(page);
    await chatPage.goto();
    await expect(chatPage.messageInput).toBeVisible();
    await expect(chatPage.emptyState).toBeVisible();
  });
});

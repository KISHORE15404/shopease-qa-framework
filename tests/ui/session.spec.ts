import { test, expect } from '@playwright/test';
import { ChatPage } from '../../pages/ChatPage';

/**
 * @regression
 * Session behavior: New chat clears the conversation, and refreshing the
 * page restores history from the persisted session id.
 */
test.describe('Session lifecycle', () => {
  test('New chat clears the message list and shows the empty state again', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await chat.sendMessage('What is the return window?');
    await chat.waitForAnswer();
    await expect(chat.messageList).not.toBeEmpty();

    await chat.startNewChat();
    await expect(chat.messageList).toBeEmpty();
    await expect(chat.emptyState).toBeVisible();
  });

  test('refreshing the page restores the previous conversation', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await chat.sendMessage('What is the return window?');
    await chat.waitForAnswer();
    const before = await chat.messageListText();
    expect(before.length).toBeGreaterThan(0);

    await page.reload();
    await chat.goto();

    const after = await chat.messageListText();
    expect(after).toBe(before);
  });
});

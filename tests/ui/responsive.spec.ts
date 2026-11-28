import { test, expect } from '@playwright/test';
import { ChatPage } from '../../pages/ChatPage';

/**
 * @regression
 * Responsive checks: the composer and message flow must work at both mobile
 * and desktop viewport sizes.
 */
test.describe('Responsive layout - mobile viewport', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('composer is usable and a message can be sent on a mobile viewport', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await expect(chat.messageInput).toBeVisible();
    await chat.sendMessage('What is the return window?');
    await chat.waitForAnswer();
    await expect(chat.lastBotMessage()).toBeVisible();
  });
});

test.describe('Responsive layout - desktop viewport', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('composer is usable and a message can be sent on a desktop viewport', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await expect(chat.messageInput).toBeVisible();
    await chat.sendMessage('What is the return window?');
    await chat.waitForAnswer();
    await expect(chat.lastBotMessage()).toBeVisible();
  });
});

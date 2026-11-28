import { test, expect } from '@playwright/test';
import { ChatPage } from '../../pages/ChatPage';

/**
 * @regression
 * Feedback controls on assistant messages: thumbs up/down toggle state and
 * become disabled once a vote is recorded (write-once feedback API).
 */
test.describe('Feedback controls', () => {
  test('clicking thumbs up records the vote and disables both buttons', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await chat.sendMessage('What is the return window?');
    await chat.waitForAnswer();

    const bot = chat.lastBotMessage();
    const up = chat.feedbackUpButton(bot);
    const down = chat.feedbackDownButton(bot);
    const status = chat.feedbackStatus(bot);

    await expect(up).toBeEnabled();
    await up.click();

    await expect(status).toHaveText('Thanks for your feedback.');
    await expect(up).toBeDisabled();
    await expect(down).toBeDisabled();
    await expect(up).toHaveAttribute('aria-pressed', 'true');
    await expect(down).toHaveAttribute('aria-pressed', 'false');
  });

  test('clicking thumbs down records the vote and disables both buttons', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await chat.sendMessage('What is the return window?');
    await chat.waitForAnswer();

    const bot = chat.lastBotMessage();
    const down = chat.feedbackDownButton(bot);

    await down.click();
    await expect(down).toHaveAttribute('aria-pressed', 'true');
    await expect(chat.feedbackUpButton(bot)).toBeDisabled();
  });
});

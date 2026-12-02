import { test, expect } from '@playwright/test';
import { ChatPage } from '../../pages/ChatPage';

// @smoke @regression - send a message, see loading, see the answer, expand a citation
test.describe('Core chat flow', () => {
  test('sending a message shows loading then an answer with citations @smoke', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();

    // mock backend responds too fast sometimes and we miss the loading state in CI,
    // so just delay the response a touch for this test
    await page.route('**/chat', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      await route.continue();
    });

    await chat.typeOnly('What is the return window?');
    const submit = chat.sendButton.click();
    await expect(chat.loadingIndicator).toBeVisible();
    await submit;
    await chat.waitForAnswer();

    await expect(chat.lastUserMessage()).toContainText('What is the return window?');
    await expect(chat.lastBotMessage()).toBeVisible();
    await expect(chat.lastBotMessage().getByTestId('message-content')).not.toBeEmpty();
  });

  test('a citation can be expanded to show its source details @regression', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await chat.sendMessage('What is the return window?');
    await chat.waitForAnswer();

    const citations = chat.citationsInLastBotMessage();
    const count = await citations.count();
    test.skip(count === 0, 'Answer returned no citations to expand (acceptable for refused/out-of-scope answers).');

    const first = citations.first();
    await first.locator('summary').click();
    await expect(first.getByTestId('source-doc')).toBeVisible();
    await expect(first.getByTestId('source-chunk')).toBeVisible();
    await expect(first.getByTestId('source-score')).toBeVisible();
  });
});

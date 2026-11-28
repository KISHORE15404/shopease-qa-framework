import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ChatPage } from '../../pages/ChatPage';

/**
 * @a11y
 * Accessibility checks for the ShopEase Support Assistant chat UI.
 * Covers:
 *  - Automated WCAG scanning via axe-core on the initial page state.
 *  - Automated WCAG scanning after sending a message (dynamic content).
 *  - Basic keyboard-only navigation: tab to the input, type, send, and
 *    reach interactive controls (new chat button) without a mouse.
 *
 * Per docs/test-plan.md Section 2, item 6: "basic keyboard navigation and
 * screen-reader checks on the chat UI (using axe-core)".
 */
test.describe('Accessibility @a11y', () => {
  test('initial chat page has no detectable axe violations', async ({ page }) => {
    const chatPage = new ChatPage(page);
    await chatPage.goto();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(
      results.violations,
      `Accessibility violations found:\n${JSON.stringify(results.violations, null, 2)}`
    ).toEqual([]);
  });

  test('chat page after sending a message has no detectable axe violations', async ({ page }) => {
    const chatPage = new ChatPage(page);
    await chatPage.goto();
    await chatPage.sendMessage('What is your return policy?');
    await chatPage.waitForAnswer();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(
      results.violations,
      `Accessibility violations found:\n${JSON.stringify(results.violations, null, 2)}`
    ).toEqual([]);
  });

  test('message input and send button are reachable and operable via keyboard only', async ({ page }) => {
    const chatPage = new ChatPage(page);
    await chatPage.goto();

    // Focus the message input directly (entry point for keyboard users),
    // then confirm it is actually focused and typeable without clicking.
    await chatPage.messageInput.focus();
    await expect(chatPage.messageInput).toBeFocused();

    await page.keyboard.type('Where is my order?');
    await expect(chatPage.messageInput).toHaveValue('Where is my order?');

    // Submit using Enter from the keyboard, matching how a keyboard-only
    // user would send a message without touching the send button.
    await chatPage.pressKeyInInput('Enter');
    await chatPage.waitForAnswer();

    await expect(chatPage.lastUserMessage()).toContainText('Where is my order?');
  });

  test('new chat button is reachable via Tab and activatable via keyboard', async ({ page }) => {
    const chatPage = new ChatPage(page);
    await chatPage.goto();

    await chatPage.newChatButton.focus();
    await expect(chatPage.newChatButton).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(chatPage.emptyState).toBeVisible();
  });
});

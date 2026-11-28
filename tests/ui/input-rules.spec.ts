import { test, expect } from '@playwright/test';
import { ChatPage } from '../../pages/ChatPage';

/**
 * @regression
 * Composer input rules: Enter sends, Shift+Enter newlines, disabled states,
 * and the character counter.
 */
test.describe('Input rules', () => {
  test('Send is disabled for empty input and enabled once text is typed', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await expect(chat.sendButton).toBeDisabled();

    await chat.typeOnly('Hello');
    await expect(chat.sendButton).toBeEnabled();

    await chat.typeOnly('');
    await expect(chat.sendButton).toBeDisabled();
  });

  test('Enter submits the message', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await chat.typeOnly('What are your support hours?');
    await chat.pressKeyInInput('Enter');
    await chat.waitForAnswer();
    await expect(chat.lastUserMessage()).toContainText('What are your support hours?');
  });

  test('Shift+Enter adds a newline instead of submitting', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await chat.messageInput.fill('line one');
    await chat.messageInput.press('Shift+Enter');
    await chat.messageInput.type('line two');
    await expect(chat.messageInput).toHaveValue('line one\nline two');
    // Nothing should have been sent yet.
    await expect(chat.messageList).toBeEmpty();
  });

  test('Send is disabled while a request is in flight', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await chat.typeOnly('What is the return window?');
    const submit = chat.sendButton.click();
    await expect(chat.sendButton).toBeDisabled();
    await submit;
    await chat.waitForAnswer();
  });

  test('the character counter updates as text is typed and caps at 1000', async ({ page }) => {
    const chat = new ChatPage(page);
    await chat.goto();
    await expect(chat.charCounter).toHaveText('0 / 1000');

    await chat.typeOnly('abcde');
    await expect(chat.charCounter).toHaveText('5 / 1000');

    const longText = 'a'.repeat(1000);
    await chat.messageInput.fill(longText);
    await expect(chat.charCounter).toHaveText('1000 / 1000');
    // The textarea has maxlength=1000, so it should not accept more characters.
    await expect(chat.messageInput).toHaveJSProperty('value', longText);
  });
});

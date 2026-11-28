import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Page Object for the ShopEase Support Assistant chat UI.
 * Locators verified against the app's static/index.html data-testid attributes
 * and static/app.js behavior.
 */
export class ChatPage {
  readonly page: Page;
  readonly messageInput: Locator;
  readonly sendButton: Locator;
  readonly newChatButton: Locator;
  readonly messageList: Locator;
  readonly loadingIndicator: Locator;
  readonly errorBanner: Locator;
  readonly errorMessage: Locator;
  readonly retryButton: Locator;
  readonly dismissErrorButton: Locator;
  readonly charCounter: Locator;
  readonly emptyState: Locator;

  constructor(page: Page) {
    this.page = page;
    this.messageInput = page.getByTestId('chat-input');
    this.sendButton = page.getByTestId('send-btn');
    this.newChatButton = page.getByTestId('new-chat-btn');
    this.messageList = page.getByTestId('message-list');
    this.loadingIndicator = page.getByTestId('loading-indicator');
    this.errorBanner = page.getByTestId('error-banner');
    this.errorMessage = page.getByTestId('error-message');
    this.retryButton = page.getByTestId('retry-btn');
    this.dismissErrorButton = page.getByTestId('dismiss-error-btn');
    this.charCounter = page.getByTestId('char-counter');
    this.emptyState = page.getByTestId('empty-state');
  }

  async goto() {
    await this.page.goto('/');
    // Wait for initial /ui-config fetch + any history restore to settle.
    await expect(this.loadingIndicator).toBeHidden({ timeout: 15000 });
  }

  async sendMessage(text: string) {
    await this.messageInput.fill(text);
    await this.sendButton.click();
  }

  async typeOnly(text: string) {
    await this.messageInput.fill(text);
  }

  async pressKeyInInput(key: string) {
    await this.messageInput.press(key);
  }

  async waitForAnswer() {
    await expect(this.loadingIndicator).toBeHidden({ timeout: 15000 });
  }

  async startNewChat() {
    await this.newChatButton.click();
  }

  async messageListText(): Promise<string> {
    return (await this.messageList.innerText()).trim();
  }

  /** The most recently rendered assistant message article. */
  lastBotMessage(): Locator {
    return this.page.getByTestId('message-bot').last();
  }

  /** The most recently rendered user message article. */
  lastUserMessage(): Locator {
    return this.page.getByTestId('message-user').last();
  }

  /** All <details> citation elements within the last bot message. */
  citationsInLastBotMessage(): Locator {
    return this.lastBotMessage().getByTestId('source-citation');
  }

  /** Feedback thumbs-up button scoped to a given message article. */
  feedbackUpButton(messageArticle: Locator): Locator {
    return messageArticle.getByTestId('feedback-up');
  }

  /** Feedback thumbs-down button scoped to a given message article. */
  feedbackDownButton(messageArticle: Locator): Locator {
    return messageArticle.getByTestId('feedback-down');
  }

  feedbackStatus(messageArticle: Locator): Locator {
    return messageArticle.getByTestId('feedback-status');
  }

  async charCounterText(): Promise<string> {
    return (await this.charCounter.innerText()).trim();
  }
}

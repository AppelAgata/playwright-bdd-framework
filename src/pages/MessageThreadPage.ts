import { expect, type Locator, type Page } from '@playwright/test';

/** Message thread view. Customers see it under /account, admins under /admin. */
export class MessageThreadPage {
  readonly replyInput: Locator;
  readonly replySubmit: Locator;
  readonly repliesHeading: Locator;
  readonly backLink: Locator;

  constructor(
    readonly page: Page,
    private readonly area: 'account' | 'admin',
  ) {
    this.replyInput = page.getByTestId('message');
    this.replySubmit = page.getByTestId('reply-submit');
    this.repliesHeading = page.getByRole('heading', { name: 'Replies' });
    this.backLink = page.getByTestId('back');
  }

  /**
   * Opens the thread and waits until the message is rendered.
   * The reply form is shown before the message loads, and submitting it too early
   * crashes the app (BUG-002), so waiting for the network response alone is not enough.
   */
  async goto(messageId: string) {
    await this.page.goto(`/${this.area}/messages/${messageId}`);
    await expect(this.repliesHeading).toBeVisible();
    await expect(this.messageMeta).toBeVisible();
  }

  /** "2026-12-05 23:50:43 | email" line, rendered only once the message object is loaded. */
  get messageMeta(): Locator {
    return this.page.getByText(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} \| \S+@\S+/).first();
  }

  /** Submits a reply and waits for the API to confirm it was saved. */
  async reply(text: string) {
    await this.replyInput.fill(text);
    await expect(this.replyInput).toHaveValue(text);
    const saved = this.page.waitForResponse(
      (r) => r.url().endsWith('/reply') && r.request().method() === 'POST',
    );
    await this.replySubmit.click();
    expect((await saved).status()).toBe(201);
  }

  textInThread(text: string): Locator {
    return this.page.getByText(text, { exact: false });
  }
}

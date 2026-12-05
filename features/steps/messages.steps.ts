import { expect } from '@playwright/test';
import { buildMessageText } from '../../src/data/factories';
import { MessageThreadPage } from '../../src/pages/MessageThreadPage';
import { Given, Then, When } from './fixtures';

Given('I have sent a support message {string}', async ({ customer, state }, topic: string) => {
  // Test data is prepared via API; the UI is used only for what the scenario checks.
  const message = await customer.api.sendMessage(customer.user, buildMessageText(topic));
  state.messageId = message.id;
});

When('the admin replies {string} to my message', async ({ adminPage, state }, reply: string) => {
  const thread = new MessageThreadPage(adminPage, 'admin');
  await thread.goto(requireId(state.messageId));
  await thread.reply(reply);
  await expect(thread.textInThread(reply)).toBeVisible();
});

When('I reply {string} in my message thread', async ({ customerPage, state }, reply: string) => {
  const thread = new MessageThreadPage(customerPage, 'account');
  await thread.goto(requireId(state.messageId));
  await thread.reply(reply);
  await expect(thread.textInThread(reply)).toBeVisible();
});

Then('I see the reply {string} in my message thread', async ({ customerPage, state }, reply: string) => {
  const thread = new MessageThreadPage(customerPage, 'account');
  await thread.goto(requireId(state.messageId));
  await expect(thread.textInThread(reply)).toBeVisible();
});

Then('the admin sees the reply {string} in the thread', async ({ adminPage, state }, reply: string) => {
  const thread = new MessageThreadPage(adminPage, 'admin');
  await thread.goto(requireId(state.messageId));
  await expect(thread.textInThread(reply)).toBeVisible();
});

function requireId(id: string | undefined): string {
  if (!id) throw new Error('No message was sent in this scenario');
  return id;
}

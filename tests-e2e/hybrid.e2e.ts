// Mode 2: locators for setup and checks, the agent for the approval step.
// A passing agent.act is recorded in .e2e/cache and replayed without a model.
import { expect, test } from 'e2e';
import { createRequest } from './support.js';

test('[QA-01] hybrid: a valid code approves the request', async ({ agent, app, screen }) => {
  await app.open('/');
  await createRequest(screen);
  await agent.act('Approve the document using the approval code 123456');
  await expect(screen.getByRole('status')).toHaveText('Status: Approved');
});

test('[QA-02] hybrid: a wrong code leaves the request pending', async ({ agent, app, screen }) => {
  await app.open('/');
  await createRequest(screen);
  await agent.act('Submit the approval code 999999 once, then stop when the app has responded');
  await expect(screen.getByText('The approval code is incorrect.')).toBeVisible();
  await expect(screen.getByRole('status')).toHaveText('Status: Pending');
});

test('[QA-05] hybrid: a code with a leading zero is accepted', async ({ agent, app, screen }) => {
  await app.open('/');
  await createRequest(screen, 'leading-zero');
  await agent.act('Approve the document using the approval code 042731');
  await expect(screen.getByRole('status')).toHaveText('Status: Approved');
});

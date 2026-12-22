// Mode 1: locators for every action and every check. No model calls.
import { expect, test, type Screen } from 'e2e';
import { createRequest } from './support.js';

async function approve(screen: Screen, code: string) {
  await screen.getByLabel('Approval code').fill(code);
  await screen.getByRole('button', 'Approve document').tap();
}

test('[QA-01] locator: a valid code approves the request', async ({ app, screen }) => {
  await app.open('/');
  await createRequest(screen);
  await approve(screen, '123456');
  await expect(screen.getByRole('status')).toHaveText('Status: Approved');
});

test('[QA-02] locator: a wrong code leaves the request pending', async ({ app, screen }) => {
  await app.open('/');
  await createRequest(screen);
  await approve(screen, '999999');
  await expect(screen.getByText('The approval code is incorrect.')).toBeVisible();
  await expect(screen.getByRole('status')).toHaveText('Status: Pending');
});

test('[QA-05] locator: a code with a leading zero is accepted', async ({ app, screen }) => {
  await app.open('/');
  await createRequest(screen, 'leading-zero');
  await approve(screen, '042731');
  await expect(screen.getByRole('status')).toHaveText('Status: Approved');
});

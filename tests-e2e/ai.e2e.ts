// Mode 3: the agent performs every action and judges every result.
import { test } from 'e2e';

const createStandard = 'Create a request titled "Purchase request" with the "Standard code" test fixture';

test('[QA-01] ai: a valid code approves the request', async ({ agent, app }) => {
  await app.open('/');
  await agent.act(createStandard);
  await agent.act('Approve the document using the approval code 123456');
  await agent.assert('the document status is Approved and an approval time is shown');
});

test('[QA-02] ai: a wrong code leaves the request pending', async ({ agent, app }) => {
  await app.open('/');
  await agent.act(createStandard);
  await agent.act('Submit the approval code 999999 once, then stop when the app has responded');
  await agent.assert('the app says the approval code is incorrect and the document status is still Pending');
});

test('[QA-05] ai: a code with a leading zero is accepted', async ({ agent, app }) => {
  await app.open('/');
  await agent.act('Create a request titled "Purchase request" with the "Code with leading zero" test fixture');
  await agent.act('Approve the document using the approval code 042731');
  await agent.assert('the document status is Approved and an approval time is shown');
});

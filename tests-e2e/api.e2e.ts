// API tests with the e2e `request` fixture: no screen interaction and no model calls.
// Covers the same five scenarios as the Postman collection.
import { expect, test, type TestFixtures } from 'e2e';

type Request = TestFixtures['request'];

async function createRequest(request: Request, fixture: 'standard' | 'leading-zero' = 'standard') {
  const response = await request.post('/api/requests', { json: { title: 'Purchase request', fixture } });
  expect(response.status).toBe(201);
  const record = await response.json<{ id: number; status: string; approvedAt: string | null }>();
  expect(record).toMatchObject({ status: 'pending', approvedAt: null });
  return `/api/requests/${record.id}`;
}

async function expectPending(request: Request, url: string) {
  const response = await request.get(url);
  expect(await response.json()).toMatchObject({ status: 'pending', approvedAt: null });
}

test('[QA-01] api: a valid code approves the request and persists the timestamp', async ({ request }) => {
  const url = await createRequest(request);
  const response = await request.post(`${url}/approve`, { json: { code: '123456' } });
  expect(response.status).toBe(200);
  const approved = await response.json();
  expect(approved).toMatchObject({ status: 'approved', approvedAt: expect.any(String) });
  expect(await (await request.get(url)).json()).toEqual(approved);
});

test('[QA-02] api: a wrong code leaves the request pending', async ({ request }) => {
  const url = await createRequest(request);
  const response = await request.post(`${url}/approve`, { json: { code: '999999' } });
  expect(response.status).toBe(422);
  expect(await response.json()).toMatchObject({ error: { code: 'INCORRECT_CODE' } });
  await expectPending(request, url);
});

test('[QA-04] api: a numeric code is rejected', async ({ request }) => {
  const url = await createRequest(request, 'leading-zero');
  const response = await request.post(`${url}/approve`, { json: { code: 42731 } });
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ error: { code: 'INVALID_CODE_FORMAT' } });
  await expectPending(request, url);
});

test('[QA-05] api: a code with a leading zero is accepted', async ({ request }) => {
  const url = await createRequest(request, 'leading-zero');
  const response = await request.post(`${url}/approve`, { json: { code: '042731' } });
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ status: 'approved' });
});

test('[QA-06] api: sending again does not overwrite the approval', async ({ request }) => {
  const url = await createRequest(request);
  const options = { json: { code: '123456' } };
  const approved = await (await request.post(`${url}/approve`, options)).json();
  const replay = await request.post(`${url}/approve`, options);
  expect(replay.status).toBe(409);
  expect(await replay.json()).toMatchObject({ error: { code: 'ALREADY_APPROVED' } });
  expect(await (await request.get(url)).json()).toEqual(approved);
});

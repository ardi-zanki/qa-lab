import { expect, test, type APIRequestContext } from '@playwright/test';
import type { ApprovalRequest, Fixture } from './support.js';

async function createRequest(request: APIRequestContext, fixture: Fixture = 'standard') {
  const response = await request.post('/api/requests', {
    data: { title: 'Purchase request', fixture },
  });
  expect(response.status()).toBe(201);
  const record: ApprovalRequest = await response.json();
  expect(record).toEqual({
    id: expect.any(Number),
    title: 'Purchase request',
    fixture,
    status: 'pending',
    approvedAt: null,
  });
  return `/api/requests/${record.id}`;
}

test('[QA-01] valid code approves a request and persists the timestamp', async ({ request }) => {
  const url = await createRequest(request);
  const response = await request.post(`${url}/approve`, { data: { code: '123456' } });
  expect(response.status()).toBe(200);
  const approved = await response.json();
  expect(approved.status).toBe('approved');
  expect(approved.approvedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);

  const reloaded = await request.get(url);
  expect(reloaded.status()).toBe(200);
  expect(await reloaded.json()).toEqual(approved);
});

test('[QA-13] accepts titles at the minimum and maximum lengths', async ({ request }) => {
  for (const title of ['A', 'T'.repeat(80)]) {
    const response = await request.post('/api/requests', {
      data: { title, fixture: 'standard' },
    });

    expect(response.status()).toBe(201);
    expect(await response.json()).toMatchObject({ title, status: 'pending' });
  }

  // Leading and trailing spaces are removed before the length check and are not stored.
  const padded = await request.post('/api/requests', {
    data: { title: `  ${'T'.repeat(80)}  `, fixture: 'standard' },
  });
  expect(padded.status()).toBe(201);
  const record: ApprovalRequest = await padded.json();
  expect(record.title).toBe('T'.repeat(80));
  expect(await (await request.get(`/api/requests/${record.id}`)).json()).toEqual(record);
});

test('[QA-13] rejects empty, whitespace-only, and overlong titles', async ({ request }) => {
  for (const title of ['', '   ', 'T'.repeat(81)]) {
    const response = await request.post('/api/requests', {
      data: { title, fixture: 'standard' },
    });

    expect(response.status()).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'INVALID_REQUEST' } });
  }
});

test('[QA-11] rejects malformed JSON and unsupported fixtures', async ({ request }) => {
  const malformedCreate = await request.post('/api/requests', {
    data: Buffer.from('{"title":'),
    headers: { 'content-type': 'application/json' },
  });
  expect(malformedCreate.status()).toBe(400);
  expect(await malformedCreate.json()).toMatchObject({ error: { code: 'INVALID_JSON' } });

  const unsupportedFixture = await request.post('/api/requests', {
    data: { title: 'Purchase request', fixture: 'unsupported' },
  });
  expect(unsupportedFixture.status()).toBe(400);
  expect(await unsupportedFixture.json()).toMatchObject({ error: { code: 'INVALID_REQUEST' } });

  const malformedApproval = await request.post('/api/requests/999999/approve', {
    data: Buffer.from('{"code":'),
    headers: { 'content-type': 'application/json' },
  });
  expect(malformedApproval.status()).toBe(400);
  expect(await malformedApproval.json()).toMatchObject({ error: { code: 'INVALID_JSON' } });
});

test('[QA-12] returns not found for unknown requests and routes', async ({ request }) => {
  for (const path of ['/api/requests/999999999', '/api/unknown']) {
    const response = await request.get(path);
    expect(response.status()).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
  }
});

test('[QA-02] rejects a wrong six-digit code without changing the request', async ({ request }) => {
  const cases: [fixture: Fixture, code: string][] = [
    ['standard', '999999'],
    // A code that is valid for the other fixture is still wrong for this request.
    ['standard', '042731'],
    ['leading-zero', '123456'],
  ];
  for (const [fixture, code] of cases) {
    const url = await createRequest(request, fixture);
    const response = await request.post(`${url}/approve`, { data: { code } });
    expect(response.status(), `${code} on ${fixture}`).toBe(422);
    expect(await response.json()).toMatchObject({ error: { code: 'INCORRECT_CODE' } });
    expect(await (await request.get(url)).json()).toMatchObject({
      status: 'pending',
      approvedAt: null,
    });
  }
});

test('[QA-04] rejects truncated and numeric codes', async ({ request }) => {
  const url = await createRequest(request, 'leading-zero');
  for (const code of ['', '42731', 42731, 'abcdef', '042731\n', '０４２７３１', '0427317']) {
    const response = await request.post(`${url}/approve`, { data: { code } });
    expect(response.status()).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'INVALID_CODE_FORMAT' } });
  }
  expect(await (await request.get(url)).json()).toMatchObject({
    status: 'pending',
    approvedAt: null,
  });
});

test('[QA-05] a leading zero remains part of a valid approval code @leading-zero', async ({ request }) => {
  const url = await createRequest(request, 'leading-zero');
  const response = await request.post(`${url}/approve`, { data: { code: '042731' } });
  expect(response.status(), await response.text()).toBe(200);
  expect(await response.json()).toMatchObject({ status: 'approved' });
});

test('[QA-06] duplicate approval preserves the original timestamp', async ({ request }) => {
  const url = await createRequest(request);
  const options = { data: { code: '123456' } };
  const approved = await request.post(`${url}/approve`, options);
  expect(approved.status()).toBe(200);

  const replay = await request.post(`${url}/approve`, options);
  expect(replay.status()).toBe(409);
  expect(await replay.json()).toMatchObject({ error: { code: 'ALREADY_APPROVED' } });
  expect(await (await request.get(url)).json()).toEqual(await approved.json());
});

test('[QA-14] allows only one of two simultaneous approvals', async ({ request }) => {
  const url = await createRequest(request);
  const options = { data: { code: '123456' } };
  const responses = await Promise.all([
    request.post(`${url}/approve`, options),
    request.post(`${url}/approve`, options),
  ]);

  const approvedResponses = responses.filter(response => response.status() === 200);
  const conflictResponses = responses.filter(response => response.status() === 409);
  expect(approvedResponses).toHaveLength(1);
  expect(conflictResponses).toHaveLength(1);
  expect(await conflictResponses[0]!.json()).toMatchObject({
    error: { code: 'ALREADY_APPROVED' },
  });

  const approved: ApprovalRequest = await approvedResponses[0]!.json();
  expect(approved).toMatchObject({ status: 'approved', approvedAt: expect.any(String) });
  expect(await (await request.get(url)).json()).toEqual(approved);
});

async function approve(request: APIRequestContext, url: string, code: unknown) {
  return request.post(`${url}/approve`, { data: { code } });
}

test('[QA-15] locks a request after three wrong codes and unlocks it after the lock period', async ({ request }) => {
  const url = await createRequest(request);
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const wrong = await approve(request, url, '999999');
    expect(wrong.status(), `wrong attempt ${attempt}`).toBe(422);
  }

  // While locked, even the correct code is refused and the request stays pending.
  const locked = await approve(request, url, '123456');
  expect(locked.status()).toBe(429);
  expect(await locked.json()).toMatchObject({ error: { code: 'TOO_MANY_ATTEMPTS' } });
  expect(Number(locked.headers()['retry-after'])).toBeGreaterThanOrEqual(1);
  expect(await (await request.get(url)).json()).toMatchObject({ status: 'pending', approvedAt: null });

  // Attempts made during the lock do not extend it, so the correct code works once it ends.
  await expect.poll(
    async () => (await approve(request, url, '123456')).status(),
    { timeout: 5_000, intervals: [250] },
  ).toBe(200);
  expect(await (await request.get(url)).json()).toMatchObject({ status: 'approved' });
});

test('[QA-15] counts only wrong codes of valid format, and only for the same request', async ({ request }) => {
  const url = await createRequest(request);
  for (const code of ['', 'abcdef', '1234567', 42731, '12345']) {
    expect((await approve(request, url, code)).status()).toBe(400);
  }
  expect((await approve(request, url, '999999')).status()).toBe(422);
  expect((await approve(request, url, '999999')).status()).toBe(422);

  // Five format errors and two wrong codes are still below the limit.
  expect((await approve(request, url, '123456')).status()).toBe(200);

  const lockedUrl = await createRequest(request);
  for (let attempt = 0; attempt < 3; attempt += 1) await approve(request, lockedUrl, '999999');
  expect((await approve(request, lockedUrl, '123456')).status()).toBe(429);

  const otherUrl = await createRequest(request);
  expect((await approve(request, otherUrl, '123456')).status()).toBe(200);
});

test('[QA-15] starts counting from zero again after a lock ends', async ({ request }) => {
  const url = await createRequest(request);
  for (let attempt = 0; attempt < 3; attempt += 1) await approve(request, url, '999999');
  expect((await approve(request, url, '999999')).status()).toBe(429);

  // The first wrong code accepted after the lock is number one of a new count.
  await expect.poll(
    async () => (await approve(request, url, '999999')).status(),
    { timeout: 5_000, intervals: [250] },
  ).toBe(422);

  // The second wrong code is still below the limit, so the correct code is not locked out.
  expect((await approve(request, url, '999999')).status()).toBe(422);
  expect((await approve(request, url, '123456')).status()).toBe(200);
});

test('[QA-15] an already approved request reports 409, not 429', async ({ request }) => {
  const url = await createRequest(request);
  expect((await approve(request, url, '123456')).status()).toBe(200);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const replay = await approve(request, url, '999999');
    expect(replay.status()).toBe(409);
  }
});

test('[QA-16] answers 405 with an Allow header when the method does not match the route', async ({ request }) => {
  const url = await createRequest(request);
  const cases: [method: string, path: string, allow: string][] = [
    ['DELETE', url, 'GET'],
    ['PUT', url, 'GET'],
    ['PATCH', url, 'GET'],
    ['POST', url, 'GET'],
    ['GET', `${url}/approve`, 'POST'],
    ['DELETE', `${url}/approve`, 'POST'],
    ['GET', '/api/requests', 'POST'],
    ['DELETE', '/api/requests', 'POST'],
    ['POST', '/', 'GET'],
  ];
  for (const [method, path, allow] of cases) {
    const response = await request.fetch(path, { method, data: {} });
    expect(response.status(), `${method} ${path}`).toBe(405);
    expect(response.headers().allow, `${method} ${path}`).toBe(allow);
    expect(await response.json()).toMatchObject({ error: { code: 'METHOD_NOT_ALLOWED' } });
  }

  const head = await request.head('/');
  expect(head.status()).toBe(405);
  expect(head.headers().allow).toBe('GET');

  // Rejected methods must not change the request.
  expect(await (await request.get(url)).json()).toMatchObject({ status: 'pending', approvedAt: null });
});

test('[QA-17] accepts only application/json request bodies', async ({ request }) => {
  const url = await createRequest(request);
  const body = Buffer.from('{"title":"Purchase request","fixture":"standard"}');
  for (const contentType of ['text/plain', 'application/x-www-form-urlencoded', 'application/octet-stream', 'text/json', 'application/jsonx']) {
    const response = await request.post('/api/requests', { data: body, headers: { 'content-type': contentType } });
    expect(response.status(), contentType).toBe(415);
    expect(await response.json()).toMatchObject({ error: { code: 'UNSUPPORTED_MEDIA_TYPE' } });
  }

  const approval = await request.post(`${url}/approve`, {
    data: Buffer.from('{"code":"123456"}'),
    headers: { 'content-type': 'text/plain' },
  });
  expect(approval.status()).toBe(415);
  expect(await (await request.get(url)).json()).toMatchObject({ status: 'pending', approvedAt: null });

  const withCharset = await request.post('/api/requests', {
    data: body,
    headers: { 'content-type': 'Application/JSON; charset=utf-8' },
  });
  expect(withCharset.status()).toBe(201);
});

test('[QA-18] rejects request bodies larger than 1024 bytes', async ({ request }) => {
  const baseBody = '{"title":"Purchase request","fixture":"standard"}';
  const bodyOfSize = (size: number) => Buffer.from(baseBody + ' '.repeat(size - baseBody.length));
  const headers = { 'content-type': 'application/json' };

  const atLimit = await request.post('/api/requests', { data: bodyOfSize(1024), headers });
  expect(atLimit.status()).toBe(201);

  for (const size of [1025, 1024 * 1024]) {
    const response = await request.post('/api/requests', { data: bodyOfSize(size), headers });
    expect(response.status(), `${size} bytes`).toBe(413);
    expect(await response.json()).toMatchObject({ error: { code: 'PAYLOAD_TOO_LARGE' } });
  }

  const url = await createRequest(request);
  const oversizedApproval = Buffer.from(`{"code":"123456"${' '.repeat(2048)}}`);
  const approval = await request.post(`${url}/approve`, { data: oversizedApproval, headers });
  expect(approval.status()).toBe(413);
  expect(await (await request.get(url)).json()).toMatchObject({ status: 'pending', approvedAt: null });

  // The server keeps working after refusing a large body.
  expect((await request.get(url)).status()).toBe(200);
});

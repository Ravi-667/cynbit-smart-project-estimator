import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import pg from 'pg';
import { catalogVersion } from '../pricing/catalog.ts';

const baseUrl = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:3000';
const selection = { catalogVersion, packageId: 'business', addonIds: ['landing', 'api'], extraPages: 0, care: 'growth' };
const proposal = { selection, scenario: 'offer', projectName: 'Integration test studio', requirements: 'A fictional integration test proposal.' };

test('concurrent HTTP retries persist one proposal and keep its server-calculated snapshot', async () => {
  assert.ok(process.env.DATABASE_URL, 'Set DATABASE_URL to the same migrated development database as the web server');
  const key = randomUUID();
  const send = (body) => fetch(new URL('/api/proposals', baseUrl), {
    method: 'POST', headers: { 'content-type': 'application/json', 'idempotency-key': key }, body: JSON.stringify(body),
  });
  const responses = await Promise.all(Array.from({ length: 6 }, () => send(proposal)));
  assert.deepEqual(responses.map(({ status }) => status).sort(), [200, 200, 200, 200, 200, 201]);
  const receipts = await Promise.all(responses.map((response) => response.json()));
  assert.equal(new Set(receipts.map(({ reference }) => reference)).size, 1);
  const reordered = await send({ ...proposal, selection: { ...selection, addonIds: [...selection.addonIds].reverse() } });
  assert.equal(reordered.status, 200);
  assert.equal((await reordered.json()).reference, receipts[0].reference);
  assert.equal((await send({ ...proposal, projectName: 'Different name' })).status, 409);

  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query('SELECT * FROM "Proposal" WHERE "idempotencyKey" = $1', [key]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].reference, receipts[0].reference);
    for (const field of ['catalogVersion', 'packageId', 'extraPages', 'care']) assert.equal(rows[0][field], selection[field]);
    assert.equal(rows[0].scenario, 'offer');
    assert.equal(rows[0].projectName, proposal.projectName);
    assert.equal(rows[0].requirements, proposal.requirements);
    assert.deepEqual(rows[0].addonIds, ['api', 'landing']);
    assert.equal(rows[0].priceSnapshot.pricedWork.minPaise, 1299800);
    assert.equal(rows[0].priceSnapshot.monthlyPaise, 99900);
    assert.deepEqual(rows[0].pendingItems, ['Advanced API integration']);
  } finally {
    await client.end();
  }
});

test('live HTTP routes validate requests and never write rejected proposals', async () => {
  const key = randomUUID();
  const post = (path, body, headers = {}) => fetch(new URL(path, baseUrl), {
    method: 'POST', headers: { 'content-type': 'application/json', 'idempotency-key': key, ...headers }, body,
  });
  const invalid = [
    [post('/api/estimate', '{'), 400],
    [post('/api/estimate', ' '.repeat(16_385)), 413],
    [post('/api/estimate', '{}', { 'content-type': 'text/plain' }), 415],
    [post('/api/estimate', JSON.stringify({ ...selection, extraPages: -1 })), 422],
    [post('/api/estimate', JSON.stringify({ ...selection, addonIds: ['landing', 'landing'] })), 422],
    [post('/api/proposals', JSON.stringify({ ...proposal, totalPaise: 1 })), 422],
    [post('/api/proposals', JSON.stringify({ ...proposal, requirements: 'Invalid\u0000 text' })), 422],
    [post('/api/proposals', JSON.stringify({ ...proposal, selection: { ...selection, catalogVersion: 'stale' } })), 409],
  ];
  await Promise.all(invalid.map(async ([request, status]) => {
    const response = await request;
    assert.equal(response.status, status);
    assert.equal(typeof (await response.json()).error, 'string');
  }));
  assert.equal((await fetch(new URL('/api/estimate', baseUrl))).status, 405);
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM "Proposal" WHERE "idempotencyKey" = $1', [key]);
    assert.equal(rowCount, 0);
  } finally {
    await client.end();
  }
});

const unavailableUrl = process.env.TEST_UNAVAILABLE_BASE_URL;
test('an unreachable database remains private and launch pricing can be disabled', { skip: !unavailableUrl }, async () => {
  const packages = await fetch(new URL('/api/packages', unavailableUrl));
  assert.equal((await packages.json()).launchDemoEnabled, false);
  const post = (path, payload) => fetch(new URL(path, unavailableUrl), {
    method: 'POST', headers: { 'content-type': 'application/json', 'idempotency-key': randomUUID() }, body: JSON.stringify(payload),
  });
  assert.equal((await post('/api/estimate?scenario=offer', selection)).status, 422);
  assert.equal((await post('/api/estimate', selection)).status, 200);
  const response = await post('/api/proposals', { ...proposal, scenario: 'regular' });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: 'Proposal storage is currently unavailable. Please try again.' });
});

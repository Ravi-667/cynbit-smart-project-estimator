import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import pg from 'pg';
import { catalogVersion } from '../pricing/catalog.ts';

test('concurrent HTTP retries persist one proposal and keep its server-calculated snapshot', async () => {
  assert.ok(process.env.DATABASE_URL, 'Set DATABASE_URL to the same migrated development database as the web server');
  const baseUrl = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:3000';
  const key = randomUUID();
  const proposal = {
    selection: { catalogVersion, packageId: 'business', addonIds: ['landing', 'api'], extraPages: 0, care: 'growth' },
    scenario: 'offer', projectName: 'Integration test studio', requirements: 'A fictional integration test proposal.',
  };
  const send = (body) => fetch(new URL('/api/proposals', baseUrl), {
    method: 'POST', headers: { 'content-type': 'application/json', 'idempotency-key': key }, body: JSON.stringify(body),
  });
  const responses = await Promise.all(Array.from({ length: 6 }, () => send(proposal)));
  assert.deepEqual(responses.map(({ status }) => status).sort(), [200, 200, 200, 200, 200, 201]);
  const receipts = await Promise.all(responses.map((response) => response.json()));
  assert.equal(new Set(receipts.map(({ reference }) => reference)).size, 1);
  assert.equal((await send({ ...proposal, projectName: 'Different name' })).status, 409);

  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query('SELECT * FROM "Proposal" WHERE "idempotencyKey" = $1', [key]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].reference, receipts[0].reference);
    assert.equal(rows[0].priceSnapshot.pricedWork.minPaise, 1299800);
    assert.equal(rows[0].priceSnapshot.monthlyPaise, 99900);
    assert.deepEqual(rows[0].pendingItems, ['Advanced API integration']);
  } finally {
    await client.end();
  }
});

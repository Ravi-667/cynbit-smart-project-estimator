import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { catalogVersion } from '../pricing/catalog.ts';
import { submitProposal } from '../server/proposals.ts';

const details = {
  selection: { catalogVersion, packageId: 'business', addonIds: ['landing'], extraPages: 0, care: 'growth' },
  scenario: 'offer',
  projectName: 'Example Studio',
  requirements: 'A five-page website for a fictional studio.',
  contactEmail: 'studio@example.com',
};

function request(body, key = randomUUID()) {
  return new Request('http://localhost/api/proposals', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key },
    body: JSON.stringify(body),
  });
}

test('proposal validation rejects client totals, invalid contact email, old versions, and missing keys', async () => {
  const cases = [
    [request({ ...details, totalPaise: 1 }), 422],
    [request({ ...details, contactEmail: 'studio@cynbit.in' }), 422],
    [request({ ...details, selection: { ...details.selection, catalogVersion: 'old' } }), 409],
    [request(details, ''), 422],
  ];
  for (const [input, status] of cases) {
    const response = await submitProposal(input, () => assert.fail('Invalid requests must never reach storage'));
    assert.equal(response.status, status);
  }
});

test('proposal handler persists a server-calculated snapshot and rejects replay with changed content', async () => {
  const key = randomUUID();
  const reference = randomUUID();
  let stored;
  async function save(data) {
    const created = !stored;
    stored ??= data;
    return { created, record: { reference, requestHash: stored.requestHash, createdAt: new Date(0) } };
  }

  assert.equal((await submitProposal(request(details, key), save)).status, 201);
  assert.equal(stored.priceSnapshot.pricedWork.minPaise, 1299800);
  assert.equal(stored.priceSnapshot.monthlyPaise, 99900);
  const replay = await submitProposal(request(details, key), save);
  assert.equal(replay.status, 200);
  assert.equal((await replay.json()).reference, reference);
  assert.equal((await submitProposal(request({ ...details, projectName: 'Changed' }, key), save)).status, 409);
});

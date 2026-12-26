import assert from 'node:assert/strict';
import test from 'node:test';
import { GET as getPackages } from '../app/api/packages/route.ts';
import { GET as getAddons } from '../app/api/addons/route.ts';
import { POST as postEstimate } from '../app/api/estimate/route.ts';
import { catalogVersion } from '../pricing/catalog.ts';

const selection = { catalogVersion, packageId: 'business', addonIds: ['landing'], extraPages: 0, care: 'growth' };
const request = (body, query = '', type = 'application/json') => new Request(`http://localhost/api/estimate${query}`, {
  method: 'POST', headers: { 'content-type': type }, body,
});

test('both catalog routes expose the same version and retain quote-only entries', async () => {
  const packages = await getPackages().json();
  const addons = await getAddons().json();
  assert.equal(packages.catalogVersion, catalogVersion);
  assert.equal(addons.catalogVersion, catalogVersion);
  assert.equal(Object.keys(packages.packages).length, 5);
  assert.equal(packages.carePlans.growth, 999);
  assert.deepEqual(addons.extraPage, { min: 750, max: 1500 });
  assert.equal(addons.addons.api.kind, 'quote');
});

test('estimate route recalculates regular and illustrative launch totals', async () => {
  const regular = await postEstimate(request(JSON.stringify(selection)));
  assert.equal(regular.status, 200);
  assert.equal((await regular.json()).pricedWork.minPaise, 2099800);
  const offer = await postEstimate(request(JSON.stringify(selection), '?scenario=offer'));
  assert.equal(offer.status, 200);
  const estimate = await offer.json();
  assert.equal(estimate.pricedWork.minPaise, 1299800);
  assert.equal(estimate.monthlyPaise, 99900);
  assert.deepEqual(estimate.illustrativeMilestonesPaise, { confirmation: 649900, design: 389940, handover: 259960 });
});

test('estimate route rejects malformed, oversized, stale, and invalid requests', async () => {
  const cases = [
    [request('{'), 400],
    [request(' '.repeat(16_385)), 413],
    [request('{}', '', 'text/plain'), 415],
    [request(JSON.stringify({ ...selection, catalogVersion: 'old' })), 409],
    [request(JSON.stringify({ ...selection, addonIds: ['landing', 'landing'] })), 422],
    [request(JSON.stringify({ ...selection, total: 1 })), 422],
    [request(JSON.stringify(selection), '?scenario=offer&scenario=regular'), 422],
    [request(JSON.stringify(selection), '?unexpected=value'), 422],
    [request(JSON.stringify(selection), '?scenario=unknown'), 422],
  ];
  for (const [input, status] of cases) {
    const response = await postEstimate(input);
    assert.equal(response.status, status);
    assert.ok((await response.json()).error);
  }
});

test('disabled launch pricing is reflected in both the catalog and estimate routes', async (context) => {
  const original = process.env.ENABLE_LAUNCH_DEMO;
  context.after(() => {
    if (original === undefined) delete process.env.ENABLE_LAUNCH_DEMO;
    else process.env.ENABLE_LAUNCH_DEMO = original;
  });
  process.env.ENABLE_LAUNCH_DEMO = 'false';
  assert.equal((await getPackages().json()).launchDemoEnabled, false);
  assert.equal((await postEstimate(request(JSON.stringify(selection), '?scenario=offer'))).status, 422);
  assert.equal((await postEstimate(request(JSON.stringify(selection)))).status, 200);
});

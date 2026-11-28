import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { sanitizeArea, sanitizePreferences, confirmArea, coversArea, resolveAreaHints } from '../src/lib/service-area.ts';
const dataset = JSON.parse(readFileSync(new URL('../src/data/psgc/index.json', import.meta.url)));
const region = dataset.regions.find(r => r.code === '1300000000');
const qc = region.independent.find(c => c.name === 'Quezon City');
const cityArea = { region: { code: region.code, name: region.name }, province: null,
  city: { code: qc.code, name: qc.name }, barangay: null, areaCode: qc.code };
const barangayArea = { ...cityArea, barangay: { code: '1381300001', name: 'Alicia' } };

test('pinned PSGC index includes 18 regions and NCR independent cities without a fabricated province', () => {
  assert.equal(dataset.regions.length, 18);
  assert.equal(region.provinces.length, 0);
  assert.ok(dataset.regions.some(r => r.name.includes('Negros')));
  assert.ok(qc);
  const codes = dataset.regions.flatMap(r => [r.code, ...r.provinces.map(p => p.code), ...r.independent.map(c => c.code)]);
  assert.ok(codes.every(code => /^\d{10}$/.test(code)));
  assert.equal(codes.length, new Set(codes).size);
});
test('persistence strips exact GPS coordinates, address fields, and unexpected nested metadata', () => {
  const clean = sanitizeArea({ ...barangayArea, latitude: 14.6, longitude: 121, street: 'private',
    city: { ...qc, latitude: 14.6 } });
  assert.deepEqual(clean, barangayArea);
  assert.equal(JSON.stringify(clean).includes('latitude'), false);
});
test('confirmation deduplicates recent and saved locations and keeps them bounded', () => {
  const initial = { selected: null, recent: [], saved: [] };
  const next = confirmArea(confirmArea(initial, barangayArea, true), barangayArea, true);
  assert.equal(next.recent.length, 1); assert.equal(next.saved.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(next)), next);
});
test('invalid location preferences cannot restore coordinates or malformed records', () => {
  const restored = sanitizePreferences({ selected: { latitude: 1 }, recent: [barangayArea, { city: 'fake' }], saved: 'invalid' });
  assert.equal(restored.selected, null); assert.equal(restored.recent.length, 1); assert.deepEqual(restored.saved, []);
});
test('citywide coverage matches a barangay; barangay coverage does not imply citywide coverage', () => {
  assert.ok(coversArea(cityArea, barangayArea));
  assert.ok(coversArea(barangayArea, barangayArea));
  assert.equal(coversArea(barangayArea, cityArea), false);
  assert.equal(coversArea(barangayArea, { ...barangayArea, barangay: { code: '1381300002', name: 'Amihan' } }), false);
});
test('GPS resolves official independent city and barangay records without a province', async () => {
  const result = await resolveAreaHints({ countryCode: 'PH', city: 'Quezon City', region: 'Metro Manila', barangay: 'Alicia' }, dataset.regions,
    async () => ({ cities: [{ ...qc, barangays: [['1381300001', 'Alicia']] }] }));
  assert.deepEqual(result, barangayArea);
});
test('GPS never invents unknown barangays or selects fuzzy city-name matches', async () => {
  const result = await resolveAreaHints({ countryCode: 'PH', city: 'Quezon City', region: 'NCR', barangay: 'Unknown' }, dataset.regions,
    async () => ({ cities: [{ ...qc, barangays: [['1381300001', 'Alicia']] }] }));
  assert.equal(result.barangay, null);
  const missing = await resolveAreaHints({ countryCode: 'PH', city: 'Somewhere near Quezon' }, dataset.regions,
    async () => { throw new Error('Must not load an invented place'); });
  assert.deepEqual(missing, {});
});
test('GPS outside the Philippines falls back to manual selection', async () => {
  await assert.rejects(resolveAreaHints({ countryCode: 'US' }, dataset.regions, async () => ({ cities: [] })), /Philippine/);
});

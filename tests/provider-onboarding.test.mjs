import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyProviderOnboarding, isStorePoint, pointToWorld, worldToPoint, providerOnboardingError, providerOnboardingPayload } from '../src/lib/provider-onboarding.ts';
import { registrationMetadata } from '../src/lib/auth-validation.ts';

const area = { region: { code: '1800000000', name: 'Negros Island Region' }, province: { code: '1804500000', name: 'Negros Occidental' }, city: { code: '1804527000', name: 'Sipalay' }, barangay: null, areaCode: '1804500000' };
const valid = () => ({ ...emptyProviderOnboarding(), businessName: 'Test Repairs', category: 'home', description: 'Repair services', primaryArea: area, coverage: [area] });
test('home-service registration never requires or publishes residential coordinates', () => {
  assert.equal(providerOnboardingError(valid()), null);
  assert.equal(providerOnboardingPayload({ ...valid(), store: { latitude: 10, longitude: 122 } }).store_location, null);
});
test('store registration requires explicit valid public coordinates and accepts zero', () => {
  assert.ok(providerOnboardingError({ ...valid(), shopService: true }));
  assert.equal(providerOnboardingError({ ...valid(), shopService: true, store: { latitude: 0, longitude: 0 } }), null);
});
test('invalid coordinate values cannot pass validation', () => {
  for (const point of [{ latitude: '', longitude: 122 }, { latitude: NaN, longitude: 122 }, { latitude: Infinity, longitude: 122 }, { latitude: 91, longitude: 122 }, { latitude: 10, longitude: -181 }]) assert.equal(isStorePoint(point), false);
});
test('business setup requires real category, description, area, coverage, and service mode', () => {
  for (const change of [{ category: 'invented' }, { description: ' ' }, { businessName: '' }, { primaryArea: null }, { coverage: [] }, { homeService: false, shopService: false }]) assert.ok(providerOnboardingError({ ...valid(), ...change }));
});
test('provider location and business metadata survive confirmation-required signup', () => {
  const metadata = registrationMetadata({ firstName: 'Test', lastName: 'Professional', accountType: 'Service Provider', providerSetup: valid() });
  assert.equal(metadata.provider_onboarding.version, 1);
  assert.deepEqual(metadata.provider_onboarding.service_areas, [area]);
  assert.equal(metadata.provider_onboarding.business_name, 'Test Repairs');
  assert.equal(metadata.provider_onboarding.store_location, null);
});
test('map coordinates round trip without a longitude offset', () => {
  for (const point of [{ latitude: 0, longitude: 0 }, { latitude: 9.75, longitude: 122.4 }, { latitude: -30, longitude: -120 }]) {
    const world = pointToWorld(point, 14); const restored = worldToPoint(world.x, world.y, 14);
    assert.ok(Math.abs(point.latitude - restored.latitude) < 1e-7);
    assert.ok(Math.abs(point.longitude - restored.longitude) < 1e-7);
  }
});

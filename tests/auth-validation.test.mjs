import assert from 'node:assert/strict';
import test from 'node:test';
import { registrationMetadata, recoveryPasswordError } from '../src/lib/auth-validation.ts';

const customer = { firstName: ' Ana ', lastName: ' Reyes ', accountType: 'Customer' };

test('registration sends real names and all required auth metadata', () => {
  const metadata = registrationMetadata({ ...customer, phone: ' 09171234567 ' });
  assert.equal(metadata.first_name, 'Ana');
  assert.equal(metadata.last_name, 'Reyes');
  assert.equal(metadata.phone, '09171234567');
  assert.equal(metadata.account_type, 'Customer');
});

test('missing optional data stays null rather than inventing a service area or business', () => {
  const metadata = registrationMetadata(customer);
  assert.equal(metadata.phone, null);
  assert.equal(metadata.business_name, null);
  assert.equal(metadata.service_area, null);
  assert.equal(metadata.description, null);
});

test('provider business metadata survives the email confirmation flow', () => {
  const metadata = registrationMetadata({ ...customer, accountType: 'Service Provider',
    businessName: ' Reyes Repairs ', serviceArea: ' Quezon City ', description: ' Repairs ' });
  assert.equal(metadata.business_name, 'Reyes Repairs');
  assert.equal(metadata.service_area, 'Quezon City');
  assert.equal(metadata.description, 'Repairs');
});

test('client metadata rejects administrator, unknown, and missing account roles', () => {
  for (const accountType of ['Administrator', 'admin', '', 'customer']) {
    assert.throws(() => registrationMetadata({ ...customer, accountType }));
  }
});

test('legacy account recovery requires both real names', () => {
  assert.throws(() => registrationMetadata({ ...customer, firstName: ' ' }));
  assert.throws(() => registrationMetadata({ ...customer, lastName: '' }));
});

test('password recovery rejects short and mismatching passwords', () => {
  assert.ok(recoveryPasswordError('short', 'short'));
  assert.ok(recoveryPasswordError('valid-password', 'different-password'));
});

test('password recovery compares the exact password including whitespace', () => {
  assert.equal(recoveryPasswordError(' long password ', ' long password '), null);
  assert.ok(recoveryPasswordError(' long password ', 'long password'));
});

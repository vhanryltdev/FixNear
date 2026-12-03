import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import ts from 'typescript';
import * as validation from '../src/lib/auth-validation.ts';
import * as onboarding from '../src/lib/provider-onboarding.ts';

// Execute the actual AuthContext implementation with SDK boundaries replaced.
// These are frontend contract tests, not live Supabase or Google tests.
const require = createRequire(import.meta.url);
const source = readFileSync(new URL('../src/contexts/AuthContext.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
const fixture = { firstName: 'Test', lastName: 'Customer', email: 'test@example.com', phone: '09171234567', password: 'test-only-password-123', accountType: 'Customer' };
function context({ configured = true, signup, oauth, platform = 'web' } = {}) {
  const calls = [];
  const mock = { auth: {
    signUp: async data => { calls.push({ method: 'signup', metadata: data.options.data, redirect: data.options.emailRedirectTo }); return signup ? signup(data) : { data: { user: { id: '20000000-0000-4000-8000-000000000001', identities: [{ provider: 'email' }] }, session: null }, error: null }; },
    signInWithOAuth: async data => { calls.push({ method: 'oauth', options: data }); return oauth || { data: { url: 'https://accounts.google.com/fixture' }, error: null }; },
    signInWithPassword: async () => ({ data: {}, error: { message: 'Invalid login credentials' } }),
  }, from: () => { calls.push({ method: 'database' }); throw new Error('Unexpected database write before authentication'); }, rpc: () => { calls.push({ method: 'rpc' }); throw new Error('Unexpected RPC before authentication'); } };
  const module = { exports: {} };
  const imports = {
    'react-native': { Platform: { OS: platform } }, 'expo-web-browser': { openAuthSessionAsync: async () => ({ type: 'cancel' }) },
    '@/lib/supabase': { supabase: mock, isSupabaseConfigured: configured }, '@/lib/auth-validation': validation,
    '@/lib/provider-onboarding': onboarding, '@/lib/auth-redirect': { authRedirectUrl: () => 'https://fixnear.example/auth/callback' },
    '@/lib/auth-callback': { consumeAuthCallback: async () => {} },
  };
  new Function('require', 'module', 'exports', compiled)(name => name in imports ? imports[name] : require(name), module, module.exports);
  let auth;
  function Capture() { auth = module.exports.useAuthContext(); return null; }
  renderToString(React.createElement(module.exports.AuthProvider, null, React.createElement(Capture)));
  return { auth, calls };
}
test('Customer signup waits for confirmation without protected database writes', async () => {
  const { auth, calls } = context(); const result = await auth.signUp(fixture);
  assert.deepEqual(result, { error: null, needsConfirmation: true });
  assert.deepEqual(calls.map(call => call.method), ['signup']);
  assert.equal(calls[0].metadata.account_type, 'Customer');
  assert.equal(calls[0].metadata.first_name, 'Test');
});
test('Service Provider signup preserves business and coverage through Auth metadata', async () => {
  const { auth, calls } = context();
  const area = { region: { code: '1800000000', name: 'NIR' }, province: null, city: { code: '1804527000', name: 'Sipalay' }, barangay: null, areaCode: '1804527000' };
  const result = await auth.signUp({ ...fixture, accountType: 'Service Provider', providerSetup: {
    ...onboarding.emptyProviderOnboarding(), businessName: 'Test Repairs', category: 'home', description: 'Repairs', primaryArea: area, coverage: [area],
  } });
  assert.equal(result.needsConfirmation, true);
  assert.deepEqual(calls.map(call => call.method), ['signup']);
  assert.equal(calls[0].metadata.account_type, 'Service Provider');
  assert.deepEqual(calls[0].metadata.provider_onboarding.service_areas, [area]);
});
test('obfuscated duplicate email cannot appear as successful signup', async () => {
  const { auth } = context({ signup: () => ({ data: { user: { identities: [] }, session: null }, error: null }) });
  assert.match((await auth.signUp(fixture)).error, /already exists/);
});
test('Auth or trigger failure never reports successful registration', async () => {
  const { auth, calls } = context({ signup: () => ({ data: {}, error: { message: 'Database error saving new user' } }) });
  assert.match((await auth.signUp(fixture)).error, /Database error saving new user/);
  assert.equal(calls.length, 1);
});
test('simultaneous submit cannot create a second signup request', async () => {
  let release;
  const { auth, calls } = context({ signup: () => new Promise(resolve => { release = resolve; }) });
  const first = auth.signUp(fixture);
  assert.match((await auth.signUp(fixture)).error, /in progress/);
  release({ data: { user: { identities: [{ provider: 'email' }] }, session: null }, error: null });
  await first;
  assert.equal(calls.length, 1);
});
test('invalid credentials and unavailable configuration do not call Auth', async () => {
  const { auth, calls } = context();
  assert.ok((await auth.signUp({ ...fixture, password: 'short' })).error);
  assert.equal(calls.length, 0);
  const offline = context({ configured: false });
  assert.match((await offline.auth.signUp(fixture)).error, /configured/);
  assert.match((await offline.auth.signInWithGoogle()).error, /configured/);
  assert.equal(offline.calls.length, 0);
});
test('Google uses the OAuth SDK and a callback, not an invented profile', async () => {
  const { auth, calls } = context();
  assert.equal((await auth.signInWithGoogle()).error, null);
  assert.equal(calls[0].options.provider, 'google');
  assert.equal(calls[0].options.options.skipBrowserRedirect, false);
  assert.deepEqual(calls.map(call => call.method), ['oauth']);
});
test('Google provider errors and native cancellation remain errors', async () => {
  const failed = context({ oauth: { data: {}, error: { message: 'Provider is not enabled' } } });
  assert.match((await failed.auth.signInWithGoogle()).error, /not enabled/);
  const native = context({ platform: 'ios' });
  assert.match((await native.auth.signInWithGoogle()).error, /cancelled/);
  assert.equal(native.calls[0].options.options.skipBrowserRedirect, true);
});
test('existing-account invalid login has an understandable error', async () => {
  const { auth } = context();
  assert.match((await auth.signIn('test@example.com', 'test-only-password')).error, /Invalid email or password/);
});

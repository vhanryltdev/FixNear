import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import ts from 'typescript';
import * as areas from '../src/lib/service-area.ts';

test('administrative-area picker renders safely before a region or dataset is selected', () => {
  const source = readFileSync(new URL('../src/components/administrative-area-field.tsx', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const require = createRequire(import.meta.url);
  const View = ({ children }) => React.createElement('div', null, children);
  const module = { exports: {} };
  const imports = {
    'react-native': { View, Pressable: View, Text: View, ActivityIndicator: () => null },
    '@/components/location-picker': { SearchSelect: ({ label }) => React.createElement('span', null, label) },
    '@/lib/psgc': { regions: [], administrativeAreas: () => [], loadArea: async () => { throw new Error('Unexpected load before selection'); } },
    '@/lib/service-area': areas, '@/constants/theme': { FixNearColors: { primary: '#208AEF' } },
  };
  new Function('require', 'module', 'exports', compiled)(name => name in imports ? imports[name] : require(name), module, module.exports);
  const html = renderToString(React.createElement(module.exports.AdministrativeAreaField, { onConfirm: () => {} }));
  assert.match(html, /Region/);
  assert.match(html, /Confirm service area/);
});

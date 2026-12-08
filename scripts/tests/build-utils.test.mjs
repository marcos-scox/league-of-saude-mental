import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasDuplicates, isPcBuildStyle } from '../lib/build-utils.mjs';

test('aceita apenas estilos de build conhecidos', () => {
  for (const style of ['default', 'tank', 'ap', 'ad', 'assassin']) assert.equal(isPcBuildStyle(style), true);
  for (const style of ['support', 'AP', '', undefined]) assert.equal(isPcBuildStyle(style), false);
});

test('detecta runas repetidas e aceita seis runas distintas', () => {
  assert.equal(hasDuplicates([8005, 9111, 9104, 8017, 8304, 8347]), false);
  assert.equal(hasDuplicates([8005, 9111, 9104, 8017, 8304, 8005]), true);
});

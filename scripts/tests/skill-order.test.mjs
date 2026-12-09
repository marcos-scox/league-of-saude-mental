import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLevelOrder } from '../lib/skill-order.mjs';

test('Irelia PC: distribui Q, E e W antes de seguir a maximização Q > E > W', () => {
  assert.deepEqual(buildLevelOrder(['Q', 'E', 'W'], 'pc', 'Irelia'), [
    'Q', 'E', 'W', 'Q', 'Q', 'R', 'Q', 'Q', 'E', 'E', 'R', 'E', 'E', 'W', 'W', 'R', 'W', 'W',
  ]);
});

test('Wild Rift: usa 15 níveis, ultimate em 5/9/13 e no máximo quatro ranks básicos', () => {
  const order = buildLevelOrder(['Q', 'E', 'W'], 'wr', 'Irelia');
  assert.equal(order.length, 15);
  assert.deepEqual(order.map((skill, i) => skill === 'R' ? i + 1 : null).filter(Boolean), [5, 9, 13]);
  assert.equal(order.filter((skill) => skill === 'Q').length, 4);
  assert.equal(order.filter((skill) => skill === 'E').length, 4);
  assert.equal(order.filter((skill) => skill === 'W').length, 4);
});

test('PC: usa 18 níveis e ultimate em 6/11/16', () => {
  const order = buildLevelOrder(['W', 'Q', 'E'], 'pc', 'Brand');
  assert.equal(order.length, 18);
  assert.deepEqual(order.map((skill, i) => skill === 'R' ? i + 1 : null).filter(Boolean), [6, 11, 16]);
  for (const skill of ['Q', 'W', 'E']) assert.ok(order.filter((entry) => entry === skill).length <= 5);
});

test('não infere a sequência quando o kit usa ultimate automática ou não tem prioridade válida', () => {
  assert.equal(buildLevelOrder(['Q', 'E', 'W'], 'pc', 'Jayce'), null);
  assert.equal(buildLevelOrder([], 'pc', 'Aphelios'), null);
  assert.equal(buildLevelOrder(['Q', 'Q', 'E'], 'wr', 'Irelia'), null);
});

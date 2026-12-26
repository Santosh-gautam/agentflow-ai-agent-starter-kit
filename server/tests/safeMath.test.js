import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSafeMath } from '../utils/safeMath.js';

test('evaluates arithmetic and operator precedence cleanly', () => {
  assert.equal(evaluateSafeMath('2 + 3 * 4'), 14);
  assert.equal(evaluateSafeMath('(2 + 3) * 4'), 20);
  assert.equal(evaluateSafeMath('-5 + 12'), 7);
  assert.equal(evaluateSafeMath('10 % 3'), 1);
});

test('eliminates floating point noise for currency calculations', () => {
  assert.equal(evaluateSafeMath('1500 * 86.85'), 130275);
  assert.equal(evaluateSafeMath('0.1 + 0.2'), 0.3);
});

test('supports exponentiation, constants, and allowlisted functions', () => {
  assert.equal(evaluateSafeMath('2 ^ 3'), 8);
  assert.equal(evaluateSafeMath('2 ^ 3 ^ 2'), 512);
  assert.equal(evaluateSafeMath('sqrt(144) * 20'), 240);
  assert.equal(evaluateSafeMath('round(3.14159, 2)'), 3.14);
  assert.equal(evaluateSafeMath('max(1, 5, 3) + min(2, 8)'), 7);
  assert.ok(Math.abs(evaluateSafeMath('pi') - Math.PI) < 1e-10);
});

test('rejects code injection attempts and unsafe identifiers', () => {
  assert.throws(() => evaluateSafeMath('process.exit(1)'));
  assert.throws(() => evaluateSafeMath('globalThis'));
  assert.throws(() => evaluateSafeMath('constructor("return 1")()'));
  assert.throws(() => evaluateSafeMath('1; 2'));
  assert.throws(() => evaluateSafeMath('foo(1)'));
});

test('rejects division by zero, huge exponents, and deep nesting', () => {
  assert.throws(() => evaluateSafeMath('10 / 0'), /Division by zero/);
  assert.throws(() => evaluateSafeMath('10 % 0'), /Modulo by zero/);
  assert.throws(() => evaluateSafeMath('2 ^ 99999'), /safe limit/);
  assert.throws(() => evaluateSafeMath('('.repeat(30) + '1' + ')'.repeat(30)), /too deep/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { getTeamPrice } from '../src/pricing.js';

test('returns the announced team fee for each eligible team size', () => {
  assert.deepEqual([2, 3, 4, 5].map(getTeamPrice), [700, 999, 1300, 1500]);
});

test('rejects team sizes outside the event rules', () => {
  assert.throws(() => getTeamPrice(1), RangeError);
  assert.throws(() => getTeamPrice(6), RangeError);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDatabaseUrl } from '../src/database-url.js';

test('upgrades legacy SSL aliases to full certificate verification', () => {
  const normalized = new URL(normalizeDatabaseUrl('postgresql://user:pass@host/db?sslmode=require'));
  assert.equal(normalized.searchParams.get('sslmode'), 'verify-full');
});

test('preserves explicit SSL disablement for local Postgres', () => {
  const normalized = new URL(normalizeDatabaseUrl('postgresql://user:pass@localhost/db?sslmode=disable'));
  assert.equal(normalized.searchParams.get('sslmode'), 'disable');
});

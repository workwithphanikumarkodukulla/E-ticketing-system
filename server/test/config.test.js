import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEnvironment } from '../src/config.js';

test('accepts a complete development environment', () => {
  const config = validateEnvironment({
    NODE_ENV: 'development',
    DATABASE_URL: 'postgresql://user:password@localhost/vibecoding',
    JWT_SECRET: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890',
    CLIENT_URL: 'http://localhost:5173',
    UPI_ID: 'vibecoding@okaxis',
  });
  assert.equal(config.isProduction, false);
  assert.deepEqual(config.clientOrigins, ['http://localhost:5173']);
});

test('rejects an insecure JWT secret', () => {
  assert.throws(() => validateEnvironment({
    NODE_ENV: 'development',
    DATABASE_URL: 'postgresql://user:password@localhost/vibecoding',
    JWT_SECRET: 'replace-with-a-long-random-secret',
    CLIENT_URL: 'http://localhost:5173',
    UPI_ID: 'vibecoding@okaxis',
  }), /JWT_SECRET/);
});

test('requires HTTPS and admin credentials in production', () => {
  assert.throws(() => validateEnvironment({
    NODE_ENV: 'production',
    DATABASE_URL: 'postgresql://user:password@host/db',
    JWT_SECRET: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890',
    CLIENT_URL: 'http://example.com',
    UPI_ID: 'vibecoding@okaxis',
  }), /HTTPS|ADMIN/);
});

test('rejects malformed UPI IDs', () => {
  assert.throws(() => validateEnvironment({
    NODE_ENV: 'development',
    DATABASE_URL: 'postgresql://user:password@localhost/vibecoding',
    JWT_SECRET: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890',
    CLIENT_URL: 'http://localhost:5173',
    UPI_ID: 'not-a-upi-id',
  }), /UPI_ID/);
});

test('requires jury credentials together and with a strong password', () => {
  const base = {
    NODE_ENV: 'development',
    DATABASE_URL: 'postgresql://user:password@localhost/vibecoding',
    JWT_SECRET: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890',
    CLIENT_URL: 'http://localhost:5173',
    UPI_ID: 'vibecoding@okaxis',
  };
  assert.throws(() => validateEnvironment({ ...base, JURY_EMAIL: 'jury@example.com' }), /configured together/);
  assert.throws(() => validateEnvironment({ ...base, JURY_EMAIL: 'jury@example.com', JURY_PASSWORD: 'short' }), /16 characters/);
});

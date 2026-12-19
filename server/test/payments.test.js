import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUpiPaymentUri } from '../src/payments.js';

test('builds a fixed-amount UPI payment URI with a unique reference', () => {
  const uri = new URL(buildUpiPaymentUri({
    upiId: 'vibecoding@okaxis',
    amountPaise: 15000,
    registrationId: 'HN27-00001',
    paymentId: 'payment123',
  }));
  assert.equal(uri.protocol, 'upi:');
  assert.equal(uri.hostname, 'pay');
  assert.equal(uri.searchParams.get('pa'), 'vibecoding@okaxis');
  assert.equal(uri.searchParams.get('am'), '150.00');
  assert.equal(uri.searchParams.get('cu'), 'INR');
  assert.equal(uri.searchParams.get('tn'), 'Team HN27-00001');
  assert.equal(uri.searchParams.get('tr'), 'HNpayment123');
});

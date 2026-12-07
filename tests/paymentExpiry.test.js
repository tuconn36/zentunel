const assert = require('node:assert/strict');
const { test } = require('node:test');
const { isPendingExpired } = require('../src/utils/paymentCore');

const created = Date.parse('2026-12-07T10:00:00Z');
const lifetime = 30 * 60 * 1000;
const pending = { status: 0, created_at: created / 1000 };

test('pending deposit remains payable before 30 minutes', () => {
  assert.equal(isPendingExpired(pending, created + lifetime - 1), false);
});

test('pending deposit expires at exactly 30 minutes and stays expired', () => {
  assert.equal(isPendingExpired(pending, created + lifetime), true);
  assert.equal(isPendingExpired(pending, created + lifetime + 60_000), true);
});

test('accepts numeric strings and ISO timestamps from the API', () => {
  for (const createdAt of [String(created / 1000), '2026-12-07T10:00:00Z']) {
    assert.equal(isPendingExpired({ status: '0', created_at: createdAt }, created + lifetime), true);
  }
});

test('respects an earlier server expiry without extending the 30-minute limit', () => {
  const earlier = { ...pending, expires_at: (created + 600_000) / 1000 };
  const later = { ...pending, expires_at: (created + 3_600_000) / 1000 };
  assert.equal(isPendingExpired(earlier, created + 600_000 - 1), false);
  assert.equal(isPendingExpired(earlier, created + 600_000), true);
  assert.equal(isPendingExpired(later, created + lifetime), true);
});

test('never expires processing, cancelled, successful, or deducted deposits', () => {
  for (const status of [1, 2, 3, 4, '1', '2', '3', '4']) {
    assert.equal(isPendingExpired({ ...pending, status }, created + lifetime * 2), false);
  }
});

test('missing or invalid dates and statuses do not imply expiry', () => {
  for (const record of [null, {}, { status: 0 }, { status: 0, created_at: 'invalid' }, { status: 0, created_at: 0 }, { ...pending, status: null }, { ...pending, status: '' }]) {
    assert.equal(isPendingExpired(record, created + lifetime), false);
  }
});

test('only derives a display state and leaves the server record unchanged', () => {
  const record = Object.freeze({ ...pending });
  assert.equal(isPendingExpired(record, created + lifetime), true);
  assert.equal(record.status, 0);
});

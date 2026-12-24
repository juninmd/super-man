import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ensureStorage } from '../src/lib/storage.ts';

const fakeStorage = (data: Record<string, string>, isFull = false) => ({
  get length() { return Object.keys(data).length; },
  key: (i: number) => Object.keys(data)[i] ?? null,
  getItem: (k: string) => data[k] ?? null,
  setItem: (k: string, v: string) => {
    if (isFull) throw new DOMException('full', 'QuotaExceededError');
    data[k] = v;
  },
  removeItem: (k: string) => { delete data[k]; },
  clear: () => {},
}) as Storage;

test('working storage is left alone, without leftovers from the check', () => {
  const data = { habitStreak2026: '6' };
  const real = fakeStorage(data);
  const owner = { localStorage: real };
  assert.equal(ensureStorage(owner), true);
  assert.equal(owner.localStorage, real);
  assert.deepEqual(data, { habitStreak2026: '6' });
});

test('blocked storage becomes a working one in memory', () => {
  const owner = Object.defineProperty({} as { localStorage: Storage }, 'localStorage', {
    configurable: true,
    get: () => { throw new DOMException('denied', 'SecurityError'); },
  });
  assert.equal(ensureStorage(owner), false);
  assert.equal(owner.localStorage.getItem('habitDate2026'), null);
  owner.localStorage.setItem('habitDate2026', '2026-12-24');
  assert.equal(owner.localStorage.getItem('habitDate2026'), '2026-12-24');
  owner.localStorage.removeItem('habitDate2026');
  assert.equal(owner.localStorage.length, 0);
});

test('full storage keeps showing what was already saved', () => {
  const owner = { localStorage: fakeStorage({ habitStreak2026: '6', mementoMoriDate: '1995-06-14' }, true) };
  assert.equal(ensureStorage(owner), false);
  assert.equal(owner.localStorage.getItem('habitStreak2026'), '6');
  assert.equal(owner.localStorage.getItem('mementoMoriDate'), '1995-06-14');
});

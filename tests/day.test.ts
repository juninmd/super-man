import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { localDateKey, msUntilNextDay } from '../src/lib/day.ts';

const originalZone = process.env.TZ;
afterEach(() => {
  if (originalZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalZone;
});

test('late evening in São Paulo still belongs to the same day, although UTC is already in the next one', () => {
  process.env.TZ = 'America/Sao_Paulo';
  const night = new Date('2026-12-24T23:59:00-03:00');
  assert.equal(night.toISOString().slice(0, 10), '2026-12-25');
  assert.equal(localDateKey(night), '2026-12-24');
  assert.equal(localDateKey(new Date('2026-12-25T00:00:00-03:00')), '2026-12-25');
});

test('the day also follows the clock east of Greenwich', () => {
  process.env.TZ = 'Asia/Tokyo';
  assert.equal(localDateKey(new Date('2026-12-31T23:59:59+09:00')), '2026-12-31');
  assert.equal(localDateKey(new Date('2027-01-01T00:00:00+09:00')), '2027-01-01');
});

test('February 29 exists only in leap years', () => {
  assert.equal(localDateKey(new Date(2028, 1, 29)), '2028-02-29');
  assert.equal(localDateKey(new Date(2027, 1, 29)), '2027-03-01');
});

test('counts the time left until midnight', () => {
  process.env.TZ = 'America/Sao_Paulo';
  assert.equal(msUntilNextDay(new Date(2026, 11, 24, 23, 59, 30)), 30_000);
  assert.equal(msUntilNextDay(new Date(2026, 11, 24)), 86_400_000);
});

test('a day with a daylight saving change has 23 hours', () => {
  process.env.TZ = 'America/New_York';
  assert.equal(msUntilNextDay(new Date(2026, 2, 8)), 23 * 3_600_000);
});

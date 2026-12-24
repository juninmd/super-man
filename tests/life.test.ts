import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseLocalDate, timeLeft, totalWeeks, weeksLived } from '../src/lib/life.ts';

const at = (text: string) => new Date(text);
const born = (text: string) => parseLocalDate(text)!;

test('a newborn has exactly 80 years left, not 80 years and 20 days', () => {
  assert.deepEqual(timeLeft(born('2026-01-01'), at('2026-01-01T00:00:00')), { years: 80, days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test('counts whole calendar years and the days after them', () => {
  assert.deepEqual(timeLeft(born('1995-06-14'), at('2026-12-24T12:00:00')), { years: 48, days: 171, hours: 12, minutes: 0, seconds: 0 });
});

test('a birthday leaves a whole number of years', () => {
  const left = timeLeft(born('1995-06-14'), at('2027-06-14T00:00:00'));
  assert.deepEqual([left?.years, left?.days], [48, 0]);
});

test('time runs out on the 80th birthday', () => {
  assert.ok(timeLeft(born('1946-12-24'), at('2026-12-23T23:59:59')));
  assert.equal(timeLeft(born('1946-12-24'), at('2026-12-24T00:00:00')), null);
});

test('80 years hold 4174 weeks and the last one is reached at the end', () => {
  const birth = born('1946-12-24');
  assert.equal(totalWeeks(birth), 4174);
  assert.equal(weeksLived(birth, at('2025-12-24T00:00:00')), 4122);
  assert.equal(weeksLived(birth, at('2026-12-24T00:00:00')), 4174);
  assert.equal(weeksLived(birth, at('2040-01-01T00:00:00')), 4174);
});

test('someone born on February 29 still gets a valid end date', () => {
  assert.deepEqual(timeLeft(born('2020-02-29'), at('2020-02-29T00:00:00')), { years: 80, days: 0, hours: 0, minutes: 0, seconds: 0 });
  assert.equal(timeLeft(born('2020-02-29'), at('2100-03-01T00:00:00')), null);
});

test('rejects dates that do not exist', () => {
  assert.equal(parseLocalDate('2026-02-30'), null);
  assert.equal(parseLocalDate('14/06/1995'), null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JOURNAL_RECORDS_NAMESPACE,
  MAX_ENTRIES,
  MAX_TEXT_LENGTH,
  buildEntry,
  deleteJournalEntry,
  isValidDateKey,
  isValidJournalPayload,
  loadJournal,
  localDateKey,
  saveJournalEntry,
  summarizeJournal,
} from '../src/lib/journal.ts';
import type { JournalEntry, JournalStorage } from '../src/lib/journal.ts';
import { createBackup, parseBackup } from '../src/lib/backup.ts';

type FakeStorage = JournalStorage & { dump: () => Record<string, string> };

const createStorage = (initial: Record<string, string> = {}): FakeStorage => {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    dump: () => Object.fromEntries(map),
  };
};

const makeEntry = (date: string, score = 4, victory = 'Finished the hard task'): JournalEntry => ({
  date,
  victory,
  failure: 'Checked the phone at lunch',
  nextAction: 'Start deep work before sunrise',
  score,
  updatedAt: `${date}T22:00:00.000Z`,
});

test('dates are local and validated as real calendar days', () => {
  assert.equal(localDateKey(new Date(2026, 0, 5, 23, 30)), '2026-01-05');
  assert.equal(localDateKey(new Date(2024, 1, 29)), '2024-02-29');
  assert.equal(isValidDateKey('2024-02-29'), true);
  assert.equal(isValidDateKey('2026-02-29'), false);
  assert.equal(isValidDateKey('2026-12-32'), false);
  assert.equal(isValidDateKey('24/12/2026'), false);
});

test('buildEntry trims answers and rejects blank, oversized or out-of-range input', () => {
  const built = buildEntry(
    { date: '2026-12-24', victory: '  Trained  ', failure: '', nextAction: ' Read  ', score: 5 },
    new Date('2026-12-24T22:00:00.000Z'),
  );
  assert.equal(built.ok, true);
  if (built.ok) {
    assert.equal(built.entry.victory, 'Trained');
    assert.equal(built.entry.nextAction, 'Read');
    assert.equal(built.entry.updatedAt, '2026-12-24T22:00:00.000Z');
  }

  const invalid = [
    { date: '2026-12-24', victory: ' ', failure: '', nextAction: '', score: 3 },
    { date: '2026-12-24', victory: 'x'.repeat(MAX_TEXT_LENGTH + 1), failure: '', nextAction: '', score: 3 },
    { date: '2026-12-24', victory: 'ok', failure: '', nextAction: '', score: 0 },
    { date: '2026-12-24', victory: 'ok', failure: '', nextAction: '', score: 6 },
    { date: '2026-12-24', victory: 'ok', failure: '', nextAction: '', score: 2.5 },
    { date: '2026-13-01', victory: 'ok', failure: '', nextAction: '', score: 3 },
  ];
  for (const input of invalid) {
    assert.equal(buildEntry(input).ok, false, `expected rejection for ${JSON.stringify(input)}`);
  }
});

test('save, reload, overwrite same day and delete keep newest reviews first', () => {
  const storage = createStorage();
  const older = saveJournalEntry(storage, makeEntry('2026-12-22'));
  const newer = saveJournalEntry(storage, makeEntry('2026-12-24', 5));
  assert.equal(older.ok, true);
  assert.equal(newer.ok, true);
  if (!newer.ok) return;
  assert.deepEqual(newer.entries.map((entry) => entry.date), ['2026-12-24', '2026-12-22']);

  const updated = saveJournalEntry(storage, makeEntry('2026-12-24', 2, 'Updated victory'));
  assert.equal(updated.ok, true);
  if (!updated.ok) return;
  assert.equal(updated.entries.length, 2);
  assert.equal(updated.entries[0].score, 2);
  assert.equal(updated.entries[0].victory, 'Updated victory');

  const reloaded = loadJournal(storage);
  assert.equal(reloaded.error, null);
  assert.deepEqual(reloaded.entries, updated.entries);

  const deleted = deleteJournalEntry(storage, '2026-12-24');
  assert.equal(deleted.ok, true);
  if (!deleted.ok) return;
  assert.deepEqual(deleted.entries.map((entry) => entry.date), ['2026-12-22']);
  assert.deepEqual(Object.keys(JSON.parse(storage.dump()[JOURNAL_RECORDS_NAMESPACE])), ['2026-12-22']);
});

test('storage keeps at most the newest MAX_ENTRIES reviews', () => {
  const storage = createStorage();
  const start = new Date(2026, 0, 1);
  const total = MAX_ENTRIES + 5;
  for (let i = 0; i < total; i += 1) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const saved = saveJournalEntry(storage, makeEntry(localDateKey(day), 4));
    assert.equal(saved.ok, true);
  }
  const loaded = loadJournal(storage);
  assert.equal(loaded.entries.length, MAX_ENTRIES);
  assert.equal(loaded.entries[0].date, localDateKey(new Date(2026, 0, total)));
  assert.equal(loaded.entries[loaded.entries.length - 1].date, '2026-01-06');
});

test('corrupt or blocked storage reports an error instead of crashing', () => {
  const corrupt = loadJournal(createStorage({ [JOURNAL_RECORDS_NAMESPACE]: '{broken' }));
  assert.deepEqual(corrupt.entries, []);
  assert.match(corrupt.error ?? '', /could not be read/i);

  const unknownShape = loadJournal(createStorage({ [JOURNAL_RECORDS_NAMESPACE]: '[]' }));
  assert.match(unknownShape.error ?? '', /could not be read/i);

  const skippingInvalid = loadJournal(
    createStorage({
      [JOURNAL_RECORDS_NAMESPACE]: JSON.stringify({
        '2026-12-24': makeEntry('2026-12-24'),
        '2026-12-23': { ...makeEntry('2026-12-23'), score: 99 },
      }),
    }),
  );
  assert.equal(skippingInvalid.error, null);
  assert.deepEqual(skippingInvalid.entries.map((entry) => entry.date), ['2026-12-24']);

  const throwing: JournalStorage = {
    getItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  };
  assert.match(loadJournal(throwing).error ?? '', /unavailable/i);
  const write = saveJournalEntry(throwing, makeEntry('2026-12-24'));
  assert.equal(write.ok, false);
  if (!write.ok) assert.match(write.error, /browser storage/i);
});

test('saveJournalEntry refuses invalid entries before touching storage', () => {
  const storage = createStorage();
  const invalid = { ...makeEntry('2026-12-24'), victory: 'x'.repeat(MAX_TEXT_LENGTH + 1) };
  const result = saveJournalEntry(storage, invalid);
  assert.equal(result.ok, false);
  assert.deepEqual(storage.dump(), {});
});

test('summary counts reviews in the last 7 days and averages the score', () => {
  const entries = [
    makeEntry('2026-12-24', 5),
    makeEntry('2026-12-18', 3),
    makeEntry('2026-12-17', 1),
    makeEntry('2026-12-10', 4),
  ];
  assert.deepEqual(summarizeJournal(entries, new Date(2026, 11, 24, 21, 0)), {
    total: 4,
    last7Days: 2,
    averageScore: 3.3,
  });
  assert.deepEqual(summarizeJournal([], new Date(2026, 11, 24)), {
    total: 0,
    last7Days: 0,
    averageScore: null,
  });
});

test('backup includes journal reviews and rejects malformed journal payloads', () => {
  const storage = createStorage();
  saveJournalEntry(storage, makeEntry('2026-12-24', 5));
  const backup = createBackup(storage, new Date('2026-12-24T23:00:00.000Z'));
  assert.equal(typeof backup.data[JOURNAL_RECORDS_NAMESPACE], 'string');
  assert.equal(isValidJournalPayload(backup.data[JOURNAL_RECORDS_NAMESPACE] ?? ''), true);

  const parsed = parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.backup.data[JOURNAL_RECORDS_NAMESPACE], backup.data[JOURNAL_RECORDS_NAMESPACE]);

  const malformed = JSON.parse(JSON.stringify(backup));
  malformed.data[JOURNAL_RECORDS_NAMESPACE] = JSON.stringify({ '2026-12-24': { ...makeEntry('2026-12-24'), score: 7 } });
  assert.equal(parseBackup(JSON.stringify(malformed)).ok, false);
});

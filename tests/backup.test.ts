import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBackup,
  createBackup,
  parseBackup,
  serializeBackup,
  summarizeBackup,
} from '../src/lib/backup.ts';
import type { BackupFile, StorageLike } from '../src/lib/backup.ts';

type FakeStorage = StorageLike & { dump: () => Record<string, string> };

const createStorage = (initial: Record<string, string> = {}): FakeStorage => {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
    dump: () => Object.fromEntries(map),
  };
};

const sampleData = {
  habitDate2026: '2026-12-24',
  habitState2026: JSON.stringify([true, false, true, true]),
  habitStreak2026: '7',
  habitStreakDate2026: '2026-12-24',
  mementoMoriDate: '1990-05-14',
};

test('backup round-trip preserves progress and leaves other apps alone', () => {
  const source = createStorage({ ...sampleData, unrelated: 'keep' });
  const backup = createBackup(source, new Date('2026-12-24T12:00:00.000Z'));

  assert.equal(backup.app, 'mqsculus-protocol');
  assert.equal(backup.version, 1);
  assert.equal(backup.exportedAt, '2026-12-24T12:00:00.000Z');
  assert.deepEqual(backup.data, sampleData);

  const parsed = parseBackup(serializeBackup(backup));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const target = createStorage({
    habitState2026: JSON.stringify([false, false]),
    mementoMoriDate: '2000-01-01',
    unrelated: 'keep',
  });
  assert.deepEqual(applyBackup(parsed.backup, target), { ok: true });
  assert.deepEqual(target.dump(), { ...sampleData, unrelated: 'keep' });
});

test('restoring a backup removes app fields it does not contain', () => {
  const backup: BackupFile = {
    app: 'mqsculus-protocol',
    version: 1,
    exportedAt: '2026-12-24T12:00:00.000Z',
    data: { habitStreak2026: '0' },
  };
  const target = createStorage({
    ...sampleData,
    otherApp: 'keep',
  });

  assert.deepEqual(applyBackup(backup, target), { ok: true });
  assert.deepEqual(target.dump(), { habitStreak2026: '0', otherApp: 'keep' });
});

test('import rejects invalid files, versions and unknown fields', () => {
  const validBackup = {
    app: 'mqsculus-protocol',
    version: 1,
    exportedAt: '2026-12-24T12:00:00.000Z',
    data: { habitStreak2026: '3' },
  };
  const cases: Array<[string, string]> = [
    ['{broken', 'File is not valid JSON.'],
    [JSON.stringify({ ...validBackup, app: 'other' }), 'This file is not an Mqsculus Protocol backup.'],
    [JSON.stringify({ ...validBackup, version: 2 }), 'Unsupported backup version.'],
    [JSON.stringify({ ...validBackup, exportedAt: 'never' }), 'Backup date is missing or invalid.'],
    [JSON.stringify({ ...validBackup, data: [] }), 'Backup data is missing or invalid.'],
    [JSON.stringify({ ...validBackup, data: {} }), 'Backup contains no saved progress.'],
    [JSON.stringify({ ...validBackup, data: { unknownKey: 'x' } }), 'Backup contains an unknown field.'],
    [
      JSON.stringify({ ...validBackup, data: Object.fromEntries([['__proto__', 'x']]) }),
      'Backup contains an unknown field.',
    ],
  ];

  for (const [raw, error] of cases) {
    assert.deepEqual(parseBackup(raw), { ok: false, error });
  }
});

test('import rejects invalid field values', () => {
  const base = {
    app: 'mqsculus-protocol',
    version: 1,
    exportedAt: '2026-12-24T12:00:00.000Z',
  };
  const invalidData: Array<Record<string, unknown>> = [
    { habitDate2026: '2026-02-30' },
    { habitStreakDate2026: '24/12/2026' },
    { mementoMoriDate: '1990-13-01' },
    { habitStreak2026: '-1' },
    { habitStreak2026: 'seven' },
    { habitStreak2026: 7 },
    { habitState2026: 'not json' },
    { habitState2026: JSON.stringify([true, 'false']) },
    { habitState2026: JSON.stringify(new Array(201).fill(true)) },
  ];

  for (const data of invalidData) {
    const result = parseBackup(JSON.stringify({ ...base, data }));
    assert.equal(result.ok, false, `expected rejection for ${JSON.stringify(data)}`);
  }
});

test('failed restore rolls back partially written fields', () => {
  const backup: BackupFile = {
    app: 'mqsculus-protocol',
    version: 1,
    exportedAt: '2026-12-24T12:00:00.000Z',
    data: {
      habitDate2026: '2026-12-24',
      habitState2026: JSON.stringify([true]),
      habitStreak2026: '7',
    },
  };
  const state = createStorage({
    habitDate2026: '2026-12-01',
    habitState2026: JSON.stringify([false]),
    habitStreak2026: '1',
  });
  const failingStorage: StorageLike = {
    getItem: (key) => state.getItem(key),
    removeItem: (key) => state.removeItem(key),
    setItem: (key, value) => {
      if (key === 'habitStreak2026' && value === '7') {
        throw new Error('QuotaExceededError');
      }
      state.setItem(key, value);
    },
  };

  const result = applyBackup(backup, failingStorage);
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /browser storage/i);
  assert.deepEqual(state.dump(), {
    habitDate2026: '2026-12-01',
    habitState2026: JSON.stringify([false]),
    habitStreak2026: '1',
  });
});

test('summary counts saved fields, completed habits, streak and birth date', () => {
  const backup = createBackup(createStorage(sampleData));
  assert.deepEqual(summarizeBackup(backup), {
    savedFields: 5,
    completedHabits: 3,
    streak: 7,
    hasBirthDate: true,
  });
});

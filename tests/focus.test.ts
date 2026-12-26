import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_FOCUS_KEY,
  FOCUS_DURATION_MS,
  FOCUS_SESSIONS_KEY,
  completeFocusSession,
  focusTabTitle,
  formatClock,
  loadFocusState,
  localDateKey,
  pauseFocusSession,
  remainingMs,
  resetFocusSession,
  resumeFocusSession,
  startFocusSession,
} from '../src/lib/focus.ts';
import type { StorageLike } from '../src/lib/focus.ts';

const createStorage = (initial: Record<string, string> = {}): StorageLike & {
  dump: () => Record<string, string>;
} => {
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

test('formatClock renders a stable mm:ss countdown', () => {
  assert.equal(formatClock(FOCUS_DURATION_MS), '25:00');
  assert.equal(formatClock(61_000), '01:01');
  assert.equal(formatClock(1), '00:01');
  assert.equal(formatClock(0), '00:00');
  assert.equal(formatClock(-5000), '00:00');
  assert.equal(formatClock(90 * 60 * 1000), '90:00');
});

test('starting, pausing and resuming keeps time spent focused', () => {
  const storage = createStorage();
  const start = new Date('2026-12-24T12:00:00.000Z');

  const running = startFocusSession(storage, start);
  assert.equal(running.durationMs, FOCUS_DURATION_MS);
  assert.equal(running.endsAt, start.getTime() + FOCUS_DURATION_MS);
  assert.equal(remainingMs(running, new Date(start.getTime() + 60_000)), FOCUS_DURATION_MS - 60_000);

  const pauseAt = new Date(start.getTime() + 5 * 60_000);
  const paused = pauseFocusSession(storage, running, pauseAt);
  assert.equal(paused.endsAt, null);
  assert.equal(paused.remainingMs, FOCUS_DURATION_MS - 5 * 60_000);

  const loaded = loadFocusState(storage, new Date(pauseAt.getTime() + 60 * 60_000));
  assert.deepEqual(loaded.session, paused);

  const resumeAt = new Date(pauseAt.getTime() + 60 * 60_000);
  const resumed = resumeFocusSession(storage, paused, resumeAt);
  assert.equal(resumed.endsAt, resumeAt.getTime() + paused.remainingMs);
  assert.equal(remainingMs(resumed, resumeAt), paused.remainingMs);
});

test('reload restores a running session and counts an expired one once', () => {
  const storage = createStorage();
  const start = new Date('2026-12-24T12:00:00.000Z');
  const running = startFocusSession(storage, start);

  const reloaded = loadFocusState(storage, new Date(start.getTime() + 60_000));
  assert.equal(reloaded.session?.endsAt, running.endsAt);
  assert.equal(reloaded.sessionsToday, 0);

  const afterDue = loadFocusState(storage, new Date(start.getTime() + FOCUS_DURATION_MS));
  assert.equal(afterDue.session, null);
  assert.equal(afterDue.sessionsToday, 1);
  assert.equal(storage.getItem(ACTIVE_FOCUS_KEY), null);

  const secondReload = loadFocusState(storage, new Date(start.getTime() + FOCUS_DURATION_MS + 1000));
  assert.equal(secondReload.sessionsToday, 1);
});

test('completing increments the daily counter and resets on a new day', () => {
  const storage = createStorage();
  const dayOne = new Date('2026-12-24T12:00:00.000Z');
  startFocusSession(storage, dayOne);
  assert.equal(completeFocusSession(storage, dayOne), 1);
  assert.equal(completeFocusSession(storage, dayOne), 2);

  const loadedSameDay = loadFocusState(storage, dayOne);
  assert.equal(loadedSameDay.sessionsToday, 2);

  const nextDay = new Date('2026-12-25T09:00:00.000Z');
  assert.equal(localDateKey(nextDay), '2026-12-25');
  assert.equal(loadFocusState(storage, nextDay).sessionsToday, 0);
  assert.equal(completeFocusSession(storage, nextDay), 1);

  const saved = JSON.parse(storage.getItem(FOCUS_SESSIONS_KEY) ?? '{}') as {
    date?: string;
    count?: number;
  };
  assert.deepEqual(saved, { date: '2026-12-25', count: 1 });
});

test('reset clears the active session without earning a session', () => {
  const storage = createStorage();
  startFocusSession(storage, new Date('2026-12-24T12:00:00.000Z'));
  resetFocusSession(storage);

  const state = loadFocusState(storage, new Date('2026-12-24T12:01:00.000Z'));
  assert.deepEqual(state, { session: null, sessionsToday: 0 });
  assert.equal(storage.getItem(ACTIVE_FOCUS_KEY), null);
});

test('corrupted or tampered storage falls back safely', () => {
  const cases: Array<Record<string, string>> = [
    { [ACTIVE_FOCUS_KEY]: '{broken' },
    { [ACTIVE_FOCUS_KEY]: JSON.stringify({ durationMs: -1, remainingMs: 0, endsAt: null }) },
    { [ACTIVE_FOCUS_KEY]: JSON.stringify({ durationMs: 1000, remainingMs: 500, endsAt: null }) },
    { [ACTIVE_FOCUS_KEY]: JSON.stringify({ durationMs: FOCUS_DURATION_MS, remainingMs: 0, endsAt: 'soon' }) },
    { [FOCUS_SESSIONS_KEY]: '{broken' },
    { [FOCUS_SESSIONS_KEY]: JSON.stringify({ date: '2026-12-24', count: -3 }) },
    { [FOCUS_SESSIONS_KEY]: JSON.stringify({ date: '2026-12-23', count: 9 }) },
  ];

  for (const initial of cases) {
    const storage = createStorage(initial);
    const state = loadFocusState(storage, new Date('2026-12-24T12:00:00.000Z'));
    assert.equal(state.sessionsToday, 0, JSON.stringify(initial));
    assert.equal(state.session, null, JSON.stringify(initial));
  }
});

test('blocked storage never crashes the timer', () => {
  const blocked: StorageLike = {
    getItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
    removeItem: () => {
      throw new Error('SecurityError');
    },
  };
  const now = new Date('2026-12-24T12:00:00.000Z');
  assert.deepEqual(loadFocusState(blocked, now), { session: null, sessionsToday: 0 });
  const session = startFocusSession(blocked, now);
  assert.equal(remainingMs(session, now), FOCUS_DURATION_MS);
  assert.equal(completeFocusSession(blocked, now), 1);
  resetFocusSession(blocked);
});

test('the tab title follows the session', () => {
  const storage = createStorage();
  const start = new Date('2026-12-24T12:00:00.000Z');
  const minuteLater = new Date(start.getTime() + 60_000);

  assert.equal(focusTabTitle(null, start, false), null);
  const running = startFocusSession(storage, start);
  assert.equal(focusTabTitle(running, minuteLater, false), '24:00 · Focus');
  const paused = pauseFocusSession(storage, running, minuteLater);
  assert.equal(focusTabTitle(paused, new Date(start.getTime() + 600_000), false), 'Paused 24:00 · Focus');
  assert.equal(focusTabTitle(null, start, true), '✓ Focus complete');
});

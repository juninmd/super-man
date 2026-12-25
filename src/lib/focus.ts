export const ACTIVE_FOCUS_KEY = 'focusSession2026';
export const FOCUS_SESSIONS_KEY = 'focusSessions2026';
export const FOCUS_DURATION_MS = 25 * 60 * 1000;

const MIN_DURATION_MS = 60 * 1000;
const MAX_DURATION_MS = 4 * 60 * 60 * 1000;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface FocusSession {
  durationMs: number;
  remainingMs: number;
  endsAt: number | null;
}

export interface FocusState {
  session: FocusSession | null;
  sessionsToday: number;
}

interface SessionCount {
  date: string;
  count: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export const localDateKey = (date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const normalizeDuration = (durationMs: number): number =>
  Number.isFinite(durationMs)
    ? clamp(Math.round(durationMs), MIN_DURATION_MS, MAX_DURATION_MS)
    : FOCUS_DURATION_MS;

export const formatClock = (ms: number): string => {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

export const remainingMs = (session: FocusSession, now: Date): number => {
  if (session.endsAt === null) return clamp(session.remainingMs, 0, session.durationMs);
  return clamp(session.endsAt - now.getTime(), 0, session.durationMs);
};

/** What the browser tab says, so the time left is visible while working in another tab. */
export const focusTabTitle = (session: FocusSession | null, now: Date, finishedAway: boolean): string | null => {
  if (!session) return finishedAway ? '✓ Focus complete' : null;
  const clock = formatClock(remainingMs(session, now));
  return session.endsAt === null ? `Paused ${clock} · Focus` : `${clock} · Focus`;
};

const parseJson = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const sanitizeSession = (value: unknown): FocusSession | null => {
  if (!isRecord(value)) return null;
  const { durationMs, remainingMs: remaining, endsAt } = value;
  if (
    typeof durationMs !== 'number' ||
    !Number.isFinite(durationMs) ||
    durationMs < MIN_DURATION_MS ||
    durationMs > MAX_DURATION_MS ||
    typeof remaining !== 'number' ||
    !Number.isFinite(remaining) ||
    remaining < 0 ||
    remaining > durationMs
  ) {
    return null;
  }
  if (endsAt !== null && (typeof endsAt !== 'number' || !Number.isFinite(endsAt) || endsAt < 0)) {
    return null;
  }
  return { durationMs, remainingMs: remaining, endsAt };
};

const readCount = (storage: StorageLike, date: Date): number => {
  try {
    const raw = storage.getItem(FOCUS_SESSIONS_KEY);
    if (!raw) return 0;
    const parsed = parseJson(raw);
    if (!isRecord(parsed)) return 0;
    const { date: savedDate, count } = parsed;
    if (
      savedDate !== localDateKey(date) ||
      typeof count !== 'number' ||
      !Number.isInteger(count) ||
      count < 0 ||
      count > 1000
    ) {
      return 0;
    }
    return count;
  } catch {
    return 0;
  }
};

const writeCount = (storage: StorageLike, date: Date, count: number): void => {
  const payload: SessionCount = { date: localDateKey(date), count };
  try {
    storage.setItem(FOCUS_SESSIONS_KEY, JSON.stringify(payload));
  } catch {
    // Storage may be full or blocked; the timer still works in memory.
  }
};

const writeSession = (storage: StorageLike, session: FocusSession | null): void => {
  try {
    if (session === null) storage.removeItem(ACTIVE_FOCUS_KEY);
    else storage.setItem(ACTIVE_FOCUS_KEY, JSON.stringify(session));
  } catch {
    // Storage may be full or blocked; the timer still works in memory.
  }
};

export const loadFocusState = (storage: StorageLike, now = new Date()): FocusState => {
  const sessionsToday = readCount(storage, now);
  let raw: string | null = null;
  try {
    raw = storage.getItem(ACTIVE_FOCUS_KEY);
  } catch {
    return { session: null, sessionsToday };
  }
  if (!raw) return { session: null, sessionsToday };

  const session = sanitizeSession(parseJson(raw));
  if (!session) {
    writeSession(storage, null);
    return { session: null, sessionsToday };
  }
  if (session.endsAt !== null && now.getTime() >= session.endsAt) {
    writeCount(storage, now, sessionsToday + 1);
    writeSession(storage, null);
    return { session: null, sessionsToday: sessionsToday + 1 };
  }
  return { session, sessionsToday };
};

export const startFocusSession = (
  storage: StorageLike,
  now = new Date(),
  durationMs = FOCUS_DURATION_MS,
): FocusSession => {
  const duration = normalizeDuration(durationMs);
  const session: FocusSession = {
    durationMs: duration,
    remainingMs: duration,
    endsAt: now.getTime() + duration,
  };
  writeSession(storage, session);
  return session;
};

export const pauseFocusSession = (
  storage: StorageLike,
  session: FocusSession,
  now = new Date(),
): FocusSession => {
  if (session.endsAt === null) return session;
  const paused: FocusSession = {
    durationMs: session.durationMs,
    remainingMs: remainingMs(session, now),
    endsAt: null,
  };
  writeSession(storage, paused);
  return paused;
};

export const resumeFocusSession = (
  storage: StorageLike,
  session: FocusSession,
  now = new Date(),
): FocusSession => {
  if (session.endsAt !== null || session.remainingMs <= 0) return session;
  const resumed: FocusSession = {
    durationMs: session.durationMs,
    remainingMs: session.remainingMs,
    endsAt: now.getTime() + session.remainingMs,
  };
  writeSession(storage, resumed);
  return resumed;
};

export const resetFocusSession = (storage: StorageLike): void => {
  writeSession(storage, null);
};

export const completeFocusSession = (storage: StorageLike, now = new Date()): number => {
  const nextCount = readCount(storage, now) + 1;
  writeCount(storage, now, nextCount);
  writeSession(storage, null);
  return nextCount;
};

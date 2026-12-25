const JOURNAL_STORAGE_PREFIX = 'journal';
const JOURNAL_STORAGE_YEAR = 2026;
export const JOURNAL_RECORDS_NAMESPACE = `${JOURNAL_STORAGE_PREFIX}Entries${JOURNAL_STORAGE_YEAR}`;
export const MAX_TEXT_LENGTH = 300;
export const MAX_ENTRIES = 120;

export interface JournalEntry {
  date: string;
  victory: string;
  failure: string;
  nextAction: string;
  score: number;
  updatedAt: string;
}

export interface JournalStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type EntryResult =
  | { ok: true; entry: JournalEntry }
  | { ok: false; error: string };
export type JournalWriteResult =
  | { ok: true; entries: JournalEntry[] }
  | { ok: false; error: string };

export const localDateKey = (date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const isValidDateKey = (value: string): boolean => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isShortText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length <= MAX_TEXT_LENGTH;

export const isValidStoredEntry = (value: unknown, expectedDate?: string): value is JournalEntry => {
  if (!isRecord(value)) return false;
  if (typeof value.date !== 'string' || !isValidDateKey(value.date)) return false;
  if (expectedDate !== undefined && value.date !== expectedDate) return false;
  if (!isShortText(value.victory) || !isShortText(value.failure) || !isShortText(value.nextAction)) return false;
  if (!Number.isInteger(value.score) || (value.score as number) < 1 || (value.score as number) > 5) return false;
  if (typeof value.updatedAt !== 'string' || Number.isNaN(Date.parse(value.updatedAt))) return false;
  return value.victory.trim().length + value.failure.trim().length + value.nextAction.trim().length > 0;
};

export const isValidJournalPayload = (raw: string): boolean => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return false;
  }
  if (!isRecord(parsed)) return false;
  const keys = Object.keys(parsed);
  if (keys.length === 0 || keys.length > MAX_ENTRIES) return false;
  return keys.every((key) => isValidDateKey(key) && isValidStoredEntry(parsed[key], key));
};

const sortNewestFirst = (entries: JournalEntry[]): JournalEntry[] =>
  [...entries].sort((a, b) => b.date.localeCompare(a.date));

export const loadJournal = (
  storage: JournalStorage,
): { entries: JournalEntry[]; error: string | null } => {
  let raw: string | null;
  try {
    raw = storage.getItem(JOURNAL_RECORDS_NAMESPACE);
  } catch {
    return { entries: [], error: 'Browser storage is unavailable. Reviews will not be saved.' };
  }
  if (raw === null) return { entries: [], error: null };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { entries: [], error: 'Saved reviews could not be read and were ignored.' };
  }
  if (!isRecord(parsed)) {
    return { entries: [], error: 'Saved reviews could not be read and were ignored.' };
  }
  const entries = Object.entries(parsed)
    .filter(([, value]) => isValidStoredEntry(value))
    .map(([, value]) => value as JournalEntry);
  return { entries: sortNewestFirst(entries), error: null };
};

export const buildEntry = (
  input: Omit<JournalEntry, 'updatedAt'>,
  now = new Date(),
): EntryResult => {
  if (!isValidDateKey(input.date)) return { ok: false, error: 'Review date is invalid.' };
  const texts = {
    victory: input.victory.trim(),
    failure: input.failure.trim(),
    nextAction: input.nextAction.trim(),
  };
  if (Object.values(texts).some((text) => text.length > MAX_TEXT_LENGTH)) {
    return { ok: false, error: `Each answer must be ${MAX_TEXT_LENGTH} characters or fewer.` };
  }
  if (!texts.victory && !texts.failure && !texts.nextAction) {
    return { ok: false, error: 'Write at least one reflection before saving.' };
  }
  if (!Number.isInteger(input.score) || input.score < 1 || input.score > 5) {
    return { ok: false, error: 'Discipline score must be between 1 and 5.' };
  }
  return { ok: true, entry: { date: input.date, ...texts, score: input.score, updatedAt: now.toISOString() } };
};

const persist = (storage: JournalStorage, entries: JournalEntry[]): JournalWriteResult => {
  const capped = sortNewestFirst(entries).slice(0, MAX_ENTRIES);
  const payload = Object.fromEntries(
    [...capped].sort((a, b) => a.date.localeCompare(b.date)).map((entry) => [entry.date, entry]),
  );
  try {
    storage.setItem(JOURNAL_RECORDS_NAMESPACE, JSON.stringify(payload));
  } catch {
    return { ok: false, error: 'Could not write to browser storage. Free up space and try again.' };
  }
  return { ok: true, entries: capped };
};

export const saveJournalEntry = (
  storage: JournalStorage,
  entry: JournalEntry,
): JournalWriteResult => {
  if (!isValidStoredEntry(entry, entry.date)) {
    return { ok: false, error: 'Review contains invalid data.' };
  }
  const loaded = loadJournal(storage);
  const next = [entry, ...loaded.entries.filter((item) => item.date !== entry.date)];
  return persist(storage, next);
};

export const deleteJournalEntry = (
  storage: JournalStorage,
  date: string,
): JournalWriteResult => {
  const loaded = loadJournal(storage);
  const next = loaded.entries.filter((item) => item.date !== date);
  return persist(storage, next);
};

export interface JournalSummary {
  total: number;
  last7Days: number;
  averageScore: number | null;
}

export const summarizeJournal = (
  entries: JournalEntry[],
  today = new Date(),
): JournalSummary => {
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6);
  const fromKey = localDateKey(start);
  const toKey = localDateKey(end);
  const last7 = entries.filter((entry) => entry.date >= fromKey && entry.date <= toKey);
  const totalScore = entries.reduce((sum, entry) => sum + entry.score, 0);
  return {
    total: entries.length,
    last7Days: last7.length,
    averageScore: entries.length > 0 ? Math.round((totalScore / entries.length) * 10) / 10 : null,
  };
};

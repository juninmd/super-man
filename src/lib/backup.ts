export const BACKUP_KEYS = [
  'habitDate2026',
  'habitState2026',
  'habitStreak2026',
  'habitStreakDate2026',
  'mementoMoriDate',
] as const;

export type BackupKey = (typeof BACKUP_KEYS)[number];

export interface BackupFile {
  app: 'mqsculus-protocol';
  version: 1;
  exportedAt: string;
  data: Partial<Record<BackupKey, string>>;
}

export interface BackupSummary {
  savedFields: number;
  completedHabits: number;
  streak: number;
  hasBirthDate: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type ParseResult =
  | { ok: true; backup: BackupFile }
  | { ok: false; error: string };
export type ApplyResult = { ok: true } | { ok: false; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isValidDateKey = (value: string): boolean => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};

const isValidHabitState = (value: string): boolean => {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.length <= 200 && parsed.every((item) => typeof item === 'boolean');
  } catch {
    return false;
  }
};

const validateValue = (key: BackupKey, value: unknown): string | null => {
  if (typeof value !== 'string') return `Field "${key}" must be text.`;
  switch (key) {
    case 'habitDate2026':
    case 'habitStreakDate2026':
    case 'mementoMoriDate':
      return isValidDateKey(value) ? null : `Field "${key}" is not a valid date (YYYY-MM-DD).`;
    case 'habitStreak2026':
      return /^\d{1,6}$/.test(value) ? null : `Field "${key}" is not a valid streak.`;
    case 'habitState2026':
      return isValidHabitState(value) ? null : `Field "${key}" is not a valid habit list.`;
  }
};

export const createBackup = (storage: StorageLike, now = new Date()): BackupFile => {
  const data: Partial<Record<BackupKey, string>> = {};
  for (const key of BACKUP_KEYS) {
    const value = storage.getItem(key);
    if (value !== null) data[key] = value;
  }
  return { app: 'mqsculus-protocol', version: 1, exportedAt: now.toISOString(), data };
};

export const serializeBackup = (backup: BackupFile): string =>
  `${JSON.stringify(backup, null, 2)}\n`;

export const parseBackup = (raw: string): ParseResult => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }
  if (!isRecord(parsed) || parsed.app !== 'mqsculus-protocol') {
    return { ok: false, error: 'This file is not an Mqsculus Protocol backup.' };
  }
  if (parsed.version !== 1) return { ok: false, error: 'Unsupported backup version.' };
  if (typeof parsed.exportedAt !== 'string' || Number.isNaN(Date.parse(parsed.exportedAt))) {
    return { ok: false, error: 'Backup date is missing or invalid.' };
  }
  if (!isRecord(parsed.data)) {
    return { ok: false, error: 'Backup data is missing or invalid.' };
  }

  const allowed: readonly string[] = BACKUP_KEYS;
  const keys = Object.keys(parsed.data);
  if (keys.some((key) => !allowed.includes(key))) {
    return { ok: false, error: 'Backup contains an unknown field.' };
  }
  if (keys.length === 0) return { ok: false, error: 'Backup contains no saved progress.' };

  const data: Partial<Record<BackupKey, string>> = {};
  for (const key of keys as BackupKey[]) {
    const value = parsed.data[key];
    const error = validateValue(key, value);
    if (error) return { ok: false, error };
    data[key] = value as string;
  }
  return { ok: true, backup: { app: 'mqsculus-protocol', version: 1, exportedAt: parsed.exportedAt, data } };
};

export const applyBackup = (backup: BackupFile, storage: StorageLike): ApplyResult => {
  const previous = new Map<BackupKey, string | null>();
  try {
    for (const key of BACKUP_KEYS) {
      previous.set(key, storage.getItem(key));
      const value = backup.data[key];
      if (typeof value === 'string') storage.setItem(key, value);
      else storage.removeItem(key);
    }
    return { ok: true };
  } catch {
    for (const [key, value] of previous) {
      try {
        if (value === null) storage.removeItem(key);
        else storage.setItem(key, value);
      } catch {
        // Best-effort rollback; the original write error is reported below.
      }
    }
    return { ok: false, error: 'Could not write to browser storage. Free up space and try again.' };
  }
};

export const summarizeBackup = (backup: BackupFile): BackupSummary => {
  let completedHabits = 0;
  const state = backup.data.habitState2026;
  if (typeof state === 'string') {
    try {
      const parsed: unknown = JSON.parse(state);
      if (Array.isArray(parsed)) completedHabits = parsed.filter((item) => item === true).length;
    } catch {
      // Invalid state is ignored; parseBackup rejects it before restore.
    }
  }
  const streak = Number.parseInt(backup.data.habitStreak2026 ?? '0', 10);
  return {
    savedFields: Object.keys(backup.data).length,
    completedHabits,
    streak: Number.isFinite(streak) && streak > 0 ? streak : 0,
    hasBirthDate: typeof backup.data.mementoMoriDate === 'string',
  };
};

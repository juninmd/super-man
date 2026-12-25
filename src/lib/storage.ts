import { BACKUP_KEYS } from './backup.ts';
import { ACTIVE_FOCUS_KEY, FOCUS_SESSIONS_KEY } from './focus.ts';

type StorageOwner = { localStorage: Storage };

const createMemoryStorage = (entries: Iterable<[string, string]>): Storage => {
  const data = new Map(entries);
  return {
    get length() { return data.size; },
    key: (index) => [...data.keys()][index] ?? null,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: (key) => { data.delete(key); },
    clear: () => { data.clear(); },
  };
};

const readableEntries = (owner: StorageOwner): [string, string][] => {
  try {
    const { localStorage: saved } = owner;
    return Array.from({ length: saved.length }, (_, i) => saved.key(i))
      .filter((key) => key !== null)
      .map((key) => [key, saved.getItem(key) ?? '']);
  } catch {
    return [];
  }
};

/**
 * Checks that the browser accepts writes. When it does not (site data blocked, storage full), swaps
 * `localStorage` for one in memory, so every component keeps working until the page is closed.
 * Returns whether progress is really being saved.
 */
export const ensureStorage = (owner: StorageOwner = window): boolean => {
  const probe = 'habitStorageProbe';
  try {
    owner.localStorage.setItem(probe, '1');
    owner.localStorage.removeItem(probe);
    return true;
  } catch {
    Object.defineProperty(owner, 'localStorage', { configurable: true, value: createMemoryStorage(readableEntries(owner)) });
    return false;
  }
};

const APP_KEYS = [...BACKUP_KEYS, ACTIVE_FOCUS_KEY, FOCUS_SESSIONS_KEY];

/** Removes only what this app saved; other apps on the same address keep their data. */
export const clearAppData = () => {
  for (const key of APP_KEYS) localStorage.removeItem(key);
};

import type { GeneratedSystem, HistoryEntry, LibraryState } from '../engine/types';
import {
  HISTORY_LIMIT,
  SESSION_PAST_LIMIT,
  createLibraryState,
  sanitizeHistory,
  sanitizeLibraryState,
  type SessionState,
} from './library';

export const STORAGE_KEYS = {
  library: 'kernel.library.v1',
  history: 'kernel.history.v1',
  session: 'kernel.session.v1',
} as const;

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    const probe = '__kernel_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readJson(key: string): unknown {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function clearKernelStorage(): void {
  const storage = getStorage();
  if (!storage) return;
  for (const key of Object.values(STORAGE_KEYS)) storage.removeItem(key);
}

export function loadLibrary(): LibraryState {
  return sanitizeLibraryState(readJson(STORAGE_KEYS.library));
}

export function saveLibrary(library: LibraryState): void {
  writeJson(STORAGE_KEYS.library, library);
}

export function loadHistory(): HistoryEntry[] {
  const history = sanitizeHistory(readJson(STORAGE_KEYS.history));
  return history.slice(0, HISTORY_LIMIT);
}

export function saveHistory(history: HistoryEntry[]): void {
  writeJson(STORAGE_KEYS.history, history.slice(0, HISTORY_LIMIT));
}

function isSystemLike(value: unknown): value is GeneratedSystem {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<GeneratedSystem>;
  return Boolean(
    candidate.id &&
      typeof candidate.id === 'string' &&
      candidate.primary &&
      candidate.secondary &&
      Array.isArray(candidate.hierarchy) &&
      candidate.hierarchy.length === 10 &&
      candidate.copy &&
      candidate.evaluation &&
      candidate.strategy &&
      candidate.tags &&
      candidate.palette,
  );
}

/** Loads a persisted Studio session, or returns null if it is missing/corrupt. */
export function loadSession(fallbackFilters: SessionState['filters']): SessionState | null {
  const raw = readJson(STORAGE_KEYS.session);
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<SessionState>;
  if (!isSystemLike(data.current)) return null;
  const past = Array.isArray(data.past) ? data.past.filter(isSystemLike).slice(-SESSION_PAST_LIMIT) : [];
  const future = Array.isArray(data.future) ? data.future.filter(isSystemLike).slice(-SESSION_PAST_LIMIT) : [];
  const seed = typeof data.seed === 'number' && Number.isFinite(data.seed) && data.seed > 0 ? Math.floor(data.seed) : 1;
  const sequence = typeof data.sequence === 'number' && Number.isFinite(data.sequence) && data.sequence > 0 ? Math.floor(data.sequence) : 1;
  const filters = data.filters && typeof data.filters === 'object' ? data.filters : fallbackFilters;
  return { current: data.current, past, future, filters, seed, sequence };
}

export function saveSession(session: SessionState): void {
  writeJson(STORAGE_KEYS.session, { version: 1, ...session });
}

export { createLibraryState };

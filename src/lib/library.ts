import { buildSpecimenCopy } from '../engine/copy';
import { hashString } from '../engine/engine';
import type {
  Collection,
  ExploreFilters,
  GeneratedSystem,
  HistoryEntry,
  LibraryState,
  SavedSystem,
  SpecimenCopy,
} from '../engine/types';

export const PERSONAL_COLLECTION_ID = 'personal';
export const HISTORY_LIMIT = 60;
export const SESSION_PAST_LIMIT = 40;

interface BuiltInDefinition {
  id: string;
  name: string;
}

const BUILT_IN_DEFINITIONS: BuiltInDefinition[] = [
  { id: PERSONAL_COLLECTION_ID, name: 'Personal Favorites' },
  { id: 'startup', name: 'Startup Branding' },
  { id: 'saas', name: 'SaaS Projects' },
  { id: 'client', name: 'Client Projects' },
];

export function builtInCollections(): Collection[] {
  return BUILT_IN_DEFINITIONS.map((entry) => ({ ...entry, createdAt: 0, builtIn: true }));
}

export function createLibraryState(): LibraryState {
  return { collections: builtInCollections(), saved: [] };
}

export function isBuiltInCollection(id: string): boolean {
  return BUILT_IN_DEFINITIONS.some((entry) => entry.id === id);
}

function isGeneratedSystem(value: unknown): value is GeneratedSystem {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<GeneratedSystem>;
  return Boolean(
    record.id &&
      record.primary &&
      record.secondary &&
      Array.isArray(record.hierarchy) &&
      record.hierarchy.length > 0 &&
      record.copy &&
      record.evaluation &&
      record.strategy,
  );
}

/** Defensive validator for persisted library state (localStorage is user-editable). */
export function sanitizeLibraryState(raw: unknown): LibraryState {
  const fallback = createLibraryState();
  if (!raw || typeof raw !== 'object') return fallback;
  const record = raw as Partial<LibraryState>;
  const builtIns = builtInCollections();
  const builtInIds = new Set(builtIns.map((entry) => entry.id));
  const seenIds = new Set<string>();
  const collections: Collection[] = [...builtIns];

  if (Array.isArray(record.collections)) {
    for (const item of record.collections) {
      if (!item || typeof item !== 'object') continue;
      const candidate = item as Partial<Collection>;
      if (typeof candidate.id !== 'string' || typeof candidate.name !== 'string') continue;
      if (builtInIds.has(candidate.id) || seenIds.has(candidate.id)) continue;
      const name = candidate.name.trim();
      if (!name) continue;
      seenIds.add(candidate.id);
      collections.push({
        id: candidate.id,
        name: name.slice(0, 48),
        createdAt: typeof candidate.createdAt === 'number' ? candidate.createdAt : Date.now(),
        builtIn: false,
      });
    }
  }

  const collectionIds = new Set(collections.map((entry) => entry.id));
  const saved: SavedSystem[] = [];
  if (Array.isArray(record.saved)) {
    for (const item of record.saved) {
      if (!item || typeof item !== 'object') continue;
      const candidate = item as Partial<SavedSystem>;
      if (!isGeneratedSystem(candidate.system)) continue;
      const system = candidate.system;
      if (saved.some((entry) => entry.system.id === system.id)) continue;
      const ids = Array.isArray(candidate.collectionIds)
        ? [...new Set(candidate.collectionIds.filter((id): id is string => typeof id === 'string' && collectionIds.has(id)))]
        : [];
      if (ids.length === 0) continue;
      saved.push({
        id: system.id,
        system,
        savedAt: typeof candidate.savedAt === 'number' ? candidate.savedAt : Date.now(),
        collectionIds: ids,
      });
    }
  }

  return { collections, saved };
}

export function sanitizeHistory(raw: unknown): HistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const result: HistoryEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<HistoryEntry>;
    if (!isGeneratedSystem(candidate.system)) continue;
    if (result.some((entry) => entry.system.id === candidate.system!.id)) continue;
    result.push({
      system: candidate.system,
      generatedAt: typeof candidate.generatedAt === 'number' ? candidate.generatedAt : Date.now(),
    });
    if (result.length >= HISTORY_LIMIT) break;
  }
  return result;
}

/* -------------------------------------------------------------------------- */
/*  Library operations (pure)                                                 */
/* -------------------------------------------------------------------------- */

export function isSaved(library: LibraryState, systemId: string): boolean {
  return library.saved.some((entry) => entry.id === systemId);
}

export function savedEntry(library: LibraryState, systemId: string): SavedSystem | undefined {
  return library.saved.find((entry) => entry.id === systemId);
}

export function collectionCount(library: LibraryState, collectionId: string): number {
  return library.saved.filter((entry) => entry.collectionIds.includes(collectionId)).length;
}

/** Adds a system to a collection. The saved entry is keyed by the system (pair) id. */
export function addToCollection(
  library: LibraryState,
  system: GeneratedSystem,
  collectionId: string,
  now = Date.now(),
): LibraryState {
  if (!library.collections.some((entry) => entry.id === collectionId)) return library;
  const existing = library.saved.find((entry) => entry.id === system.id);
  if (existing) {
    if (existing.collectionIds.includes(collectionId)) {
      // Refresh the snapshot so edits are reflected when re-saving.
      return {
        ...library,
        saved: library.saved.map((entry) =>
          entry.id === system.id ? { ...entry, system, savedAt: now } : entry,
        ),
      };
    }
    return {
      ...library,
      saved: library.saved.map((entry) =>
        entry.id === system.id
          ? { ...entry, system, savedAt: now, collectionIds: [...entry.collectionIds, collectionId] }
          : entry,
      ),
    };
  }
  return {
    ...library,
    saved: [{ id: system.id, system, savedAt: now, collectionIds: [collectionId] }, ...library.saved],
  };
}

export function removeFromCollection(library: LibraryState, systemId: string, collectionId: string): LibraryState {
  const existing = library.saved.find((entry) => entry.id === systemId);
  if (!existing) return library;
  const remaining = existing.collectionIds.filter((id) => id !== collectionId);
  if (remaining.length === 0) {
    return { ...library, saved: library.saved.filter((entry) => entry.id !== systemId) };
  }
  return {
    ...library,
    saved: library.saved.map((entry) =>
      entry.id === systemId ? { ...entry, collectionIds: remaining } : entry,
    ),
  };
}

/** Quick save toggles membership in Personal Favorites, creating or removing the saved entry. */
export function toggleQuickSave(library: LibraryState, system: GeneratedSystem, now = Date.now()): LibraryState {
  if (isSaved(library, system.id)) {
    return { ...library, saved: library.saved.filter((entry) => entry.id !== system.id) };
  }
  return addToCollection(library, system, PERSONAL_COLLECTION_ID, now);
}

/** Keeps a saved snapshot in sync when the user edits specimen copy in Studio. */
export function syncSavedSystem(library: LibraryState, system: GeneratedSystem): LibraryState {
  if (!isSaved(library, system.id)) return library;
  return {
    ...library,
    saved: library.saved.map((entry) => (entry.id === system.id ? { ...entry, system } : entry)),
  };
}

export function removeSavedSystem(library: LibraryState, systemId: string): LibraryState {
  return { ...library, saved: library.saved.filter((entry) => entry.id !== systemId) };
}

export function createCollection(library: LibraryState, rawName: string, now = Date.now()): { library: LibraryState; collection: Collection | null; error?: string } {
  const name = rawName.trim().replace(/\s+/g, ' ');
  if (!name) return { library, collection: null, error: 'Give the collection a name.' };
  if (name.length > 48) return { library, collection: null, error: 'Keep names under 48 characters.' };
  if (library.collections.some((entry) => entry.name.toLowerCase() === name.toLowerCase())) {
    return { library, collection: null, error: 'A collection with that name already exists.' };
  }
  const collection: Collection = {
    id: `col-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    createdAt: now,
    builtIn: false,
  };
  return { library: { ...library, collections: [...library.collections, collection] }, collection };
}

export function renameCollection(library: LibraryState, id: string, rawName: string): { library: LibraryState; error?: string } {
  const target = library.collections.find((entry) => entry.id === id);
  if (!target) return { library, error: 'Collection not found.' };
  if (target.builtIn) return { library, error: 'Built-in collections keep their names.' };
  const name = rawName.trim().replace(/\s+/g, ' ');
  if (!name) return { library, error: 'Give the collection a name.' };
  if (name.length > 48) return { library, error: 'Keep names under 48 characters.' };
  if (library.collections.some((entry) => entry.id !== id && entry.name.toLowerCase() === name.toLowerCase())) {
    return { library, error: 'A collection with that name already exists.' };
  }
  return {
    library: {
      ...library,
      collections: library.collections.map((entry) => (entry.id === id ? { ...entry, name } : entry)),
    },
  };
}

export function deleteCollection(library: LibraryState, id: string): LibraryState {
  const target = library.collections.find((entry) => entry.id === id);
  if (!target || target.builtIn) return library;
  const saved: SavedSystem[] = [];
  for (const entry of library.saved) {
    const remaining = entry.collectionIds.filter((collectionId) => collectionId !== id);
    if (remaining.length > 0) saved.push({ ...entry, collectionIds: remaining });
  }
  return {
    collections: library.collections.filter((entry) => entry.id !== id),
    saved,
  };
}

/* -------------------------------------------------------------------------- */
/*  History and session helpers                                               */
/* -------------------------------------------------------------------------- */

export function pushHistory(history: HistoryEntry[], system: GeneratedSystem, generatedAt = Date.now()): HistoryEntry[] {
  const rest = history.filter((entry) => entry.system.id !== system.id);
  return [{ system, generatedAt }, ...rest].slice(0, HISTORY_LIMIT);
}

export function syncHistorySystem(history: HistoryEntry[], system: GeneratedSystem): HistoryEntry[] {
  let changed = false;
  const next = history.map((entry) => {
    if (entry.system.id !== system.id) return entry;
    changed = true;
    return { ...entry, system };
  });
  return changed ? next : history;
}

/** Recomputes the bank copy a system was generated with, for "Reset copy". */
export function generatedCopyFor(system: Pick<GeneratedSystem, 'id' | 'seed' | 'tags'>): SpecimenCopy {
  const industry = system.tags.industries[0]?.id ?? 'creative';
  const variant = hashString(`${system.seed}:${system.id}:copy`) % 2;
  return buildSpecimenCopy(industry, variant);
}

export interface SessionState {
  current: GeneratedSystem;
  /** Most recent previous system last (stack). */
  past: GeneratedSystem[];
  /** Systems undone with Prev, next one last (stack). */
  future: GeneratedSystem[];
  filters: ExploreFilters;
  seed: number;
  sequence: number;
}

export interface PersistedSession extends SessionState {
  version: 1;
}

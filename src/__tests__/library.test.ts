import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS, generateSystem, type ExploreFilters, type GeneratedSystem, type GenerationRequest, type LibraryState } from '../engine';
import {
  HISTORY_LIMIT,
  PERSONAL_COLLECTION_ID,
  addToCollection,
  collectionCount,
  createCollection,
  createLibraryState,
  deleteCollection,
  generatedCopyFor,
  isSaved,
  pushHistory,
  removeFromCollection,
  removeSavedSystem,
  renameCollection,
  sanitizeHistory,
  sanitizeLibraryState,
  syncHistorySystem,
  syncSavedSystem,
  toggleQuickSave,
} from '../lib/library';

function system(seed: number, filterOverrides: Partial<ExploreFilters> = {}, rest: Partial<GenerationRequest> = {}): GeneratedSystem {
  return generateSystem({
    filters: { ...EMPTY_FILTERS, ...filterOverrides },
    recentPairIds: [],
    recentFontIds: [],
    recentStrategyIds: [],
    seed,
    now: '2026-12-20T12:00:00.000Z',
    ...rest,
  });
}

const sysA = system(1);
const sysB = system(2, { industries: ['fashion'] });
const sysC = system(3, { industries: ['gaming'] });

describe('library baseline', () => {
  it('starts with the four locked collections and no saved systems', () => {
    const library = createLibraryState();
    expect(library.collections.map((entry) => [entry.id, entry.name, entry.builtIn])).toEqual([
      ['personal', 'Personal Favorites', true],
      ['startup', 'Startup Branding', true],
      ['saas', 'SaaS Projects', true],
      ['client', 'Client Projects', true],
    ]);
    expect(library.saved).toEqual([]);
  });
});

describe('saving systems', () => {
  it('quick save toggles membership in Personal Favorites', () => {
    const empty = createLibraryState();
    const saved = toggleQuickSave(empty, sysA, 1000);
    expect(isSaved(saved, sysA.id)).toBe(true);
    expect(saved.saved).toHaveLength(1);
    expect(saved.saved[0]).toMatchObject({ id: sysA.id, savedAt: 1000, collectionIds: [PERSONAL_COLLECTION_ID] });
    expect(saved.saved[0].system).toBe(sysA);
    expect(empty.saved).toHaveLength(0);

    const removed = toggleQuickSave(saved, sysA, 2000);
    expect(removed.saved).toEqual([]);
  });

  it('adds a system to another collection and keeps both memberships', () => {
    let library = toggleQuickSave(createLibraryState(), sysA, 1000);
    library = addToCollection(library, sysA, 'startup', 1500);
    expect(library.saved).toHaveLength(1);
    expect(library.saved[0].collectionIds).toEqual(['personal', 'startup']);
    expect(collectionCount(library, 'startup')).toBe(1);
    expect(collectionCount(library, 'saas')).toBe(0);
  });

  it('ignores unknown collections and leaves state untouched', () => {
    const library = createLibraryState();
    expect(addToCollection(library, sysA, 'does-not-exist', 1000)).toBe(library);
    expect(removeFromCollection(library, sysA.id, 'personal')).toBe(library);
  });

  it('re-adding to an existing collection refreshes the snapshot without duplicating membership', () => {
    const library = toggleQuickSave(createLibraryState(), sysA, 1000);
    const edited: GeneratedSystem = { ...sysA, copy: { ...sysA.copy, eyebrow: 'Edited label' } };
    const refreshed = addToCollection(library, edited, 'personal', 5000);
    expect(refreshed.saved).toHaveLength(1);
    expect(refreshed.saved[0].collectionIds).toEqual(['personal']);
    expect(refreshed.saved[0].savedAt).toBe(5000);
    expect(refreshed.saved[0].system.copy.eyebrow).toBe('Edited label');
    // Snapshot refresh, not a mutation of the previous state.
    expect(library.saved[0].system.copy.eyebrow).not.toBe('Edited label');
  });

  it('removing one collection keeps the system until its last collection is removed', () => {
    let library = toggleQuickSave(createLibraryState(), sysA, 1000);
    library = addToCollection(library, sysA, 'client', 1100);
    library = addToCollection(library, sysB, 'startup', 1200);

    const afterPersonal = removeFromCollection(library, sysA.id, 'personal');
    expect(afterPersonal.saved.find((entry) => entry.id === sysA.id)?.collectionIds).toEqual(['client']);
    expect(afterPersonal.saved).toHaveLength(2);

    const afterLast = removeFromCollection(afterPersonal, sysA.id, 'client');
    expect(afterLast.saved.map((entry) => entry.id)).toEqual([sysB.id]);
  });

  it('removes a saved system entirely', () => {
    let library = toggleQuickSave(createLibraryState(), sysA, 1000);
    library = addToCollection(library, sysB, 'startup', 1100);
    const next = removeSavedSystem(library, sysA.id);
    expect(next.saved.map((entry) => entry.id)).toEqual([sysB.id]);
  });

  it('syncs saved snapshots after live copy edits only when the system is saved', () => {
    const empty = createLibraryState();
    expect(syncSavedSystem(empty, sysA)).toBe(empty);

    const saved = toggleQuickSave(empty, sysA, 1000);
    saved.saved.push({ id: sysB.id, system: sysB, savedAt: 1100, collectionIds: ['startup'] });
    const edited: GeneratedSystem = { ...sysA, copy: { ...sysA.copy, headline: 'Rewritten live' } };
    const synced = syncSavedSystem(saved, edited);
    expect(synced.saved.find((entry) => entry.id === sysA.id)?.system.copy.headline).toBe('Rewritten live');
    expect(synced.saved.find((entry) => entry.id === sysB.id)?.system).toBe(sysB);
    expect(synced.saved.find((entry) => entry.id === sysA.id)?.collectionIds).toEqual(['personal']);
  });

  it('stores the generated bank copy so edits can be reset', () => {
    expect(generatedCopyFor(sysA)).toEqual(sysA.copy);
    const edited: GeneratedSystem = { ...sysA, copy: { ...sysA.copy, eyebrow: 'Temporary', nav: ['One', 'Two', 'Three', 'Four'] } };
    expect(generatedCopyFor(edited)).toEqual(sysA.copy);
    expect(generatedCopyFor(edited)).not.toEqual(edited.copy);
  });
});

describe('collections', () => {
  it('creates a custom collection with a trimmed, single-spaced name', () => {
    const library = createLibraryState();
    const created = createCollection(library, '  Brand   Refresh  ', 5000);
    expect(created.error).toBeUndefined();
    expect(created.collection).not.toBeNull();
    expect(created.collection!.name).toBe('Brand Refresh');
    expect(created.collection!.builtIn).toBe(false);
    expect(created.collection!.id.startsWith('col-')).toBe(true);
    expect(created.library.collections).toHaveLength(5);
    expect(created.library.collections[4]).toEqual(created.collection);
    // Input state is not mutated.
    expect(library.collections).toHaveLength(4);
  });

  it('rejects empty, over-long and duplicate names (case-insensitive)', () => {
    const library = createLibraryState();
    expect(createCollection(library, '   ', 1).error).toBe('Give the collection a name.');
    expect(createCollection(library, 'x'.repeat(49), 1).error).toBe('Keep names under 48 characters.');
    expect(createCollection(library, 'x'.repeat(48), 1).error).toBeUndefined();
    expect(createCollection(library, 'personal favorites', 1).error).toBe('A collection with that name already exists.');
    const created = createCollection(library, 'Launch', 1);
    expect(createCollection(created.library, '  launch ', 2).error).toBe('A collection with that name already exists.');
    expect(created.library.collections).toHaveLength(5);
  });

  it('renames custom collections but protects built-ins and uniqueness', () => {
    const withCustom = createCollection(createLibraryState(), 'Q1 Launch', 1000).library;
    const id = withCustom.collections[4].id;

    expect(renameCollection(withCustom, 'personal', 'Favourites').error).toBe('Built-in collections keep their names.');
    expect(renameCollection(withCustom, 'missing', 'Anything').error).toBe('Collection not found.');
    expect(renameCollection(withCustom, id, '   ').error).toBe('Give the collection a name.');
    expect(renameCollection(withCustom, id, 'SaaS Projects').error).toBe('A collection with that name already exists.');

    const renamed = renameCollection(withCustom, id, '  Q2   Launch ');
    expect(renamed.error).toBeUndefined();
    expect(renamed.library.collections.find((entry) => entry.id === id)?.name).toBe('Q2 Launch');
    expect(withCustom.collections.find((entry) => entry.id === id)?.name).toBe('Q1 Launch');

    // Renaming to its own current name is a no-op, not a duplicate error.
    expect(renameCollection(renamed.library, id, 'Q2 Launch').error).toBeUndefined();
    // Case-only rename is allowed for the same collection.
    expect(renameCollection(renamed.library, id, 'q2 launch').library.collections.find((entry) => entry.id === id)?.name).toBe('q2 launch');
  });

  it('deletes custom collections, pruning memberships and dropping systems with none left', () => {
    let library = createLibraryState();
    const created = createCollection(library, 'Campaign', 1000);
    library = created.library;
    const campaignId = created.collection!.id;

    library = addToCollection(library, sysA, campaignId, 1100); // only in Campaign
    library = addToCollection(library, sysB, 'startup', 1200);
    library = addToCollection(library, sysB, campaignId, 1300); // Startup + Campaign
    library = addToCollection(library, sysC, 'saas', 1400);

    // Built-ins cannot be deleted.
    expect(deleteCollection(library, PERSONAL_COLLECTION_ID)).toBe(library);
    expect(deleteCollection(library, 'missing')).toBe(library);

    const after = deleteCollection(library, campaignId);
    expect(after.collections.map((entry) => entry.id)).toEqual(['personal', 'startup', 'saas', 'client']);
    expect(after.saved.map((entry) => [entry.id, entry.collectionIds])).toEqual([
      [sysC.id, ['saas']],
      [sysB.id, ['startup']],
    ]);
    expect(isSaved(after, sysA.id)).toBe(false);
    // Previous state is untouched.
    expect(library.collections).toHaveLength(5);
    expect(library.saved).toHaveLength(3);
  });
});

describe('sanitizing persisted state', () => {
  it('falls back to a clean library for junk input', () => {
    for (const junk of [null, undefined, 42, 'nope', {}, []]) {
      const library = sanitizeLibraryState(junk);
      expect(library.collections.map((entry) => entry.id)).toEqual(['personal', 'startup', 'saas', 'client']);
      expect(library.saved).toEqual([]);
    }
  });

  it('keeps valid custom collections, dedupes ids and drops malformed entries', () => {
    const raw = {
      collections: [
        { id: 'personal', name: 'Hijacked', builtIn: true },
        { id: 'col-1', name: '  Client Work  ', createdAt: 42 },
        { id: 'col-1', name: 'Duplicate id' },
        { id: 'col-2', name: '   ' },
        { id: 99, name: 'Bad id' },
        { id: 'col-3', name: 'x'.repeat(80), createdAt: 'soon' },
      ],
      saved: [
        { system: sysA, savedAt: 10, collectionIds: ['col-1', 'missing', 'col-1'] },
        { system: sysA, savedAt: 11, collectionIds: ['col-1'] }, // duplicate system
        { system: sysB, savedAt: 12, collectionIds: ['missing'] }, // no valid collections
        { system: sysC, savedAt: 13, collectionIds: ['startup'] },
        { system: { id: 'broken' }, collectionIds: ['col-1'] },
        'not-an-entry',
      ],
    };
    const library = sanitizeLibraryState(raw);
    expect(library.collections.map((entry) => [entry.id, entry.name])).toEqual([
      ['personal', 'Personal Favorites'],
      ['startup', 'Startup Branding'],
      ['saas', 'SaaS Projects'],
      ['client', 'Client Projects'],
      ['col-1', 'Client Work'],
      ['col-3', 'x'.repeat(48)],
    ]);
    expect(library.saved.map((entry) => [entry.id, entry.collectionIds])).toEqual([
      [sysA.id, ['col-1']],
      [sysC.id, ['startup']],
    ]);
    expect(library.collections.every((entry) => entry.builtIn === (entry.id === 'personal' || entry.id === 'startup' || entry.id === 'saas' || entry.id === 'client'))).toBe(true);
  });

  it('round-trips a real library through JSON', () => {
    let library: LibraryState = createLibraryState();
    const created = createCollection(library, 'Launch');
    library = created.library;
    library = addToCollection(library, sysA, created.collection!.id, 100);
    library = addToCollection(library, sysB, 'startup', 200);
    const restored = sanitizeLibraryState(JSON.parse(JSON.stringify(library)));
    expect(restored).toEqual(library);
  });
});

describe('history', () => {
  it('pushes newest first, dedupes by system id and caps the list', () => {
    let history = pushHistory([], sysA, 100);
    history = pushHistory(history, sysB, 200);
    expect(history.map((entry) => [entry.system.id, entry.generatedAt])).toEqual([
      [sysB.id, 200],
      [sysA.id, 100],
    ]);
    // Regenerating an existing system moves it to the top with the new timestamp.
    history = pushHistory(history, sysA, 300);
    expect(history.map((entry) => [entry.system.id, entry.generatedAt])).toEqual([
      [sysA.id, 300],
      [sysB.id, 200],
    ]);
    expect(history.filter((entry) => entry.system.id === sysA.id)).toHaveLength(1);

    let long: ReturnType<typeof pushHistory> = [];
    for (let i = 0; i < HISTORY_LIMIT + 5; i += 1) {
      const unique = { ...sysA, id: `system-${i}` } as GeneratedSystem;
      long = pushHistory(long, unique, i);
    }
    expect(long).toHaveLength(HISTORY_LIMIT);
    expect(long[0].system.id).toBe(`system-${HISTORY_LIMIT + 4}`);
    expect(long[0].generatedAt).toBe(HISTORY_LIMIT + 4);
    expect(long[HISTORY_LIMIT - 1].system.id).toBe('system-5');
  });

  it('syncs copy edits into the matching history entry only', () => {
    const history = pushHistory(pushHistory([], sysA, 100), sysB, 200);
    const edited: GeneratedSystem = { ...sysA, copy: { ...sysA.copy, eyebrow: 'History edit' } };
    const synced = syncHistorySystem(history, edited);
    expect(synced[1].system.copy.eyebrow).toBe('History edit');
    expect(synced[0].system).toBe(sysB);
    expect(history[1].system.copy.eyebrow).not.toBe('History edit');
    const untouched = syncHistorySystem(history, sysC);
    expect(untouched).toBe(history);
  });

  it('sanitizes persisted history defensively', () => {
    expect(sanitizeHistory(null)).toEqual([]);
    expect(sanitizeHistory('nope')).toEqual([]);
    const raw = [
      { system: sysA, generatedAt: 1 },
      { system: sysB, generatedAt: 2 },
      { system: sysA, generatedAt: 3 },
      { system: { id: 'partial' }, generatedAt: 4 },
      null,
    ];
    const clean = sanitizeHistory(raw);
    expect(clean.map((entry) => [entry.system.id, entry.generatedAt])).toEqual([
      [sysA.id, 1],
      [sysB.id, 2],
    ]);

    const many = Array.from({ length: HISTORY_LIMIT + 10 }, (_, index) => ({ system: { ...sysA, id: `x-${index}` }, generatedAt: index }));
    expect(sanitizeHistory(many)).toHaveLength(HISTORY_LIMIT);
  });
});

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { CompareView } from './components/CompareView';
import { ExportDialog } from './components/ExportDialog';
import { ExploreView } from './components/ExploreView';
import { FontInspector } from './components/FontInspector';
import { Header, type ViewId } from './components/Header';
import { LibraryView } from './components/LibraryView';
import { SaveMenu } from './components/SaveMenu';
import { StudioView } from './components/StudioView';
import { Toasts, type ToastItem } from './components/Toasts';
import { activeFilterChips, cloneFilters, getFont, sanitizeFilters, EMPTY_FILTERS } from './engine';
import type {
  ActiveFilterChip,
  ExploreFilters,
  GeneratedSystem,
  HistoryEntry,
  LibraryState,
  SpecimenCopy,
} from './engine/types';
import {
  mergeFontRequests,
  requestsForFont,
  requestsForSystem,
  requestsForSystems,
  useFontLoader,
} from './hooks/useFontLoader';
import { copyTextToClipboard } from './lib/format';
import { generateNextSystem } from './lib/generation';
import {
  HISTORY_LIMIT,
  SESSION_PAST_LIMIT,
  addToCollection,
  createCollection,
  createLibraryState,
  deleteCollection,
  generatedCopyFor,
  pushHistory,
  removeFromCollection,
  removeSavedSystem,
  renameCollection,
  sanitizeHistory,
  syncHistorySystem,
  syncSavedSystem,
  toggleQuickSave,
  type SessionState,
} from './lib/library';
import {
  loadHistory,
  loadLibrary,
  loadSession,
  saveHistory,
  saveLibrary,
  saveSession,
} from './lib/storage';

/* -------------------------------------------------------------------------- */
/*  Studio store (session stack + generation history)                         */
/* -------------------------------------------------------------------------- */

interface StudioStore {
  session: SessionState;
  history: HistoryEntry[];
}

type StudioAction =
  | { type: 'GENERATE'; filters?: ExploreFilters; now: number }
  | { type: 'PREV' }
  | { type: 'NEXT' }
  | { type: 'OPEN_SYSTEM'; system: GeneratedSystem }
  | { type: 'EDIT_COPY'; field: keyof SpecimenCopy; index?: number; value: string }
  | { type: 'RESET_COPY' };

function bootstrapStore(): StudioStore {
  const stored = loadSession(cloneFilters(EMPTY_FILTERS));
  let history = loadHistory();
  if (stored) {
    const current = stored.current;
    if (!history.some((entry) => entry.system.id === current.id)) {
      history = pushHistory(history, current, Date.now());
    }
    return {
      session: { ...stored, filters: sanitizeFilters(stored.filters) },
      history: history.slice(0, HISTORY_LIMIT),
    };
  }
  const current = generateNextSystem({ filters: cloneFilters(EMPTY_FILTERS), history: [], seed: 1, sequence: 1 });
  return {
    session: {
      current,
      past: [],
      future: [],
      filters: cloneFilters(EMPTY_FILTERS),
      seed: 1,
      sequence: 1,
    },
    history: [{ system: current, generatedAt: Date.now() }],
  };
}

function applyCopyEdit(system: GeneratedSystem, field: keyof SpecimenCopy, value: string, index?: number): SpecimenCopy {
  const copy: SpecimenCopy = { ...system.copy, nav: [...system.copy.nav] };
  if (field === 'nav' && typeof index === 'number') {
    if (index >= 0 && index < copy.nav.length) copy.nav = copy.nav.map((item, i) => (i === index ? value : item));
    return copy;
  }
  if (field === 'nav') return copy;
  (copy as unknown as Record<string, string>)[field] = value;
  return copy;
}

function studioReducer(state: StudioStore, action: StudioAction): StudioStore {
  const { session, history } = state;
  switch (action.type) {
    case 'GENERATE': {
      const filters = sanitizeFilters(action.filters ?? session.filters);
      const seed = session.seed + 1;
      const sequence = session.sequence + 1;
      const next = generateNextSystem({ filters, history, seed, sequence, now: new Date(action.now).toISOString() });
      return {
        session: {
          current: next,
          past: [...session.past, session.current].slice(-SESSION_PAST_LIMIT),
          future: [],
          filters,
          seed,
          sequence,
        },
        history: pushHistory(history, next, action.now),
      };
    }
    case 'PREV': {
      if (session.past.length === 0) return state;
      const previous = session.past[session.past.length - 1];
      return {
        session: {
          ...session,
          current: previous,
          past: session.past.slice(0, -1),
          future: [...session.future, session.current].slice(-SESSION_PAST_LIMIT),
          filters: sanitizeFilters(previous.filtersApplied),
        },
        history,
      };
    }
    case 'NEXT': {
      if (session.future.length === 0) return state;
      const following = session.future[session.future.length - 1];
      return {
        session: {
          ...session,
          current: following,
          future: session.future.slice(0, -1),
          past: [...session.past, session.current].slice(-SESSION_PAST_LIMIT),
          filters: sanitizeFilters(following.filtersApplied),
        },
        history,
      };
    }
    case 'OPEN_SYSTEM': {
      const system = action.system;
      if (system.id === session.current.id) {
        return { session: { ...session, filters: sanitizeFilters(system.filtersApplied) }, history };
      }
      return {
        session: {
          ...session,
          current: system,
          past: [...session.past, session.current].slice(-SESSION_PAST_LIMIT),
          future: [],
          filters: sanitizeFilters(system.filtersApplied),
        },
        history,
      };
    }
    case 'EDIT_COPY': {
      const copy = applyCopyEdit(session.current, action.field, action.value, action.index);
      if (JSON.stringify(copy) === JSON.stringify(session.current.copy)) return state;
      const next: GeneratedSystem = { ...session.current, copy };
      return {
        session: { ...session, current: next },
        history: syncHistorySystem(history, next),
      };
    }
    case 'RESET_COPY': {
      const copy = generatedCopyFor(session.current);
      if (JSON.stringify(copy) === JSON.stringify(session.current.copy)) return state;
      const next: GeneratedSystem = { ...session.current, copy };
      return {
        session: { ...session, current: next },
        history: syncHistorySystem(history, next),
      };
    }
    default:
      return state;
  }
}

/* -------------------------------------------------------------------------- */
/*  Overlays                                                                  */
/* -------------------------------------------------------------------------- */

type OverlayState =
  | { type: 'inspector'; fontId: string }
  | { type: 'export' }
  | { type: 'compare'; ids: string[] }
  | null;

/* -------------------------------------------------------------------------- */
/*  App                                                                       */
/* -------------------------------------------------------------------------- */

export default function App() {
  const [store, dispatch] = useReducer(studioReducer, undefined, bootstrapStore);
  const { session, history } = store;
  const current = session.current;

  const [library, setLibrary] = useState<LibraryState>(() => loadLibrary());
  const [view, setView] = useState<ViewId>('studio');
  const [overlay, setOverlay] = useState<OverlayState>(null);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastCounter = useRef(0);
  const libraryRef = useRef(library);
  libraryRef.current = library;

  /* ---------- Toasts ---------- */
  const dismissToast = useCallback((id: number) => {
    setToasts((items) => items.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: 'ok' | 'warn' | 'info' = 'ok') => {
      toastCounter.current += 1;
      const id = toastCounter.current;
      setToasts((items) => [...items.slice(-1), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((items) => items.filter((item) => item.id !== id));
      }, 3600);
    },
    [],
  );

  /* ---------- Persistence ---------- */
  useEffect(() => {
    saveSession(session);
  }, [session]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveLibrary(library);
  }, [library]);

  // Specimen edits flow into the saved snapshot if this system is in the library.
  useEffect(() => {
    setLibrary((lib) => syncSavedSystem(lib, current));
  }, [current]);

  /* ---------- Font loading for current system + active overlay ---------- */
  const baseRequests = useMemo(() => requestsForSystem(session.current), [session.current]);
  const overlayRequests = useMemo(() => {
    if (!overlay) return [];
    if (overlay.type === 'inspector') return requestsForFont(getFont(overlay.fontId));
    if (overlay.type === 'compare') {
      const systems = overlay.ids
        .map((id) => library.saved.find((entry) => entry.id === id)?.system)
        .filter((system): system is GeneratedSystem => Boolean(system));
      return requestsForSystems(systems);
    }
    return [];
  }, [overlay, library.saved]);
  const activeRequests = useMemo(
    () => mergeFontRequests([...baseRequests, ...overlayRequests]),
    [baseRequests, overlayRequests],
  );
  const fontState = useFontLoader(activeRequests);

  /* ---------- Navigation helpers ---------- */
  const scrollToTop = useCallback((smooth = true) => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }, []);

  const handleNavigate = useCallback(
    (next: ViewId) => {
      setView(next);
      setSaveMenuOpen(false);
      scrollToTop(false);
    },
    [scrollToTop],
  );

  /* ---------- Generation ---------- */
  const handleGenerate = useCallback(
    (filtersOverride?: ExploreFilters) => {
      setSaveMenuOpen(false);
      if (view === 'library') setView('studio');
      dispatch({ type: 'GENERATE', filters: filtersOverride, now: Date.now() });
      if (view !== 'explore' && window.scrollY > 100) scrollToTop(true);
    },
    [view, scrollToTop],
  );

  const handlePrev = useCallback(() => {
    dispatch({ type: 'PREV' });
  }, []);

  const handleNext = useCallback(() => {
    dispatch({ type: 'NEXT' });
  }, []);

  const handleToggleFilter = useCallback(
    (group: keyof ExploreFilters, value: string) => {
      const currentFilters = sanitizeFilters(session.filters);
      const existing = currentFilters[group] as string[];
      const nextValues = existing.includes(value) ? existing.filter((item) => item !== value) : [...existing, value];
      const nextFilters = sanitizeFilters({ ...currentFilters, [group]: nextValues });
      dispatch({ type: 'GENERATE', filters: nextFilters, now: Date.now() });
    },
    [session.filters],
  );

  const handleRemoveFilter = useCallback(
    (chip: ActiveFilterChip) => {
      const currentFilters = sanitizeFilters(session.filters);
      const existing = currentFilters[chip.group] as string[];
      const nextFilters = sanitizeFilters({ ...currentFilters, [chip.group]: existing.filter((item) => item !== chip.value) });
      dispatch({ type: 'GENERATE', filters: nextFilters, now: Date.now() });
    },
    [session.filters],
  );

  const handleClearFilters = useCallback(() => {
    dispatch({ type: 'GENERATE', filters: cloneFilters(EMPTY_FILTERS), now: Date.now() });
  }, []);

  const handleOpenSystem = useCallback(
    (system: GeneratedSystem) => {
      setOverlay(null);
      setSaveMenuOpen(false);
      setView('studio');
      dispatch({ type: 'OPEN_SYSTEM', system });
      scrollToTop(false);
    },
    [scrollToTop],
  );

  /* ---------- Copy and editing ---------- */
  const handleEditCopy = useCallback((field: keyof SpecimenCopy, value: string, index?: number) => {
    dispatch({ type: 'EDIT_COPY', field, value, index });
  }, []);

  const handleResetCopy = useCallback(() => {
    dispatch({ type: 'RESET_COPY' });
  }, []);

  const handleCopyNames = useCallback(async () => {
    const parts = [current.primary.family, current.secondary.family];
    if (current.accent) parts.push(current.accent.family);
    const names = parts.join(' × ');
    const ok = await copyTextToClipboard(names);
    if (ok) pushToast(`Copied “${names}” to clipboard.`);
    else pushToast('Clipboard is unavailable in this browser — select the names manually.', 'warn');
  }, [current, pushToast]);

  /* ---------- Saving and collections ---------- */
  const handleToggleSave = useCallback(() => {
    const wasSaved = libraryRef.current.saved.some((entry) => entry.id === current.id);
    setLibrary((lib) => toggleQuickSave(lib, current, Date.now()));
    if (wasSaved) {
      pushToast('Removed from saved systems.', 'info');
    } else {
      pushToast(`Saved to Personal Favorites — ${current.primary.family} × ${current.secondary.family}.`);
    }
  }, [current, pushToast]);

  const handleToggleCollection = useCallback(
    (collectionId: string, add: boolean) => {
      const collection = libraryRef.current.collections.find((entry) => entry.id === collectionId);
      const name = collection?.name ?? 'collection';
      setLibrary((lib) => {
        const latest = lib.saved.find((entry) => entry.id === current.id);
        if (add) return addToCollection(lib, current, collectionId, Date.now());
        const existing = lib.saved.find((entry) => entry.id === current.id);
        if (latest && latest.collectionIds.length === 1) {
          return { ...lib, saved: lib.saved.filter((entry) => entry.id !== current.id) };
        }
        return removeFromCollection(lib, current.id, collectionId);
      });
      if (add) {
        pushToast(`Saved to ${name}.`);
      } else {
        const latest = libraryRef.current.saved.find((entry) => entry.id === current.id);
        pushToast(latest && latest.collectionIds.length <= 1 ? `Removed from ${name} — no longer saved.` : `Removed from ${name}.`, 'info');
      }
    },
    [current, pushToast],
  );

  const handleSetSavedMembership = useCallback(
    (system: GeneratedSystem, collectionId: string, add: boolean) => {
      setLibrary((lib) => {
        if (add) return addToCollection(lib, system, collectionId, Date.now());
        return removeFromCollection(lib, system.id, collectionId);
      });
    },
    [],
  );

  const handleCreateCollectionFromSave = useCallback(
    (name: string): string | null => {
      const now = Date.now();
      const created = createCollection(libraryRef.current, name, now);
      if (created.error || !created.collection) return created.error ?? 'Could not create that collection.';
      const next = addToCollection(created.library, current, created.collection.id, now);
      setLibrary(next);
      pushToast(`Created “${created.collection.name}” and saved this pairing.`);
      return null;
    },
    [current, pushToast],
  );

  const handleCreateCollectionFromLibrary = useCallback(
    (name: string): string | null => {
      const now = Date.now();
      const created = createCollection(libraryRef.current, name, now);
      if (created.error || !created.collection) return created.error ?? 'Could not create that collection.';
      setLibrary(created.library);
      pushToast(`Created collection “${created.collection.name}”.`);
      return null;
    },
    [pushToast],
  );

  const handleRenameCollection = useCallback(
    (id: string, name: string): string | null => {
      const result = renameCollection(libraryRef.current, id, name);
      if (result.error) return result.error;
      setLibrary(result.library);
      const renamed = result.library.collections.find((entry) => entry.id === id);
      pushToast(`Renamed collection to “${renamed?.name ?? name}”.`);
      return null;
    },
    [pushToast],
  );

  const handleDeleteCollection = useCallback((id: string) => {
    setLibrary((lib) => deleteCollection(lib, id));
  }, []);

  const handleRemoveSaved = useCallback((systemId: string) => {
    setLibrary((lib) => removeSavedSystem(lib, systemId));
  }, []);

  /* ---------- Overlays ---------- */
  const openInspector = useCallback((fontId: string) => {
    setSaveMenuOpen(false);
    setOverlay({ type: 'inspector', fontId });
  }, []);

  const openExport = useCallback(() => {
    setSaveMenuOpen(false);
    setOverlay({ type: 'export' });
  }, []);

  const openCompare = useCallback((systems: GeneratedSystem[]) => {
    setOverlay({ type: 'compare', ids: systems.map((system) => system.id) });
  }, []);

  const closeOverlay = useCallback(() => setOverlay(null), []);

  const compareSystems = useMemo(() => {
    if (!overlay || overlay.type !== 'compare') return [];
    return overlay.ids
      .map((id) => library.saved.find((entry) => entry.id === id)?.system)
      .filter((system): system is GeneratedSystem => Boolean(system));
  }, [overlay, library.saved]);

  /* ---------- Keyboard shortcuts ---------- */
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      const target = event.target as HTMLElement | null;
      const isTyping = Boolean(
        target &&
          (target.isContentEditable ||
            target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.getAttribute('role') === 'textbox'),
      );

      if (event.key === 'Escape') {
        if (overlay) {
          event.preventDefault();
          setOverlay(null);
          return;
        }
        if (saveMenuOpen) {
          event.preventDefault();
          setSaveMenuOpen(false);
          return;
        }
        if (isTyping && target) target.blur();
        return;
      }

      if (overlay) return;
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTyping) return;

      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        handleGenerate();
        return;
      }
      if (event.key === 'ArrowLeft') {
        if (session.past.length > 0) {
          event.preventDefault();
          dispatch({ type: 'PREV' });
        }
        return;
      }
      if (event.key === 'ArrowRight') {
        if (session.future.length > 0) {
          event.preventDefault();
          dispatch({ type: 'NEXT' });
        }
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 's') {
        event.preventDefault();
        handleToggleSave();
      } else if (key === 'i') {
        event.preventDefault();
        openInspector(session.current.primary.id);
      } else if (key === 'e') {
        event.preventDefault();
        openExport();
      } else if (key === 'f') {
        event.preventDefault();
        handleNavigate('explore');
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [
    overlay,
    saveMenuOpen,
    handleGenerate,
    handleToggleSave,
    openInspector,
    openExport,
    handleNavigate,
    session.past.length,
    session.future.length,
    session.current.primary.id,
  ]);

  /* ---------- Derived view data ---------- */
  const filterChips = useMemo(() => activeFilterChips(session.filters), [session.filters]);

  const saveMenuNode =
    saveMenuOpen && view === 'studio' ? (
      <SaveMenu
        system={current}
        library={library}
        onToggleCollection={handleToggleCollection}
        onCreateCollection={handleCreateCollectionFromSave}
        onClose={() => setSaveMenuOpen(false)}
      />
    ) : null;

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header
        view={view}
        onNavigate={handleNavigate}
        onGenerate={() => handleGenerate()}
        activeFilterCount={filterChips.length}
        savedCount={library.saved.length}
        fontState={fontState}
      />

      <div id="main" className="app-main" tabIndex={-1}>
        {view === 'studio' ? (
          <StudioView
            system={current}
            library={library}
            filterChips={filterChips}
            canPrev={session.past.length > 0}
            canNext={session.future.length > 0}
            onPrev={handlePrev}
            onNext={handleNext}
            onCopyNames={handleCopyNames}
            onToggleSave={handleToggleSave}
            saveMenuOpen={saveMenuOpen}
            onToggleSaveMenu={() => setSaveMenuOpen((open) => !open)}
            onCloseSaveMenu={() => setSaveMenuOpen(false)}
            onToggleCollection={handleToggleCollection}
            onCreateCollection={handleCreateCollectionFromSave}
            onExport={openExport}
            onInspect={openInspector}
            onEditCopy={handleEditCopy}
            onResetCopy={handleResetCopy}
            onRemoveFilter={handleRemoveFilter}
            onClearFilters={handleClearFilters}
            onOpenExplore={() => handleNavigate('explore')}
            saveMenu={saveMenuNode}
          />
        ) : null}

        {view === 'explore' ? (
          <ExploreView
            system={current}
            filters={session.filters}
            onToggleFilter={handleToggleFilter}
            onRemoveFilter={handleRemoveFilter}
            onClearFilters={handleClearFilters}
            onGenerate={() => handleGenerate()}
            onOpenStudio={() => handleNavigate('studio')}
          />
        ) : null}

        {view === 'library' ? (
          <LibraryView
            library={library}
            history={history}
            onOpenSystem={handleOpenSystem}
            onRemoveSaved={handleRemoveSaved}
            onSetCollectionMembership={handleSetSavedMembership}
            onCreateCollection={handleCreateCollectionFromLibrary}
            onRenameCollection={handleRenameCollection}
            onDeleteCollection={handleDeleteCollection}
            onCompare={openCompare}
            onOpenStudio={() => handleNavigate('studio')}
            onNotify={pushToast}
          />
        ) : null}
      </div>

      {overlay?.type === 'inspector' ? (
        <FontInspector key={overlay.fontId} font={getFont(overlay.fontId)} onClose={closeOverlay} />
      ) : null}

      {overlay?.type === 'export' ? (
        <ExportDialog system={current} onClose={closeOverlay} onNotify={pushToast} />
      ) : null}

      {overlay?.type === 'compare' && compareSystems.length >= 2 ? (
        <CompareView systems={compareSystems} onClose={closeOverlay} onOpenSystem={handleOpenSystem} />
      ) : null}

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

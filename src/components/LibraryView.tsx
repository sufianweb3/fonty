import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  FolderPlus,
  GitCompareArrows,
  History,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { COMPLEXITY_LABELS } from '../engine/taxonomy';
import type { Collection, GeneratedSystem, HistoryEntry, LibraryState, SavedSystem } from '../engine/types';
import { formatFullTimestamp, formatRelativeTime, padSequence } from '../lib/format';
import { collectionCount } from '../lib/library';

interface LibraryViewProps {
  library: LibraryState;
  history: HistoryEntry[];
  onOpenSystem: (system: GeneratedSystem) => void;
  onRemoveSaved: (systemId: string) => void;
  onSetCollectionMembership: (system: GeneratedSystem, collectionId: string, add: boolean) => void;
  onCreateCollection: (name: string) => string | null;
  onRenameCollection: (id: string, name: string) => string | null;
  onDeleteCollection: (id: string) => void;
  onCompare: (systems: GeneratedSystem[]) => void;
  onOpenStudio: () => void;
  onNotify: (message: string, tone?: 'ok' | 'warn' | 'info') => void;
}

type LibraryTab = 'saved' | 'history';
const ALL = '__all__';
const MAX_COMPARE = 3;

export function LibraryView({
  library,
  history,
  onOpenSystem,
  onRemoveSaved,
  onSetCollectionMembership,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  onCompare,
  onOpenStudio,
  onNotify,
}: LibraryViewProps) {
  const [tab, setTab] = useState<LibraryTab>('saved');
  const [activeCollection, setActiveCollection] = useState<string>(ALL);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [openRowMenu, setOpenRowMenu] = useState<string | null>(null);

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const newInputRef = useRef<HTMLInputElement>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  // Keep active collection valid and drop compare selections that no longer exist.
  useEffect(() => {
    if (activeCollection !== ALL && !library.collections.some((entry) => entry.id === activeCollection)) {
      setActiveCollection(ALL);
    }
    setSelectedIds((ids) => ids.filter((id) => library.saved.some((entry) => entry.id === id)));
    if (openRowMenu && !library.saved.some((entry) => entry.id === openRowMenu)) setOpenRowMenu(null);
  }, [library, activeCollection, openRowMenu]);

  useEffect(() => {
    if (creating) newInputRef.current?.focus();
  }, [creating]);

  const visibleSaved = useMemo(() => {
    if (activeCollection === ALL) return library.saved;
    return library.saved.filter((entry) => entry.collectionIds.includes(activeCollection));
  }, [library.saved, activeCollection]);

  const selectedSystems = useMemo(
    () =>
      selectedIds
        .map((id) => library.saved.find((entry) => entry.id === id)?.system)
        .filter((system): system is GeneratedSystem => Boolean(system)),
    [selectedIds, library.saved],
  );

  const activeCollectionName =
    activeCollection === ALL ? 'All saved' : library.collections.find((entry) => entry.id === activeCollection)?.name ?? 'All saved';

  const toggleCompare = (systemId: string) => {
    setSelectedIds((ids) => {
      if (ids.includes(systemId)) return ids.filter((id) => id !== systemId);
      if (ids.length >= MAX_COMPARE) {
        onNotify(`Compare holds up to ${MAX_COMPARE} saved systems. Deselect one first.`, 'info');
        return ids;
      }
      return [...ids, systemId];
    });
  };

  const submitCreate = () => {
    const error = onCreateCollection(newName);
    if (error) {
      setCreateError(error);
      return;
    }
    setNewName('');
    setCreateError(null);
    setCreating(false);
  };

  const startRename = (collection: Collection) => {
    setEditingId(collection.id);
    setEditName(collection.name);
    setEditError(null);
  };

  const submitRename = () => {
    if (!editingId) return;
    const error = onRenameCollection(editingId, editName);
    if (error) {
      setEditError(error);
      return;
    }
    setEditingId(null);
    setEditError(null);
  };

  return (
    <div className="view library-view">
      <div className="view-intro">
        <div>
          <p className="eyebrow">Library</p>
          <h1 className="view-title">Saved systems, kept in order.</h1>
        </div>
        <p className="view-lede">
          Collections hold the pairings you want to revisit. Compare two or three saved systems on the same words, or
          step back through everything you have generated this session.
        </p>
      </div>

      <div className="library-layout">
        <aside className="library-side" aria-label="Collections and comparison">
          <div className="side-block">
            <p className="eyebrow">Collections</p>
            <ul className="collection-list">
              <li>
                <button
                  type="button"
                  className={`collection-link${activeCollection === ALL ? ' is-active' : ''}`}
                  onClick={() => setActiveCollection(ALL)}
                  aria-current={activeCollection === ALL ? 'true' : undefined}
                >
                  <span className="collection-name">All saved</span>
                  <span className="collection-count">{library.saved.length}</span>
                </button>
              </li>
              {library.collections.map((collection) => {
                const count = collectionCount(library, collection.id);
                const isActive = activeCollection === collection.id;
                if (editingId === collection.id) {
                  return (
                    <li key={collection.id} className="collection-edit">
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          submitRename();
                        }}
                      >
                        <label className="sr-only" htmlFor={`rename-${collection.id}`}>
                          Rename {collection.name}
                        </label>
                        <input
                          id={`rename-${collection.id}`}
                          ref={(node) => node?.focus()}
                          type="text"
                          value={editName}
                          maxLength={48}
                          onChange={(event) => {
                            setEditName(event.target.value);
                            setEditError(null);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') {
                              event.stopPropagation();
                              setEditingId(null);
                              setEditError(null);
                            }
                          }}
                        />
                        <button type="submit" className="icon-btn icon-btn-small" aria-label="Save collection name">
                          <Check size={14} strokeWidth={2} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-small"
                          aria-label="Cancel renaming"
                          onClick={() => {
                            setEditingId(null);
                            setEditError(null);
                          }}
                        >
                          <X size={14} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </form>
                      {editError ? (
                        <p className="form-error" role="alert">
                          {editError}
                        </p>
                      ) : null}
                    </li>
                  );
                }
                return (
                  <li key={collection.id} className={`collection-item${isActive ? ' is-active' : ''}`}>
                    <button
                      type="button"
                      className={`collection-link${isActive ? ' is-active' : ''}`}
                      onClick={() => setActiveCollection(collection.id)}
                      aria-current={isActive ? 'true' : undefined}
                    >
                      <span className="collection-name">{collection.name}</span>
                      <span className="collection-count">{count}</span>
                    </button>
                    {collection.builtIn ? (
                      <span className="collection-tag">Built-in</span>
                    ) : (
                      <span className="collection-tools">
                        <button
                          type="button"
                          className="icon-btn icon-btn-tiny"
                          aria-label={`Rename ${collection.name}`}
                          title="Rename collection"
                          onClick={() => startRename(collection)}
                        >
                          <Pencil size={12} strokeWidth={1.9} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-tiny"
                          aria-label={`Delete ${collection.name}`}
                          title="Delete collection"
                          onClick={() => {
                            onDeleteCollection(collection.id);
                            onNotify(`Deleted collection “${collection.name}”. Saved systems stay in their other collections.`, 'info');
                          }}
                        >
                          <Trash2 size={12} strokeWidth={1.9} aria-hidden="true" />
                        </button>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            {creating ? (
              <form
                className="collection-create"
                onSubmit={(event) => {
                  event.preventDefault();
                  submitCreate();
                }}
              >
                <label className="sr-only" htmlFor="library-new-collection">
                  New collection name
                </label>
                <input
                  ref={newInputRef}
                  id="library-new-collection"
                  type="text"
                  value={newName}
                  maxLength={48}
                  placeholder="Collection name"
                  onChange={(event) => {
                    setNewName(event.target.value);
                    setCreateError(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      event.stopPropagation();
                      setCreating(false);
                      setNewName('');
                      setCreateError(null);
                    }
                  }}
                />
                <button type="submit" className="btn btn-ink btn-small">
                  Create
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn-small"
                  aria-label="Cancel new collection"
                  onClick={() => {
                    setCreating(false);
                    setNewName('');
                    setCreateError(null);
                  }}
                >
                  <X size={14} strokeWidth={2} aria-hidden="true" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                className="text-link new-collection-btn"
                onClick={() => {
                  setCreating(true);
                  setCreateError(null);
                }}
              >
                <FolderPlus size={14} strokeWidth={1.8} aria-hidden="true" /> New collection
              </button>
            )}
            {createError ? (
              <p className="form-error" role="alert">
                {createError}
              </p>
            ) : null}
            <p className="side-note">
              Built-in collections stay fixed. Custom collections can be renamed or deleted; deleting one never removes
              a saved system that still belongs somewhere else.
            </p>
          </div>

          <div className="side-block side-compare">
            <p className="eyebrow">Compare</p>
            <p className="side-compare-count">
              <span className="compare-number-big">{selectedSystems.length}</span>
              <span>of {MAX_COMPARE} selected</span>
            </p>
            {selectedSystems.length > 0 ? (
              <ul className="compare-selected-list">
                {selectedSystems.map((system) => (
                  <li key={system.id}>
                    <span>
                      {system.primary.family} <span aria-hidden="true">×</span> {system.secondary.family}
                    </span>
                    <button
                      type="button"
                      className="icon-btn icon-btn-tiny"
                      aria-label={`Remove ${system.primary.family} and ${system.secondary.family} from comparison`}
                      onClick={() => toggleCompare(system.id)}
                    >
                      <X size={12} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="side-copy">Tick two or three saved systems to see them set on identical words, side by side.</p>
            )}
            <button
              type="button"
              className="btn btn-ink btn-block"
              disabled={selectedSystems.length < 2}
              onClick={() => onCompare(selectedSystems)}
            >
              <GitCompareArrows size={15} strokeWidth={1.8} aria-hidden="true" /> Compare {selectedSystems.length >= 2 ? `(${selectedSystems.length})` : ''}
            </button>
            {selectedSystems.length === 1 ? <p className="side-hint">Select one more system to compare.</p> : null}
          </div>
        </aside>

        <div className="library-main">
          <div className="library-tabs" role="tablist" aria-label="Library sections">
            <button
              type="button"
              role="tab"
              id="lib-tab-saved"
              aria-selected={tab === 'saved'}
              aria-controls="lib-panel"
              className={`library-tab${tab === 'saved' ? ' is-active' : ''}`}
              onClick={() => setTab('saved')}
            >
              Saved systems <span className="library-tab-count">{library.saved.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              id="lib-tab-history"
              aria-selected={tab === 'history'}
              aria-controls="lib-panel"
              className={`library-tab${tab === 'history' ? ' is-active' : ''}`}
              onClick={() => setTab('history')}
            >
              Generation history <span className="library-tab-count">{history.length}</span>
            </button>
          </div>

          <div className="library-panel" id="lib-panel" role="tabpanel" aria-labelledby={tab === 'saved' ? 'lib-tab-saved' : 'lib-tab-history'}>
            {tab === 'saved' ? (
              <>
                <div className="library-panel-head">
                  <div>
                    <h2 className="library-heading">{activeCollectionName}</h2>
                    <p className="library-sub">
                      {visibleSaved.length === 0
                        ? 'Nothing here yet.'
                        : `${visibleSaved.length} ${visibleSaved.length === 1 ? 'system' : 'systems'} · newest save first`}
                    </p>
                  </div>
                  <button type="button" className="btn btn-outline btn-small" onClick={onOpenStudio}>
                    Open Studio <ArrowUpRight size={14} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </div>

                {visibleSaved.length === 0 ? (
                  <div className="empty-state">
                    <p className="empty-title">
                      {activeCollection === ALL ? 'No saved systems yet.' : `“${activeCollectionName}” is empty.`}
                    </p>
                    <p className="empty-copy">
                      Generate a pairing in Studio and press <kbd>S</kbd> or use Save. Add it to any collection from the
                      save menu or from its row here.
                    </p>
                    <button type="button" className="btn btn-ink" onClick={onOpenStudio}>
                      Go to Studio <ArrowUpRight size={15} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <ol className="saved-list">
                    {visibleSaved.map((entry, index) => (
                      <SavedRow
                        key={entry.id}
                        entry={entry}
                        index={index}
                        library={library}
                        selected={selectedIds.includes(entry.id)}
                        onToggleCompare={() => toggleCompare(entry.id)}
                        menuOpen={openRowMenu === entry.id}
                        onToggleMenu={() => setOpenRowMenu((current) => (current === entry.id ? null : entry.id))}
                        onOpen={() => onOpenSystem(entry.system)}
                        onRemove={() => {
                          onRemoveSaved(entry.id);
                          onNotify('Removed from saved systems.', 'info');
                        }}
                        onSetMembership={(collectionId, add) => onSetCollectionMembership(entry.system, collectionId, add)}
                        onNotify={onNotify}
                      />
                    ))}
                  </ol>
                )}
              </>
            ) : (
              <>
                <div className="library-panel-head">
                  <div>
                    <h2 className="library-heading">Generation history</h2>
                    <p className="library-sub">
                      {history.length === 0
                        ? 'No generations yet.'
                        : `${history.length} generated ${history.length === 1 ? 'system' : 'systems'} · newest first · open any to revisit it in Studio`}
                    </p>
                  </div>
                </div>
                {history.length === 0 ? (
                  <div className="empty-state">
                    <p className="empty-title">Nothing generated yet.</p>
                    <p className="empty-copy">Press Space to generate your first pairing.</p>
                  </div>
                ) : (
                  <ol className="history-list">
                    {history.map((entry, index) => {
                      const system = entry.system;
                      return (
                        <li key={`${system.id}-${entry.generatedAt}`} className="history-row">
                          <span className="row-index">{String(index + 1).padStart(2, '0')}</span>
                          <div className="history-info">
                            <p className="row-names">
                              {system.primary.family} <span aria-hidden="true">×</span> {system.secondary.family}
                              {system.accent ? (
                                <>
                                  {' '}
                                  <span className="row-accent" aria-hidden="true">×</span> {system.accent.family}
                                </>
                              ) : null}
                            </p>
                            <p className="row-meta">
                              N° {padSequence(system.sequence)} · {system.strategy.shortLabel} · {COMPLEXITY_LABELS[system.complexity]} ·{' '}
                              <span title={formatFullTimestamp(entry.generatedAt)}>{formatRelativeTime(entry.generatedAt)}</span>
                              {system.matchQuality !== 'exact' ? ' · closest match' : ''}
                            </p>
                          </div>
                          <span className={`fit-badge fit-${system.fit}`}>{system.fitLabel}</span>
                          <span className="row-index-value">{system.index}</span>
                          <button type="button" className="btn btn-outline btn-small" onClick={() => onOpenSystem(system)}>
                            Open <ArrowUpRight size={13} strokeWidth={1.9} aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Saved row                                                                 */
/* -------------------------------------------------------------------------- */

interface SavedRowProps {
  entry: SavedSystem;
  index: number;
  library: LibraryState;
  selected: boolean;
  onToggleCompare: () => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onOpen: () => void;
  onRemove: () => void;
  onSetMembership: (collectionId: string, add: boolean) => void;
  onNotify: (message: string, tone?: 'ok' | 'warn' | 'info') => void;
}

function SavedRow({
  entry,
  index,
  library,
  selected,
  onToggleCompare,
  menuOpen,
  onToggleMenu,
  onOpen,
  onRemove,
  onSetMembership,
  onNotify,
}: SavedRowProps) {
  const { system } = entry;
  const memberCollections = library.collections.filter((collection) => entry.collectionIds.includes(collection.id));

  return (
    <li className={`saved-row${selected ? ' is-selected' : ''}`}>
      <div className="saved-row-main">
        <button
          type="button"
          className={`compare-check${selected ? ' is-checked' : ''}`}
          role="checkbox"
          aria-checked={selected}
          aria-label={`Select ${system.primary.family} and ${system.secondary.family} for comparison`}
          title={selected ? 'Remove from comparison' : 'Add to comparison'}
          onClick={onToggleCompare}
        >
          {selected ? <Check size={13} strokeWidth={2.5} aria-hidden="true" /> : null}
        </button>

        <span className="row-index">{String(index + 1).padStart(2, '0')}</span>

        <div className="saved-row-body">
          <p className="row-names">
            {system.primary.family} <span aria-hidden="true">×</span> {system.secondary.family}
            {system.accent ? (
              <>
                {' '}
                <span className="row-accent" aria-hidden="true">×</span> {system.accent.family}
              </>
            ) : null}
          </p>
          <p className="row-meta">
            N° {padSequence(system.sequence)} · {system.strategy.label} · {COMPLEXITY_LABELS[system.complexity]} · saved{' '}
            <span title={formatFullTimestamp(entry.savedAt)}>{formatRelativeTime(entry.savedAt)}</span>
          </p>
          <ul className="row-collection-chips" aria-label="Collections">
            {memberCollections.map((collection) => (
              <li key={collection.id} className="tag-chip tag-chip--collection">
                {collection.name}
              </li>
            ))}
            <li className="row-tags-inline">
              {system.tags.industries[0]?.label} · {system.tags.moods[0]?.label} · {system.tags.styles[0]?.label}
            </li>
          </ul>
        </div>

        <div className="saved-row-stats">
          <span className={`fit-badge fit-${system.fit}`}>{system.fitLabel}</span>
          <span className="row-index-value" title="Directional weighted index">
            {system.index}
            <small>/100</small>
          </span>
        </div>
      </div>

      <div className="saved-row-actions">
        <button type="button" className="btn btn-ink btn-small" onClick={onOpen}>
          Open in Studio <ArrowUpRight size={13} strokeWidth={1.9} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="btn btn-quiet btn-small"
          aria-expanded={menuOpen}
          aria-controls={`row-collections-${system.id}`}
          onClick={onToggleMenu}
        >
          Collections
        </button>
        <button type="button" className="btn btn-quiet btn-small btn-danger" onClick={onRemove}>
          <Trash2 size={13} strokeWidth={1.8} aria-hidden="true" /> Remove
        </button>
      </div>

      {menuOpen ? (
        <div className="row-collections" id={`row-collections-${system.id}`} role="group" aria-label={`Collections for ${system.primary.family} and ${system.secondary.family}`}>
          <p className="row-collections-title">Save in</p>
          <ul className="row-collections-list">
            {library.collections.map((collection) => {
              const checked = entry.collectionIds.includes(collection.id);
              return (
                <li key={collection.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    className={`row-collection-option${checked ? ' is-checked' : ''}`}
                    onClick={() => {
                      onSetMembership(collection.id, !checked);
                      if (checked && entry.collectionIds.length === 1) {
                        onNotify('Removed from all collections — no longer saved.', 'info');
                      }
                    }}
                  >
                    <span className={`checkbox${checked ? ' is-checked' : ''}`} aria-hidden="true">
                      {checked ? <Check size={12} strokeWidth={2.5} /> : null}
                    </span>
                    {collection.name}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="row-collections-note">Unchecking every collection removes the system from saved items.</p>
        </div>
      ) : null}
    </li>
  );
}

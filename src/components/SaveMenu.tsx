import { useEffect, useRef, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { Collection, GeneratedSystem, LibraryState } from '../engine/types';

interface SaveMenuProps {
  system: GeneratedSystem;
  library: LibraryState;
  onToggleCollection: (collectionId: string, add: boolean) => void;
  onCreateCollection: (name: string) => string | null;
  onClose: () => void;
}

/**
 * Popover for assigning the current system to collections and creating new
 * ones. Built-in collections can be used immediately; custom ones are created
 * inline. The panel closes on outside click or Escape (via parent).
 */
export function SaveMenu({ system, library, onToggleCollection, onCreateCollection, onClose }: SaveMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const entry = library.saved.find((item) => item.id === system.id);
  const memberOf = (collectionId: string) => Boolean(entry?.collectionIds.includes(collectionId));

  useEffect(() => {
    const handlePointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target || !panelRef.current) return;
      if (panelRef.current.contains(target)) return;
      // Clicks on the toggle button are handled by the parent.
      if ((target as HTMLElement).closest?.('[data-save-menu-toggle]')) return;
      onClose();
    };
    const timer = window.setTimeout(() => document.addEventListener('pointerdown', handlePointer), 0);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerdown', handlePointer);
    };
  }, [onClose]);

  useEffect(() => {
    if (creating) inputRef.current?.focus();
  }, [creating]);

  const submit = () => {
    const result = onCreateCollection(name);
    if (result) {
      setError(result);
      return;
    }
    setName('');
    setError(null);
    setCreating(false);
  };

  return (
    <div className="save-menu" ref={panelRef} role="dialog" aria-label="Save to collections">
      <div className="save-menu-head">
        <p className="eyebrow">Save pairing</p>
        <p className="save-menu-title">
          {system.primary.family} <span aria-hidden="true">×</span> {system.secondary.family}
        </p>
      </div>
      <ul className="save-menu-list">
        {library.collections.map((collection: Collection) => {
          const checked = memberOf(collection.id);
          return (
            <li key={collection.id}>
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={checked}
                className={`save-menu-item${checked ? ' is-checked' : ''}`}
                onClick={() => onToggleCollection(collection.id, !checked)}
              >
                <span className={`checkbox${checked ? ' is-checked' : ''}`} aria-hidden="true">
                  {checked ? <Check size={12} strokeWidth={2.5} /> : null}
                </span>
                <span className="save-menu-item-name">{collection.name}</span>
                {collection.builtIn ? <span className="save-menu-item-meta">Built-in</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="save-menu-foot">
        {creating ? (
          <form
            className="save-menu-create"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <label className="sr-only" htmlFor="new-collection-name">
              New collection name
            </label>
            <input
              ref={inputRef}
              id="new-collection-name"
              type="text"
              value={name}
              maxLength={48}
              placeholder="e.g. Q1 Rebrand"
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.stopPropagation();
                  setCreating(false);
                  setError(null);
                  setName('');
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
                setError(null);
                setName('');
              }}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="save-menu-new"
            onClick={() => {
              setCreating(true);
              setError(null);
            }}
          >
            <Plus size={14} aria-hidden="true" /> New collection
          </button>
        )}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <p className="save-menu-note">
          {entry ? 'Saved in ' + entry.collectionIds.length + (entry.collectionIds.length === 1 ? ' collection.' : ' collections.') : 'Not saved yet.'}
        </p>
      </div>
    </div>
  );
}

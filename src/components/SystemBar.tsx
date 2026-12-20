import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, ChevronDown, Copy, Download } from 'lucide-react';
import type { GeneratedSystem } from '../engine/types';
import { padSequence } from '../lib/format';

interface SystemBarProps {
  system: GeneratedSystem;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  isSaved: boolean;
  onToggleSave: () => void;
  onCopyNames: () => void;
  onExport: () => void;
  saveMenuOpen: boolean;
  onToggleSaveMenu: () => void;
  saveMenu?: ReactNode;
}

export function SystemBar({
  system,
  canPrev,
  canNext,
  onPrev,
  onNext,
  isSaved,
  onToggleSave,
  onCopyNames,
  onExport,
  saveMenuOpen,
  onToggleSaveMenu,
  saveMenu,
}: SystemBarProps) {
  return (
    <div className="system-bar">
      <div className="system-ident">
        <span className="system-number" title={`Seed ${system.seed}`}>
          N° {padSequence(system.sequence)}
        </span>
        <span className="system-divider" aria-hidden="true" />
        <span className="system-strategy">{system.strategy.label}</span>
        <span className={`fit-badge fit-${system.fit}`}>{system.fitLabel}</span>
        <span className="system-index" title="Directional weighted index — an editorial aid, not a scientific measurement.">
          <span className="system-index-value">{system.index}</span>
          <span className="system-index-label">index</span>
        </span>
      </div>

      <div className="system-actions">
        <div className="nav-pair" role="group" aria-label="Generation history">
          <button
            type="button"
            className="icon-btn"
            onClick={onPrev}
            disabled={!canPrev}
            aria-label="Previous system (Left arrow)"
            title="Previous system (←)"
          >
            <ArrowLeft size={17} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onNext}
            disabled={!canNext}
            aria-label="Next system (Right arrow)"
            title="Next system (→)"
          >
            <ArrowRight size={17} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <button type="button" className="bar-btn" onClick={onCopyNames} title="Copy both font family names">
          <Copy size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>Copy names</span>
        </button>

        <div className="save-split" data-save-menu-toggle>
          <button
            type="button"
            className={`bar-btn save-toggle${isSaved ? ' is-saved' : ''}`}
            onClick={onToggleSave}
            aria-pressed={isSaved}
            title={isSaved ? 'Remove from saved (S)' : 'Save to Personal Favorites (S)'}
          >
            <Bookmark size={15} strokeWidth={1.75} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
          <button
            type="button"
            className="bar-btn bar-btn-caret"
            onClick={onToggleSaveMenu}
            aria-haspopup="dialog"
            aria-expanded={saveMenuOpen}
            aria-label="Choose collections"
            title="Choose collections"
          >
            <ChevronDown size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>
          {saveMenu}
        </div>

        <button type="button" className="bar-btn" onClick={onExport} title="Export CSS and JSON (E)">
          <Download size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>Export</span>
        </button>
      </div>
    </div>
  );
}

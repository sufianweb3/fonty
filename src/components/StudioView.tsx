import { useState, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { ActiveFilterChip, Collection, ExploreFilters, GeneratedSystem, LibraryState, SpecimenCopy } from '../engine/types';
import { generatedCopyFor } from '../lib/library';
import { HierarchyLedger } from './HierarchyLedger';
import { SpecimenSheet, type CopyField } from './SpecimenSheet';
import { SystemBar } from './SystemBar';
import { SystemRail } from './SystemRail';

interface StudioViewProps {
  system: GeneratedSystem;
  library: LibraryState;
  filterChips: ActiveFilterChip[];
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onCopyNames: () => void;
  onToggleSave: () => void;
  saveMenuOpen: boolean;
  onToggleSaveMenu: () => void;
  onCloseSaveMenu: () => void;
  onToggleCollection: (collectionId: string, add: boolean) => void;
  onCreateCollection: (name: string) => string | null;
  onExport: () => void;
  onInspect: (fontId: string) => void;
  onEditCopy: (field: CopyField, value: string, index?: number) => void;
  onResetCopy: () => void;
  onRemoveFilter: (chip: ActiveFilterChip) => void;
  onClearFilters: () => void;
  onOpenExplore: () => void;
  saveMenu: ReactNode;
}

export function StudioView({
  system,
  library,
  filterChips,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onCopyNames,
  onToggleSave,
  saveMenuOpen,
  onToggleSaveMenu,
  onCloseSaveMenu,
  onToggleCollection,
  onCreateCollection,
  onExport,
  onInspect,
  onEditCopy,
  onResetCopy,
  onRemoveFilter,
  onClearFilters,
  onOpenExplore,
  saveMenu,
}: StudioViewProps) {
  const [editEpoch, setEditEpoch] = useState(0);
  const isSaved = library.saved.some((entry) => entry.id === system.id);
  const generatedCopy = generatedCopyFor(system);
  const copyIsEdited = JSON.stringify(generatedCopy) !== JSON.stringify(system.copy);
  const relaxed = system.matchQuality !== 'exact' && system.relaxedFilters.length > 0;

  const handleResetCopy = () => {
    onResetCopy();
    setEditEpoch((value) => value + 1);
  };

  const handleEdit = (field: CopyField, value: string, index?: number) => {
    onEditCopy(field, value, index);
  };

  return (
    <div className="view studio-view">
      <SystemBar
        system={system}
        canPrev={canPrev}
        canNext={canNext}
        onPrev={onPrev}
        onNext={onNext}
        isSaved={isSaved}
        onToggleSave={onToggleSave}
        onCopyNames={onCopyNames}
        onExport={onExport}
        saveMenuOpen={saveMenuOpen}
        onToggleSaveMenu={onToggleSaveMenu}
        saveMenu={saveMenu}
      />

      {(filterChips.length > 0 || relaxed || system.matchQuality === 'close') && (
        <div className="filter-banner" role="status">
          <div className="filter-banner-main">
            <SlidersHorizontal size={15} strokeWidth={1.8} aria-hidden="true" />
            <span className="filter-banner-label">Generating within</span>
            <ul className="filter-chip-row">
              {filterChips.map((chip) => (
                <li key={`${chip.group}:${chip.value}`}>
                  <button
                    type="button"
                    className="filter-chip"
                    onClick={() => onRemoveFilter(chip)}
                    aria-label={`Remove ${chip.label} filter`}
                  >
                    <span className="filter-chip-group">{groupShort(chip.group)}</span>
                    {chip.label}
                    <X size={12} strokeWidth={2} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="filter-banner-tools">
            <button type="button" className="text-link" onClick={onOpenExplore}>
              Refine
            </button>
            {filterChips.length > 0 ? (
              <button type="button" className="text-link" onClick={onClearFilters}>
                Clear all
              </button>
            ) : null}
          </div>
          {relaxed ? (
            <p className="filter-banner-note">
              <AlertTriangle size={13} strokeWidth={1.9} aria-hidden="true" />
              Closest available match: no system cleared every selected filter, so KERNEL relaxed{' '}
              <strong>{system.relaxedFilters.join(', ')}</strong> rather than showing a poor pairing.
            </p>
          ) : null}
        </div>
      )}

      <div className="studio-grid">
        <main className="studio-main">
          <SpecimenSheet key={system.id} system={system} editEpoch={editEpoch} onEditCopy={handleEdit} />

          <div className="sheet-tools">
            <p className="sheet-tools-note">
              Live specimen — click any text to rewrite the copy.{' '}
              <button type="button" className="text-link" onClick={handleResetCopy} disabled={!copyIsEdited}>
                <RotateCcw size={12} strokeWidth={1.9} aria-hidden="true" /> {copyIsEdited ? 'Reset copy' : 'Copy is original'}
              </button>
            </p>
            <p className="sheet-strategy">
              <span className="sheet-strategy-label">{system.strategy.label}</span>
              {system.strategy.description}
            </p>
          </div>

          <HierarchyLedger key={`ledger-${system.id}`} system={system} />
        </main>

        <div className="studio-rail-wrap">
          <SystemRail
            system={system}
            isSaved={isSaved}
            onInspect={onInspect}
            onToggleSave={onToggleSave}
            onCopyNames={onCopyNames}
            onExport={onExport}
          />
        </div>
      </div>

      <StudioFooter />
    </div>
  );
}

function groupShort(group: keyof ExploreFilters): string {
  return {
    industries: 'Industry',
    moods: 'Mood',
    styles: 'Style',
    positionings: 'Positioning',
    classifications: 'Class',
    personalities: 'Personality',
    complexities: 'Complexity',
  }[group];
}

function StudioFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-col">
          <p className="eyebrow">Method</p>
          <h3 className="footer-title">Fundamentals first, then a point of view.</h3>
          <p>
            KERNEL only draws from 52 real Google Fonts. Each face carries a curated editorial profile — contrast,
            x-height, proportion, character and role suitability. Every heading/body pairing is evaluated against
            explicit compatibility rules, and pairings that miss a minimum bar are rejected rather than downgraded.
          </p>
        </div>
        <div className="footer-col">
          <p className="eyebrow">The weighted index</p>
          <h3 className="footer-title">A directional aid, not a scientific measure.</h3>
          <p>
            Brand personality 25% · Visual compatibility 25% · Contrast &amp; hierarchy 20% · Readability 15% ·
            Technical fit 10% · Versatility 5%. Component calibrations are editorial judgements; scores are rounded
            and weights are configurable in the engine. A higher index means fewer compromises for this brief — not
            a universal ranking of taste.
          </p>
        </div>
        <div className="footer-col">
          <p className="eyebrow">Diversity by design</p>
          <h3 className="footer-title">No recent repeats, and no house favourites.</h3>
          <p>
            The engine excludes the last 20 pairings, spreads usage across fonts and strategies, rotates optional
            accents, and varies strategies and personalities. Facts and licenses come from Google Fonts metadata,
            verified on 20 December 2026. Prototype previews load Google Fonts directly.
          </p>
        </div>
      </div>
      <div className="footer-base">
        <p>Space — new pairing · ← → — history · S — save · I — inspect primary · E — export · F — explore · Esc — close</p>
        <p className="footer-disclaimer">
          Font names and licenses belong to their designers. Check each license before self-hosting or redistribution.
        </p>
      </div>
    </footer>
  );
}

export type { Collection, SpecimenCopy };

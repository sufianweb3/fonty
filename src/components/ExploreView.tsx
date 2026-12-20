import { useMemo } from 'react';
import { ArrowRight, RotateCcw, ShieldCheck, TriangleAlert } from 'lucide-react';
import {
  activeFilterCount,
  countExactMatches,
  filtersKey,
  type ActiveFilterChip,
} from '../engine';
import {
  CLASSIFICATION_FILTER_LABELS,
  COMPLEXITY_DESCRIPTIONS,
  COMPLEXITY_LABELS,
  INDUSTRY_LABELS,
  MOOD_LABELS,
  PERSONALITY_FILTER_LABELS,
  POSITIONING_LABELS,
  STYLE_LABELS,
} from '../engine/taxonomy';
import type { ExploreFilters, GeneratedSystem } from '../engine/types';
import {
  CLASSIFICATION_FILTER_IDS,
  COMPLEXITY_IDS,
  INDUSTRY_IDS,
  MOOD_IDS,
  PERSONALITY_FILTER_IDS,
  POSITIONING_IDS,
  STYLE_TAG_IDS,
} from '../engine/types';
import { tokenFontStack, tokenMap } from '../lib/tokens';

interface ExploreViewProps {
  system: GeneratedSystem;
  filters: ExploreFilters;
  onToggleFilter: (group: keyof ExploreFilters, value: string) => void;
  onRemoveFilter: (chip: ActiveFilterChip) => void;
  onClearFilters: () => void;
  onGenerate: () => void;
  onOpenStudio: () => void;
}

interface FilterGroupConfig {
  group: keyof ExploreFilters;
  label: string;
  mode: 'fit' | 'tone' | 'structure';
  hint: string;
  options: { value: string; label: string }[];
}

const FILTER_CONFIG: FilterGroupConfig[] = [
  {
    group: 'industries',
    label: 'Industry',
    mode: 'fit',
    hint: 'Requires a strong or good fit for at least one selected sector. Combinations are relaxed only when no valid system exists.',
    options: INDUSTRY_IDS.map((id) => ({ value: id, label: INDUSTRY_LABELS[id] })),
  },
  {
    group: 'moods',
    label: 'Mood',
    mode: 'tone',
    hint: 'The emotional register a visitor should read first.',
    options: MOOD_IDS.map((id) => ({ value: id, label: MOOD_LABELS[id] })),
  },
  {
    group: 'styles',
    label: 'Visual style',
    mode: 'tone',
    hint: 'The visual tradition the typography belongs to.',
    options: STYLE_TAG_IDS.map((id) => ({ value: id, label: STYLE_LABELS[id] })),
  },
  {
    group: 'positionings',
    label: 'Brand positioning',
    mode: 'tone',
    hint: 'Where the brand sits in its market.',
    options: POSITIONING_IDS.map((id) => ({ value: id, label: POSITIONING_LABELS[id] })),
  },
  {
    group: 'classifications',
    label: 'Typography classification',
    mode: 'structure',
    hint: 'Structural constraint. “Display” means a display-oriented headline face; “Monospace” allows any mono in the system.',
    options: CLASSIFICATION_FILTER_IDS.map((id) => ({ value: id, label: CLASSIFICATION_FILTER_LABELS[id] })),
  },
  {
    group: 'personalities',
    label: 'Personality',
    mode: 'tone',
    hint: 'Brand character extracted from the two typefaces, not a vibe label.',
    options: PERSONALITY_FILTER_IDS.map((id) => ({ value: id, label: PERSONALITY_FILTER_LABELS[id] })),
  },
  {
    group: 'complexities',
    label: 'Pairing complexity',
    mode: 'structure',
    hint: 'How much contrast and tension the relationship carries.',
    options: COMPLEXITY_IDS.map((id) => ({ value: id, label: COMPLEXITY_LABELS[id] })),
  },
];

const MODE_LABEL: Record<FilterGroupConfig['mode'], string> = {
  fit: 'Fit required',
  tone: 'Tone',
  structure: 'Structural',
};

export function ExploreView({
  system,
  filters,
  onToggleFilter,
  onRemoveFilter,
  onClearFilters,
  onGenerate,
  onOpenStudio,
}: ExploreViewProps) {
  const activeCount = activeFilterCount(filters);
  const key = filtersKey(filters);
  const exactCount = useMemo(() => countExactMatches(filters), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const selectedChips = useMemo(() => {
    const chips: ActiveFilterChip[] = [];
    for (const config of FILTER_CONFIG) {
      for (const value of filters[config.group] as string[]) {
        const option = config.options.find((entry) => entry.value === value);
        chips.push({ group: config.group, value, label: option?.label ?? value });
      }
    }
    return chips;
  }, [filters]);

  const isExact = system.matchQuality === 'exact';

  return (
    <div className="view explore-view">
      <div className="view-intro">
        <div>
          <p className="eyebrow">Explore</p>
          <h1 className="view-title">Direct the engine.</h1>
        </div>
        <p className="view-lede">
          Select any combination of constraints and signals. Within a group, choices are alternatives; across groups
          they combine. Every change regenerates the pairing immediately — clear everything to return to the full
          catalogue.
        </p>
      </div>

      <div className="explore-grid">
        <div className="explore-filters">
          <div className="explore-status">
            <div className="explore-status-main">
              <p className="explore-count">
                <span className="explore-count-number">{exactCount.toLocaleString()}</span>
                <span>{exactCount === 1 ? 'compatible system matches' : 'compatible systems match'}</span>
              </p>
              <p className="explore-status-sub">
                {activeCount === 0
                  ? 'No filters active — searching the full verified catalogue.'
                  : `${activeCount} ${activeCount === 1 ? 'filter' : 'filters'} active. The shown system is ${isExact ? 'an exact match' : 'the closest high-quality match'}.`}
              </p>
            </div>
            {activeCount > 0 ? (
              <button type="button" className="btn btn-outline btn-small" onClick={onClearFilters}>
                <RotateCcw size={13} strokeWidth={1.9} aria-hidden="true" /> Clear filters
              </button>
            ) : null}
          </div>

          {selectedChips.length > 0 ? (
            <ul className="filter-chip-row explore-chips" aria-label="Active filters">
              {selectedChips.map((chip) => (
                <li key={`${chip.group}:${chip.value}`}>
                  <button
                    type="button"
                    className="filter-chip"
                    onClick={() => onRemoveFilter(chip)}
                    aria-label={`Remove ${chip.label} filter`}
                  >
                    {chip.label}
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {!isExact && system.relaxedFilters.length > 0 ? (
            <p className="explore-relaxed" role="status">
              <TriangleAlert size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>
                No system satisfies every selected filter at once. KERNEL kept the strongest compatible pairing and
                relaxed <strong>{system.relaxedFilters.join(', ')}</strong>.
              </span>
            </p>
          ) : (
            <p className="explore-exact" role="status">
              <ShieldCheck size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>
                {activeCount === 0
                  ? 'Catalogue unrestricted — every pairing still has to clear the compatibility thresholds.'
                  : isExact
                    ? 'Exact match inside compatibility thresholds — every selected filter is satisfied.'
                    : 'Closest high-quality match.'}
              </span>
            </p>
          )}

          <div className="filter-groups">
            {FILTER_CONFIG.map((config) => {
              const selected = filters[config.group] as string[];
              return (
                <div key={config.group} className="filter-group" role="group" aria-labelledby={`filter-legend-${config.group}`}>
                  <div className="filter-legend">
                    <h2 id={`filter-legend-${config.group}`} className="filter-legend-name">
                      {config.label}
                    </h2>
                    <span className={`filter-mode filter-mode--${config.mode}`}>{MODE_LABEL[config.mode]}</span>
                    <span className="filter-count">{selected.length === 0 ? 'Any' : `${selected.length} selected`}</span>
                  </div>
                  <p className="filter-hint">{config.hint}</p>
                  <div className="filter-options" role="group" aria-label={config.label}>
                    {config.options.map((option) => {
                      const isOn = selected.includes(option.value);
                      return (
                        <button
                          key={option.value}
                          type="button"
                          className={`filter-option${isOn ? ' is-on' : ''}`}
                          aria-pressed={isOn}
                          onClick={() => onToggleFilter(config.group, option.value)}
                          title={
                            config.group === 'complexities'
                              ? COMPLEXITY_DESCRIPTIONS[option.value as keyof typeof COMPLEXITY_DESCRIPTIONS]
                              : undefined
                          }
                        >
                          <span className="filter-check" aria-hidden="true" />
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="explore-preview" aria-label="Current filter result">
          <div className="explore-preview-head">
            <p className="eyebrow">Current result</p>
            <span className={`fit-badge fit-${system.fit}`}>{system.fitLabel}</span>
          </div>
          <ExplorePreview system={system} />
          <div className="explore-preview-actions">
            <button type="button" className="btn btn-ink btn-block" onClick={onGenerate}>
              Generate another match <kbd>Space</kbd>
            </button>
            <button type="button" className="btn btn-outline btn-block" onClick={onOpenStudio}>
              Open full specimen <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
          <p className="explore-preview-foot">
            Space rolls another compatible system within these filters without reloading or repeating recent pairs.
          </p>
        </aside>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Compact live preview                                                      */
/* -------------------------------------------------------------------------- */

function ExplorePreview({ system }: { system: GeneratedSystem }) {
  const { copy, primary, secondary, accent, accentUse, palette, strategy } = system;
  const tokens = tokenMap(system);
  const { display, h3, body, button, label, caption } = tokens;
  const words = copy.headline.trim().split(/\s+/).filter(Boolean);
  const tail = words.length > 1 ? words[words.length - 1] : '';
  const stem = words.length > 1 ? words.slice(0, -1).join(' ') : words.join(' ');
  const italicLast = Boolean(accent && accentUse?.italic && tail);

  return (
    <div
      className="explore-card"
      style={
        {
          '--sp-ink': palette.ink,
          '--sp-paper': palette.paper,
          '--sp-surface': palette.surface,
          '--sp-accent': palette.accent,
          '--sp-accent-soft': palette.accentSoft,
          '--sp-muted': palette.muted,
          '--sp-border': palette.border,
        } as React.CSSProperties
      }
    >
      <div className="explore-card-top" style={{ fontFamily: secondary.stack }}>
        <span className="explore-card-brand" style={{ fontFamily: primary.stack, fontWeight: display.weight }}>
          {copy.brandName}
        </span>
        <span className="explore-card-stamp">N° {String(system.sequence).padStart(4, '0')}</span>
      </div>

      <p
        className="explore-card-eyebrow"
        style={{
          fontFamily: tokenFontStack(system, label),
          fontSize: label.maxPx,
          fontWeight: label.weight,
          letterSpacing: label.letterSpacing,
          textTransform: 'uppercase',
          color: 'var(--sp-accent)',
        }}
      >
        {copy.eyebrow}
      </p>

      <p
        className="explore-card-headline"
        style={{
          fontFamily: primary.stack,
          fontWeight: display.weight,
          lineHeight: display.lineHeight,
          letterSpacing: display.letterSpacing,
        }}
      >
        {italicLast && accent ? (
          <>
            {stem}{' '}
            <em
              style={{
                fontFamily: accent.stack,
                fontStyle: 'italic',
                fontWeight: accent.weights.includes(display.weight) ? display.weight : accent.weights[accent.weights.length - 1],
                color: 'var(--sp-accent)',
              }}
            >
              {tail}
            </em>
          </>
        ) : (
          copy.headline
        )}
      </p>

      <p
        className="explore-card-sub"
        style={{
          fontFamily: primary.stack,
          fontWeight: h3.weight,
          letterSpacing: h3.letterSpacing,
        }}
      >
        {copy.subheadline}
      </p>

      <p
        className="explore-card-body"
        style={{ fontFamily: secondary.stack, fontWeight: body.weight, lineHeight: 1.55 }}
      >
        {copy.body.length > 190 ? `${copy.body.slice(0, 187).trimEnd()}…` : copy.body}
      </p>

      <div className="explore-card-ctas">
        <span
          className="explore-card-cta"
          style={{ fontFamily: secondary.stack, fontWeight: button.weight, fontSize: button.maxPx }}
        >
          {copy.primaryCta}
        </span>
        <span className="explore-card-cta-ghost" style={{ fontFamily: secondary.stack, fontWeight: button.weight }}>
          {copy.secondaryCta}
        </span>
      </div>

      <div className="explore-card-stat">
        <span style={{ fontFamily: primary.stack, fontWeight: h3.weight }}>{copy.statValue}</span>
        <span style={{ fontFamily: secondary.stack, fontSize: caption.maxPx }}>{copy.statLabel}</span>
      </div>

      <dl className="explore-facts">
        <div>
          <dt>Strategy</dt>
          <dd>{strategy.shortLabel}</dd>
        </div>
        <div>
          <dt>Typefaces</dt>
          <dd>
            {primary.family} <span aria-hidden="true">×</span> {secondary.family}
            {accent ? (
              <>
                {' '}
                <span aria-hidden="true">×</span> {accent.family}
              </>
            ) : null}
          </dd>
        </div>
        <div>
          <dt>Index</dt>
          <dd>
            {system.index}/100 <span className="explore-fact-note">directional</span>
          </dd>
        </div>
        <div>
          <dt>Complexity</dt>
          <dd>{COMPLEXITY_LABELS[system.complexity]}</dd>
        </div>
      </dl>

      <ul className="explore-tags" aria-label="Top tags">
        {system.tags.industries.slice(0, 2).map((entry) => (
          <li key={entry.id} className="tag-chip">
            {entry.label}
          </li>
        ))}
        {system.tags.moods.slice(0, 2).map((entry) => (
          <li key={`m${entry.id}`} className="tag-chip">
            {entry.label}
          </li>
        ))}
        {system.tags.styles.slice(0, 2).map((entry) => (
          <li key={`s${entry.id}`} className="tag-chip tag-chip--style">
            {entry.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

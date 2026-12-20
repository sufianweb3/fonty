import { Bookmark, ChevronDown, Copy, Download, ScanSearch } from 'lucide-react';
import type { FontRecord, GeneratedSystem } from '../engine/types';

interface SystemRailProps {
  system: GeneratedSystem;
  isSaved: boolean;
  onInspect: (fontId: string) => void;
  onToggleSave: () => void;
  onCopyNames: () => void;
  onExport: () => void;
}

interface CastEntry {
  role: string;
  kicker: string;
  font: FontRecord;
  note?: string;
  optional?: boolean;
}

function usedWeights(system: GeneratedSystem, font: FontRecord): number[] {
  return [...new Set(system.hierarchy.filter((token) => token.family === font.family).map((token) => token.weight))].sort((a, b) => a - b);
}

function displayWeight(font: FontRecord): number {
  const options = font.weights.filter((weight) => weight <= 700);
  return options.length > 0 ? Math.max(...options) : Math.max(...font.weights);
}

export function SystemRail({ system, isSaved, onInspect, onToggleSave, onCopyNames, onExport }: SystemRailProps) {
  const cast: CastEntry[] = [
    {
      role: '01',
      kicker: 'Display & headings',
      font: system.primary,
      note: system.primary.pairingNote.heading ?? system.primary.recommendedUsage[0],
    },
    {
      role: '02',
      kicker: 'Body & interface',
      font: system.secondary,
      note: system.secondary.pairingNote.body ?? system.secondary.recommendedUsage[0],
    },
  ];
  if (system.accent) {
    cast.push({
      role: '03',
      kicker: 'Accent',
      font: system.accent,
      note: system.accentUse?.usage,
      optional: true,
    });
  }

  const components = system.evaluation.components;
  const industries = system.tags.industries.slice(0, 4);
  const moods = system.tags.moods.slice(0, 3);
  const styles = system.tags.styles.slice(0, 3);
  const positionings = system.tags.positionings.slice(0, 2);
  const personalities = system.tags.personalities.slice(0, 3);

  return (
    <aside className="system-rail" aria-label="Why this pairing works">
      <section className="rail-section">
        <p className="eyebrow">Why this pairing</p>
        <h2 className="rail-lead">{system.explanation.lead}</h2>
        <p className="rail-body">{system.explanation.body}</p>
        <ul className="rail-points">
          {system.explanation.points.map((point, index) => (
            <li key={index}>{point}</li>
          ))}
        </ul>
      </section>

      <section className="rail-section">
        <div className="rail-head">
          <p className="eyebrow">The cast</p>
          <span className="rail-meta">{cast.length} typefaces</span>
        </div>
        <ul className="cast-list">
          {cast.map((entry) => {
            const { font } = entry;
            const weights = usedWeights(system, font);
            return (
              <li key={font.id} className="cast-item">
                <div className="cast-item-top">
                  <span className="cast-role">
                    {entry.role} · {entry.kicker}
                  </span>
                  {entry.optional ? <span className="optional-badge">Optional</span> : null}
                </div>
                <div className="cast-name-row">
                  <span
                    className="cast-name"
                    style={{ fontFamily: font.stack, fontWeight: displayWeight(font), letterSpacing: '-0.015em' }}
                  >
                    {font.family}
                  </span>
                  <button
                    type="button"
                    className="inspect-link"
                    onClick={() => onInspect(font.id)}
                    aria-label={`Inspect ${font.family}`}
                  >
                    <ScanSearch size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>Inspect</span>
                  </button>
                </div>
                <p className="cast-facts">
                  {font.classification} · {font.variable ? 'Variable' : 'Static'} · Google Fonts
                </p>
                <p className="cast-facts">
                  {fontsStyles(font)} · Using weights {weights.join(', ')}
                </p>
                {entry.note ? <p className="cast-note">{entry.note}</p> : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rail-section">
        <div className="rail-head">
          <p className="eyebrow">Scorecard</p>
          <span className="rail-meta rail-index" title="Directional weighted index — an editorial aid, not a scientific measurement.">
            {system.index}
            <span>/100</span>
          </span>
        </div>
        <p className="rail-hint">Open any bar for the reasoning. Component bars are editorial calibrations, not lab measurements.</p>
        <ul className="score-list">
          {components.map((component) => {
            const percent = Math.round(component.score * 100);
            return (
              <li key={component.key} className="score-item">
                <details className="score-details">
                  <summary className="score-summary">
                    <span className="score-name">{component.label}</span>
                    <span className="score-weight">{Math.round(component.weight * 100)}%</span>
                    <span className="score-band" data-band={component.band}>
                      {component.band}
                    </span>
                    <span className="score-bar" aria-hidden="true">
                      <span className="score-bar-fill" style={{ width: `${percent}%` }} />
                    </span>
                  </summary>
                  <p className="score-reason">{component.reason}</p>
                </details>
              </li>
            );
          })}
        </ul>
        <p className="rail-footnote">
          Index = weighted blend of the six components, rounded to a single number for comparison. Treat it as a
          direction, not a verdict.
        </p>
      </section>

      <section className="rail-section">
        <p className="eyebrow">Tagged as</p>
        <div className="tag-group">
          <h3 className="tag-heading">Industry fit</h3>
          <ul className="industry-tags">
            {industries.map((entry) => (
              <li key={entry.id}>
                <details className="industry-details">
                  <summary className="industry-summary">
                    <span className={`fit-dot fit-dot--${entry.fit}`} aria-hidden="true" />
                    <span className="industry-name">{entry.label}</span>
                    <span className={`industry-fit industry-fit--${entry.fit}`}>{entry.fit === 'strong' ? 'Strong' : entry.fit === 'good' ? 'Good' : 'Experimental'}</span>
                    <ChevronDown size={13} strokeWidth={1.75} className="industry-chevron" aria-hidden="true" />
                  </summary>
                  <p className="industry-reason">{entry.reason}</p>
                </details>
              </li>
            ))}
          </ul>
        </div>

        <div className="tag-group">
          <h3 className="tag-heading">Personality</h3>
          <ul className="tag-row">
            {personalities.map((entry) => (
              <li key={entry.id} className="tag-chip">
                {entry.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="tag-group">
          <h3 className="tag-heading">Mood · visual style</h3>
          <ul className="tag-row">
            {moods.map((entry) => (
              <li key={`mood-${entry.id}`} className="tag-chip">
                {entry.label}
              </li>
            ))}
            {styles.map((entry) => (
              <li key={`style-${entry.id}`} className="tag-chip tag-chip--style">
                {entry.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="tag-group">
          <h3 className="tag-heading">Positioning</h3>
          <ul className="tag-row">
            {positionings.map((entry) => (
              <li key={entry.id} className="tag-chip">
                {entry.label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rail-section rail-actions">
        <button type="button" className={`btn ${isSaved ? 'btn-outline is-saved' : 'btn-outline'}`} onClick={onToggleSave} aria-pressed={isSaved}>
          <Bookmark size={15} strokeWidth={1.75} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
          {isSaved ? 'Saved to library' : 'Save to library'}
        </button>
        <div className="rail-action-row">
          <button type="button" className="btn btn-quiet" onClick={onCopyNames}>
            <Copy size={14} strokeWidth={1.75} aria-hidden="true" /> Copy names
          </button>
          <button type="button" className="btn btn-quiet" onClick={onExport}>
            <Download size={14} strokeWidth={1.75} aria-hidden="true" /> Export CSS
          </button>
        </div>
      </section>
    </aside>
  );
}

function fontsStyles(font: FontRecord): string {
  const styles = font.fontStyles.map((style) => (style === 'italic' ? 'Italic' : 'Roman'));
  return styles.join(' & ');
}

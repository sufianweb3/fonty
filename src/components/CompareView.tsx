import { ArrowUpRight } from 'lucide-react';
import { COMPLEXITY_LABELS } from '../engine/taxonomy';
import type { GeneratedSystem } from '../engine/types';
import { padSequence } from '../lib/format';
import { tokenFontStack, tokenMap } from '../lib/tokens';
import { Overlay } from './Overlay';

interface CompareViewProps {
  systems: GeneratedSystem[];
  onClose: () => void;
  onOpenSystem: (system: GeneratedSystem) => void;
}

const SHARED_COPY = {
  eyebrow: 'Shared comparison passage',
  headline: 'Clarity is a design decision.',
  body:
    'The right pairing makes hierarchy obvious before a reader notices it. One voice leads, another carries the reading, and the interface gets out of the way.',
  cta: 'Start a project',
  caption: 'Set on the same words, at each system’s own weights, tracking and rhythm.',
};

export function CompareView({ systems, onClose, onOpenSystem }: CompareViewProps) {
  return (
    <Overlay
      eyebrow={`Compare · ${systems.length} systems`}
      title="Same words. Different voices."
      onClose={onClose}
      variant="wide"
    >
      <div className="compare">
        <p className="compare-lede">
          Every column sets the same headline, paragraph and action in its own typography. Compare structure before
          taste, then open the one that carries the brief.
        </p>

        {systems.length > 2 ? (
          <p className="compare-swipe" aria-hidden="true">
            Swipe or scroll sideways to see all {systems.length} systems <span>→</span>
          </p>
        ) : null}

        <div
          className="compare-scroll"
          tabIndex={systems.length > 2 ? 0 : undefined}
          role={systems.length > 2 ? 'region' : undefined}
          aria-label={systems.length > 2 ? `Side-by-side comparison of ${systems.length} systems — scroll sideways to see every column` : undefined}
        >
          <div
            className="compare-grid"
            data-count={systems.length}
            style={{ '--compare-count': systems.length } as React.CSSProperties}
          >
            {systems.map((system) => (
              <CompareColumn key={system.id} system={system} onOpen={() => onOpenSystem(system)} />
            ))}
          </div>
        </div>

        <p className="compare-note">
          Index values are directional weighted scores inside KERNEL — useful for comparing these systems against each
          other, not as an objective ranking of typefaces. Shared passage uses each system’s own display, body and
          button tokens.
        </p>
      </div>
    </Overlay>
  );
}

function CompareColumn({ system, onOpen }: { system: GeneratedSystem; onOpen: () => void }) {
  const { primary, secondary, accent, accentUse, palette, strategy, hierarchy, copy } = system;
  const tokens = tokenMap(system);
  const { display, body, button, label, h3 } = tokens;

  const words = SHARED_COPY.headline.trim().split(/\s+/);
  const tail = words.length > 1 ? words[words.length - 1] : '';
  const stem = words.length > 1 ? words.slice(0, -1).join(' ') : words.join(' ');
  const italicLast = Boolean(accent && accentUse?.italic && tail);

  return (
    <article
      className="compare-col"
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
      <header className="compare-head">
        <p className="compare-number">N° {padSequence(system.sequence)}</p>
        <h3 className="compare-names" style={{ fontFamily: primary.stack, fontWeight: display.weight, letterSpacing: '-0.02em' }}>
          {primary.family}
          <span className="compare-times" aria-hidden="true"> × </span>
          {secondary.family}
        </h3>
        <p className="compare-strategy">{strategy.label}</p>
        <div className="compare-badges">
          <span className={`fit-badge fit-${system.fit}`}>{system.fitLabel}</span>
          <span className="compare-complexity">{COMPLEXITY_LABELS[system.complexity]}</span>
        </div>
      </header>

      <div className="compare-specimen">
        <p
          className="compare-specimen-label"
          style={{
            fontFamily: tokenFontStack(system, label),
            fontWeight: label.weight,
            letterSpacing: label.letterSpacing,
            color: 'var(--sp-accent)',
          }}
        >
          {SHARED_COPY.eyebrow}
        </p>
        <p
          className="compare-specimen-headline"
          style={{
            fontFamily: primary.stack,
            fontWeight: display.weight,
            lineHeight: display.lineHeight,
            letterSpacing: '-0.025em',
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
            SHARED_COPY.headline
          )}
        </p>
        <p
          className="compare-specimen-body"
          style={{ fontFamily: secondary.stack, fontWeight: body.weight, lineHeight: body.lineHeight }}
        >
          {SHARED_COPY.body}
        </p>
        <span
          className="compare-specimen-cta"
          style={{ fontFamily: secondary.stack, fontWeight: button.weight, fontSize: '13px' }}
        >
          {SHARED_COPY.cta} <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />
        </span>
        <p className="compare-specimen-caption" style={{ fontFamily: secondary.stack }}>
          {SHARED_COPY.caption}
        </p>
      </div>

      <dl className="compare-facts">
        <div>
          <dt>Primary</dt>
          <dd>{primary.family}</dd>
        </div>
        <div>
          <dt>Secondary</dt>
          <dd>{secondary.family}</dd>
        </div>
        <div>
          <dt>Optional accent</dt>
          <dd>{accent ? `${accent.family}${accentUse?.italic ? ' Italic' : ''}` : 'None — two fonts only'}</dd>
        </div>
        <div>
          <dt>Scale</dt>
          <dd>
            {system.scale.basePx}px · {system.scale.ratio} ratio
          </dd>
        </div>
        <div>
          <dt>Hierarchy step</dt>
          <dd>
            {h3.minPx}–{display.maxPx}px display
          </dd>
        </div>
        <div>
          <dt>Specimen copy style</dt>
          <dd>“{copy.headline}”</dd>
        </div>
      </dl>

      <div className="compare-scores">
        <div className="compare-index">
          <span className="compare-index-value">{system.index}</span>
          <span className="compare-index-label">directional index /100</span>
        </div>
        <ul className="compare-bars">
          {system.evaluation.components.map((component) => (
            <li key={component.key}>
              <span className="compare-bar-name">{component.label}</span>
              <span className="compare-bar-track" aria-hidden="true">
                <span className="compare-bar-fill" style={{ width: `${Math.round(component.score * 100)}%` }} />
              </span>
              <span className="compare-bar-band">{component.band}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="compare-tags">
        <p className="eyebrow">Strongest fits</p>
        <ul className="tag-row">
          {system.tags.industries.slice(0, 2).map((entry) => (
            <li key={entry.id} className="tag-chip">
              {entry.label}
            </li>
          ))}
          {system.tags.moods.slice(0, 2).map((entry) => (
            <li key={entry.id} className="tag-chip">
              {entry.label}
            </li>
          ))}
          {system.tags.styles.slice(0, 1).map((entry) => (
            <li key={entry.id} className="tag-chip tag-chip--style">
              {entry.label}
            </li>
          ))}
        </ul>
      </div>

      <button type="button" className="btn btn-ink btn-block" onClick={onOpen}>
        Open in Studio <ArrowUpRight size={15} strokeWidth={1.9} aria-hidden="true" />
      </button>
    </article>
  );
}

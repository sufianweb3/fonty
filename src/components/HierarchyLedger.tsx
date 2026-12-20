import type { CSSProperties } from 'react';
import { WEIGHT_NAMES } from '../engine/taxonomy';
import type { GeneratedSystem, HierarchyTokenId } from '../engine/types';
import { shortSampleForToken, tokenInlineStyle, tokenMap } from '../lib/tokens';

interface HierarchyLedgerProps {
  system: GeneratedSystem;
}

/** Comfortable specimen sizes for the ledger; the real fluid value is listed alongside. */
const LEDGER_PREVIEW_SIZE: Record<HierarchyTokenId, string> = {
  display: 'clamp(34px, 3.8vw, 54px)',
  h1: 'clamp(28px, 2.9vw, 40px)',
  h2: 'clamp(24px, 2.3vw, 31px)',
  h3: '22px',
  bodyLarge: '19px',
  body: '16px',
  bodySmall: '14px',
  caption: '12.5px',
  button: '14px',
  label: '11px',
};

const SAMPLE_LIMIT: Partial<Record<HierarchyTokenId, number>> = {
  display: 34,
  h1: 58,
  bodyLarge: 92,
  body: 92,
};

function weightName(weight: number): string {
  return WEIGHT_NAMES[weight] ?? '';
}

export function HierarchyLedger({ system }: HierarchyLedgerProps) {
  const tokens = tokenMap(system);
  const list = system.hierarchy;

  return (
    <section className="ledger" aria-labelledby="ledger-title">
      <div className="ledger-head">
        <div>
          <p className="eyebrow">The scale</p>
          <h2 id="ledger-title" className="section-title">
            Ten tokens, one hierarchy.
          </h2>
        </div>
        <p className="ledger-meta">
          <span>{system.scale.basePx}px base</span>
          <span className="dot-sep" aria-hidden="true">·</span>
          <span>{system.scale.ratio} ratio</span>
          <span className="dot-sep" aria-hidden="true">·</span>
          <span>fluid <code>clamp()</code></span>
          <span className="dot-sep" aria-hidden="true">·</span>
          <span>supported weights only</span>
        </p>
      </div>

      <ol className="ledger-list">
        {list.map((token, index) => {
          const sample = shortSampleForToken(token, system.copy, SAMPLE_LIMIT[token.id] ?? 46);
          const specimenStyle: CSSProperties = {
            ...tokenInlineStyle(system, token),
            fontSize: LEDGER_PREVIEW_SIZE[token.id],
            lineHeight: token.lineHeight,
            letterSpacing: token.letterSpacing,
            textTransform: token.textTransform === 'uppercase' ? 'uppercase' : 'none',
          };
          const fontMeta =
            token.fontRole === 'primary'
              ? `${system.primary.family} · Primary`
              : token.fontRole === 'accent' && system.accent
                ? `${system.accent.family} · Accent`
                : `${system.secondary.family} · Secondary`;
          return (
            <li key={token.id} className="ledger-row" data-token={token.id}>
              <div className="ledger-label">
                <span className="ledger-no">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="ledger-token">{token.label}</h3>
                  <p className="ledger-usage">{token.usage}</p>
                </div>
              </div>
              <div className="ledger-specimen" style={specimenStyle}>
                {sample}
              </div>
              <dl className="ledger-specs">
                <div className="ledger-spec ledger-spec--wide">
                  <dt>Family</dt>
                  <dd>{fontMeta}</dd>
                </div>
                <div className="ledger-spec">
                  <dt>Weight</dt>
                  <dd>
                    {token.weight} <span>{weightName(token.weight)}</span>
                  </dd>
                </div>
                <div className="ledger-spec">
                  <dt>Line height</dt>
                  <dd>{token.lineHeight}</dd>
                </div>
                <div className="ledger-spec">
                  <dt>Tracking</dt>
                  <dd>{token.letterSpacing}</dd>
                </div>
                <div className="ledger-spec ledger-spec--wide">
                  <dt>Fluid size</dt>
                  <dd>
                    <span className="ledger-px">
                      {token.minPx === token.maxPx ? `${token.minPx}px` : `${token.minPx}–${token.maxPx}px`}
                    </span>{' '}
                    <code>{token.fluidSize}</code>
                  </dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

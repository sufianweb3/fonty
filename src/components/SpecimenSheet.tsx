import { ArrowRight, ArrowUpRight, Pencil } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { GeneratedSystem, SpecimenCopy } from '../engine/types';
import { padSequence } from '../lib/format';
import { tokenFontStack, tokenInlineStyle, tokenMap } from '../lib/tokens';
import { EditableText } from './EditableText';

export type CopyField = keyof SpecimenCopy;

interface SpecimenSheetProps {
  system: GeneratedSystem;
  editEpoch: number;
  onEditCopy: (field: CopyField, value: string, index?: number) => void;
}

export function SpecimenSheet({ system, editEpoch, onEditCopy }: SpecimenSheetProps) {
  const { copy, primary, secondary, accent, accentUse, palette, strategy, scale } = system;
  const tokens = tokenMap(system);
  const { display, h1, h2, h3, bodyLarge, caption, button, label } = tokens;

  const sheetStyle = {
    '--sp-ink': palette.ink,
    '--sp-paper': palette.paper,
    '--sp-surface': palette.surface,
    '--sp-accent': palette.accent,
    '--sp-accent-soft': palette.accentSoft,
    '--sp-muted': palette.muted,
    '--sp-border': palette.border,
  } as CSSProperties;

  const fieldKey = (field: string) => `${system.id}:${field}:${editEpoch}`;

  const displayStyle: CSSProperties = {
    fontFamily: primary.stack,
    fontSize: display.fluidSize,
    fontWeight: display.weight,
    lineHeight: display.lineHeight,
    letterSpacing: display.letterSpacing,
    color: 'var(--sp-ink)',
  };

  const italicLastWord = Boolean(accent && accentUse?.italic);
  const words = copy.headline.trim().split(/\s+/).filter(Boolean);
  const tail = words.length > 1 ? words[words.length - 1] : '';
  const stem = words.length > 1 ? words.slice(0, -1).join(' ') : words.join(' ');
  const italicAccentStyle: CSSProperties = accent
    ? {
        fontFamily: accent.stack,
        fontStyle: 'italic',
        fontWeight: accent.weights.includes(display.weight) ? display.weight : accent.weights[accent.weights.length - 1],
        letterSpacing: display.letterSpacing,
        color: 'var(--sp-accent)',
      }
    : {};

  const labelStyle: CSSProperties = {
    ...tokenInlineStyle(system, label, { color: 'var(--sp-accent)' }),
    fontFamily: tokenFontStack(system, label),
  };

  const subheadStyle: CSSProperties = {
    ...tokenInlineStyle(system, h3),
    color: 'var(--sp-ink)',
    maxWidth: '26ch',
  };

  const bodyStyle: CSSProperties = {
    ...tokenInlineStyle(system, bodyLarge),
    fontFamily: secondary.stack,
    fontSize: `clamp(17px, 1.55vw, ${bodyLarge.maxPx}px)`,
    lineHeight: 1.55,
    color: 'var(--sp-ink)',
    opacity: 0.92,
  };

  const statStyle: CSSProperties = {
    ...tokenInlineStyle(system, h2),
    color: 'var(--sp-paper)',
    letterSpacing: '-0.025em',
    whiteSpace: 'nowrap',
  };

  return (
    <article className="specimen-sheet" style={sheetStyle} aria-label="Live brand specimen" data-primary={primary.category}>
      <div className="sheet-inner">
        <div className="sheet-meta">
          <span className="sheet-meta-item">
            Specimen <span className="sheet-meta-strong">N° {padSequence(system.sequence)}</span>
          </span>
          <span className="sheet-meta-sep" aria-hidden="true" />
          <span className="sheet-meta-item sheet-meta-strategy">{strategy.shortLabel}</span>
          <span className="sheet-meta-sep sheet-meta-wide" aria-hidden="true" />
          <span className="sheet-meta-item sheet-meta-wide">
            Display {display.minPx}–{display.maxPx}px · Scale {scale.ratio}
          </span>
          <span className="sheet-meta-edit" aria-hidden="true">
            <Pencil size={11} strokeWidth={1.75} /> Click text to edit
          </span>
        </div>

        <header className="mock-nav">
          <EditableText
            key={fieldKey('brandName')}
            text={copy.brandName}
            onInput={(value) => onEditCopy('brandName', value)}
            ariaLabel="Brand name"
            className="mock-brand"
            style={{
              fontFamily: primary.stack,
              fontWeight: primary.weights.includes(700) ? 700 : primary.weights[primary.weights.length - 1],
              letterSpacing: '-0.02em',
            }}
          />
          <nav className="mock-links" aria-label="Specimen navigation (editable copy)">
            {copy.nav.slice(0, 4).map((item, index) => (
              <EditableText
                key={`${fieldKey('nav')}:${index}`}
                text={item}
                onInput={(value) => onEditCopy('nav', value, index)}
                ariaLabel={`Navigation link ${index + 1}`}
                className="mock-link"
                style={{ fontFamily: secondary.stack, fontWeight: 500 }}
              />
            ))}
          </nav>
          <span className="mock-nav-cta" style={{ fontFamily: secondary.stack, fontWeight: 600 }} aria-hidden="true">
            Get started
            <ArrowUpRight size={14} strokeWidth={2} />
          </span>
        </header>

        <section className="mock-hero">
          <p className="mock-eyebrow" style={labelStyle}>
            <span className="eyebrow-mark" aria-hidden="true" />
            <EditableText
              key={fieldKey('eyebrow')}
              text={copy.eyebrow}
              onInput={(value) => onEditCopy('eyebrow', value)}
              ariaLabel="Eyebrow label"
              className="mock-eyebrow-text"
            />
          </p>

          <h1 className="mock-headline" style={displayStyle} aria-label="Hero headline">
            {italicLastWord && accent && tail ? (
              <>
                <EditableText
                  key={fieldKey('headline-stem')}
                  text={stem}
                  onInput={(value) => onEditCopy('headline', `${value.trim()} ${tail}`.trim())}
                  ariaLabel="Hero headline (first part)"
                  className="mock-headline-part"
                />{' '}
                <em className="mock-headline-accent" style={italicAccentStyle}>
                  <EditableText
                    key={fieldKey('headline-tail')}
                    text={tail}
                    onInput={(value) => onEditCopy('headline', `${stem} ${value.trim()}`.trim())}
                    ariaLabel="Hero headline (italic accent word)"
                    className="mock-headline-part"
                  />
                </em>
              </>
            ) : (
              <EditableText
                key={fieldKey('headline')}
                text={copy.headline}
                onInput={(value) => onEditCopy('headline', value)}
                ariaLabel="Hero headline"
                className="mock-headline-part"
              />
            )}
          </h1>

          <div className="mock-hero-grid">
            <div className="mock-hero-lead">
              <EditableText
                key={fieldKey('subheadline')}
                text={copy.subheadline}
                onInput={(value) => onEditCopy('subheadline', value)}
                ariaLabel="Hero subheadline"
                className="mock-sub"
                style={subheadStyle}
                singleLine={false}
              />
              <div className="mock-ctas">
                <span className="mock-cta-primary" style={{ ...tokenInlineStyle(system, button), fontFamily: secondary.stack }}>
                  <EditableText
                    key={fieldKey('primaryCta')}
                    text={copy.primaryCta}
                    onInput={(value) => onEditCopy('primaryCta', value)}
                    ariaLabel="Primary call to action"
                  />
                  <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="mock-cta-secondary" style={{ fontFamily: secondary.stack, fontWeight: button.weight, letterSpacing: '0.005em' }}>
                  <EditableText
                    key={fieldKey('secondaryCta')}
                    text={copy.secondaryCta}
                    onInput={(value) => onEditCopy('secondaryCta', value)}
                    ariaLabel="Secondary call to action"
                  />
                  <ArrowUpRight size={15} strokeWidth={1.9} aria-hidden="true" />
                </span>
              </div>
            </div>

            <div className="mock-hero-aside">
              <p className="mock-body" style={bodyStyle}>
                <EditableText
                  key={fieldKey('body')}
                  text={copy.body}
                  onInput={(value) => onEditCopy('body', value)}
                  ariaLabel="Body paragraph"
                  singleLine={false}
                />
              </p>
            </div>
          </div>
        </section>
      </div>

      <footer className="mock-footer">
        <div className="mock-stat">
          <EditableText
            key={fieldKey('statValue')}
            text={copy.statValue}
            onInput={(value) => onEditCopy('statValue', value)}
            ariaLabel="Statistic value"
            className="mock-stat-value"
            style={statStyle}
          />
          <EditableText
            key={fieldKey('statLabel')}
            text={copy.statLabel}
            onInput={(value) => onEditCopy('statLabel', value)}
            ariaLabel="Statistic label"
            className="mock-stat-label"
            style={{ fontFamily: secondary.stack, fontWeight: 500 }}
          />
        </div>
        <div className="mock-foot-right">
          <p className="mock-caption" style={{ ...tokenInlineStyle(system, caption), fontFamily: secondary.stack, color: 'var(--sp-accent-soft)' }}>
            <EditableText
              key={fieldKey('caption')}
              text={copy.caption}
              onInput={(value) => onEditCopy('caption', value)}
              ariaLabel="Caption"
              singleLine={false}
            />
          </p>
          <p className="mock-credit">
            {primary.family} <span aria-hidden="true">/</span> {secondary.family}
            {accent ? (
              <>
                {' '}
                <span aria-hidden="true">/</span> {accent.family}
              </>
            ) : null}
          </p>
        </div>
      </footer>
    </article>
  );
}

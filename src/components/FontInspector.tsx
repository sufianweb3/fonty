import { ExternalLink, ShieldCheck } from 'lucide-react';
import { licenseNote } from '../engine/export';
import { WEIGHT_NAMES, humanizeWeight } from '../engine/taxonomy';
import type { FontRecord } from '../engine/types';
import { Overlay } from './Overlay';

interface FontInspectorProps {
  font: FontRecord;
  onClose: () => void;
}

const GLYPH_ROWS: { subset: string; label: string; lines: string[] }[] = [
  {
    subset: 'latin',
    label: 'Basic Latin',
    lines: [
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      'abcdefghijklmnopqrstuvwxyz',
      '0123456789 & ? ! @ # % ( ) [ ] { } — “ ” ’ / € $ £ ¥ © ®',
    ],
  },
  {
    subset: 'latin-ext',
    label: 'Latin Extended',
    lines: ['Ā ă Ą ą Ć ć Č č Ď ď Ē ē Ę ę Ğ ğ İ ı Ł ł Ń ń Ň ň Ō ō Ő ő Ř ř Ś ś Š š Ţ ţ Ť ť Ū ū Ů ů Ű ű Ź ź Ž ž'],
  },
  {
    subset: 'cyrillic',
    label: 'Cyrillic',
    lines: [
      'А Б В Г Д Е Ж З И Й К Л М Н О П Р С Т У Ф Х Ц Ч Ш Щ Ы Э Ю Я',
      'а б в г д е ж з и й к л м н о п р с т у ф х ц ч ш щ ы э ю я',
    ],
  },
  { subset: 'greek', label: 'Greek', lines: ['Α Β Γ Δ Ε Ζ Η Θ Ι Κ Λ Μ Ν Ξ Ο Π Ρ Σ Τ Υ Φ Χ Ψ Ω', 'α β γ δ ε ζ η θ ι κ λ μ ν ξ ο π ρ σ τ υ φ χ ψ ω'] },
  { subset: 'vietnamese', label: 'Vietnamese', lines: ['Ă ă Đ đ Ê ê Ô ô Ơ ơ Ư ư Ạ ạ Ả ả Ấ ấ Ầ ầ Ẩ ẩ Ẫ ẫ Ậ ậ'] },
  { subset: 'devanagari', label: 'Devanagari', lines: ['अ आ इ ई उ ऊ ए ऐ ओ औ क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण'] },
  { subset: 'hebrew', label: 'Hebrew', lines: ['א ב ג ד ה ו ז ח ט י כ ל מ נ ס ע פ צ ק ר ש ת'] },
  { subset: 'arabic', label: 'Arabic', lines: ['ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'] },
  { subset: 'math', label: 'Mathematical symbols', lines: ['± × ÷ ≈ ≠ ≤ ≥ ∞ ∑ ∏ √ ∂ ∆ π Ω'] },
  { subset: 'symbols', label: 'Symbols', lines: ['← → ↑ ↓ • † ‡ § ¶ © ® ™ ◊ ♠ ♣ ♥ ♦'] },
];

function specimenSample(font: FontRecord): string {
  if (font.category === 'mono') return 'const type = "clarity"; // 0123456789';
  if (font.category === 'serif' || font.category === 'slab') return 'The quick brown fox jumps over the lazy dog.';
  return 'Sphinx of black quartz, judge my vow.';
}

export function FontInspector({ font, onClose }: FontInspectorProps) {
  const heaviest = Math.max(...font.weights.filter((weight) => weight <= 800));
  const heroWeight = heaviest;
  const personaDims = (Object.entries(font.personality) as [keyof FontRecord['personality'], number][]).sort((a, b) => b[1] - a[1]);
  const specimenWeight = font.weights.includes(400) ? 400 : font.weights[0];
  const italicWeight = font.weights.includes(400) ? 400 : font.weights[0];

  return (
    <Overlay
      eyebrow={`Font Inspector · ${font.classification}`}
      title={
        <span className="inspector-title">
          {font.family}
          <span className="inspector-title-role">{font.rolesLabel}</span>
        </span>
      }
      onClose={onClose}
      variant="drawer"
    >
      <div className="inspector">
        <header className="inspector-hero" aria-label={`${font.family} specimen`}>
          <p className="inspector-hero-kicker" style={{ fontFamily: font.stack }}>
            {font.classification} · {font.variable ? 'Variable' : 'Static'}
          </p>
          <p className="inspector-hero-name" style={{ fontFamily: font.stack, fontWeight: heroWeight }}>
            {font.family}
          </p>
          <p className="inspector-hero-pangram" style={{ fontFamily: font.stack, fontWeight: specimenWeight }}>
            {specimenSample(font)}
          </p>
          <div className="inspector-hero-tags">
            {font.character.map((trait) => (
              <span key={trait} className="tag-chip">
                {trait}
              </span>
            ))}
          </div>
        </header>

        <p className="inspector-summary">{font.summary}</p>

        <section className="inspector-section" aria-labelledby="inspector-facts">
          <h3 id="inspector-facts" className="inspector-h">
            Facts
          </h3>
          <dl className="fact-grid">
            <div>
              <dt>Classification</dt>
              <dd>{font.classification}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>{font.category === 'mono' ? 'Monospace' : font.category === 'slab' ? 'Slab serif' : font.category === 'sans' ? 'Sans-serif' : font.category === 'serif' ? 'Serif' : 'Display'}</dd>
            </div>
            <div>
              <dt>Designer{font.designers.length === 1 ? '' : 's'}</dt>
              <dd>{font.designers.join(', ')}</dd>
            </div>
            <div>
              <dt>Roles in KERNEL</dt>
              <dd>{font.rolesLabel}</dd>
            </div>
            <div>
              <dt>Weights supported</dt>
              <dd>
                {font.weights.length} ({font.weights[0]}–{font.weights[font.weights.length - 1]})
              </dd>
            </div>
            <div>
              <dt>Styles</dt>
              <dd>{font.fontStyles.map((style) => (style === 'italic' ? 'Italic' : 'Roman')).join(' · ')}</dd>
            </div>
            <div>
              <dt>Added to Google Fonts</dt>
              <dd>{font.dateAdded ?? 'Not listed'}</dd>
            </div>
            <div>
              <dt>Web formats</dt>
              <dd>{font.webFormats.join(', ')}</dd>
            </div>
          </dl>
        </section>

        <section className="inspector-section" aria-labelledby="inspector-personality">
          <div className="inspector-h-row">
            <h3 id="inspector-personality" className="inspector-h">
              Personality profile
            </h3>
            <span className="inspector-note">Editorial calibration · directional 0–100</span>
          </div>
          <ul className="persona-bars">
            {personaDims.map(([dim, value]) => {
              const percent = Math.round(Math.max(0, Math.min(1, value)) * 100);
              return (
                <li key={dim} className="persona-row">
                  <span className="persona-name">{dim}</span>
                  <span className="persona-track" aria-hidden="true">
                    <span className="persona-fill" style={{ width: `${percent}%` }} />
                  </span>
                  <span className="persona-value">{percent}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="inspector-section" aria-labelledby="inspector-letterforms">
          <h3 id="inspector-letterforms" className="inspector-h">
            Letterforms &amp; construction
          </h3>
          <ul className="tag-row">
            {font.letterforms.map((trait) => (
              <li key={trait} className="tag-chip tag-chip--style">
                {trait}
              </li>
            ))}
          </ul>
          <dl className="fact-grid fact-grid--compact">
            <div>
              <dt>Stroke contrast</dt>
              <dd>{font.strokeContrast} / 5</dd>
            </div>
            <div>
              <dt>X-height</dt>
              <dd>{font.xHeight}</dd>
            </div>
            <div>
              <dt>Proportions</dt>
              <dd>{font.proportions}</dd>
            </div>
            <div>
              <dt>Visual weight</dt>
              <dd>{font.visualWeight}</dd>
            </div>
          </dl>
        </section>

        <section className="inspector-section" aria-labelledby="inspector-weights">
          <div className="inspector-h-row">
            <h3 id="inspector-weights" className="inspector-h">
              Supported styles &amp; weights
            </h3>
            <span className="inspector-note">Only cuts the family actually ships</span>
          </div>
          <div className="specimen-ramp" aria-label="Weight specimen">
            {font.weights.map((weight) => (
              <div key={weight} className="ramp-row">
                <span className="ramp-label">
                  <strong>{weight}</strong> {WEIGHT_NAMES[weight] ?? ''}
                </span>
                <span className="ramp-text" style={{ fontFamily: font.stack, fontWeight: weight }}>
                  Handgloves &amp; co. 0123
                </span>
              </div>
            ))}
            {font.hasItalic ? (
              <div className="ramp-row">
                <span className="ramp-label">
                  <strong>Italic</strong> {WEIGHT_NAMES[italicWeight] ?? ''}
                </span>
                <span className="ramp-text ramp-text--italic" style={{ fontFamily: font.stack, fontWeight: italicWeight, fontStyle: 'italic' }}>
                  Handgloves &amp; co. 0123
                </span>
              </div>
            ) : null}
          </div>
          <div className="inspector-chips">
            <span className="inspector-chips-label">Weights:</span>
            <ul className="tag-row">
              {font.weights.map((weight) => (
                <li key={weight} className="weight-chip">
                  {weight} <span>{WEIGHT_NAMES[weight] ?? ''}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="inspector-chips">
            <span className="inspector-chips-label">Styles:</span>
            <ul className="tag-row">
              {font.fontStyles.map((style) => (
                <li key={style} className="weight-chip">
                  {style === 'italic' ? 'Italic' : 'Roman (normal)'}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="inspector-section" aria-labelledby="inspector-axes">
          <h3 id="inspector-axes" className="inspector-h">
            Variable axes &amp; language coverage
          </h3>
          {font.variable && font.axes.length > 0 ? (
            <table className="axes-table">
              <thead>
                <tr>
                  <th scope="col">Axis</th>
                  <th scope="col">Range</th>
                  <th scope="col">Default</th>
                </tr>
              </thead>
              <tbody>
                {font.axes.map((axis) => (
                  <tr key={axis.tag}>
                    <td>
                      <code>{axis.tag}</code> <span>{axisName(axis.tag)}</span>
                    </td>
                    <td>
                      {axis.min} – {axis.max}
                    </td>
                    <td>{axis.defaultValue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="inspector-plain">Static family — no variable axes. Each supported weight is a separate cut.</p>
          )}
          <div className="inspector-chips">
            <span className="inspector-chips-label">Subsets:</span>
            <ul className="tag-row">
              {font.coverage.map((label) => (
                <li key={label} className="tag-chip">
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="inspector-section" aria-labelledby="inspector-glyphs">
          <div className="inspector-h-row">
            <h3 id="inspector-glyphs" className="inspector-h">
              Glyph specimen
            </h3>
            <span className="inspector-note">Shown only for subsets this family declares</span>
          </div>
          <div className="glyph-book">
            {GLYPH_ROWS.filter((row) => font.subsets.includes(row.subset)).map((row) => (
              <div key={row.subset} className="glyph-row">
                <p className="glyph-label">{row.label}</p>
                {row.lines.map((line) => (
                  <p key={line.slice(0, 12)} className="glyph-line" style={{ fontFamily: font.stack, fontWeight: specimenWeight }}>
                    {line}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section className="inspector-section" aria-labelledby="inspector-usage">
          <h3 id="inspector-usage" className="inspector-h">
            Using {font.family}
          </h3>
          <div className="usage-grid">
            <div>
              <p className="usage-label">Recommended</p>
              <ul className="usage-list">
                {font.recommendedUsage.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            {font.avoid.length > 0 ? (
              <div>
                <p className="usage-label">Avoid</p>
                <ul className="usage-list usage-list--avoid">
                  {font.avoid.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          {font.pairingNote.heading || font.pairingNote.body || font.pairingNote.accent ? (
            <div className="pairing-notes">
              <p className="usage-label">Pairing notes</p>
              {font.pairingNote.heading ? (
                <p>
                  <strong>As heading:</strong> {font.pairingNote.heading}
                </p>
              ) : null}
              {font.pairingNote.body ? (
                <p>
                  <strong>As body:</strong> {font.pairingNote.body}
                </p>
              ) : null}
              {font.pairingNote.accent ? (
                <p>
                  <strong>As accent:</strong> {font.pairingNote.accent}
                </p>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className="inspector-section inspector-license" aria-labelledby="inspector-license">
          <div className="inspector-h-row">
            <h3 id="inspector-license" className="inspector-h">
              License &amp; official source
            </h3>
            <span className="license-badge">
              <ShieldCheck size={14} strokeWidth={1.9} aria-hidden="true" /> {font.license.id}
            </span>
          </div>
          <p className="license-name">{font.license.name}</p>
          <p className="license-note">{licenseNote(font)}</p>
          <div className="license-links">
            <a href={font.source.specimen} target="_blank" rel="noreferrer noopener" className="ext-link">
              Google Fonts specimen <ExternalLink size={13} strokeWidth={1.8} aria-hidden="true" />
            </a>
            <a href={font.source.repository} target="_blank" rel="noreferrer noopener" className="ext-link">
              Official source repository <ExternalLink size={13} strokeWidth={1.8} aria-hidden="true" />
            </a>
            <a href={font.license.url} target="_blank" rel="noreferrer noopener" className="ext-link">
              License text <ExternalLink size={13} strokeWidth={1.8} aria-hidden="true" />
            </a>
          </div>
          <p className="inspector-disclaimer">
            Metadata verified against the Google Fonts API and the official font repositories on 20 December 2026.
            This summary is practical guidance, not legal advice — always read the license before redistribution.
          </p>
        </section>
      </div>
    </Overlay>
  );
}

const AXIS_NAMES: Record<string, string> = {
  wght: 'Weight',
  wdth: 'Width',
  slnt: 'Slant',
  ital: 'Italic',
  opsz: 'Optical size',
  SOFT: 'Softness',
  WONK: 'Wonky forms',
  GRAD: 'Grade',
  XTRA: 'Counter width',
  YOPQ: 'Thin stroke',
  CASL: 'Casual',
  CRSV: 'Cursive',
  MONO: 'Monospace',
  EDPT: 'Extrusion depth',
  wdth2: 'Width',
};

function axisName(tag: string): string {
  return AXIS_NAMES[tag] ?? 'Custom axis';
}

export { humanizeWeight };

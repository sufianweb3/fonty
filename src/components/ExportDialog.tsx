import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileJson, Info } from 'lucide-react';
import { EXPORT_DISCLOSURE, buildCssExport, buildJsonExport, exportFilename } from '../engine/export';
import type { GeneratedSystem } from '../engine/types';
import { copyTextToClipboard, downloadTextFile } from '../lib/format';
import { Overlay } from './Overlay';

interface ExportDialogProps {
  system: GeneratedSystem;
  onClose: () => void;
  onNotify: (message: string, tone?: 'ok' | 'warn' | 'info') => void;
}

type ExportTab = 'css' | 'json';

export function ExportDialog({ system, onClose, onNotify }: ExportDialogProps) {
  const [tab, setTab] = useState<ExportTab>('css');
  const [copied, setCopied] = useState<ExportTab | null>(null);

  const css = useMemo(() => buildCssExport(system), [system]);
  const json = useMemo(() => buildJsonExport(system), [system]);
  const content = tab === 'css' ? css : json;
  const filename = exportFilename(system, tab);
  const lineCount = content.split('\n').length;

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(content);
    if (ok) {
      setCopied(tab);
      onNotify(`${tab.toUpperCase()} copied to clipboard.`);
      window.setTimeout(() => setCopied(null), 1800);
    } else {
      onNotify('Clipboard unavailable — select the code and copy manually.', 'warn');
    }
  };

  const handleDownload = () => {
    const ok =
      tab === 'css'
        ? downloadTextFile(filename, css, 'text/css')
        : downloadTextFile(filename, json, 'application/json');
    onNotify(ok ? `Downloaded ${filename}.` : 'Download could not start in this browser.', ok ? 'ok' : 'warn');
  };

  const fonts = [
    { role: 'Primary · display & headings', font: system.primary },
    { role: 'Secondary · body & interface', font: system.secondary },
    ...(system.accent ? [{ role: 'Accent · optional', font: system.accent }] : []),
  ];

  return (
    <Overlay
      eyebrow="Export"
      title={
        <span className="export-title">
          {system.primary.family} <span aria-hidden="true">×</span> {system.secondary.family}
        </span>
      }
      onClose={onClose}
      variant="wide"
    >
      <div className="export">
        <div className="export-main">
          <div className="export-tabs" role="tablist" aria-label="Export format">
            <button
              type="button"
              role="tab"
              id="export-tab-css"
              aria-selected={tab === 'css'}
              aria-controls="export-code"
              className={`export-tab${tab === 'css' ? ' is-active' : ''}`}
              onClick={() => setTab('css')}
            >
              <FileCode2 size={15} strokeWidth={1.8} aria-hidden="true" /> CSS variables &amp; classes
            </button>
            <button
              type="button"
              role="tab"
              id="export-tab-json"
              aria-selected={tab === 'json'}
              aria-controls="export-code"
              className={`export-tab${tab === 'json' ? ' is-active' : ''}`}
              onClick={() => setTab('json')}
            >
              <FileJson size={15} strokeWidth={1.8} aria-hidden="true" /> JSON design tokens
            </button>
            <div className="export-tab-tools">
              <button type="button" className="btn btn-outline btn-small" onClick={handleCopy}>
                {copied === tab ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : <Copy size={14} strokeWidth={1.8} aria-hidden="true" />}
                {copied === tab ? 'Copied' : 'Copy'}
              </button>
              <button type="button" className="btn btn-ink btn-small" onClick={handleDownload}>
                <Download size={14} strokeWidth={1.8} aria-hidden="true" /> Download
              </button>
            </div>
          </div>

          <div className="export-filemeta">
            <code>{filename}</code>
            <span>
              {tab === 'css' ? 'CSS · @import + :root tokens + utility classes' : 'JSON · schema kernel.typography-system/1'} ·{' '}
              {lineCount} lines
            </span>
          </div>

          <div
            className="export-code"
            id="export-code"
            role="tabpanel"
            aria-labelledby={tab === 'css' ? 'export-tab-css' : 'export-tab-json'}
          >
            <pre tabIndex={0} aria-label={`${tab.toUpperCase()} export for ${system.primary.family} and ${system.secondary.family}`}>
              <code>{content}</code>
            </pre>
          </div>
        </div>

        <aside className="export-aside" aria-label="License and usage notes">
          <section>
            <h3 className="export-h">What you get</h3>
            <p>
              {tab === 'css'
                ? 'A Google Fonts @import, font-family stacks with category fallbacks, :root tokens for family, fluid size, weight, leading and tracking, plus ready utility classes for all ten hierarchy tokens and the specimen palette.'
                : 'The complete system as structured tokens: fonts with verified license and source records, every hierarchy token, palette, scale, tag rationale and the weighting disclosure.'}
            </p>
          </section>

          <section>
            <h3 className="export-h">Fonts in this export</h3>
            <ul className="export-fonts">
              {fonts.map(({ role, font }) => (
                <li key={font.id}>
                  <span className="export-font-role">{role}</span>
                  <span className="export-font-name">{font.family}</span>
                  <span className="export-font-meta">
                    {font.license.id} · {font.license.name}
                  </span>
                  <span className="export-font-meta">
                    {font.variable ? 'Variable' : 'Static font'} · {font.weights.length} weights · {font.fontStyles.map((s) => (s === 'italic' ? 'Italic' : 'Roman')).join(' & ')}
                  </span>
                  <a href={font.source.repository} target="_blank" rel="noreferrer noopener" className="ext-link">
                    Official source
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section className="export-license">
            <h3 className="export-h">Licensing &amp; restrictions</h3>
            <ul>
              <li>
                <strong>SIL OFL 1.1 fonts</strong> may be used commercially, including in products and client work.
                If self-hosting, ship the copyright notice and license text. Do not sell the fonts by themselves, and
                respect Reserved Font Names when modifying them.
              </li>
              <li>
                <strong>Apache-2.0 fonts</strong> (Roboto Slab) may be used commercially. Redistribution requires the
                license text and any NOTICE file; significant modifications must be stated.
              </li>
              <li>
                <strong>Runtime loading:</strong> the CSS @import pulls fonts from Google Fonts. That is convenient
                for prototypes and reviews; production sites should normally self-host from the official repositories.
              </li>
              <li>
                <strong>Not legal advice.</strong> License summaries are practical guidance based on verified metadata
                — read the full license before redistribution or modification.
              </li>
            </ul>
          </section>

          <p className="export-disclosure">
            <Info size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>{EXPORT_DISCLOSURE}</span>
          </p>
        </aside>
      </div>
    </Overlay>
  );
}

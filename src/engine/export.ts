import { WEIGHT_NAMES, humanizeWeight } from './taxonomy';
import type { FontRecord, GeneratedSystem, HierarchyToken } from './types';

/* -------------------------------------------------------------------------- */
/*  Google Fonts loading                                                      */
/* -------------------------------------------------------------------------- */

export interface FontFaceRequest {
  font: FontRecord;
  weights: number[];
  italic?: boolean;
}

function sanitizeWeights(font: FontRecord, requested: number[]): number[] {
  const valid = [...new Set(requested.filter((weight) => font.weights.includes(weight)))].sort((a, b) => a - b);
  return valid.length > 0 ? valid : [font.weights[0]];
}

/**
 * Builds a Google Fonts CSS2 URL from verified metadata. Only weights the
 * family actually ships are requested; italics are only requested for faces
 * that declare italic styles.
 */
export function mergeFontRequests(requests: FontFaceRequest[]): FontFaceRequest[] {
  const byFont = new Map<string, { font: FontRecord; weights: Set<number>; italic: boolean }>();
  for (const request of requests) {
    const { font } = request;
    const entry = byFont.get(font.id) ?? { font, weights: new Set<number>(), italic: false };
    for (const weight of sanitizeWeights(font, request.weights)) entry.weights.add(weight);
    if (request.italic && font.hasItalic) entry.italic = true;
    byFont.set(font.id, entry);
  }
  return [...byFont.values()].map((entry) => ({
    font: entry.font,
    weights: [...entry.weights].sort((a, b) => a - b),
    italic: entry.italic,
  }));
}

export function buildGoogleFontsUrl(requests: FontFaceRequest[], display: 'swap' | 'block' | 'fallback' = 'swap'): string {
  const families: string[] = [];
  for (const request of mergeFontRequests(requests)) {
    const { font } = request;
    const weights = sanitizeWeights(font, request.weights);
    const italic = Boolean(request.italic && font.hasItalic);
    const family = font.family.replace(/ /g, '+');
    if (italic) {
      const tuples: string[] = [];
      for (const weight of weights) {
        tuples.push(`0,${weight}`);
        tuples.push(`1,${weight}`);
      }
      families.push(`family=${family}:ital,wght@${tuples.join(';')}`);
    } else {
      families.push(`family=${family}:wght@${weights.join(';')}`);
    }
  }
  if (families.length === 0) return '';
  return `https://fonts.googleapis.com/css2?${families.join('&')}&display=${display}`;
}

/**
 * Weights the live specimen actually needs from each typeface. Keeps the
 * request lean while guaranteeing every hierarchy token is available.
 */
export function fontRequestsForSystem(system: Pick<GeneratedSystem, 'primary' | 'secondary' | 'accent' | 'accentUse' | 'hierarchy'>): FontFaceRequest[] {
  const weightsByFamily = new Map<string, Set<number>>();
  const add = (family: string, weight: number) => {
    if (!weightsByFamily.has(family)) weightsByFamily.set(family, new Set());
    weightsByFamily.get(family)!.add(weight);
  };
  for (const token of system.hierarchy) add(token.family, token.weight);
  // Common interactive weights so editable specimen controls never request a missing file.
  for (const weight of [400, 500, 600, 700]) {
    if (system.secondary.weights.includes(weight)) add(system.secondary.family, weight);
  }
  for (const weight of [600, 700]) {
    if (system.primary.weights.includes(weight)) add(system.primary.family, weight);
  }

  const requests: FontFaceRequest[] = [
    { font: system.primary, weights: sanitizeWeights(system.primary, [...(weightsByFamily.get(system.primary.family) ?? [])]) },
    { font: system.secondary, weights: sanitizeWeights(system.secondary, [...(weightsByFamily.get(system.secondary.family) ?? [])]) },
  ];
  if (system.accent) {
    const accentWeights = sanitizeWeights(system.accent, [...(weightsByFamily.get(system.accent.family) ?? [])]);
    requests.push({ font: system.accent, weights: accentWeights, italic: Boolean(system.accentUse?.italic) });
  }
  return requests;
}

/* -------------------------------------------------------------------------- */
/*  Export builders                                                           */
/* -------------------------------------------------------------------------- */

function cssFontStack(font: FontRecord): string {
  return font.stack;
}

function tokenVariableName(id: string): string {
  return id.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
}

function formatNumber(value: number): string {
  return String(Number(value.toFixed(4)));
}

export function licenseNote(font: FontRecord): string {
  const base = `${font.family} — ${font.license.name} (${font.license.id}). Official source: ${font.source.repository}`;
  if (font.license.id === 'OFL-1.1') {
    return `${base}. Commercial use permitted under the SIL Open Font License 1.1. If you self-host, ship the copyright notice and license text with the font files; do not sell the font by itself, and respect any Reserved Font Names when modifying it.`;
  }
  return `${base}. Commercial use permitted under the Apache License 2.0. If you self-host or redistribute, include the license text and any NOTICE file, and state significant changes if you modify the font.`;
}

export const EXPORT_DISCLOSURE =
  'The @import rule loads these families from Google Fonts at runtime — convenient for prototypes and design reviews. For production, prefer self-hosting from the official sources above and review each license. This export is a design aid, not legal advice.';

function usedFonts(system: GeneratedSystem): { role: string; font: FontRecord }[] {
  const list: { role: string; font: FontRecord }[] = [
    { role: 'Display & headings', font: system.primary },
    { role: 'Body & interface', font: system.secondary },
  ];
  if (system.accent) list.push({ role: 'Optional accent', font: system.accent });
  return list;
}

function tokenCss(system: GeneratedSystem, scope: string): string {
  const lines: string[] = [];
  for (const token of system.hierarchy) {
    const name = tokenVariableName(token.id);
    lines.push(`  /* ${token.label} — ${token.family} ${humanizeWeight(token.weight)} · ${token.usage} */`);
    lines.push(`  --type-${name}-family: ${cssFontStack(token.fontRole === 'primary' ? system.primary : token.fontRole === 'accent' && system.accent ? system.accent : system.secondary)};`);
    lines.push(`  --type-${name}-size: ${token.fluidSize};`);
    lines.push(`  --type-${name}-weight: ${token.weight};`);
    lines.push(`  --type-${name}-leading: ${formatNumber(token.lineHeight)};`);
    lines.push(`  --type-${name}-tracking: ${token.letterSpacing};`);
    if (token.textTransform === 'uppercase') lines.push(`  --type-${name}-transform: uppercase;`);
  }
  return lines.join('\n');
}

function tokenClassCss(token: HierarchyToken): string {
  const name = tokenVariableName(token.id);
  const lines = [
    `.kernel-${name} {`,
    `  font-family: var(--type-${name}-family);`,
    `  font-size: var(--type-${name}-size);`,
    `  font-weight: var(--type-${name}-weight);`,
    `  line-height: var(--type-${name}-leading);`,
    `  letter-spacing: var(--type-${name}-tracking);`,
  ];
  if (token.textTransform === 'uppercase') {
    lines.push(`  text-transform: var(--type-${name}-transform);`);
  }
  lines.push('}');
  return lines.join('\n');
}

export function buildCssExport(system: GeneratedSystem): string {
  const requests = fontRequestsForSystem(system);
  const url = buildGoogleFontsUrl(requests);
  const fonts = usedFonts(system);
  const tokens = system.hierarchy;
  const sample = (id: string) => tokens.find((token) => token.id === id)!;

  const header = [
    '/* ==========================================================================',
    `   KERNEL Typography System — ${system.primary.family} × ${system.secondary.family}${system.accent ? ` × ${system.accent.family}` : ''}`,
    `   Strategy: ${system.strategy.label} · Complexity: ${system.complexity} · Fit: ${system.fitLabel}`,
    `   Directional weighted index: ${system.index}/100 (editorial aid, not a scientific measure)`,
    `   Scale: ${system.scale.basePx}px base · ${system.scale.ratio} ratio`,
    '   --------------------------------------------------------------------------',
    '   FONTS & LICENSES',
    ...fonts.map((entry) => `   · ${entry.role}: ${licenseNote(entry.font)}`),
    '   --------------------------------------------------------------------------',
    `   NOTE: ${EXPORT_DISCLOSURE}`,
    '   ========================================================================== */',
    '',
    `@import url('${url}');`,
    '',
  ].join('\n');

  const root = [
    ':root {',
    `  /* Families — only the roles each face was selected to do */`,
    `  --font-primary: ${cssFontStack(system.primary)};`,
    `  --font-secondary: ${cssFontStack(system.secondary)};`,
    ...(system.accent ? [`  --font-accent: ${cssFontStack(system.accent)};`] : []),
    '',
    `  /* Specimen palette (from this generation) — verify text contrast for your own use */`,
    `  --color-ink: ${system.palette.ink};`,
    `  --color-paper: ${system.palette.paper};`,
    `  --color-surface: ${system.palette.surface};`,
    `  --color-accent: ${system.palette.accent};`,
    `  --color-accent-soft: ${system.palette.accentSoft};`,
    `  --color-muted: ${system.palette.muted};`,
    `  --color-border: ${system.palette.border};`,
    '',
    `  /* Type scale — fluid clamp() tokens, ${system.scale.basePx}px base at ${system.scale.ratio} ratio */`,
    tokenCss(system, ':root'),
    '}',
    '',
  ].join('\n');

  const base = [
    'body {',
    '  margin: 0;',
    '  background: var(--color-paper);',
    '  color: var(--color-ink);',
    '  font-family: var(--font-secondary);',
    `  font-size: var(--type-body-size);`,
    `  line-height: var(--type-body-leading);`,
    '  -webkit-font-smoothing: antialiased;',
    '  text-rendering: optimizeLegibility;',
    '}',
    '',
    ...tokens.map(tokenClassCss),
    '',
    '.kernel-button {',
    '  display: inline-flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  padding: 0.85em 1.35em;',
    '  border: 1px solid var(--color-ink);',
    '  border-radius: 2px;',
    '  background: var(--color-ink);',
    '  color: var(--color-paper);',
    '  font-family: var(--type-button-family);',
    '  font-size: var(--type-button-size);',
    '  font-weight: var(--type-button-weight);',
    '  line-height: var(--type-button-leading);',
    '  letter-spacing: var(--type-button-tracking);',
    '  text-decoration: none;',
    '  cursor: pointer;',
    '}',
    '',
    '.kernel-button--secondary {',
    '  background: transparent;',
    '  color: var(--color-ink);',
    '}',
    '',
  ].join('\n');

  const notes = [
    '/*',
    '  USAGE NOTES',
    `  · Headlines & display: ${system.primary.family}. ${system.primary.pairingNote.heading ?? system.primary.recommendedUsage[0] ?? ''}`,
    `  · Body & interface: ${system.secondary.family}. ${system.secondary.pairingNote.body ?? system.secondary.recommendedUsage[0] ?? ''}`,
    ...(system.accent
      ? [`  · Optional accent: ${system.accent.family}${system.accentUse?.italic ? ' Italic' : ''} — ${system.accentUse?.usage ?? 'accents and labels'}. ${system.accentUse?.reason ?? ''}`]
      : ['  · No accent face: keep the system to two fonts.']),
    `  · Sample composition: ${sample('display').label} = ${sample('display').minPx}–${sample('display').maxPx}px, ${sample('h1').label} = ${sample('h1').minPx}–${sample('h1').maxPx}px, body = ${sample('body').maxPx}px.`,
    '  · Weights are limited to those the selected families actually ship.',
    '*/',
    '',
  ].join('\n');

  return `${header}${root}${base}${notes}`;
}

export function buildTokensExport(system: GeneratedSystem): Record<string, unknown> {
  return {
    meta: {
      generator: 'KERNEL Typography Intelligence',
      schema: 'kernel.typography-system/1',
      generatedAt: system.generatedAt,
      sequence: system.sequence,
      strategy: { id: system.strategy.id, label: system.strategy.label, description: system.strategy.description },
      complexity: system.complexity,
      fit: system.fitLabel,
      directionalIndex: system.index,
      indexNote: 'Directional weighted index for comparison inside this tool — an editorial aid, not a scientific measurement.',
      weights: system.evaluation.weights,
      matchQuality: system.matchQuality,
      relaxedFilters: system.relaxedFilters,
      brandDirection: system.brandDirection,
      explanation: system.explanation,
    },
    fonts: usedFonts(system).map(({ role, font }) => ({
      role,
      id: font.id,
      family: font.family,
      classification: font.classification,
      category: font.category,
      license: font.license,
      source: font.source,
      weightsUsed: [...new Set(system.hierarchy.filter((token) => token.family === font.family).map((token) => token.weight))].sort((a, b) => a - b),
      variable: font.variable,
      axes: font.axes,
      recommendedUsage: font.recommendedUsage,
    })),
    accentUse: system.accentUse ?? null,
    scale: system.scale,
    hierarchy: system.hierarchy,
    tags: {
      industries: system.tags.industries.map((entry) => ({ id: entry.id, label: entry.label, fit: entry.fit, reason: entry.reason })),
      moods: system.tags.moods.slice(0, 4).map((entry) => entry.label),
      styles: system.tags.styles.slice(0, 4).map((entry) => entry.label),
      positionings: system.tags.positionings.slice(0, 3).map((entry) => entry.label),
      personalities: system.tags.personalities.slice(0, 3).map((entry) => entry.label),
    },
    persona: system.persona,
    palette: system.palette,
    specimenCopy: system.copy,
    compliance: {
      fontLicenses: usedFonts(system).map(({ font }) => licenseNote(font)),
      disclosure: EXPORT_DISCLOSURE,
    },
  };
}

export function buildJsonExport(system: GeneratedSystem): string {
  return `${JSON.stringify(buildTokensExport(system), null, 2)}\n`;
}

export function exportFilename(system: GeneratedSystem, extension: 'css' | 'json'): string {
  const slug = `${system.primary.id}-${system.secondary.id}`.toLowerCase();
  return `kernel-${slug}.${extension}`;
}

export { WEIGHT_NAMES };

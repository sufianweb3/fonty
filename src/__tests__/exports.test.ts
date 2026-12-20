import { describe, expect, it } from 'vitest';
import {
  EMPTY_FILTERS,
  EXPORT_DISCLOSURE,
  FONT_DATABASE,
  buildCssExport,
  buildGoogleFontsUrl,
  buildJsonExport,
  buildTokensExport,
  exportFilename,
  fontRequestsForSystem,
  generateSystem,
  getFont,
  licenseNote,
  mergeFontRequests,
  type GenerationRequest,
} from '../engine';

function makeSystem(overrides: Partial<GenerationRequest> = {}) {
  return generateSystem({
    filters: EMPTY_FILTERS,
    recentPairIds: [],
    recentFontIds: [],
    recentStrategyIds: [],
    seed: 6,
    now: '2026-12-20T12:00:00.000Z',
    ...overrides,
  });
}

/** Seed 6 resolves to Source Serif 4 × Inter with Space Mono as a mono accent. */
const monoAccentSystem = makeSystem({ seed: 6 });
/** "Warm" editorial systems resolve to a serif italic accent. */
const italicAccentSystem = makeSystem({ filters: { ...EMPTY_FILTERS, styles: ['warm'] }, seed: 7 });

describe('google fonts request building', () => {
  it('merges duplicate families and strips weights the family does not ship', () => {
    const playfair = getFont('playfair-display');
    const merged = mergeFontRequests([
      { font: playfair, weights: [400, 700, 1000, 400], italic: true },
      { font: playfair, weights: [500, 900], italic: false },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0].weights).toEqual([400, 500, 700, 900]);
    expect(merged[0].italic).toBe(true);
  });

  it('ignores italic requests for faces that have no italic style', () => {
    const spaceGrotesk = getFont('space-grotesk');
    expect(spaceGrotesk.hasItalic).toBe(false);
    const [merged] = mergeFontRequests([{ font: spaceGrotesk, weights: [400, 700], italic: true }]);
    expect(merged.italic).toBe(false);
    const url = buildGoogleFontsUrl([{ font: spaceGrotesk, weights: [700, 400, 400], italic: true }]);
    expect(url).toBe('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;700&display=swap');
    expect(url).not.toContain('ital,wght');
  });

  it('uses ital,wght tuples only for italic requests and supports a display strategy', () => {
    const playfair = getFont('playfair-display');
    const url = buildGoogleFontsUrl(
      [
        { font: playfair, weights: [400, 700], italic: true },
        { font: getFont('inter'), weights: [400, 600] },
      ],
      'block',
    );
    expect(url).toContain('family=Playfair+Display:ital,wght@0,400;1,400;0,700;1,700');
    expect(url).toContain('family=Inter:wght@400;600');
    expect(url.endsWith('&display=block')).toBe(true);
    expect(url.split('family=').length - 1).toBe(2);
    expect(buildGoogleFontsUrl([])).toBe('');
  });

  it('requests only weights each system actually uses, and every face ships them', () => {
    for (const system of [monoAccentSystem, italicAccentSystem]) {
      const requests = fontRequestsForSystem(system);
      expect(requests.map((entry) => entry.font.id)).toEqual(
        [system.primary.id, system.secondary.id, system.accent?.id].filter(Boolean),
      );
      for (const entry of requests) {
        expect(entry.weights.length).toBeGreaterThan(0);
        for (const weight of entry.weights) expect(entry.font.weights).toContain(weight);
        // 400/500 are always requested for the body face so live controls never synthesize weight.
        if (entry.font.id === system.secondary.id) {
          expect(entry.weights).toContain(400);
          if (entry.font.weights.includes(500)) expect(entry.weights).toContain(500);
        }
      }
      for (const token of system.hierarchy) {
        const request = requests.find((entry) => entry.font.family === token.family)!;
        expect(request.weights).toContain(token.weight);
      }
      const url = buildGoogleFontsUrl(requests);
      expect(url.startsWith('https://fonts.googleapis.com/css2?')).toBe(true);
      expect(url.endsWith('&display=swap')).toBe(true);
      for (const entry of requests) {
        expect(url).toContain(`family=${entry.font.family.replace(/ /g, '+')}:`);
      }
    }
  });
});

describe('css export', () => {
  it('carries the runtime @import, root tokens, utility classes and license notes', () => {
    expect(monoAccentSystem.accent?.category).toBe('mono');
    const css = buildCssExport(monoAccentSystem);

    expect(css).toContain('KERNEL Typography System');
    expect(css).toContain(`@import url('https://fonts.googleapis.com/css2?`);
    expect(css).toContain(':root {');
    expect(css).toContain('--font-primary:');
    expect(css).toContain('--font-secondary:');
    expect(css).toContain('--font-accent:');
    expect(css).toContain('--color-ink:');
    expect(css).toContain('--color-accent:');

    for (const token of monoAccentSystem.hierarchy) {
      const slug = token.id.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
      expect(css).toContain(`.kernel-${slug} {`);
      expect(css).toContain(`--type-${slug}-family:`);
      expect(css).toContain(`--type-${slug}-size: ${token.fluidSize};`);
      expect(css).toContain(`--type-${slug}-weight: ${token.weight};`);
    }
    // The uppercase label token gets its transform variable and rule.
    expect(css).toContain('--type-label-transform: uppercase;');
    expect(css).toContain('text-transform: var(--type-label-transform);');

    // License records for every face, official sources, and the runtime disclaimer.
    for (const font of [monoAccentSystem.primary, monoAccentSystem.secondary, monoAccentSystem.accent!]) {
      expect(css).toContain(font.source.repository);
      expect(css).toContain(font.license.id === 'OFL-1.1' ? 'SIL Open Font License 1.1' : 'Apache License 2.0');
    }
    expect(css).toContain(EXPORT_DISCLOSURE);
    expect(css).toContain('not a scientific measure');
    expect(css.trimEnd().endsWith('*/')).toBe(true);
  });

  it('omits the accent variable when a system is a two-font pairing', () => {
    const twoFont = makeSystem({ seed: 1 });
    expect(twoFont.accent).toBeUndefined();
    const css = buildCssExport(twoFont);
    expect(css).toContain('--font-primary:');
    expect(css).toContain('--font-secondary:');
    expect(css).not.toContain('--font-accent:');
    expect(css).not.toContain('.kernel-accent');
    expect(css).not.toContain('@import url(\'https://fonts.googleapis.com/css2?family=' + twoFont.accent?.family);
    expect(css).toContain('No accent face: keep the system to two fonts.');
  });

  it('requests italic tuples and explains the italic accent when the serif accent is chosen', () => {
    expect(italicAccentSystem.accent).toBeDefined();
    expect(italicAccentSystem.accentUse?.italic).toBe(true);
    const css = buildCssExport(italicAccentSystem);
    expect(css).toContain('ital,wght@0,');
    expect(css).toContain(';1,');
    expect(css).toContain(`${italicAccentSystem.accent!.family} Italic`);
    expect(css).toContain('--font-accent:');
  });

  it('never invents a weight or italic style for an unsupported family', () => {
    const css = buildCssExport(monoAccentSystem);
    const importMatch = css.match(/@import url\('([^']+)'\);/);
    expect(importMatch).not.toBeNull();
    const url = new URL(importMatch![1]);
    const families = url.searchParams.getAll('family');
    expect(families.length).toBe(3);
    for (const familyParam of families) {
      const [namePart, spec] = familyParam.split(':');
      const font = FONT_DATABASE.find((entry) => entry.family === namePart)!;
      expect(font).toBeDefined();
      if (spec.startsWith('ital,wght@')) {
        expect(font.hasItalic).toBe(true);
        for (const tuple of spec.slice('ital,wght@'.length).split(';')) {
          const [, weight] = tuple.split(',').map(Number);
          expect(font.weights).toContain(weight);
        }
      } else {
        expect(spec.startsWith('wght@')).toBe(true);
        for (const weight of spec.slice('wght@'.length).split(';').map(Number)) expect(font.weights).toContain(weight);
      }
    }
  });

  it('writes Apache-2.0 and OFL notes appropriate to the license', () => {
    const ofl = licenseNote(getFont('inter'));
    expect(ofl).toContain('SIL Open Font License 1.1');
    expect(ofl).toContain('OFL-1.1');
    expect(ofl).toContain('Reserved Font Names');
    const apache = licenseNote(getFont('roboto-slab'));
    expect(apache).toContain('Apache License 2.0');
    expect(apache).toContain('Apache-2.0');
    expect(apache).toContain('NOTICE');
    expect(apache).not.toContain('SIL Open Font License');
    for (const font of FONT_DATABASE) expect(licenseNote(font)).toContain(font.source.repository);
  });
});

describe('json export', () => {
  it('serializes a complete, parseable design-token document', () => {
    const json = buildJsonExport(monoAccentSystem);
    expect(json.endsWith('\n')).toBe(true);
    const parsed = JSON.parse(json);

    expect(parsed.meta.schema).toBe('kernel.typography-system/1');
    expect(parsed.meta.generator).toBe('KERNEL Typography Intelligence');
    expect(parsed.meta.generatedAt).toBe('2026-12-20T12:00:00.000Z');
    expect(parsed.meta.directionalIndex).toBe(monoAccentSystem.index);
    expect(parsed.meta.indexNote).toContain('not a scientific measurement');
    expect(parsed.meta.strategy).toEqual({
      id: monoAccentSystem.strategy.id,
      label: monoAccentSystem.strategy.label,
      description: monoAccentSystem.strategy.description,
    });
    expect(parsed.meta.explanation).toEqual(monoAccentSystem.explanation);
    expect(parsed.meta.matchQuality).toBe('exact');
    expect(Object.values(parsed.meta.weights).reduce((sum: number, value) => sum + (value as number), 0)).toBeCloseTo(1, 10);

    expect(parsed.hierarchy).toEqual(monoAccentSystem.hierarchy);
    expect(parsed.hierarchy).toHaveLength(10);
    expect(parsed.specimenCopy).toEqual(monoAccentSystem.copy);
    expect(parsed.palette).toEqual(monoAccentSystem.palette);
    expect(parsed.scale).toEqual(monoAccentSystem.scale);
    expect(parsed.persona).toEqual(monoAccentSystem.persona);

    expect(parsed.fonts).toHaveLength(3);
    expect(parsed.fonts[0]).toMatchObject({
      role: 'Display & headings',
      family: monoAccentSystem.primary.family,
      license: monoAccentSystem.primary.license,
      source: monoAccentSystem.primary.source,
    });
    for (const font of parsed.fonts) {
      expect(font.license.id === 'OFL-1.1' || font.license.id === 'Apache-2.0').toBe(true);
      expect(font.source.repository.startsWith('https://github.com/google/fonts/tree/main/')).toBe(true);
      expect(font.weightsUsed.length).toBeGreaterThan(0);
      for (const weight of font.weightsUsed) expect(monoAccentSystem.primary.weights.includes(weight) || monoAccentSystem.secondary.weights.includes(weight) || monoAccentSystem.accent!.weights.includes(weight)).toBe(true);
    }

    expect(parsed.compliance.disclosure).toBe(EXPORT_DISCLOSURE);
    expect(parsed.compliance.fontLicenses).toHaveLength(3);
    expect(parsed.compliance.fontLicenses.join(' ')).toContain('SIL Open Font License 1.1');
    expect(parsed.tags.industries[0]).toHaveProperty('reason');
    expect(parsed.tags.industries[0]).toHaveProperty('fit');
    expect(parsed.accentUse).toEqual(monoAccentSystem.accentUse);
  });

  it('omits accent usage for two-font systems', () => {
    const twoFont = makeSystem({ seed: 1 });
    const tokens = buildTokensExport(twoFont);
    expect(tokens.accentUse).toBeNull();
    expect((tokens.fonts as unknown[]).length).toBe(2);
  });

  it('exposes the directional index disclosure in both formats', () => {
    const css = buildCssExport(monoAccentSystem);
    const json = buildJsonExport(monoAccentSystem);
    expect(css).toContain('editorial aid, not a scientific measure');
    expect(json).toContain('editorial aid, not a scientific measurement');
    expect(EXPORT_DISCLOSURE).toContain('prototypes');
    expect(EXPORT_DISCLOSURE).toContain('self-hosting');
  });

  it('builds predictable file names', () => {
    expect(exportFilename(monoAccentSystem, 'css')).toBe('kernel-source-serif-4-inter.css');
    expect(exportFilename(monoAccentSystem, 'json')).toBe('kernel-source-serif-4-inter.json');
  });
});

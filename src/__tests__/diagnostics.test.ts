import { describe, expect, it } from 'vitest';
import {
  ALL_CANDIDATES,
  EMPTY_FILTERS,
  FONT_DATABASE,
  derivePersona,
  evaluatePair,
  generateSystem,
  type GenerationRequest,
} from '../engine';

function request(overrides: Partial<GenerationRequest> = {}): GenerationRequest {
  return {
    filters: EMPTY_FILTERS,
    recentPairIds: [],
    recentFontIds: [],
    recentStrategyIds: [],
    recentPersonas: [],
    seed: 1,
    now: '2026-12-20T12:00:00.000Z',
    ...overrides,
  };
}

describe('catalogue diagnostics', () => {
  it('prints candidate coverage', () => {
    console.log('fonts', FONT_DATABASE.length, 'candidates', ALL_CANDIDATES.length);

    // How many pairs pass each stage?
    let visualOnly = 0;
    const headings = FONT_DATABASE.filter((f) => f.roles.includes('heading'));
    const bodies = FONT_DATABASE.filter((f) => f.roles.includes('body'));
    for (const p of headings) for (const s of bodies) if (p.id !== s.id) visualOnly += 1;
    console.log('possible heading×body pairs', visualOnly);

    const strategies = new Map<string, number>();
    const primaries = new Set<string>();
    const secondaries = new Set<string>();
    for (const c of ALL_CANDIDATES) {
      strategies.set(c.strategy.id, (strategies.get(c.strategy.id) ?? 0) + 1);
      primaries.add(c.primary.id);
      secondaries.add(c.secondary.id);
    }
    console.log('strategies', Object.fromEntries(strategies));
    console.log('primaries covered', primaries.size, 'secondaries covered', secondaries.size);
    console.log(
      'totals',
      ALL_CANDIDATES.map((c) => c.total).sort((a, b) => b - a).slice(0, 5).map((n) => n.toFixed(3)),
      'min',
      Math.min(...ALL_CANDIDATES.map((c) => c.total)).toFixed(3),
    );
    const totals = ALL_CANDIDATES.map((c) => c.total).sort((a, b) => a - b);
    const q = (p: number) => totals[Math.min(totals.length - 1, Math.floor(p * totals.length))].toFixed(3);
    console.log('total quantiles p10,p25,p50,p75,p90,p95,p99', q(0.1), q(0.25), q(0.5), q(0.75), q(0.9), q(0.95), q(0.99));
    const bands = { strong: 0, good: 0, experimental: 0 };
    for (const c of ALL_CANDIDATES) bands[c.fit] += 1;
    console.log('fits', bands);
    expect(ALL_CANDIDATES.length).toBeGreaterThan(0);
  });

  it('runs a 40 generation sequence', () => {
    let seed = 1;
    const recentPairIds: string[] = [];
    const recentFontIds: string[] = [];
    const recentStrategyIds: string[] = [];
    const recentPersonas = [];
    const fontCount = new Map<string, number>();
    const strategyCount = new Map<string, number>();
    const accentCount = new Map<string, number>();
    const seen = new Set<string>();
    for (let i = 0; i < 40; i += 1) {
      const system = generateSystem(
        request({ seed, sequence: i + 1, recentPairIds, recentFontIds, recentStrategyIds, recentPersonas }),
      );
      if (seen.has(system.id)) console.log(`REPEAT at ${i + 1}: ${system.id}`);
      seen.add(system.id);
      recentPairIds.unshift(system.id);
      recentFontIds.unshift(system.primary.id, system.secondary.id);
      recentStrategyIds.unshift(system.strategy.id);
      recentPersonas.unshift(system.persona);
      fontCount.set(system.primary.id, (fontCount.get(system.primary.id) ?? 0) + 1);
      if (system.accent) accentCount.set(system.accent.family, (accentCount.get(system.accent.family) ?? 0) + 1);
      strategyCount.set(system.strategy.id, (strategyCount.get(system.strategy.id) ?? 0) + 1);
      if (i < 24) {
        console.log(
          `${i + 1}. ${system.primary.family} × ${system.secondary.family}${system.accent ? ` + ${system.accent.family}` : ''} — ${system.strategy.shortLabel} — ${system.fitLabel} (${system.index}) [${system.matchQuality}]`,
        );
      }
      seed += 1;
    }
    console.log('unique pairs', seen.size, 'font spread', fontCount.size, 'strategy spread', strategyCount.size);
    console.log('accents', Object.fromEntries(accentCount));
    console.log('primary spread', new Set([...fontCount.keys()]).size);
    console.log('strategies', Object.fromEntries(strategyCount));
  });

  it('checks per-industry and per-filter coverage', () => {
    const industries = ['technology', 'fashion', 'luxury', 'healthcare', 'education', 'gaming', 'hospitality', 'media', 'realestate', 'web3', 'banking', 'ecommerce'] as const;
    for (const industry of industries) {
      const sys = generateSystem(request({ seed: 3, filters: { ...EMPTY_FILTERS, industries: [industry] } }));
      console.log(industry, '→', sys.primary.family, '×', sys.secondary.family, sys.fitLabel, sys.index, sys.matchQuality, 'tags:', sys.tags.industries.map((t) => `${t.id}:${t.fit}`).join(','));
    }
    const samples = [
      { classifications: ['serif'] as const },
      { classifications: ['monospace'] as const },
      { classifications: ['display'] as const },
      { moods: ['playful'] as const },
      { moods: ['elegant'] as const },
      { styles: ['brutalist'] as const },
      { positionings: ['affordable'] as const },
      { personalities: ['technical'] as const },
      { complexities: ['experimental'] as const },
      { industries: ['fashion' as const], moods: ['bold' as const], styles: ['editorial' as const] },
    ];
    for (const sample of samples) {
      const sys = generateSystem(request({ seed: 5, filters: { ...EMPTY_FILTERS, ...(sample as object) } }));
      console.log(JSON.stringify(sample), '→', sys.primary.family, '×', sys.secondary.family, sys.matchQuality, sys.relaxedFilters, sys.fitLabel, sys.index);
    }
  });

  it('checks random pairs stats', () => {
    const p = FONT_DATABASE.find((f) => f.id === 'playfair-display')!;
    const s = FONT_DATABASE.find((f) => f.id === 'inter')!;
    const e = evaluatePair(p, s);
    console.log('playfair × inter total', e?.total.toFixed(3), e?.fit, e?.components.map((c) => `${c.key}:${c.score.toFixed(2)}`).join(' '));
    console.log('persona', derivePersona(p, s));
  });
});

import { describe, expect, it } from 'vitest';
import {
  ALL_CANDIDATES,
  DEFAULT_SCORING_WEIGHTS,
  EMPTY_FILTERS,
  ENGINE_THRESHOLDS,
  FILTER_THRESHOLDS,
  FIT_THRESHOLDS,
  FONT_DATABASE,
  activeFilterChips,
  activeFilterCount,
  componentScore,
  countExactMatches,
  filtersKey,
  generateSystem,
  industryFitScore,
  matchFilters,
  normalizeWeights,
  sanitizeFilters,
  weightedTotal,
  type ExploreFilters,
  type GeneratedSystem,
  type GenerationRequest,
  type HierarchyTokenId,
} from '../engine';
import { generatedCopyFor } from '../lib/library';

const NOW = '2026-12-20T12:00:00.000Z';

function request(overrides: Partial<GenerationRequest> = {}): GenerationRequest {
  return {
    filters: EMPTY_FILTERS,
    recentPairIds: [],
    recentFontIds: [],
    recentStrategyIds: [],
    recentPersonas: [],
    seed: 1,
    now: NOW,
    ...overrides,
  };
}

function filters(partial: Partial<ExploreFilters>): ExploreFilters {
  return sanitizeFilters({ ...EMPTY_FILTERS, ...partial });
}

const TOKEN_ORDER: HierarchyTokenId[] = [
  'display',
  'h1',
  'h2',
  'h3',
  'bodyLarge',
  'body',
  'bodySmall',
  'caption',
  'button',
  'label',
];

const IMPOSSIBLE_FILTERS: Partial<ExploreFilters> = {
  industries: ['healthcare'],
  moods: ['playful'],
  styles: ['brutalist'],
  classifications: ['monospace'],
};

function expectValidSystem(system: GeneratedSystem) {
  // Ten hierarchy tokens in a fixed order, every weight supported by its face.
  expect(system.hierarchy.map((token) => token.id)).toEqual(TOKEN_ORDER);
  for (const token of system.hierarchy) {
    const font =
      token.fontRole === 'primary' ? system.primary : token.fontRole === 'accent' && system.accent ? system.accent : system.secondary;
    expect(token.family).toBe(font.family);
    expect(font.weights).toContain(token.weight);
    expect(token.usage.length).toBeGreaterThan(0);
    expect(token.sample.length).toBeGreaterThan(0);
    expect(token.fluidSize.length).toBeGreaterThan(0);
    if (token.minPx === token.maxPx) expect(token.fluidSize).toMatch(/rem$/);
    else expect(token.fluidSize).toMatch(/^clamp\(/);
    expect(token.textTransform).toBe(token.id === 'label' ? 'uppercase' : 'none');
  }
  // Headings descend from display to h3; body text never exceeds h3.
  const maxPx = (id: HierarchyTokenId) => system.hierarchy.find((token) => token.id === id)!.maxPx;
  expect(maxPx('display')).toBeGreaterThan(maxPx('h1'));
  expect(maxPx('h1')).toBeGreaterThanOrEqual(maxPx('h2'));
  expect(maxPx('h2')).toBeGreaterThan(maxPx('h3'));
  expect(maxPx('h3')).toBeGreaterThan(maxPx('body'));
  expect(maxPx('h1')).toBeGreaterThanOrEqual(44);
  expect(maxPx('display')).toBeGreaterThanOrEqual(72);
  expect(maxPx('display')).toBeLessThanOrEqual(104);
  expect(system.scale.basePx).toBe(16);
  expect([1.25, 1.333, 1.414]).toContain(system.scale.ratio);

  // Heading tokens always use the primary; reading tokens use secondary or accent.
  for (const id of ['display', 'h1', 'h2', 'h3'] as const) {
    expect(system.hierarchy.find((token) => token.id === id)!.fontRole).toBe('primary');
  }
  const label = system.hierarchy.find((token) => token.id === 'label')!;
  expect(['secondary', 'accent']).toContain(label.fontRole);
  if (label.fontRole === 'accent') expect(system.accent?.category).toBe('mono');

  // Copy, palette and explanation are always populated.
  expect(system.copy.brandName.length).toBeGreaterThan(0);
  expect(system.copy.nav).toHaveLength(4);
  expect(system.copy.headline.length).toBeGreaterThan(4);
  expect(system.copy.body.length).toBeGreaterThan(40);
  expect(generatedCopyFor(system)).toEqual(system.copy);
  for (const color of Object.values(system.palette)) expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/);
  expect(system.explanation.lead.length).toBeGreaterThan(10);
  expect(system.explanation.body.length).toBeGreaterThan(40);
  expect(system.explanation.points.length).toBeGreaterThanOrEqual(4);
  expect(system.explanation.points.every((point) => point.trim().length > 0)).toBe(true);
  expect(system.brandDirection.length).toBeGreaterThan(20);

  // Accent hygiene: optional, never one of the leading two, always explained.
  if (system.accent) {
    expect(system.accent.id).not.toBe(system.primary.id);
    expect(system.accent.id).not.toBe(system.secondary.id);
    expect(system.accent.roles).toContain('accent');
    expect(system.accentUse).toBeDefined();
    expect(system.accentUse!.reason.length).toBeGreaterThan(20);
  } else {
    expect(system.accentUse).toBeUndefined();
  }

  // Tags come from real scoring: sorted by score, with reasons for industry fits.
  expect(system.tags.industries.length).toBeGreaterThan(0);
  for (const tag of system.tags.industries) expect(tag.reason.length).toBeGreaterThan(10);
  for (const group of [system.tags.moods, system.tags.styles, system.tags.positionings] as const) {
    expect(group.length).toBeGreaterThan(0);
    for (let i = 1; i < group.length; i += 1) {
      expect(group[i - 1].score).toBeGreaterThanOrEqual(group[i].score);
    }
  }

  // Component bars clear the engine's floors; index is the rounded weighted total.
  const score = (key: Parameters<typeof componentScore>[1]) =>
    system.evaluation.components.find((component) => component.key === key)!.score;
  expect(score('brandPersonality')).toBeGreaterThanOrEqual(ENGINE_THRESHOLDS.brandPersonality);
  expect(score('visualCompatibility')).toBeGreaterThanOrEqual(ENGINE_THRESHOLDS.visualCompatibility);
  expect(score('hierarchyAndContrast')).toBeGreaterThanOrEqual(ENGINE_THRESHOLDS.hierarchyAndContrast);
  expect(score('readability')).toBeGreaterThanOrEqual(ENGINE_THRESHOLDS.readability);
  expect(score('technicalCompatibility')).toBeGreaterThanOrEqual(ENGINE_THRESHOLDS.technicalCompatibility);
  expect(system.evaluation.total).toBeGreaterThanOrEqual(ENGINE_THRESHOLDS.totalMin);
  expect(system.index).toBe(Math.round(system.evaluation.total * 100));
  expect(system.fit).toBe(
    system.evaluation.total >= FIT_THRESHOLDS.strong ? 'strong' : system.evaluation.total >= FIT_THRESHOLDS.good ? 'good' : 'experimental',
  );
  expect(system.fitLabel.length).toBeGreaterThan(0);
}

describe('catalogue', () => {
  it('holds 52 verified fonts with real metadata and expected licenses', () => {
    expect(FONT_DATABASE).toHaveLength(52);
    expect(new Set(FONT_DATABASE.map((font) => font.id)).size).toBe(52);

    const nonOfl = FONT_DATABASE.filter((font) => font.license.id !== 'OFL-1.1');
    expect(nonOfl.map((font) => [font.id, font.license.id])).toEqual([['roboto-slab', 'Apache-2.0']]);

    for (const font of FONT_DATABASE) {
      expect(font.family.trim().length).toBeGreaterThan(1);
      expect(font.weights.length).toBeGreaterThan(0);
      expect(font.weights).toEqual([...font.weights].sort((a, b) => a - b));
      for (const weight of font.weights) {
        expect(weight).toBeGreaterThanOrEqual(100);
        expect(weight).toBeLessThanOrEqual(1000);
      }
      expect(font.subsets).toContain('latin');
      expect(font.source.repository.startsWith('https://github.com/google/fonts/tree/main/')).toBe(true);
      expect(font.license.url.startsWith('https://github.com/google/fonts/blob/main/')).toBe(true);
      expect(font.source.specimen).toContain('https://fonts.google.com/specimen/');
      expect(font.stack).toContain(font.family);
      expect(font.roles.length).toBeGreaterThan(0);
      expect(font.hasItalic).toBe(font.fontStyles.includes('italic'));
      for (const value of Object.values(font.personality)) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(1);
      }
    }
  });

  it('builds a compatible candidate pool above every rejection threshold', () => {
    expect(ALL_CANDIDATES.length).toBeGreaterThan(700);
    expect(new Set(ALL_CANDIDATES.map((candidate) => candidate.pairId)).size).toBe(ALL_CANDIDATES.length);
    for (const candidate of ALL_CANDIDATES) {
      expect(candidate.primary.id).not.toBe(candidate.secondary.id);
      expect(candidate.primary.roles).toContain('heading');
      expect(candidate.secondary.roles).toContain('body');
      expect(candidate.total).toBeGreaterThanOrEqual(ENGINE_THRESHOLDS.totalMin);
      expect(candidate.components.find((component) => component.key === 'visualCompatibility')!.score).toBeGreaterThanOrEqual(
        ENGINE_THRESHOLDS.visualCompatibility,
      );
      expect(candidate.fit).toBe(
        candidate.total >= FIT_THRESHOLDS.strong ? 'strong' : candidate.total >= FIT_THRESHOLDS.good ? 'good' : 'experimental',
      );
    }
  });
});

describe('scoring weights', () => {
  it('uses the documented default weights that sum to one', () => {
    expect(DEFAULT_SCORING_WEIGHTS).toEqual({
      brandPersonality: 0.25,
      visualCompatibility: 0.25,
      hierarchyAndContrast: 0.2,
      readability: 0.15,
      technicalCompatibility: 0.1,
      versatility: 0.05,
    });
    const normalized = normalizeWeights();
    expect(Object.values(normalized).reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 10);
  });

  it('normalizes overrides and falls back safely on invalid input', () => {
    const custom = normalizeWeights({
      brandPersonality: 0.5,
      readability: 0.5,
      visualCompatibility: 0,
      hierarchyAndContrast: 0,
      technicalCompatibility: 0,
      versatility: 0,
    });
    expect(custom.brandPersonality).toBeCloseTo(0.5, 10);
    expect(custom.readability).toBeCloseTo(0.5, 10);
    expect(custom.visualCompatibility).toBe(0);
    expect(Object.values(custom).reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 10);

    // Partial overrides keep the documented defaults for everything not mentioned.
    const partial = normalizeWeights({ readability: 0.3, brandPersonality: 0.05 });
    expect(partial.readability).toBeCloseTo(0.315789473684, 6);
    expect(Object.values(partial).reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 10);
    expect(normalizeWeights({ brandPersonality: -1 })).toEqual(normalizeWeights({ brandPersonality: 0 }));

    expect(
      normalizeWeights({
        brandPersonality: 0,
        visualCompatibility: 0,
        hierarchyAndContrast: 0,
        readability: 0,
        technicalCompatibility: 0,
        versatility: 0,
      }),
    ).toEqual(DEFAULT_SCORING_WEIGHTS);
  });

  it('recomputes the candidate total from its component scores and weights', () => {
    const candidate = ALL_CANDIDATES[0];
    expect(weightedTotal(candidate, DEFAULT_SCORING_WEIGHTS)).toBeCloseTo(candidate.total, 6);
    const reweighted = weightedTotal(candidate, normalizeWeights({ readability: 0.5 }));
    expect(reweighted).toBeGreaterThanOrEqual(0);
    expect(reweighted).toBeLessThanOrEqual(1);
  });
});

describe('generateSystem', () => {
  it('is deterministic for identical requests and seed', () => {
    const a = generateSystem(request({ seed: 7, sequence: 3 }));
    const b = generateSystem(request({ seed: 7, sequence: 3 }));
    expect(a).toEqual(b);
    expect(a.sequence).toBe(3);
    expect(a.generatedAt).toBe(NOW);
  });

  it('produces a valid, fully supported system on the default brief', () => {
    const system = generateSystem(request());
    expectValidSystem(system);
    expect(system.matchQuality).toBe('exact');
    expect(system.relaxedFilters).toEqual([]);
    expect(system.filtersApplied).toEqual(EMPTY_FILTERS);
    expect(system.sequence).toBe(1);
  });

  it('varies systems across seeds instead of repeating one house pairing', () => {
    const systems = Array.from({ length: 8 }, (_, index) => generateSystem(request({ seed: index + 1, sequence: index + 1 })));
    for (const system of systems) expectValidSystem(system);
    expect(new Set(systems.map((system) => system.id)).size).toBeGreaterThanOrEqual(6);
  });

  it('never repeats any of the last 20 pairings during a 40 generation run', () => {
    const recentPairIds: string[] = [];
    const recentFontIds: string[] = [];
    const recentStrategyIds: string[] = [];
    const recentPersonas: GenerationRequest['recentPersonas'] = [];
    const primaries = new Set<string>();
    const strategies = new Set<string>();
    const accents = new Set<string>();
    let accentCount = 0;

    for (let i = 0; i < 40; i += 1) {
      const system = generateSystem(
        request({ seed: i + 1, sequence: i + 1, recentPairIds, recentFontIds, recentStrategyIds, recentPersonas }),
      );
      expect(recentPairIds.slice(0, 20)).not.toContain(system.id);
      expect(system.matchQuality).toBe('exact');
      recentPairIds.unshift(system.id);
      recentFontIds.unshift(system.primary.id, system.secondary.id);
      recentStrategyIds.unshift(system.strategy.id);
      recentPersonas!.unshift(system.persona);
      primaries.add(system.primary.id);
      strategies.add(system.strategy.id);
      if (system.accent) {
        accents.add(system.accent.id);
        accentCount += 1;
      }
    }

    // A pair may only return once it has dropped out of the 20-item window.
    expect(new Set(recentPairIds).size).toBeGreaterThan(20);
    expect(primaries.size).toBeGreaterThanOrEqual(8);
    expect(strategies.size).toBeGreaterThanOrEqual(5);
    // Accents stay optional, not a default third font on every system.
    expect(accentCount).toBeGreaterThan(0);
    expect(accentCount).toBeLessThan(40);
    expect(accents.size).toBeGreaterThanOrEqual(2);
  });

  it('avoids a pair that was just shown when recency is supplied', () => {
    const first = generateSystem(request({ seed: 3 }));
    const second = generateSystem(request({ seed: 4, recentPairIds: [first.id] }));
    expect(second.id).not.toBe(first.id);
  });

  it('drops back to a valid relaxed system when no candidate meets every filter', () => {
    const impossible = filters(IMPOSSIBLE_FILTERS);
    expect(countExactMatches(impossible)).toBe(0);
    const system = generateSystem(request({ filters: impossible, seed: 4 }));
    expectValidSystem(system);
    // No exact candidate exists, so the engine surfaces its closest valid tier.
    expect(['close', 'relaxed']).toContain(system.matchQuality);
    expect(system.matchQuality).not.toBe('exact');
    expect(system.relaxedFilters.length).toBeGreaterThan(0);
    expect(system.relaxedFilters).toContain('Brutalist');
    expect(system.filtersApplied).toEqual(impossible);
    // The relaxation is real: some selected group is genuinely missing.
    const match = matchFilters(ALL_CANDIDATES.find((candidate) => candidate.pairId === system.id)!, impossible);
    expect(match.exact).toBe(false);
    expect(system.relaxedFilters).toEqual(match.missing);
  });

  it('respects custom weights when ranking', () => {
    const readHeavy = generateSystem(request({ seed: 9, weights: { readability: 0.6 } }));
    expectValidSystem(readHeavy);
    const total = Object.values(readHeavy.evaluation.weights).reduce((sum, value) => sum + value, 0);
    expect(total).toBeCloseTo(1, 10);
    expect(readHeavy.evaluation.weights.readability).toBeGreaterThan(DEFAULT_SCORING_WEIGHTS.readability);
  });
});

describe('explore filters', () => {
  it('sanitizes unknown values, duplicates and missing groups', () => {
    const dirty = {
      industries: ['technology', 'not-an-industry', 'technology'],
      moods: ['serious', 42, 'serious'],
      complexities: ['experimental', 'impossible'],
      styles: null,
    } as unknown as Partial<ExploreFilters>;
    expect(sanitizeFilters(dirty)).toEqual({
      industries: ['technology'],
      moods: ['serious'],
      styles: [],
      positionings: [],
      classifications: [],
      personalities: [],
      complexities: ['experimental'],
    });
    expect(sanitizeFilters(undefined)).toEqual(EMPTY_FILTERS);
    expect(sanitizeFilters(null)).toEqual(EMPTY_FILTERS);
  });

  it('counts active filters, exposes chips and builds an order-independent key', () => {
    const selected = filters({ industries: ['technology', 'fashion'], moods: ['bold'] });
    expect(activeFilterCount(selected)).toBe(3);
    const chips = activeFilterChips(selected);
    expect(chips.map((chip) => `${chip.group}:${chip.label}`)).toEqual(['industries:Technology', 'industries:Fashion', 'moods:Bold']);
    const reordered = filters({ industries: ['fashion', 'technology'], moods: ['bold'] });
    expect(filtersKey(selected)).toBe(filtersKey(reordered));
    expect(filtersKey(selected)).not.toBe(filtersKey(EMPTY_FILTERS));
  });

  it('treats selections within a group as alternatives', () => {
    const total = countExactMatches(EMPTY_FILTERS);
    expect(total).toBe(ALL_CANDIDATES.length);
    const tech = countExactMatches(filters({ industries: ['technology'] }));
    const fashion = countExactMatches(filters({ industries: ['fashion'] }));
    const either = countExactMatches(filters({ industries: ['technology', 'fashion'] }));
    expect(tech).toBeGreaterThan(0);
    expect(fashion).toBeGreaterThan(0);
    expect(either).toBeGreaterThanOrEqual(Math.max(tech, fashion));
    expect(either).toBeLessThanOrEqual(tech + fashion);
    expect(tech).toBeLessThan(total);
  });

  it('returns exact matches on every tier-0 combination that has candidates', () => {
    const combos: Partial<ExploreFilters>[] = [
      { industries: ['technology'] },
      { moods: ['serious'] },
      { styles: ['editorial'] },
      { positionings: ['premium'] },
      { classifications: ['serif'] },
      { personalities: ['innovative'] },
      { complexities: ['balanced'] },
      { industries: ['healthcare'], moods: ['trustworthy'] },
      { industries: ['technology'], moods: ['serious'], styles: ['contemporary'] },
    ];
    for (const combo of combos) {
      const selected = filters(combo);
      const count = countExactMatches(selected);
      expect(count).toBeGreaterThan(0);
      const system = generateSystem(request({ filters: selected, seed: 2 }));
      expectValidSystem(system);
      expect(system.matchQuality).toBe('exact');
      expect(system.relaxedFilters).toEqual([]);
    }
  });

  it('enforces industry fit thresholds on exact matches', () => {
    for (const industry of ['technology', 'fashion', 'healthcare', 'gaming'] as const) {
      const selected = filters({ industries: [industry] });
      const system = generateSystem(request({ filters: selected, seed: 5 }));
      expect(system.matchQuality).toBe('exact');
      // The industry clears the filter's good/strong bar for this pair…
      expect(industryFitScore(system.primary, system.secondary, industry)).toBeGreaterThanOrEqual(FILTER_THRESHOLDS.industry);
      const candidate = ALL_CANDIDATES.find((entry) => entry.pairId === system.id)!;
      expect(matchFilters(candidate, selected).groups.industries?.matched).toBe(true);
      // …and any tag the index surfaces for it is strong or good, never experimental.
      const tag = system.tags.industries.find((entry) => entry.id === industry);
      if (tag) {
        expect(['strong', 'good']).toContain(tag.fit);
        expect(tag.score).toBeGreaterThanOrEqual(FILTER_THRESHOLDS.industry);
      }
    }
  });

  it('applies mood filters with a stronger exact-match group', () => {
    const selected = filters({ moods: ['playful'] });
    const system = generateSystem(request({ filters: selected, seed: 6 }));
    expect(system.matchQuality).toBe('exact');
    expect(system.tags.moods.some((mood) => mood.id === 'playful' && mood.score >= FILTER_THRESHOLDS.mood)).toBe(true);
  });

  it('matches structural filters exactly', () => {
    const mono = generateSystem(request({ filters: filters({ classifications: ['monospace'] }), seed: 8 }));
    expect(mono.matchQuality).toBe('exact');
    const fontsInSystem = [mono.primary, mono.secondary, mono.accent].filter(Boolean);
    expect(fontsInSystem.some((font) => font!.category === 'mono')).toBe(true);

    const experimental = generateSystem(request({ filters: filters({ complexities: ['experimental'] }), seed: 8 }));
    expect(experimental.matchQuality).toBe('exact');
    expect(experimental.complexity).toBe('experimental');
  });

  it('treats classification and complexity as hard constraints while relaxing tone first', () => {
    const selected = filters({ industries: ['healthcare'], moods: ['playful'], styles: ['brutalist'], classifications: ['monospace'] });
    expect(countExactMatches(selected)).toBe(0);
    const system = generateSystem(request({ filters: selected, seed: 11 }));
    // Monospace is a hard structural constraint, so it must survive relaxation.
    expect([system.primary, system.secondary, system.accent].filter(Boolean).some((font) => font!.category === 'mono')).toBe(true);
    expect(system.relaxedFilters).toContain('Brutalist');
  });
});

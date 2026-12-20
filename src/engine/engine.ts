import { buildSpecimenCopy } from './copy';
import { FONT_DATABASE, industryAffinity, styleAffinity } from './fonts';
import { pickPalette } from './palette';
import { generateHierarchy } from './scale';
import {
  DEFAULT_SCORING_WEIGHTS,
  ENGINE_THRESHOLDS,
  FIT_THRESHOLDS,
  accentChoiceFor,
  evaluatePair,
  normalizeWeights,
} from './scoring';
import {
  COMPLEXITY_LABELS,
  CLASSIFICATION_FILTER_LABELS,
  FIT_LABELS,
  INDUSTRY_LABELS,
  MOOD_LABELS,
  PERSONALITY_FILTER_LABELS,
  POSITIONING_LABELS,
  STYLE_LABELS,
  scoreBand,
} from './taxonomy';
import {
  DIMENSION_LABELS,
  clamp01,
  derivePersona,
  industryFitScore,
  topPersonaDimensions,
} from './tags';
import { FILTER_THRESHOLDS } from './scoring';
import type {
  ActiveFilterChip,
  CandidateSearchResult,
  ClassificationFilter,
  Complexity,
  ExploreFilters,
  FilterGroupMatch,
  FilterMatchResult,
  FitTier,
  FontRecord,
  GeneratedSystem,
  GenerationRequest,
  IndustryId,
  MoodId,
  PairEvaluation,
  PersonalityFilterId,
  PersonalityVector,
  ScoreComponentKey,
  ScoringWeights,
  StrategyInfo,
  StyleTag,
} from './types';
import {
  COMPLEXITY_IDS,
  INDUSTRY_IDS,
  MOOD_IDS,
  PERSONALITY_DIMENSIONS,
  PERSONALITY_FILTER_IDS,
  POSITIONING_IDS,
  SCORE_COMPONENT_KEYS,
  STYLE_TAG_IDS,
} from './types';

/* -------------------------------------------------------------------------- */
/*  Constants                                                                 */
/* -------------------------------------------------------------------------- */

const RECENT_PAIR_WINDOW = 20;
const SHORTLIST_TOLERANCE = 0.042;
const SHORTLIST_MAX = 12;

export const EMPTY_FILTERS: ExploreFilters = {
  industries: [],
  moods: [],
  styles: [],
  positionings: [],
  classifications: [],
  personalities: [],
  complexities: [],
};

const FILTER_GROUPS: (keyof ExploreFilters)[] = [
  'industries',
  'moods',
  'styles',
  'positionings',
  'classifications',
  'personalities',
  'complexities',
];

const HARD_GROUPS: (keyof ExploreFilters)[] = ['industries', 'classifications', 'complexities'];
const SOFT_GROUPS: (keyof ExploreFilters)[] = ['moods', 'styles', 'positionings', 'personalities'];

const FILTER_LABELS: Record<keyof ExploreFilters, Record<string, string>> = {
  industries: INDUSTRY_LABELS,
  moods: MOOD_LABELS,
  styles: STYLE_LABELS,
  positionings: POSITIONING_LABELS,
  classifications: CLASSIFICATION_FILTER_LABELS,
  personalities: PERSONALITY_FILTER_LABELS,
  complexities: COMPLEXITY_LABELS,
};

export const FILTER_GROUP_LABELS: Record<keyof ExploreFilters, string> = {
  industries: 'Industry',
  moods: 'Mood',
  styles: 'Visual style',
  positionings: 'Positioning',
  classifications: 'Classification',
  personalities: 'Personality',
  complexities: 'Complexity',
};

export function cloneFilters(filters: ExploreFilters): ExploreFilters {
  return {
    industries: [...filters.industries],
    moods: [...filters.moods],
    styles: [...filters.styles],
    positionings: [...filters.positionings],
    classifications: [...filters.classifications],
    personalities: [...filters.personalities],
    complexities: [...filters.complexities],
  };
}

export function sanitizeFilters(input: Partial<ExploreFilters> | undefined | null): ExploreFilters {
  const base = EMPTY_FILTERS;
  if (!input) return cloneFilters(base);
  const pick = <T extends string>(values: unknown, allowed: readonly T[]): T[] => {
    if (!Array.isArray(values)) return [];
    const set = new Set(allowed as readonly string[]);
    return [...new Set(values.filter((value): value is T => typeof value === 'string' && set.has(value)))];
  };
  return {
    industries: pick(input.industries, INDUSTRY_IDS),
    moods: pick(input.moods, MOOD_IDS),
    styles: pick(input.styles, STYLE_TAG_IDS),
    positionings: pick(input.positionings, POSITIONING_IDS),
    classifications: pick(input.classifications, ['serif', 'sans', 'display', 'monospace', 'mixed'] as const),
    personalities: pick(input.personalities, PERSONALITY_FILTER_IDS),
    complexities: pick(input.complexities, COMPLEXITY_IDS),
  };
}

/* -------------------------------------------------------------------------- */
/*  Filter helpers                                                            */
/* -------------------------------------------------------------------------- */

export function emptyFilters(): ExploreFilters {
  return cloneFilters(EMPTY_FILTERS);
}

export function activeFilterCount(filters: ExploreFilters): number {
  return FILTER_GROUPS.reduce((sum, group) => sum + filters[group].length, 0);
}

export function hasActiveFilters(filters: ExploreFilters): boolean {
  return activeFilterCount(filters) > 0;
}

export function activeFilterChips(filters: ExploreFilters): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];
  for (const group of FILTER_GROUPS) {
    for (const value of filters[group] as string[]) {
      chips.push({ group, value, label: FILTER_LABELS[group][value] ?? value });
    }
  }
  return chips;
}

export function filtersKey(filters: ExploreFilters): string {
  return FILTER_GROUPS.map((group) => `${group}:${[...(filters[group] as string[])].sort().join('+')}`).join('|');
}

function isDisplayOriented(primary: FontRecord): boolean {
  return (
    primary.category === 'display' ||
    primary.visualWeight === 'heavy' ||
    primary.proportions !== 'normal' ||
    primary.classification.toLowerCase().includes('display') ||
    (primary.roles.includes('heading') && !primary.roles.includes('body'))
  );
}

function classificationMatches(
  evaluation: PairEvaluation,
  selected: ClassificationFilter[],
  accent: FontRecord | undefined,
): boolean {
  if (selected.length === 0) return true;
  const { primary, secondary } = evaluation;
  return selected.some((value) => {
    switch (value) {
      case 'serif':
        return primary.category === 'serif' || primary.category === 'slab';
      case 'sans':
        return primary.category === 'sans';
      case 'display':
        return isDisplayOriented(primary);
      case 'monospace':
        return primary.category === 'mono' || secondary.category === 'mono' || accent?.category === 'mono';
      case 'mixed':
        return primary.category !== secondary.category;
      default:
        return false;
    }
  });
}

interface GroupHit extends FilterGroupMatch {}

function tagGroupHit<T extends string>(
  tags: { id: T; score: number }[],
  selected: T[],
  threshold: number,
): GroupHit {
  if (selected.length === 0) return { matched: true, strength: 0 };
  const scores = selected.map((id) => tags.find((tag) => tag.id === id)?.score ?? 0);
  const best = Math.max(0, ...scores);
  return {
    matched: best >= threshold,
    strength: clamp01((best - threshold) / Math.max(0.0001, 1 - threshold)),
  };
}

function isSoftGroup(group: keyof ExploreFilters): boolean {
  return (SOFT_GROUPS as string[]).includes(group);
}

function accentFor(evaluation: PairEvaluation): FontRecord | undefined {
  return evaluation.accentId ? FONT_DATABASE.find((font) => font.id === evaluation.accentId) : undefined;
}

/**
 * OR within a group, AND across groups. A group matches when at least one
 * selected value clears its calibrated threshold.
 */
export function matchFilters(evaluation: PairEvaluation, filters: ExploreFilters): FilterMatchResult {
  const hits: Partial<Record<keyof ExploreFilters, GroupHit>> = {};
  const missing: string[] = [];
  let matchedGroups = 0;
  let totalGroups = 0;
  let strengthAccumulator = 0;
  let matchedSoft = 0;
  let selectedSoft = 0;

  for (const group of FILTER_GROUPS) {
    const selected = filters[group] as string[];
    if (selected.length === 0) continue;
    totalGroups += 1;
    if (isSoftGroup(group)) selectedSoft += 1;

    let hit: GroupHit;
    if (group === 'industries') {
      const scores = (selected as IndustryId[]).map((id) => industryFitScore(evaluation.primary, evaluation.secondary, id));
      const best = Math.max(0, ...scores);
      hit = {
        matched: best >= FILTER_THRESHOLDS.industry,
        strength: clamp01((best - FILTER_THRESHOLDS.industry) / (1 - FILTER_THRESHOLDS.industry)),
      };
    } else if (group === 'moods') {
      hit = tagGroupHit(evaluation.tags.moods, selected as MoodId[], FILTER_THRESHOLDS.mood);
    } else if (group === 'styles') {
      hit = tagGroupHit(evaluation.tags.styles, selected as StyleTag[], FILTER_THRESHOLDS.style);
    } else if (group === 'positionings') {
      hit = tagGroupHit(evaluation.tags.positionings, selected as typeof POSITIONING_IDS[number][], FILTER_THRESHOLDS.positioning);
    } else if (group === 'personalities') {
      hit = tagGroupHit(evaluation.tags.personalities, selected as PersonalityFilterId[], FILTER_THRESHOLDS.personality);
    } else if (group === 'classifications') {
      const matched = classificationMatches(evaluation, selected as ClassificationFilter[], accentFor(evaluation));
      hit = { matched, strength: matched ? 0.65 : 0 };
    } else {
      const matched = selected.includes(evaluation.complexity);
      hit = { matched, strength: matched ? 0.6 : 0 };
    }

    hits[group] = hit;
    if (hit.matched) {
      matchedGroups += 1;
      strengthAccumulator += hit.strength;
      if (isSoftGroup(group)) matchedSoft += 1;
    } else {
      missing.push(...selected.map((value) => FILTER_LABELS[group][value] ?? value));
    }
  }

  return {
    exact: totalGroups === 0 || matchedGroups === totalGroups,
    matchedGroups,
    totalGroups,
    missing,
    groupScores: [],
    groups: hits,
    strength: totalGroups === 0 ? 0 : strengthAccumulator / totalGroups,
    matchedSoft,
    selectedSoft,
  };
}

/* -------------------------------------------------------------------------- */
/*  Candidate cache                                                           */
/* -------------------------------------------------------------------------- */

function buildCandidatePool(): PairEvaluation[] {
  const headings = FONT_DATABASE.filter((font) => font.roles.includes('heading'));
  const bodies = FONT_DATABASE.filter((font) => font.roles.includes('body'));
  const accepted: PairEvaluation[] = [];
  for (const primary of headings) {
    for (const secondary of bodies) {
      if (primary.id === secondary.id) continue;
      const evaluation = evaluatePair(primary, secondary, DEFAULT_SCORING_WEIGHTS);
      if (evaluation) accepted.push(evaluation);
    }
  }
  return accepted;
}

/** Every heading/body pairing that clears the engine's compatibility thresholds. */
export const ALL_CANDIDATES: readonly PairEvaluation[] = buildCandidatePool();

const CANDIDATE_BY_ID = new Map(ALL_CANDIDATES.map((entry) => [entry.pairId, entry]));

export function getCandidate(pairId: string): PairEvaluation | undefined {
  return CANDIDATE_BY_ID.get(pairId);
}

/* -------------------------------------------------------------------------- */
/*  Weighting and filter alignment                                            */
/* -------------------------------------------------------------------------- */

export function weightedTotal(evaluation: PairEvaluation, weights: ScoringWeights): number {
  return clamp01(
    SCORE_COMPONENT_KEYS.reduce((sum, key) => {
      const component = evaluation.components.find((entry) => entry.key === key);
      return sum + (component?.score ?? 0) * weights[key];
    }, 0),
  );
}

function fitForTotal(total: number): FitTier {
  if (total >= FIT_THRESHOLDS.strong) return 'strong';
  if (total >= FIT_THRESHOLDS.good) return 'good';
  return 'experimental';
}

/**
 * Applies request weights and folds selected mood/personality alignment into
 * the brand-personality component. The cached base evaluation is never mutated.
 */
export function calibrateEvaluation(
  evaluation: PairEvaluation,
  weightsInput: Partial<ScoringWeights> | undefined,
  filters: ExploreFilters,
): PairEvaluation {
  const weights = normalizeWeights(weightsInput);
  let brandScore = evaluation.components.find((entry) => entry.key === 'brandPersonality')?.score ?? 0;
  let filterAligned = false;

  if (filters.moods.length > 0) {
    const hit = tagGroupHit(evaluation.tags.moods, filters.moods, FILTER_THRESHOLDS.mood);
    if (hit.matched) {
      brandScore = clamp01(brandScore + 0.055 * hit.strength);
      filterAligned = true;
    }
  }
  if (filters.personalities.length > 0) {
    const hit = tagGroupHit(evaluation.tags.personalities, filters.personalities, FILTER_THRESHOLDS.personality);
    if (hit.matched) {
      brandScore = clamp01(brandScore + 0.05 * hit.strength);
      filterAligned = true;
    }
  }

  const components = SCORE_COMPONENT_KEYS.map((key) => {
    const source = evaluation.components.find((entry) => entry.key === key)!;
    const score = key === 'brandPersonality' ? brandScore : source.score;
    return {
      ...source,
      score,
      weight: weights[key],
      band: scoreBand(score),
    };
  });
  const total = clamp01(
    SCORE_COMPONENT_KEYS.reduce((sum, key) => sum + (components.find((entry) => entry.key === key)?.score ?? 0) * weights[key], 0),
  );

  return {
    ...evaluation,
    components,
    total,
    index: Math.round(total * 100),
    fit: fitForTotal(total),
    persona: filterAligned
      ? evaluation.persona
      : evaluation.persona,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tiered filter relaxation                                                  */
/* -------------------------------------------------------------------------- */

function hardBaseMatches(match: FilterMatchResult, filters: ExploreFilters): boolean {
  const classificationOk = filters.classifications.length === 0 || Boolean(match.groups.classifications?.matched);
  const complexityOk = filters.complexities.length === 0 || Boolean(match.groups.complexities?.matched);
  return classificationOk && complexityOk;
}

function industryMatches(match: FilterMatchResult, filters: ExploreFilters): boolean {
  return filters.industries.length === 0 || Boolean(match.groups.industries?.matched);
}

const TIER_COUNT = 6;

function tierMatches(tier: number, match: FilterMatchResult, filters: ExploreFilters): boolean {
  const baseHard = hardBaseMatches(match, filters);
  const softNeeded = Math.ceil(match.selectedSoft / 2);
  switch (tier) {
    case 0:
      return match.exact && baseHard && industryMatches(match, filters);
    case 1:
      // Industry + classification + complexity stay; most soft groups hold.
      return baseHard && industryMatches(match, filters) && match.matchedSoft >= softNeeded;
    case 2:
      // Soft groups may slip, hard constraints stay.
      return baseHard && industryMatches(match, filters);
    case 3:
      // Industry relaxes; classification + complexity stay.
      return baseHard;
    case 4:
      // Only classification stays.
      return filters.classifications.length === 0 || Boolean(match.groups.classifications?.matched);
    default:
      // Everything relaxes: fall back to the strongest compatible systems.
      return true;
  }
}

/* -------------------------------------------------------------------------- */
/*  Diversity penalties and determinism                                       */
/* -------------------------------------------------------------------------- */

function meanAbsPersona(a: PersonalityVector, b: PersonalityVector): number {
  let sum = 0;
  for (const dim of PERSONALITY_DIMENSIONS) sum += Math.abs(a[dim] - b[dim]);
  return sum / PERSONALITY_DIMENSIONS.length;
}

export function personaSimilarity(a: PersonalityVector, b: PersonalityVector): number {
  return clamp01(1 - meanAbsPersona(a, b));
}

export interface DiversityResult {
  total: number;
  reasons: string[];
}

/**
 * Soft penalties that push consecutive generations toward different fonts,
 * strategies and brand personalities without ever blocking a stronger match.
 */
export function diversityPenalty(
  evaluation: PairEvaluation,
  request: Pick<GenerationRequest, 'recentFontIds' | 'recentStrategyIds' | 'recentPersonas'>,
): DiversityResult {
  let total = 0;
  const reasons: string[] = [];

  const fontUsage = new Map<string, number>();
  request.recentFontIds.forEach((fontId, index) => {
    const recency = Math.max(0, 1 - index / 26);
    fontUsage.set(fontId, (fontUsage.get(fontId) ?? 0) + 0.038 * recency);
  });
  const primaryPenalty = Math.min(0.075, fontUsage.get(evaluation.primary.id) ?? 0);
  const secondaryPenalty = Math.min(0.065, fontUsage.get(evaluation.secondary.id) ?? 0);
  const fontPenalty = Math.min(0.12, primaryPenalty + secondaryPenalty);
  if (fontPenalty > 0.0005) {
    total += fontPenalty;
    reasons.push('font-reuse');
  }

  const strategyIndex = request.recentStrategyIds.indexOf(evaluation.strategy.id);
  if (strategyIndex >= 0) {
    const table = [0.05, 0.04, 0.028, 0.018, 0.01, 0.005];
    const strategyPenalty = table[strategyIndex] ?? 0;
    if (strategyPenalty > 0) {
      total += strategyPenalty;
      reasons.push('strategy-repeat');
    }
  }

  if (request.recentPersonas && request.recentPersonas.length > 0) {
    const maxSimilarity = Math.max(...request.recentPersonas.slice(0, 5).map((persona) => personaSimilarity(evaluation.persona, persona)));
    const personaPenalty = 0.05 * clamp01((maxSimilarity - 0.9) / 0.1);
    if (personaPenalty > 0.0005) {
      total += personaPenalty;
      reasons.push('persona-similarity');
    }
  }

  return { total, reasons };
}

/** Small, stable, non-cryptographic string hash (FNV-1a). */
export function hashString(input: string): number {
  let value = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    value ^= input.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

/* -------------------------------------------------------------------------- */
/*  Selection                                                                 */
/* -------------------------------------------------------------------------- */

interface Ranked {
  evaluation: PairEvaluation;
  match: FilterMatchResult;
  rankScore: number;
  baseTotal: number;
  penalty: number;
}

/**
 * Deterministic, history-aware candidate search with graceful filter
 * relaxation. Tiers keep hard constraints as long as possible; recent pairs
 * are excluded inside a window so consecutive generations never repeat.
 */
export function searchCandidates(request: GenerationRequest): CandidateSearchResult {
  const filters = sanitizeFilters(request.filters);
  const weights = normalizeWeights(request.weights);
  const recentPairs = new Set((request.recentPairIds ?? []).slice(0, RECENT_PAIR_WINDOW));

  for (let tier = 0; tier < TIER_COUNT; tier += 1) {
    const allowRecent = tier === TIER_COUNT - 1;
    const ranked: Ranked[] = [];
    for (const evaluation of ALL_CANDIDATES) {
      if (!tierMatches(tier, matchFilters(evaluation, filters), filters)) continue;
      const match = matchFilters(evaluation, filters);
      if (!tierMatches(tier, match, filters)) continue;
      if (!allowRecent && recentPairs.has(evaluation.pairId)) continue;
      // Tier 0..4 rely on valid filter state; tier 5 ignores recent only as a last resort.
      const baseTotal = weightedTotal(evaluation, weights);
      const filterBonus = 0.05 * match.strength;
      const penalty = allowRecent ? 0 : diversityPenalty(evaluation, request).total;
      ranked.push({ evaluation, match, baseTotal, penalty, rankScore: baseTotal + filterBonus - penalty });
    }
    if (ranked.length === 0) continue;

    ranked.sort((a, b) => b.rankScore - a.rankScore || a.evaluation.pairId.localeCompare(b.evaluation.pairId));
    const top = ranked[0].rankScore;
    const shortlist = ranked.filter((entry) => entry.rankScore >= top - SHORTLIST_TOLERANCE).slice(0, SHORTLIST_MAX);
    const pickKey = [
      'kernel-v1',
      request.seed,
      filtersKey(filters),
      (request.recentPairIds ?? []).slice(0, 4).join('~'),
      (request.recentFontIds ?? []).slice(0, 6).join('~'),
      (request.recentStrategyIds ?? []).slice(0, 4).join('~'),
    ].join('|');
    const chosen = shortlist[hashString(pickKey) % shortlist.length];

    const matchQuality: CandidateSearchResult['matchQuality'] = tier === 0 ? 'exact' : tier <= 2 ? 'close' : 'relaxed';
    const relaxedFilters = chosen.match.missing;
    // If the engine claims exact, there must be no missing groups.
    const exact = tier === 0 && chosen.match.exact;

    return {
      evaluation: chosen.evaluation,
      match: chosen.match,
      exact,
      matchQuality: exact ? 'exact' : matchQuality,
      relaxedFilters,
      rankScore: chosen.rankScore,
      considered: ranked.length,
      tier,
    };
  }

  throw new Error('No compatible typography pairing is available.');
}

/* -------------------------------------------------------------------------- */
/*  System assembly                                                           */
/* -------------------------------------------------------------------------- */

function buildBrandDirection(tags: GeneratedSystem['tags'], industry: IndustryId): string {
  const topStyle = tags.styles[0]?.label.toLowerCase() ?? 'editorial';
  const topMood = tags.moods[0]?.label.toLowerCase() ?? 'considered';
  const topPositioning = tags.positionings[0]?.label.toLowerCase() ?? 'premium';
  const industryLabel = INDUSTRY_LABELS[industry];
  return `A ${topMood}, ${topStyle} voice for ${industryLabel.toLowerCase()} — positioned ${topPositioning}, with the headline carrying expression and the body earning trust.`;
}

function assembleSystem(selected: CandidateSearchResult, request: GenerationRequest, weights: ScoringWeights): GeneratedSystem {
  const calibrated = calibrateEvaluation(selected.evaluation, request.weights, sanitizeFilters(request.filters));
  const { primary, secondary } = calibrated;
  const accentChoice = accentChoiceFor(calibrated.pairId);
  const accent = accentChoice?.font;

  const copyVariant = hashString(`${request.seed}:${calibrated.pairId}:copy`) % 2;
  const copy = buildSpecimenCopy(calibrated.primaryIndustry, copyVariant);
  const hierarchy = generateHierarchy({
    primary,
    secondary,
    accent,
    accentItalic: accentChoice?.italic,
    styleScores: calibrated.tags.styles,
    persona: calibrated.persona,
    complexity: calibrated.complexity,
    copy,
  });
  const palette = pickPalette(request.seed, calibrated.primaryIndustry, calibrated.pairId);

  const accentUse = accentChoice
    ? { usage: accentChoice.usage, reason: accentChoice.reason, italic: accentChoice.italic }
    : undefined;

  const points = [...calibrated.points];
  if (accentChoice && accent) {
    points.push(`${accent.family} is an optional third voice — ${accentChoice.usage.toLowerCase()} — and can be dropped without weakening the pair.`);
  } else {
    points.push('Two fonts are enough here. A third face would add maintenance and visual noise without adding a distinct job.');
  }

  return {
    id: calibrated.pairId,
    sequence: request.sequence ?? request.seed,
    seed: request.seed,
    primary,
    secondary,
    accent,
    accentUse,
    strategy: calibrated.strategy,
    complexity: calibrated.complexity,
    fit: calibrated.fit,
    fitLabel: FIT_LABELS[calibrated.fit],
    index: calibrated.index,
    evaluation: {
      total: calibrated.total,
      weights: { ...weights },
      components: calibrated.components,
      coherence: calibrated.coherence,
    },
    tags: calibrated.tags,
    persona: calibrated.persona,
    explanation: {
      lead: calibrated.lead,
      body: calibrated.body,
      points,
    },
    brandDirection: buildBrandDirection(calibrated.tags, calibrated.primaryIndustry),
    hierarchy: hierarchy.tokens,
    scale: hierarchy.scale,
    copy,
    palette,
    generatedAt: request.now ?? new Date().toISOString(),
    filtersApplied: sanitizeFilters(request.filters),
    matchQuality: selected.matchQuality,
    relaxedFilters: selected.relaxedFilters,
    candidatesConsidered: 0,
  };
}

/**
 * Deterministic generation entry point. The same request (filters, recency and
 * seed) always yields the same system.
 */
export function generateSystem(request: GenerationRequest): GeneratedSystem {
  const seed = Math.floor(request.seed) > 0 ? Math.floor(request.seed) : 1;
  const normalized: GenerationRequest = {
    ...request,
    filters: sanitizeFilters(request.filters),
    recentPairIds: request.recentPairIds ?? [],
    recentFontIds: request.recentFontIds ?? [],
    recentStrategyIds: request.recentStrategyIds ?? [],
    recentPersonas: request.recentPersonas ?? [],
    seed,
    sequence: request.sequence ?? seed,
  };
  const weights = normalizeWeights(request.weights);
  const selected = searchCandidates(normalized);
  const system = assembleSystem(selected, normalized, weights);
  system.candidatesConsidered = selected.considered;
  return system;
}

/** Number of candidates that satisfy every selected filter group exactly. */
export function countExactMatches(filters: ExploreFilters): number {
  const f = sanitizeFilters(filters);
  if (!hasActiveFilters(f)) return ALL_CANDIDATES.length;
  let count = 0;
  for (const candidate of ALL_CANDIDATES) {
    const match = matchFilters(candidate, f);
    if (match.exact) count += 1;
  }
  return count;
}

/** Number of candidates the engine can draw from before recency exclusion. */
export function availablePairCount(filters: ExploreFilters): number {
  return countExactMatches(filters);
}

export function componentScore(evaluation: PairEvaluation, key: ScoreComponentKey): number {
  return evaluation.components.find((component) => component.key === key)?.score ?? 0;
}

export function personaTopLabels(persona: PersonalityVector, count = 3): string[] {
  return topPersonaDimensions(persona, count).map((dim) => DIMENSION_LABELS[dim]);
}

export {
  DEFAULT_SCORING_WEIGHTS,
  ENGINE_THRESHOLDS,
  FIT_THRESHOLDS,
  INDUSTRY_LABELS,
  scoreBand,
  industryAffinity,
  styleAffinity,
  derivePersona,
  type ScoringWeights,
  type StrategyInfo,
  type Complexity,
};

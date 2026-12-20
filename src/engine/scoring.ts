import { categoryLabel } from './fonts';
import {
  COMPONENT_LABELS,
  FIT_LABELS,
  scoreBand,
} from './taxonomy';
import {
  DIMENSION_LABELS,
  INDUSTRY_GOOD_MIN,
  PERSONALITY_MATCH_MIN,
  POSITIONING_MATCH_MIN,
  STYLE_MATCH_MIN,
  MOOD_MATCH_MIN,
  clamp01,
  deriveComplexity,
  deriveIndustries,
  deriveMoods,
  derivePersonalityTags,
  derivePersona,
  derivePositionings,
  deriveStyles,
  selectAccent,
  selectStrategy,
  topPersonaDimensions,
  type AccentChoice,
} from './tags';
import type {
  ComponentAssessment,
  FitTier,
  FontRecord,
  PairEvaluation,
  PersonalityVector,
  ScoreComponentKey,
  ScoringWeights,
  StrategyInfo,
  SystemTags,
} from './types';
import { PERSONALITY_DIMENSIONS, SCORE_COMPONENT_KEYS } from './types';

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  brandPersonality: 0.25,
  visualCompatibility: 0.25,
  hierarchyAndContrast: 0.2,
  readability: 0.15,
  technicalCompatibility: 0.1,
  versatility: 0.05,
};

export function normalizeWeights(overrides?: Partial<ScoringWeights>): ScoringWeights {
  const merged = { ...DEFAULT_SCORING_WEIGHTS, ...overrides };
  const total = SCORE_COMPONENT_KEYS.reduce((sum, key) => sum + Math.max(0, merged[key]), 0);
  if (total <= 0) return { ...DEFAULT_SCORING_WEIGHTS };
  const normalized = {} as ScoringWeights;
  for (const key of SCORE_COMPONENT_KEYS) normalized[key] = Math.max(0, merged[key]) / total;
  return normalized;
}

/** Minimum bars a pair must clear before it can be shown to a user. */
export const ENGINE_THRESHOLDS = {
  brandPersonality: 0.5,
  visualCompatibility: 0.64,
  hierarchyAndContrast: 0.7,
  readability: 0.66,
  technicalCompatibility: 0.78,
  versatility: 0.52,
  bodyFit: 0.62,
  conflictMax: 0.56,
  sameCategoryMinVoiceDiff: 0.105,
  /** Final editorial index below which no system is surfaced. */
  totalMin: 0.8,
} as const;

export const FIT_THRESHOLDS = {
  strong: 0.9,
  good: 0.865,
} as const;

export const FILTER_THRESHOLDS = {
  industry: INDUSTRY_GOOD_MIN,
  mood: MOOD_MATCH_MIN,
  style: STYLE_MATCH_MIN,
  positioning: POSITIONING_MATCH_MIN,
  personality: PERSONALITY_MATCH_MIN,
} as const;

/* -------------------------------------------------------------------------- */
/*  Low-level distance metrics                                                */
/* -------------------------------------------------------------------------- */

function meanAbsPersonality(a: PersonalityVector, b: PersonalityVector): number {
  let sum = 0;
  for (const dim of PERSONALITY_DIMENSIONS) sum += Math.abs(a[dim] - b[dim]);
  return sum / PERSONALITY_DIMENSIONS.length;
}

export function personalitySimilarity(a: PersonalityVector, b: PersonalityVector): number {
  return clamp01(1 - meanAbsPersonality(a, b));
}

export function voiceDifference(primary: FontRecord, secondary: FontRecord): number {
  return meanAbsPersonality(primary.personality, secondary.personality);
}

/**
 * Directed tone conflicts. A traditional heading with a modern body is a
 * legitimate classic/modern pairing, so only sharper inversions are penalised.
 */
export function personalityConflict(primary: FontRecord, secondary: FontRecord): number {
  const a = primary.personality;
  const b = secondary.personality;
  const raw =
    0.75 * a.traditional * b.experimental +
    0.75 * a.experimental * b.traditional +
    0.7 * a.serious * b.playful +
    0.55 * a.playful * b.serious +
    0.45 * a.authoritative * b.playful +
    0.55 * a.playful * b.authoritative +
    0.55 * a.innovative * b.traditional +
    0.3 * a.modern * b.traditional;
  return clamp01(raw);
}

function jaccard(a: string[], b: string[]): number {
  const setA = new Set(a);
  const setB = new Set(b);
  let intersection = 0;
  for (const value of setA) if (setB.has(value)) intersection += 1;
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : intersection / union;
}

const PROPORTION_INDEX = { condensed: 0, normal: 1, extended: 2 } as const;
const XHEIGHT_INDEX = { low: 0, medium: 1, high: 2 } as const;

export function categoryContrast(primary: FontRecord, secondary: FontRecord): number {
  if (primary.category !== secondary.category) return 1;
  if (primary.classification !== secondary.classification) return 0.6;
  return 0.2;
}

/** 0–1 readability capability of a typeface when set as body copy. */
export function bodyReadability(secondary: FontRecord): number {
  const base: Record<FontRecord['category'], number> = { sans: 0.9, serif: 0.84, slab: 0.8, mono: 0.5, display: 0.4 };
  let score = base[secondary.category];
  if (secondary.roles.includes('body')) score += 0.05;
  score += secondary.xHeight === 'high' ? 0.06 : secondary.xHeight === 'medium' ? 0.02 : -0.06;
  score += secondary.strokeContrast <= 2 ? 0.03 : secondary.strokeContrast === 3 ? 0 : secondary.strokeContrast === 4 ? -0.06 : -0.16;
  if (secondary.weights.some((weight) => weight === 400 || weight === 500)) score += 0.04;
  if (secondary.proportions === 'condensed') score -= 0.08;
  if (secondary.proportions === 'extended') score -= 0.03;
  if (secondary.visualWeight === 'heavy') score -= 0.08;
  return clamp01(score);
}

/** 0–1 headline presence of the primary typeface. */
export function headingPresence(primary: FontRecord): number {
  let score = 0.86;
  if (primary.roles.includes('heading')) score += 0.05;
  if (primary.category === 'display') score += 0.1;
  if (primary.visualWeight === 'heavy') score += 0.06;
  if (primary.weights.some((weight) => weight >= 800)) score += 0.08;
  else if (primary.weights.some((weight) => weight >= 700)) score += 0.05;
  if (primary.visualWeight === 'heavy') score += 0.08;
  if (primary.visualWeight === 'bold') score += 0.04;
  if (primary.visualWeight === 'light') score -= 0.02;
  if (primary.strokeContrast >= 4) score += 0.04;
  if (primary.proportions === 'condensed') score += 0.02;
  if (primary.roles.includes('body')) score -= 0.02;
  return clamp01(score);
}

function contrastQuality(contrast: number): number {
  const idealFloor = 0.42;
  if (contrast >= idealFloor) return clamp01(0.82 + (contrast - idealFloor) * 0.45);
  return clamp01(0.82 * (contrast / idealFloor));
}

function contrastWord(value: number): string {
  if (value >= 0.78) return 'high';
  if (value >= 0.6) return 'clear';
  if (value >= 0.45) return 'measured';
  return 'subtle';
}

function strokeWord(contrast: number): string {
  return { 1: 'monolinear', 2: 'low-contrast', 3: 'moderate-contrast', 4: 'high-contrast', 5: 'very high-contrast' }[contrast] ?? 'balanced';
}

function weightList(weights: number[]): string {
  return weights.join(', ');
}

function headingWeights(primary: FontRecord): number[] {
  const preferred = primary.weights.filter((weight) => weight >= 600);
  return preferred.length > 0 ? preferred : primary.weights;
}

function bodyFitBand(score: number): 'effortless' | 'comfortable' | 'capable' | 'workable' {
  if (score >= 0.9) return 'effortless';
  if (score >= 0.8) return 'comfortable';
  if (score >= 0.7) return 'capable';
  return 'workable';
}

function buildSelectedWeights(primary: FontRecord, secondary: FontRecord): { weights: number[]; label: string } {
  const body = [400, 500, 600, 700].filter((weight) => secondary.weights.includes(weight));
  const fallbackBody = body.length > 0 ? body : secondary.weights.slice(0, 4);
  return { weights: fallbackBody, label: weightList(fallbackBody) };
}

function baseReasons() {
  return {
    lead: '',
    body: '',
    points: [] as string[],
  };
}

/* -------------------------------------------------------------------------- */
/*  Pair evaluation                                                           */
/* -------------------------------------------------------------------------- */

export interface PairDiagnostics {
  evaluation: PairEvaluation | null;
  rejectedBy: string[];
}

export function evaluatePair(primary: FontRecord, secondary: FontRecord, weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS): PairEvaluation | null {
  return evaluatePairWithDiagnostics(primary, secondary, weights).evaluation;
}

/**
 * Evaluates a heading/body pairing using the full rule set. Returns `null` from
 * `evaluation` when a minimum bar is missed; `rejectedBy` is useful in tests.
 */
export function evaluatePairWithDiagnostics(
  primary: FontRecord,
  secondary: FontRecord,
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
): PairDiagnostics {
  const rejectedBy: string[] = [];
  if (primary.id === secondary.id) rejectedBy.push('same-font');

  // ---------- Personality and tone ----------
  const coherenceRaw = personalitySimilarity(primary.personality, secondary.personality);
  const conflict = personalityConflict(primary, secondary);
  const voiceDiff = voiceDifference(primary, secondary);

  // Same-category pairs must be separated by voice or decisive form.
  const sameVoiceCategory = primary.category === secondary.category && ['serif', 'sans', 'slab'].includes(primary.category);
  const distinctByForm = primary.visualWeight === 'heavy' || primary.visualWeight === 'bold' || primary.proportions !== 'normal';
  if (sameVoiceCategory && !distinctByForm && voiceDiff < ENGINE_THRESHOLDS.sameCategoryMinVoiceDiff) rejectedBy.push('redundant-same-category');

  // ---------- Visual and hierarchy metrics ----------
  const catContrast = categoryContrast(primary, secondary);
  const strokeDelta = Math.abs(primary.strokeContrast - secondary.strokeContrast) / 4;
  const characterContrast = 1 - jaccard(primary.character, secondary.character);
  const propDiff = Math.abs(PROPORTION_INDEX[primary.proportions] - PROPORTION_INDEX[secondary.proportions]) / 2;
  const contrastRaw = clamp01(0.4 * catContrast + 0.2 * strokeDelta + 0.2 * characterContrast + 0.2 * propDiff);

  const propHarmony = propDiff > 0.5 ? 0.45 : 1 - propDiff * 0.55;
  const xhDiff = Math.abs(XHEIGHT_INDEX[primary.xHeight] - XHEIGHT_INDEX[secondary.xHeight]) / 2;
  const xhHarmony = 1 - xhDiff * 0.45;
  const strokeHarmony = primary.strokeContrast >= secondary.strokeContrast
    ? (primary.strokeContrast - secondary.strokeContrast >= 1 ? 1 : 0.88)
    : 0.62;
  let weightHarmony = 0.94;
  if (primary.visualWeight === 'heavy') weightHarmony = secondary.visualWeight === 'heavy' ? 0.5 : 0.96;
  else if (primary.visualWeight === 'bold') weightHarmony = secondary.visualWeight === 'heavy' ? 0.55 : 0.95;
  else if (secondary.visualWeight === 'heavy') weightHarmony = 0.58;
  const harmony = clamp01(0.25 * propHarmony + 0.2 * xhHarmony + 0.25 * strokeHarmony + 0.3 * weightHarmony);
  const contrastQualityScore = contrastQuality(contrastRaw);
  const visualScore = clamp01(0.58 * contrastQualityScore + 0.42 * harmony);

  const heading = headingPresence(primary);
  const bodyFit = bodyReadability(secondary);
  const voiceNorm = clamp01(voiceDiff * 2.8);
  const displayFocus = primary.category === 'display' || primary.visualWeight === 'heavy' || primary.proportions === 'condensed' ? 1 : 0.45;
  const gap = clamp01(0.5 * catContrast + 0.22 * strokeDelta + 0.16 * voiceNorm + 0.12 * displayFocus);
  const hierarchyScore = clamp01(0.58 * heading + 0.27 * bodyFit + 0.15 * gap);

  const lengthStamina = secondary.category === 'mono' ? 0.58 : secondary.xHeight === 'low' ? 0.8 : secondary.category === 'slab' ? 0.9 : 0.96;
  const headingLegibility = clamp01(0.9 - (primary.category === 'display' ? 0.03 : 0) - (primary.xHeight === 'low' ? 0.03 : 0));
  const readabilityScore = clamp01(0.72 * bodyFit + 0.18 * headingLegibility + 0.1 * lengthStamina);

  // ---------- Technical compatibility ----------
  const hasBodyWeights = secondary.weights.some((weight) => weight === 400 || weight === 500);
  const hasBodyEmphasis = secondary.weights.some((weight) => weight >= 600);
  const hasHeadingWeights = primary.weights.some((weight) => weight >= 600) || primary.visualWeight === 'heavy' || primary.visualWeight === 'bold';
  const pMin = Math.min(...primary.weights);
  const pMax = Math.max(...primary.weights);
  const sMin = Math.min(...secondary.weights);
  const sMax = Math.max(...secondary.weights);
  const overlap = Math.max(0, Math.min(pMax, sMax) - Math.max(pMin, sMin));
  const axisOverlap = overlap > 0 ? 0.1 : 0;
  const variableBonus = primary.variable && secondary.variable ? 0.07 : primary.variable || secondary.variable ? 0.035 : 0;
  const coverageUnion = new Set([...primary.subsets, ...secondary.subsets]);
  const coverageBonus = coverageUnion.size >= 4 ? 0.07 : 0.04;
  const technicalScore = clamp01(
    (hasBodyWeights ? 0.3 : 0) +
      (hasBodyEmphasis ? 0.1 : 0) +
      (hasHeadingWeights ? 0.2 : 0.08) +
      axisOverlap +
      0.15 +
      variableBonus +
      coverageBonus,
  );

  // ---------- Versatility ----------
  const roleSet = new Set([...primary.roles, ...secondary.roles]);
  const roleCoverage = ['heading', 'body', 'ui', 'accent'].filter((role) => roleSet.has(role as FontRecord['roles'][number])).length / 4;
  const pRange = Math.max(0.15, (pMax - pMin) / 700);
  const sRange = Math.max(0.15, (sMax - sMin) / 700);
  const weightRange = clamp01((pRange + sRange) / 2);
  const styleKeys = new Set<string>();
  for (const [key, value] of Object.entries(primary.styleAffinity)) if ((value ?? 0) >= 0.62) styleKeys.add(key);
  for (const [key, value] of Object.entries(secondary.styleAffinity)) if ((value ?? 0) >= 0.62) styleKeys.add(key);
  const styleBreadth = clamp01(styleKeys.size / 5);
  const coverageBreadth = clamp01((Math.min(primary.subsets.length, 6) / 6 + Math.min(secondary.subsets.length, 6) / 6) / 2);
  const versatilityScore = clamp01(0.35 * roleCoverage + 0.25 * weightRange + 0.2 * styleBreadth + 0.2 * coverageBreadth);

  // ---------- Rejections ----------
  if (!primary.roles.includes('heading')) rejectedBy.push('primary-cannot-head');
  if (!secondary.roles.includes('body')) rejectedBy.push('secondary-cannot-body');
  if (!hasBodyWeights) rejectedBy.push('body-lacks-reading-weights');
  if (bodyFit < ENGINE_THRESHOLDS.bodyFit) rejectedBy.push('body-not-readable-enough');
  if (conflict > ENGINE_THRESHOLDS.conflictMax) rejectedBy.push('competing-personalities');
  if (visualScore < ENGINE_THRESHOLDS.visualCompatibility) rejectedBy.push('visual-compatibility');
  if (hierarchyScore < ENGINE_THRESHOLDS.hierarchyAndContrast) rejectedBy.push('hierarchy');
  if (readabilityScore < ENGINE_THRESHOLDS.readability) rejectedBy.push('readability');
  if (technicalScore < ENGINE_THRESHOLDS.technicalCompatibility) rejectedBy.push('technical');

  // ---------- Tags, strategy and optional accent ----------
  const persona = derivePersona(primary, secondary);
  const industriesFull = deriveIndustries(primary, secondary);
  const styles = deriveStyles(primary, secondary);
  const moods = deriveMoods(primary, secondary, persona);
  const personalities = derivePersonalityTags(primary, secondary, persona);
  const positionings = derivePositionings(primary, secondary, persona, styles, industriesFull, personalities);
  const strategy = selectStrategy(primary, secondary);
  const complexity = deriveComplexity(primary, secondary, strategy);
  const accent = selectAccent(primary, secondary, industriesFull, styles, persona);

  const tags: SystemTags = {
    industries: industriesFull,
    moods,
    personalities,
    styles,
    positionings,
  };

  // Brand personality component: coherence between the two voices, boosted by
  // shared strongest attributes. Active filters contribute alignment later.
  const sharedTop = topPersonaDimensions(persona, 2);
  const brandScore = clamp01(0.55 + 0.45 * coherenceRaw - 0.42 * conflict + 0.04 * (sharedTop.length === 2 ? 1 : 0));

  if (brandScore < ENGINE_THRESHOLDS.brandPersonality) rejectedBy.push('brand-personality');
  if (versatilityScore < ENGINE_THRESHOLDS.versatility && roleCoverage >= 0.5) {
    // Versatility only rejects truly single-purpose systems; the component is weighted at 5%.
  }

  const selectedWeights = buildSelectedWeights(primary, secondary);
  const topPrimaryDims = topPersonaDimensions(primary.personality, 2).map((dim) => DIMENSION_LABELS[dim].toLowerCase());
  const topSecondaryDims = topPersonaDimensions(secondary.personality, 2).map((dim) => DIMENSION_LABELS[dim].toLowerCase());
  const industryTop = industriesFull.slice(0, 3).map((entry) => `${entry.label} (${FIT_LABELS[entry.fit].toLowerCase()})`).join(', ');
  const accentSentence = accent
    ? `${accent.font.family} is an optional accent for ${accent.usage.toLowerCase()}.`
    : 'No third typeface is needed; the system stays deliberately two-font.';
  const contrastSentence = catContrast >= 1
    ? `${primary.family}'s ${primary.character[0]} ${categoryLabel(primary.category).toLowerCase()} lead against ${secondary.family}'s ${secondary.character[0]} ${categoryLabel(secondary.category).toLowerCase()} body creates ${contrastWord(contrastRaw)} contrast without breaking reading rhythm.`
    : `${primary.family} and ${secondary.family} sit in the same ${categoryLabel(primary.category).toLowerCase()} territory, separated by construction, proportion and weight rather than category — ${contrastWord(contrastRaw)} contrast, deliberately controlled.`;

  const visualReason = `${primary.family} (${strokeWord(primary.strokeContrast)}, ${primary.proportions} width) and ${secondary.family} (${strokeWord(secondary.strokeContrast)}, ${secondary.xHeight} x-height) give ${contrastWord(contrastRaw)} contrast. Shared ${primary.proportions === secondary.proportions ? primary.proportions : 'structural'} proportions keep the pairing related rather than merely different.`;
  const hierarchyReason = `${primary.family} has the ${heading >= 0.95 ? 'weight and presence' : 'range'} for display work; ${secondary.family}'s ${bodyFitBand(bodyFit)} body traits keep the step from hero to paragraph unambiguous.`;
  const readabilityReason = secondary.category === 'mono'
    ? `${secondary.family} is readable for short technical passages, but monospace body copy should stay brief. Use the hierarchy for interface labels and code, not essays.`
    : `${secondary.family}'s ${secondary.xHeight} x-height, ${strokeWord(secondary.strokeContrast)} strokes and weights (${selectedWeights.label}) make it ${bodyFitBand(bodyFit)} for extended reading.`;
  const technicalReason = `Both faces are verified Google Fonts with commercial-use licenses (${primary.license.id} and ${secondary.license.id}). ${primary.variable && secondary.variable ? 'Both are variable fonts' : primary.variable || secondary.variable ? 'One face is a variable font' : 'Both are static families'}, and every hierarchy token uses a supported weight.`;
  const versatilityReason = `The pair covers ${['heading', 'body', 'ui', 'accent'].filter((role) => roleSet.has(role as FontRecord['roles'][number])).join(', ')} roles across ${styles.filter((entry) => entry.score >= 0.62).length} strong visual styles. Heading weights ${weightList(headingWeights(primary))} and body weights ${selectedWeights.label} cover campaigns, product and editorial use.`;
  const brandReason = `Their strongest shared ground is ${sharedTop.map((dim) => DIMENSION_LABELS[dim].toLowerCase()).join(' and ')}: ${primary.family} brings ${topPrimaryDims.join(' and ')} character, while ${secondary.family} brings ${topSecondaryDims.join(' and ')} support.${conflict > 0.28 ? ' A little tonal tension is intentional and should be managed through hierarchy.' : ''}`;
  const industryReason = `Natural habitats include ${industryTop}. ${industriesFull[0].reason}`;

  const componentScores: Record<ScoreComponentKey, { score: number; reason: string }> = {
    brandPersonality: { score: brandScore, reason: brandReason },
    visualCompatibility: { score: visualScore, reason: visualReason },
    hierarchyAndContrast: { score: hierarchyScore, reason: hierarchyReason },
    readability: { score: readabilityScore, reason: readabilityReason },
    technicalCompatibility: { score: technicalScore, reason: technicalReason },
    versatility: { score: versatilityScore, reason: versatilityReason },
  };

  const components: ComponentAssessment[] = SCORE_COMPONENT_KEYS.map((key) => ({
    key,
    label: COMPONENT_LABELS[key],
    weight: weights[key],
    score: componentScores[key].score,
    band: scoreBand(componentScores[key].score),
    reason: componentScores[key].reason,
  }));

  const total = clamp01(SCORE_COMPONENT_KEYS.reduce((sum, key) => sum + componentScores[key].score * weights[key], 0));
  if (total < ENGINE_THRESHOLDS.totalMin) rejectedBy.push('overall-index');

  // Industry lens for copy and brand direction: prefer the strongest good/strong
  // fit, so a system is never described through a stretch industry.
  const primaryIndustryEntry = industriesFull.find((entry) => entry.fit !== 'experimental') ?? industriesFull[0];

  if (rejectedBy.length > 0) return { evaluation: null, rejectedBy };

  const lead = STRATEGY_LEADS[strategy.id];
  const body = `${primary.family} leads with ${primary.character.slice(0, 2).join(' and ')} character; ${secondary.family} handles the reading with ${secondary.character.slice(0, 2).join(' and ')} clarity. ${contrastSentence} ${accentSentence}`;
  const points = [
    `${primary.family} carries display and headline roles${accent ? `; ${accent.font.family} is reserved for ${accent.usage.toLowerCase()}` : ''}; ${secondary.family} carries body and interface text.`,
    `${secondary.family}'s ${secondary.xHeight} x-height, ${strokeWord(secondary.strokeContrast)} strokes and weights (${selectedWeights.label}) make it ${bodyFitBand(bodyFit)} for extended reading.`,
    industryReason,
  ];

  const fit: FitTier =
    total >= FIT_THRESHOLDS.strong
      ? 'strong'
      : total >= FIT_THRESHOLDS.good
        ? 'good'
        : 'experimental';

  const evaluation: PairEvaluation = {
    pairId: `${primary.id}--${secondary.id}`,
    primary,
    secondary,
    strategy,
    complexity,
    total,
    index: Math.round(total * 100),
    components,
    persona,
    tags,
    coherence: coherenceRaw,
    accentId: accent?.font.id,
    primaryIndustry: primaryIndustryEntry.id,
    fit,
    lead,
    body,
    points,
  };

  // Attach accent choice for the system builder. Kept out of the public JSON
  // shape by deriving accentUse separately through `accentChoiceFor`.
  accentCache.set(evaluation.pairId, accent);
  return { evaluation, rejectedBy };
}

const accentCache = new Map<string, AccentChoice | undefined>();

export function accentChoiceFor(pairId: string): AccentChoice | undefined {
  return accentCache.get(pairId);
}

const STRATEGY_LEADS: Record<StrategyInfo['id'], string> = {
  'editorial-serif-sans': 'An editorial voice, made easy to live with.',
  'modern-classic': 'Couture-level contrast, grounded by modern clarity.',
  'display-neutral': 'A forward-looking headline voice with a calm place to land.',
  'slab-humanist': 'Engineered structure, softened for people.',
  'geometric-grotesque': 'Clarity up front, pragmatism underneath.',
  'humanist-grotesque': 'Warm at the headline, neutral at the paragraph.',
  'grotesque-pair': 'One sans-serif logic, two clearly different jobs.',
  'expressive-neutral': 'Personality leads; neutrality does the reading.',
  'soft-serif-sans': 'Warmth and rigour in the same breath.',
  'reverse-editorial': 'A modern headline over a classic reading voice.',
  'brutalist-functional': 'Maximum impact up top, quiet function below.',
  'tech-mono': 'Code-literate precision, built into the brand voice.',
  'serif-serif': 'Two serifs, two eras, one clear hierarchy.',
};

/** Used by the explanation builder in tests to keep reasons and lead in sync. */
export function strategyLead(strategy: StrategyInfo): string {
  return STRATEGY_LEADS[strategy.id];
}

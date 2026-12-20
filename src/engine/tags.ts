import { FONT_DATABASE, industryAffinity, styleAffinity } from './fonts';
import {
  FIT_LABELS,
  INDUSTRY_LABELS,
  MOOD_LABELS,
  PERSONALITY_FILTER_LABELS,
  POSITIONING_LABELS,
  STYLE_LABELS,
  scoreBand,
} from './taxonomy';
import type {
  BrandPositioning,
  Complexity,
  FitTier,
  FontRecord,
  IndustryId,
  IndustrySuitability,
  MoodId,
  PersonalityDimension,
  PersonalityFilterId,
  PersonalityVector,
  StrategyInfo,
  StyleTag,
  WeightedTag,
} from './types';
import {
  INDUSTRY_IDS,
  MOOD_IDS,
  PERSONALITY_DIMENSIONS,
  PERSONALITY_FILTER_IDS,
  POSITIONING_IDS,
  STYLE_TAG_IDS,
} from './types';

/* -------------------------------------------------------------------------- */
/*  Matching thresholds (shared with the filter logic)                        */
/* -------------------------------------------------------------------------- */

export const INDUSTRY_STRONG_MIN = 0.8;
export const INDUSTRY_GOOD_MIN = 0.655;
export const INDUSTRY_EXPERIMENTAL_MIN = 0.52;
export const MOOD_MATCH_MIN = 0.55;
export const STYLE_MATCH_MIN = 0.58;
export const POSITIONING_MATCH_MIN = 0.6;
export const PERSONALITY_MATCH_MIN = 0.6;

export const DIMENSION_LABELS: Record<PersonalityDimension, string> = {
  modern: 'Modern',
  traditional: 'Traditional',
  elegant: 'Elegant',
  authoritative: 'Authoritative',
  friendly: 'Friendly',
  technical: 'Technical',
  playful: 'Playful',
  sophisticated: 'Sophisticated',
  minimal: 'Minimal',
  expressive: 'Expressive',
  approachable: 'Approachable',
  innovative: 'Innovative',
  serious: 'Serious',
  experimental: 'Experimental',
};

const INDUSTRY_EXPECTATION: Record<IndustryId, string> = {
  technology: 'clarity, speed and a contemporary edge',
  saas: 'ease of use and product confidence',
  ai: 'intelligence with a forward-looking, human-aware tone',
  fintech: 'precision without coldness',
  banking: 'stability, trust and measured authority',
  finance: 'credibility, rigour and calm control',
  web3: 'newness, technical fluency and a little edge',
  healthcare: 'calm, legible reassurance',
  education: 'openness, clarity and a joy in reading',
  fashion: 'a point of view that can lead with image and words',
  luxury: 'restraint, craft and a sense of occasion',
  ecommerce: 'friendliness, pace and clear product hierarchy',
  gaming: 'energy, impact and a distinct visual signature',
  consulting: 'authority balanced with approachable clarity',
  creative: 'expressive range without losing the plot',
  hospitality: 'warmth, atmosphere and a sense of place',
  media: 'editorial pace, strong headlines and comfortable reading',
  realestate: 'aspiration, stability and a human scale',
};

const INDUSTRY_CONTEXT: Record<IndustryId, string> = {
  technology: 'product and platform teams',
  saas: 'software products and growth marketing',
  ai: 'AI products and research-led brands',
  fintech: 'financial products and money apps',
  banking: 'banking and regulated services',
  finance: 'finance, advisory and asset management',
  web3: 'protocols, wallets and onchain products',
  healthcare: 'care providers and health products',
  education: 'schools, courses and learning platforms',
  fashion: 'fashion, beauty and culture',
  luxury: 'luxury goods and experience brands',
  ecommerce: 'shops, marketplaces and DTC brands',
  gaming: 'games, esports and interactive entertainment',
  consulting: 'consultancies and professional services',
  creative: 'studios, agencies and creative portfolios',
  hospitality: 'hotels, restaurants and travel',
  media: 'publishers, magazines and newsletters',
  realestate: 'property, architecture and places',
};

/* -------------------------------------------------------------------------- */
/*  Persona, industries, moods, styles, positionings                          */
/* -------------------------------------------------------------------------- */

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function derivePersona(primary: FontRecord, secondary: FontRecord): PersonalityVector {
  const result = {} as PersonalityVector;
  for (const dim of PERSONALITY_DIMENSIONS) {
    result[dim] = clamp01(primary.personality[dim] * 0.55 + secondary.personality[dim] * 0.45);
  }
  return result;
}

export function topPersonaDimensions(persona: PersonalityVector, count = 3): PersonalityDimension[] {
  return [...PERSONALITY_DIMENSIONS].sort((a, b) => persona[b] - persona[a] || a.localeCompare(b)).slice(0, count);
}

export function industryTier(score: number): FitTier {
  if (score >= INDUSTRY_STRONG_MIN) return 'strong';
  if (score >= INDUSTRY_GOOD_MIN) return 'good';
  return 'experimental';
}

export function industryFitScore(primary: FontRecord, secondary: FontRecord, industry: IndustryId): number {
  return clamp01(industryAffinity(primary, industry) * 0.58 + industryAffinity(secondary, industry) * 0.42);
}

export function industryFitMap(primary: FontRecord, secondary: FontRecord): Record<IndustryId, number> {
  const map = {} as Record<IndustryId, number>;
  for (const industry of INDUSTRY_IDS) map[industry] = industryFitScore(primary, secondary, industry);
  return map;
}

function describeFontForIndustry(font: FontRecord, industry: IndustryId): string {
  const explicit = font.industries[industry];
  const traits = font.character.slice(0, 2).join(' and ');
  if (explicit !== undefined && explicit >= 0.78) return `${font.family}'s ${traits} character is calibrated for ${INDUSTRY_CONTEXT[industry]}`;
  if (font.category === 'sans') return `${font.family} contributes ${traits} sans-serif clarity`;
  if (font.category === 'serif') return `${font.family} contributes ${traits} serif authority`;
  if (font.category === 'slab') return `${font.family} contributes ${traits} slab-serif structure`;
  if (font.category === 'mono') return `${font.family} contributes ${traits} monospace precision`;
  return `${font.family} contributes ${traits} display presence`;
}

export function deriveIndustries(primary: FontRecord, secondary: FontRecord): IndustrySuitability[] {
  const scored = INDUSTRY_IDS.map((industry) => ({
    id: industry,
    score: industryFitScore(primary, secondary, industry),
  })).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

  const topScore = scored[0].score;
  const selected = scored.filter((entry, index) => index < 3 || (entry.score >= INDUSTRY_EXPERIMENTAL_MIN && index < 5));
  if (selected[0].score < INDUSTRY_EXPERIMENTAL_MIN) {
    return scored.slice(0, 2).map((entry) => ({
      id: entry.id,
      label: INDUSTRY_LABELS[entry.id],
      fit: 'experimental' as FitTier,
      score: entry.score,
      reason: `A stretch fit for ${INDUSTRY_CONTEXT[entry.id]}: the pairing can work, but ${topScore < 0.6 ? 'its natural strengths sit elsewhere' : 'should be tested in context'}.`,
    }));
  }
  return selected.map((entry) => {
    const fit = industryTier(entry.score);
    const reason = `A ${FIT_LABELS[fit].toLowerCase()} for ${INDUSTRY_CONTEXT[entry.id]}: ${describeFontForIndustry(primary, entry.id)}, while ${describeFontForIndustry(secondary, entry.id)}.`;
    return { id: entry.id, label: INDUSTRY_LABELS[entry.id], fit, score: entry.score, reason };
  });
}

export function deriveStyles(primary: FontRecord, secondary: FontRecord): WeightedTag<StyleTag>[] {
  return STYLE_TAG_IDS.map((style) => ({
    id: style,
    label: STYLE_LABELS[style],
    score: clamp01(styleAffinity(primary, style) * 0.55 + styleAffinity(secondary, style) * 0.45),
  })).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export function deriveMoods(primary: FontRecord, secondary: FontRecord, persona: PersonalityVector): WeightedTag<MoodId>[] {
  const p = persona;
  const raw: Record<MoodId, number> = {
    trustworthy: 0.3 * p.authoritative + 0.25 * p.serious + 0.2 * p.approachable + 0.15 * p.friendly + 0.1 * p.traditional,
    bold: 0.35 * p.authoritative + 0.3 * p.expressive + 0.15 * p.innovative + 0.1 * p.playful + 0.1 * p.modern,
    elegant: 0.4 * p.elegant + 0.3 * p.sophisticated + 0.15 * p.minimal + 0.15 * p.traditional,
    playful: 0.35 * p.playful + 0.3 * p.friendly + 0.15 * p.approachable + 0.2 * p.expressive,
    serious: 0.4 * p.serious + 0.25 * p.authoritative + 0.15 * p.traditional + 0.1 * p.minimal + 0.1 * p.technical,
    friendly: 0.35 * p.friendly + 0.35 * p.approachable + 0.15 * p.playful + 0.15 * p.modern,
    minimal: 0.45 * p.minimal + 0.25 * p.modern + 0.15 * p.sophisticated + 0.15 * p.technical,
    sophisticated: 0.35 * p.sophisticated + 0.3 * p.elegant + 0.15 * p.minimal + 0.1 * p.serious + 0.1 * p.traditional,
  };

  if (primary.visualWeight === 'heavy' || primary.visualWeight === 'bold' || (primary.category === 'display' && primary.proportions === 'condensed')) raw.bold += 0.08;
  if (primary.weights.some((weight) => weight >= 800)) raw.bold += 0.04;
  if (primary.strokeContrast >= 4 || primary.character.some((trait) => trait === 'elegant' || trait === 'luxury')) raw.elegant += 0.05;
  if (primary.character.includes('playful') || secondary.character.includes('playful')) raw.playful += 0.08;
  if (secondary.character.some((trait) => trait === 'friendly' || trait === 'warm' || trait === 'gentle')) raw.friendly += 0.04;
  if (styleAffinity(primary, 'minimal') >= 0.8 && styleAffinity(secondary, 'minimal') >= 0.8) raw.minimal += 0.03;
  if (primary.strokeContrast >= 4) raw.sophisticated += 0.03;

  return MOOD_IDS.map((id) => ({ id, label: MOOD_LABELS[id], score: clamp01(raw[id]) })).sort(
    (a, b) => b.score - a.score || a.id.localeCompare(b.id),
  );
}

export function derivePersonalityTags(primary: FontRecord, secondary: FontRecord, persona: PersonalityVector): WeightedTag<PersonalityFilterId>[] {
  const scores: Record<PersonalityFilterId, number> = {
    innovative: clamp01(0.35 * primary.personality.innovative + 0.25 * secondary.personality.innovative + 0.2 * primary.personality.experimental + 0.2 * persona.modern),
    authoritative: clamp01(0.45 * primary.personality.authoritative + 0.2 * secondary.personality.authoritative + 0.2 * persona.serious + 0.15 * primary.personality.traditional),
    human: clamp01(0.45 * secondary.personality.friendly + 0.25 * secondary.personality.approachable + 0.15 * primary.personality.friendly + 0.15 * persona.playful),
    technical: clamp01(0.45 * secondary.personality.technical + 0.25 * primary.personality.technical + 0.15 * secondary.personality.modern + 0.15 * persona.minimal),
    creative: clamp01(0.45 * primary.personality.expressive + 0.2 * primary.personality.innovative + 0.2 * secondary.personality.expressive + 0.15 * persona.playful),
  };
  return PERSONALITY_FILTER_IDS.map((id) => ({
    id,
    label: PERSONALITY_FILTER_LABELS[id],
    score: scores[id],
  })).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export function derivePositionings(
  primary: FontRecord,
  secondary: FontRecord,
  persona: PersonalityVector,
  styles: WeightedTag<StyleTag>[],
  industries: IndustrySuitability[],
  personas: WeightedTag<PersonalityFilterId>[],
): WeightedTag<BrandPositioning>[] {
  const p = persona;
  const style = (id: StyleTag) => styles.find((entry) => entry.id === id)?.score ?? 0;
  const industry = (ids: IndustryId[]) => Math.max(0, ...ids.map((id) => industryFitScore(primary, secondary, id)));
  const personality = (id: PersonalityFilterId) => personas.find((entry) => entry.id === id)?.score ?? 0;
  const techIndustry = industry(['technology', 'saas', 'ai', 'fintech', 'banking', 'finance', 'web3', 'consulting']);

  const scores: Record<BrandPositioning, number> = {
    premium: clamp01(0.45 * p.sophisticated + 0.3 * p.elegant + 0.15 * p.serious + 0.1 * p.minimal + (primary.strokeContrast >= 4 ? 0.05 : 0)),
    affordable: clamp01(0.32 * p.approachable + 0.28 * p.friendly + 0.15 * p.playful + 0.15 * p.minimal + 0.1 * p.modern - 0.08 * p.sophisticated + (style('warm') >= 0.65 ? 0.06 : 0) + (style('geometric') >= 0.7 ? 0.03 : 0)),
    enterprise: clamp01(0.25 * p.authoritative + 0.15 * primary.personality.technical + 0.25 * secondary.personality.technical + 0.15 * p.serious + 0.1 * p.minimal + 0.05 * p.modern + (techIndustry >= 0.75 ? 0.05 : 0)),
    consumer: clamp01(0.3 * p.friendly + 0.25 * p.approachable + 0.2 * p.playful + 0.15 * p.modern + 0.1 * p.expressive + (industry(['ecommerce', 'hospitality', 'education', 'gaming']) >= 0.75 ? 0.05 : 0)),
    disruptive: clamp01(0.35 * personality('innovative') + 0.3 * p.experimental + 0.2 * p.expressive + 0.15 * p.modern + (style('experimental') >= 0.72 ? 0.08 : 0) + (primary.proportions === 'extended' || primary.proportions === 'condensed' ? 0.03 : 0)),
  };

  return POSITIONING_IDS.map((id) => ({ id, label: POSITIONING_LABELS[id], score: scores[id] })).sort(
    (a, b) => b.score - a.score || a.id.localeCompare(b.id),
  );
}

/* -------------------------------------------------------------------------- */
/*  Pairing strategies                                                        */
/* -------------------------------------------------------------------------- */

export const STRATEGIES: Record<StrategyInfo['id'], StrategyInfo> = {
  'editorial-serif-sans': {
    id: 'editorial-serif-sans',
    label: 'Editorial serif + neutral sans',
    shortLabel: 'Editorial + functional',
    description: 'A high-contrast serif voice for headlines, held steady by a neutral sans for reading and interface.',
  },
  'modern-classic': {
    id: 'modern-classic',
    label: 'Modern classic',
    shortLabel: 'Modern classic',
    description: 'Display serif authority paired with a clean, contemporary sans — heritage polish without the dust.',
  },
  'display-neutral': {
    id: 'display-neutral',
    label: 'Display sans + neutral sans',
    shortLabel: 'Display + neutral',
    description: 'A wide, futuristic display face sets the tone while a neutral sans handles the reading.',
  },
  'slab-humanist': {
    id: 'slab-humanist',
    label: 'Slab serif + humanist sans',
    shortLabel: 'Slab + humanist',
    description: 'Slab-serif structure gives the system a crisp, engineered edge; the sans body keeps it human and easy to read.',
  },
  'geometric-grotesque': {
    id: 'geometric-grotesque',
    label: 'Geometric + grotesque',
    shortLabel: 'Geometric + grotesque',
    description: 'Geometric shapes bring clarity and optimism up front; a grotesque body adds everyday reading pragmatism.',
  },
  'humanist-grotesque': {
    id: 'humanist-grotesque',
    label: 'Humanist heading + neutral body',
    shortLabel: 'Humanist + neutral',
    description: 'A friendly, humanist sans leads; a neutral text sans does the quiet, dependable work below it.',
  },
  'grotesque-pair': {
    id: 'grotesque-pair',
    label: 'Grotesque + grotesque',
    shortLabel: 'Grotesque pair',
    description: 'Two sans-serifs separated by construction, width and weight rather than category — contrast within one family logic.',
  },
  'expressive-neutral': {
    id: 'expressive-neutral',
    label: 'Expressive + neutral',
    shortLabel: 'Expressive + neutral',
    description: 'A characterful headline voice is balanced by a neutral body sans, letting personality lead without taxing the reader.',
  },
  'soft-serif-sans': {
    id: 'soft-serif-sans',
    label: 'Soft serif + friendly sans',
    shortLabel: 'Soft serif + sans',
    description: 'A warm, contemporary serif sets the tone while a clear, friendly sans keeps the system useful and modern.',
  },
  'reverse-editorial': {
    id: 'reverse-editorial',
    label: 'Grotesque heading + serif body',
    shortLabel: 'Reverse editorial',
    description: 'A contemporary sans takes the headline while a reading serif handles body copy — editorial warmth with a modern, inverse hierarchy.',
  },
  'brutalist-functional': {
    id: 'brutalist-functional',
    label: 'Brutalist display + functional sans',
    shortLabel: 'Display + functional',
    description: 'A loud, high-impact display cut grabs attention; a functional sans takes care of everything that needs to be read.',
  },
  'tech-mono': {
    id: 'tech-mono',
    label: 'Technical monospace pairing',
    shortLabel: 'Technical mono',
    description: 'A monospace face brings code-literate precision to the system, balanced by a practical companion for reading and interface.',
  },
  'serif-serif': {
    id: 'serif-serif',
    label: 'Contrasting serifs',
    shortLabel: 'Serif + serif',
    description: 'Two serifs from different periods: a display voice with strong personality over a sturdier reading serif. Contrast comes from proportion rather than category.',
  },
};

export function selectStrategy(primary: FontRecord, secondary: FontRecord): StrategyInfo {
  const p = primary;
  const s = secondary;
  if (p.category === 'mono' || s.category === 'mono') return STRATEGIES['tech-mono'];

  if (p.category === 'slab' && s.category === 'sans') {
    return p.visualWeight === 'heavy' ? STRATEGIES['brutalist-functional'] : STRATEGIES['slab-humanist'];
  }
  if (p.category === 'serif' && s.category === 'serif') return STRATEGIES['serif-serif'];
  if (p.category === 'sans' && s.category === 'serif') return STRATEGIES['reverse-editorial'];

  if (p.category === 'serif' && s.category === 'sans') {
    if (p.character.includes('warm') || p.classification.toLowerCase().includes('soft')) return STRATEGIES['soft-serif-sans'];
    if (p.id === 'bodoni-moda') return STRATEGIES['modern-classic'];
    return STRATEGIES['editorial-serif-sans'];
  }

  if (p.category === 'display' && s.category === 'sans') {
    if (p.proportions === 'condensed' || p.visualWeight === 'heavy') return STRATEGIES['brutalist-functional'];
    if (p.character.includes('futuristic')) return STRATEGIES['display-neutral'];
    return STRATEGIES['expressive-neutral'];
  }

  if (p.category === 'sans' && s.category === 'sans') {
    if (styleAffinity(p, 'geometric') >= 0.62) return STRATEGIES['geometric-grotesque'];
    if (p.personality.friendly >= 0.58 || p.character.includes('human') || p.character.includes('warm')) return STRATEGIES['humanist-grotesque'];
    if (p.character.includes('expressive') || p.character.includes('curious') || p.character.includes('artistic')) return STRATEGIES['expressive-neutral'];
    return STRATEGIES['grotesque-pair'];
  }

  return STRATEGIES['editorial-serif-sans'];
}

const COMPLEXITY_BASE: Record<StrategyInfo['id'], number> = {
  'editorial-serif-sans': 0.28,
  'modern-classic': 0.46,
  'display-neutral': 0.45,
  'slab-humanist': 0.32,
  'geometric-grotesque': 0.38,
  'humanist-grotesque': 0.3,
  'grotesque-pair': 0.4,
  'expressive-neutral': 0.58,
  'soft-serif-sans': 0.3,
  'reverse-editorial': 0.62,
  'brutalist-functional': 0.64,
  'tech-mono': 0.76,
  'serif-serif': 0.66,
};

export function deriveComplexity(primary: FontRecord, secondary: FontRecord, strategy: StrategyInfo): Complexity {
  let score = COMPLEXITY_BASE[strategy.id];
  if (primary.proportions === 'condensed') score += 0.08;
  if (primary.proportions === 'extended') score += 0.12;
  if (primary.personality.experimental > 0.62) score += 0.08;
  if (primary.visualWeight === 'heavy' && strategy.id !== 'brutalist-functional') score += 0.08;
  if (secondary.category === 'mono' && primary.category !== 'mono') score += 0.16;
  if (primary.category === 'mono' && secondary.category !== 'mono') score += 0.08;
  if (primary.category === 'serif' && secondary.category === 'serif') score += 0.04;
  const value = clamp01(score);
  if (value <= 0.42) return 'safe';
  if (value <= 0.68) return 'balanced';
  return 'experimental';
}

/* -------------------------------------------------------------------------- */
/*  Optional accent typeface                                                  */
/* -------------------------------------------------------------------------- */

export interface AccentChoice {
  font: FontRecord;
  usage: string;
  reason: string;
  italic: boolean;
}

const MONO_ACCENT_USAGE: Record<string, string> = {
  'ibm-plex-mono': 'Eyebrows, data labels and technical asides',
  'jetbrains-mono': 'Code, technical labels and data callouts',
  'space-mono': 'Short expressive labels and eyebrow text',
  'dm-mono': 'Metadata, captions and quiet UI labels',
};

const SERIF_ACCENT_REASON_CONTEXT = 'a controlled italic accent for pull-quotes, editorial asides and emphasis';

export function selectAccent(
  primary: FontRecord,
  secondary: FontRecord,
  industries: IndustrySuitability[],
  styles: WeightedTag<StyleTag>[],
  persona: PersonalityVector,
): AccentChoice | undefined {
  const used = new Set([primary.id, secondary.id]);
  const style = (id: StyleTag) => styles.find((entry) => entry.id === id)?.score ?? 0;
  const industry = (ids: IndustryId[]) => Math.max(0, ...ids.map((id) => industries.find((entry) => entry.id === id)?.score ?? 0));

  const techContext = industry(['technology', 'saas', 'ai', 'web3', 'fintech', 'banking', 'finance', 'consulting']);
  const monoStyle = Math.max(style('swiss'), style('minimal'), style('futuristic'), style('experimental'), style('brutalist'), style('editorial') * 0.93);
  const monoNeed = Math.max(techContext, monoStyle * 0.95);
  const coreTech = industry(['technology', 'saas', 'ai', 'web3', 'fintech']);
  const commerce = industry(['banking', 'finance', 'consulting']);
  const allowMono =
    coreTech >= 0.78 ||
    (commerce >= 0.72 && coreTech >= 0.62) ||
    (style('futuristic') >= 0.74 && coreTech >= 0.66);

  let bestMono: { font: FontRecord; score: number } | undefined;
  const monoPool: { font: FontRecord; score: number }[] = [];
  if (allowMono) {
    for (const font of FONT_DATABASE) {
      if (!font.roles.includes('accent') || used.has(font.id)) continue;
      if (font.category !== 'mono') continue;
      const styleFit = Math.max(
        styleAffinity(font, 'swiss'),
        styleAffinity(font, 'minimal'),
        styleAffinity(font, 'futuristic'),
        styleAffinity(font, 'experimental'),
        styleAffinity(font, 'brutalist'),
        styleAffinity(font, 'editorial'),
        styleAffinity(font, 'contemporary'),
      );
      const industryFit = Math.max(
        ...(['technology', 'saas', 'ai', 'web3', 'fintech', 'banking', 'finance', 'consulting'] as IndustryId[]).map((id) =>
          industryAffinity(font, id),
        ),
      );
      const personaFit = 0.6 * font.personality.technical + 0.2 * font.personality.modern + 0.2 * font.personality.minimal;
      const score = 0.4 * monoNeed + 0.25 * styleFit + 0.2 * industryFit + 0.15 * personaFit;
      monoPool.push({ font, score });
      if (!bestMono || score > bestMono.score) bestMono = { font, score };
    }
  }

  const editorialContext = Math.max(style('editorial'), style('warm'), style('modern-classic') * 0.94);
  const humanContext = industry(['luxury', 'fashion', 'hospitality', 'media', 'creative', 'ecommerce']);
  const allowSerif =
    primary.category !== 'serif' &&
    (editorialContext >= 0.7 || style('warm') >= 0.78 || (style('modern-classic') >= 0.7 && persona.elegant >= 0.58)) &&
    humanContext >= 0.68;

  let bestSerif: { font: FontRecord; score: number } | undefined;
  const serifPool: { font: FontRecord; score: number }[] = [];
  if (allowSerif) {
    for (const font of FONT_DATABASE) {
      if (!font.roles.includes('accent') || !font.hasItalic || used.has(font.id) || font.category !== 'serif') continue;
      const styleFit = Math.max(styleAffinity(font, 'editorial'), styleAffinity(font, 'warm'), styleAffinity(font, 'soft'), styleAffinity(font, 'modern-classic'));
      const humanFit = Math.max(
        ...(['hospitality', 'luxury', 'fashion', 'media', 'creative', 'ecommerce'] as IndustryId[]).map((id) => industryAffinity(font, id)),
      );
      const personaFit = 0.4 * font.personality.elegant + 0.3 * font.personality.expressive + 0.3 * font.personality.sophisticated;
      const score = 0.4 * editorialContext + 0.3 * styleFit + 0.2 * humanFit + 0.1 * personaFit;
      serifPool.push({ font, score });
      if (!bestSerif || score > bestSerif.score) bestSerif = { font, score };
    }
  }

  // Rotate among near-equal accents so one mono or italic serif does not
  // become the house default for every system.
  const rotate = (pool: { font: FontRecord; score: number }[], best: { font: FontRecord; score: number }) => {
    const close = pool.filter((entry) => entry.score >= best.score - 0.03).sort((a, b) => a.font.id.localeCompare(b.font.id));
    if (close.length === 0) return best.font;
    let h = 2166136261;
    const key = `${primary.id}|${secondary.id}|accent`;
    for (let i = 0; i < key.length; i += 1) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return close[(h >>> 0) % close.length].font;
  };
  const monoPick = bestMono ? rotate(monoPool, bestMono) : undefined;
  const serifPick = bestSerif ? rotate(serifPool, bestSerif) : undefined;
  bestMono = bestMono && monoPick ? { font: monoPick, score: bestMono.score } : undefined;
  bestSerif = bestSerif && serifPick ? { font: serifPick, score: bestSerif.score } : undefined;

  let choice: AccentChoice | undefined;
  if (bestMono && bestSerif) {
    const preferMono = techContext >= 0.72 || style('futuristic') >= 0.72 || monoStyle > editorialContext + 0.05;
    choice = preferMono
      ? {
          font: bestMono.font,
          usage: MONO_ACCENT_USAGE[bestMono.font.id] ?? 'Labels, metadata and technical asides',
          reason: `${bestMono.font.family} adds a functional third voice for labels, data and technical asides — a precise counterpoint that supports the headline without competing with it.`,
          italic: false,
        }
      : {
          font: bestSerif.font,
          usage: 'Pull-quotes, editorial asides and italic emphasis',
          reason: `${bestSerif.font.family} Italic adds ${SERIF_ACCENT_REASON_CONTEXT}. It is optional: use it for emphasis and editorial texture, never for body copy.`,
          italic: true,
        };
  } else if (bestMono) {
    choice = {
      font: bestMono.font,
      usage: MONO_ACCENT_USAGE[bestMono.font.id] ?? 'Labels, metadata and technical asides',
      reason: `${bestMono.font.family} adds a functional third voice for labels, data and technical asides — a precise counterpoint that supports the headline without competing with it.`,
      italic: false,
    };
  } else if (bestSerif) {
    choice = {
      font: bestSerif.font,
      usage: 'Pull-quotes, editorial asides and italic emphasis',
      reason: `${bestSerif.font.family} Italic adds ${SERIF_ACCENT_REASON_CONTEXT}. It is optional: use it for emphasis and editorial texture, never for body copy.`,
      italic: true,
    };
  }
  return choice;
}

export function displayBand(score: number): string {
  return scoreBand(score);
}

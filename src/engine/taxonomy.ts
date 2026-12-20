import type {
  BrandPositioning,
  ClassificationFilter,
  Complexity,
  FitTier,
  IndustryId,
  MoodId,
  PersonalityFilterId,
  ScoreBand,
  ScoreComponentKey,
  StyleTag,
} from './types';

export const INDUSTRY_LABELS: Record<IndustryId, string> = {
  technology: 'Technology',
  saas: 'SaaS',
  ai: 'AI & Machine Learning',
  fintech: 'Fintech',
  banking: 'Banking',
  finance: 'Finance',
  web3: 'Web3',
  healthcare: 'Healthcare',
  education: 'Education',
  fashion: 'Fashion',
  luxury: 'Luxury',
  ecommerce: 'E-commerce',
  gaming: 'Gaming',
  consulting: 'Consulting',
  creative: 'Creative Agencies',
  hospitality: 'Hospitality',
  media: 'Media',
  realestate: 'Real Estate',
};

export const MOOD_LABELS: Record<MoodId, string> = {
  trustworthy: 'Trustworthy',
  bold: 'Bold',
  elegant: 'Elegant',
  playful: 'Playful',
  serious: 'Serious',
  friendly: 'Friendly',
  minimal: 'Minimal',
  sophisticated: 'Sophisticated',
};

export const STYLE_LABELS: Record<StyleTag, string> = {
  editorial: 'Editorial',
  geometric: 'Geometric',
  minimal: 'Minimal',
  brutalist: 'Brutalist',
  classic: 'Classic',
  contemporary: 'Contemporary',
  futuristic: 'Futuristic',
  experimental: 'Experimental',
  swiss: 'Swiss-inspired',
  'modern-classic': 'Modern Classic',
  warm: 'Warm',
  soft: 'Soft',
};

export const POSITIONING_LABELS: Record<BrandPositioning, string> = {
  premium: 'Premium',
  affordable: 'Affordable',
  enterprise: 'Enterprise',
  consumer: 'Consumer',
  disruptive: 'Disruptive',
};

export const CLASSIFICATION_FILTER_LABELS: Record<ClassificationFilter, string> = {
  serif: 'Serif',
  sans: 'Sans-serif',
  display: 'Display',
  monospace: 'Monospace',
  mixed: 'Mixed',
};

export const PERSONALITY_FILTER_LABELS: Record<PersonalityFilterId, string> = {
  innovative: 'Innovative',
  authoritative: 'Authoritative',
  human: 'Human',
  technical: 'Technical',
  creative: 'Creative',
};

export const COMPLEXITY_LABELS: Record<Complexity, string> = {
  safe: 'Safe',
  balanced: 'Balanced',
  experimental: 'Experimental',
};

export const COMPLEXITY_DESCRIPTIONS: Record<Complexity, string> = {
  safe: 'A proven, easy-to-deploy relationship with broad readability.',
  balanced: 'A clear point of view with enough contrast to stay useful everywhere.',
  experimental: 'A more expressive relationship for brands that want the type to lead.',
};

export const FIT_LABELS: Record<FitTier, string> = {
  strong: 'Strong fit',
  good: 'Good fit',
  experimental: 'Experimental fit',
};

export const COMPONENT_LABELS: Record<ScoreComponentKey, string> = {
  brandPersonality: 'Brand personality',
  visualCompatibility: 'Visual compatibility',
  hierarchyAndContrast: 'Contrast & hierarchy',
  readability: 'Readability',
  technicalCompatibility: 'Technical fit',
  versatility: 'Versatility',
};

export const SCORE_BAND_LABELS: Record<number, string> = {
  0: 'Directional weighted index — an editorial aid, not a scientific measurement.',
};

export function scoreBand(score: number): ScoreBand {
  if (score >= 0.88) return 'Exceptional';
  if (score >= 0.78) return 'Strong';
  if (score >= 0.68) return 'Good';
  return 'Fair';
}

export const SUBSET_LABELS: Record<string, string> = {
  latin: 'Latin',
  'latin-ext': 'Latin Extended',
  cyrillic: 'Cyrillic',
  'cyrillic-ext': 'Cyrillic Extended',
  greek: 'Greek',
  'greek-ext': 'Greek Extended',
  vietnamese: 'Vietnamese',
  devanagari: 'Devanagari',
  hebrew: 'Hebrew',
  arabic: 'Arabic',
  math: 'Mathematical symbols',
  symbols: 'Symbols',
};

export const WEIGHT_NAMES: Record<number, string> = {
  100: 'Thin',
  200: 'ExtraLight',
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'SemiBold',
  700: 'Bold',
  800: 'ExtraBold',
  900: 'Black',
  1000: 'ExtraBlack',
};

export const ALL_FILTER_LABELS: Record<string, string> = {
  ...INDUSTRY_LABELS,
  ...MOOD_LABELS,
  ...STYLE_LABELS,
  ...POSITIONING_LABELS,
  ...CLASSIFICATION_FILTER_LABELS,
  ...PERSONALITY_FILTER_LABELS,
  ...COMPLEXITY_LABELS,
};

export const STYLE_SHORT_LABELS: Partial<Record<StyleTag, string>> = {
  'modern-classic': 'Modern Classic',
  swiss: 'Swiss-inspired',
};

export function humanizeWeight(weight: number): string {
  return WEIGHT_NAMES[weight] ? `${weight} ${WEIGHT_NAMES[weight]}` : `${weight}`;
}

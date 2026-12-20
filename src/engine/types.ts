/* -------------------------------------------------------------------------- */
/*  Taxonomy                                                                  */
/* -------------------------------------------------------------------------- */

export const INDUSTRY_IDS = [
  'technology',
  'saas',
  'ai',
  'fintech',
  'banking',
  'finance',
  'web3',
  'healthcare',
  'education',
  'fashion',
  'luxury',
  'ecommerce',
  'gaming',
  'consulting',
  'creative',
  'hospitality',
  'media',
  'realestate',
] as const;
export type IndustryId = (typeof INDUSTRY_IDS)[number];

export const PERSONALITY_DIMENSIONS = [
  'modern',
  'traditional',
  'elegant',
  'authoritative',
  'friendly',
  'technical',
  'playful',
  'sophisticated',
  'minimal',
  'expressive',
  'approachable',
  'innovative',
  'serious',
  'experimental',
] as const;
export type PersonalityDimension = (typeof PERSONALITY_DIMENSIONS)[number];
export type PersonalityVector = Record<PersonalityDimension, number>;

export const MOOD_IDS = [
  'trustworthy',
  'bold',
  'elegant',
  'playful',
  'serious',
  'friendly',
  'minimal',
  'sophisticated',
] as const;
export type MoodId = (typeof MOOD_IDS)[number];

export const STYLE_TAG_IDS = [
  'editorial',
  'geometric',
  'minimal',
  'brutalist',
  'classic',
  'contemporary',
  'futuristic',
  'experimental',
  'swiss',
  'modern-classic',
  'warm',
  'soft',
] as const;
export type StyleTag = (typeof STYLE_TAG_IDS)[number];

export const POSITIONING_IDS = [
  'premium',
  'affordable',
  'enterprise',
  'consumer',
  'disruptive',
] as const;
export type BrandPositioning = (typeof POSITIONING_IDS)[number];

export const CLASSIFICATION_FILTER_IDS = [
  'serif',
  'sans',
  'display',
  'monospace',
  'mixed',
] as const;
export type ClassificationFilter = (typeof CLASSIFICATION_FILTER_IDS)[number];

export const PERSONALITY_FILTER_IDS = [
  'innovative',
  'authoritative',
  'human',
  'technical',
  'creative',
] as const;
export type PersonalityFilterId = (typeof PERSONALITY_FILTER_IDS)[number];

export const COMPLEXITY_IDS = ['safe', 'balanced', 'experimental'] as const;
export type Complexity = (typeof COMPLEXITY_IDS)[number];

export type FitTier = 'strong' | 'good' | 'experimental';
export type FontCategory = 'serif' | 'sans' | 'slab' | 'display' | 'mono';
export type FontRole = 'heading' | 'body' | 'ui' | 'accent';
export type FontStyle = 'normal' | 'italic';

/* -------------------------------------------------------------------------- */
/*  Official, verified metadata (auto-generated)                              */
/* -------------------------------------------------------------------------- */

export interface FontAxis {
  tag: string;
  min: number;
  max: number;
  defaultValue: number;
}

export interface LicenseRecord {
  id: 'OFL-1.1' | 'Apache-2.0';
  name: string;
  commercialUse: true;
  url: string;
}

export interface OfficialFontMetadata {
  id: string;
  family: string;
  googleCategory: string;
  designers: string[];
  subsets: string[];
  weights: number[];
  styles: FontStyle[];
  hasItalic: boolean;
  axes: FontAxis[];
  variable: boolean;
  license: LicenseRecord;
  source: {
    specimen: string;
    repository: string;
  };
  webFormats: string[];
  dateAdded: string | null;
  lastModified: string;
}

/* -------------------------------------------------------------------------- */
/*  Curated editorial profiles                                                */
/* -------------------------------------------------------------------------- */

export interface CuratedFontProfile {
  id: string;
  category: FontCategory;
  classification: string;
  roles: FontRole[];
  /** 1 = very low contrast, 5 = very high stroke contrast. Editorial calibration. */
  strokeContrast: 1 | 2 | 3 | 4 | 5;
  xHeight: 'low' | 'medium' | 'high';
  proportions: 'condensed' | 'normal' | 'extended';
  letterforms: string[];
  visualWeight: 'light' | 'regular' | 'medium' | 'bold' | 'heavy' | 'flexible';
  character: string[];
  summary: string;
  /** 0–100 editorial calibration across 14 dimensions. Directional, not scientific. */
  personality: PersonalityVector;
  /** Industry affinity 0–1. Unlisted industries inherit a low baseline. */
  industries: Partial<Record<IndustryId, number>>;
  /** Visual style affinity 0–1. */
  styleAffinity: Partial<Record<StyleTag, number>>;
  recommendedUsage: string[];
  avoid?: string[];
  pairingNote?: {
    heading?: string;
    body?: string;
    accent?: string;
  };
}

export interface FontRecord extends Omit<OfficialFontMetadata, 'styles'> {
  category: FontCategory;
  classification: string;
  roles: FontRole[];
  rolesLabel: string;
  fontStyles: FontStyle[];
  strokeContrast: 1 | 2 | 3 | 4 | 5;
  xHeight: 'low' | 'medium' | 'high';
  proportions: 'condensed' | 'normal' | 'extended';
  letterforms: string[];
  visualWeight: CuratedFontProfile['visualWeight'];
  character: string[];
  summary: string;
  personality: PersonalityVector;
  industries: Partial<Record<IndustryId, number>>;
  styleAffinity: Partial<Record<StyleTag, number>>;
  recommendedUsage: string[];
  avoid: string[];
  pairingNote: NonNullable<CuratedFontProfile['pairingNote']>;
  stack: string;
  /** Human-readable language coverage inferred from Google Fonts subsets. */
  coverage: string[];
}

/* -------------------------------------------------------------------------- */
/*  Pairing engine                                                            */
/* -------------------------------------------------------------------------- */

export const SCORE_COMPONENT_KEYS = [
  'brandPersonality',
  'visualCompatibility',
  'hierarchyAndContrast',
  'readability',
  'technicalCompatibility',
  'versatility',
] as const;
export type ScoreComponentKey = (typeof SCORE_COMPONENT_KEYS)[number];

export type ScoringWeights = Record<ScoreComponentKey, number>;

export type ScoreBand = 'Exceptional' | 'Strong' | 'Good' | 'Fair';

export interface ComponentAssessment {
  key: ScoreComponentKey;
  label: string;
  weight: number;
  /** 0–1 normalized component score. */
  score: number;
  band: ScoreBand;
  reason: string;
}

export interface StrategyInfo {
  id:
    | 'editorial-serif-sans'
    | 'modern-classic'
    | 'display-neutral'
    | 'slab-humanist'
    | 'geometric-grotesque'
    | 'humanist-grotesque'
    | 'expressive-neutral'
    | 'tech-mono'
    | 'serif-serif'
    | 'reverse-editorial'
    | 'soft-serif-sans'
    | 'brutalist-functional'
    | 'grotesque-pair';
  label: string;
  shortLabel: string;
  description: string;
}

export interface IndustrySuitability {
  id: IndustryId;
  label: string;
  fit: FitTier;
  score: number;
  reason: string;
}

export interface WeightedTag<T extends string> {
  id: T;
  label: string;
  score: number;
}

export interface SystemTags {
  industries: IndustrySuitability[];
  moods: WeightedTag<MoodId>[];
  personalities: WeightedTag<PersonalityFilterId>[];
  styles: WeightedTag<StyleTag>[];
  positionings: WeightedTag<BrandPositioning>[];
}

export interface PairEvaluation {
  pairId: string;
  primary: FontRecord;
  secondary: FontRecord;
  strategy: StrategyInfo;
  complexity: Complexity;
  total: number;
  index: number;
  components: ComponentAssessment[];
  persona: PersonalityVector;
  tags: SystemTags;
  coherence: number;
  accentId?: string;
  primaryIndustry: IndustryId;
  fit: FitTier;
  lead: string;
  body: string;
  points: string[];
}

/* -------------------------------------------------------------------------- */
/*  Typography system output                                                  */
/* -------------------------------------------------------------------------- */

export type HierarchyTokenId =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'bodyLarge'
  | 'body'
  | 'bodySmall'
  | 'caption'
  | 'button'
  | 'label';

export interface HierarchyToken {
  id: HierarchyTokenId;
  label: string;
  fontRole: 'primary' | 'secondary' | 'accent';
  family: string;
  weight: number;
  /** Smallest (mobile) and largest (desktop) pixel sizes from the fluid clamp. */
  minPx: number;
  maxPx: number;
  fluidSize: string;
  lineHeight: number;
  letterSpacing: string;
  textTransform: 'none' | 'uppercase';
  usage: string;
  sample: string;
}

export interface SpecimenCopy {
  brandName: string;
  nav: string[];
  eyebrow: string;
  headline: string;
  subheadline: string;
  body: string;
  primaryCta: string;
  secondaryCta: string;
  statValue: string;
  statLabel: string;
  caption: string;
}

export interface SpecimenPalette {
  ink: string;
  paper: string;
  surface: string;
  accent: string;
  accentSoft: string;
  muted: string;
  border: string;
}

export interface ExploreFilters {
  industries: IndustryId[];
  moods: MoodId[];
  styles: StyleTag[];
  positionings: BrandPositioning[];
  classifications: ClassificationFilter[];
  personalities: PersonalityFilterId[];
  complexities: Complexity[];
}

export interface ActiveFilterChip {
  group: keyof ExploreFilters;
  value: string;
  label: string;
}

export interface FilterGroupMatch {
  matched: boolean;
  strength: number;
}

export interface FilterMatchResult {
  exact: boolean;
  matchedGroups: number;
  totalGroups: number;
  missing: string[];
  groupScores: string[];
  groups: Partial<Record<keyof ExploreFilters, FilterGroupMatch>>;
  strength: number;
  matchedSoft: number;
  selectedSoft: number;
}

export interface GeneratedSystem {
  id: string;
  sequence: number;
  seed: number;
  primary: FontRecord;
  secondary: FontRecord;
  accent?: FontRecord;
  accentUse?: {
    usage: string;
    reason: string;
    italic?: boolean;
  };
  strategy: StrategyInfo;
  complexity: Complexity;
  fit: FitTier;
  fitLabel: string;
  /** Weighted, directional 0–100 index. Rounded for export; not a scientific measure. */
  index: number;
  evaluation: {
    total: number;
    weights: ScoringWeights;
    components: ComponentAssessment[];
    coherence: number;
  };
  tags: SystemTags;
  persona: PersonalityVector;
  explanation: {
    lead: string;
    body: string;
    points: string[];
  };
  brandDirection: string;
  hierarchy: HierarchyToken[];
  scale: {
    basePx: number;
    ratio: number;
  };
  copy: SpecimenCopy;
  palette: SpecimenPalette;
  generatedAt: string;
  filtersApplied: ExploreFilters;
  matchQuality: 'exact' | 'close' | 'relaxed';
  relaxedFilters: string[];
  candidatesConsidered: number;
}

/* -------------------------------------------------------------------------- */
/*  Persistence                                                               */
/* -------------------------------------------------------------------------- */

export interface SavedSystem {
  id: string;
  system: GeneratedSystem;
  savedAt: number;
  collectionIds: string[];
}

export interface Collection {
  id: string;
  name: string;
  createdAt: number;
  builtIn: boolean;
}

export interface HistoryEntry {
  system: GeneratedSystem;
  generatedAt: number;
}

export interface LibraryState {
  collections: Collection[];
  saved: SavedSystem[];
}

export interface GenerationRequest {
  filters: ExploreFilters;
  /** Display sequence number; defaults to the seed. */
  sequence?: number;
  /** Most recent first. Used to suppress repeats and balance font usage. */
  recentPairIds: string[];
  /** Fonts used in recent generations, most recent first. */
  recentFontIds: string[];
  /** Strategies used in recent generations, most recent first. */
  recentStrategyIds: string[];
  /** Brand personas of recent generations, most recent first. */
  recentPersonas?: PersonalityVector[];
  /** Monotonic seed; the engine is deterministic for a given request + seed. */
  seed: number;
  weights?: Partial<ScoringWeights>;
  /** Override the system clock for deterministic tests/exports. */
  now?: string;
}

export interface CandidateSearchResult {
  evaluation: PairEvaluation;
  exact: boolean;
  match: FilterMatchResult;
  matchQuality: 'exact' | 'close' | 'relaxed';
  relaxedFilters: string[];
  rankScore: number;
  /** Number of compatible candidates considered at the winning tier. */
  considered: number;
  tier: number;
}

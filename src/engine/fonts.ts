import { OFFICIAL_FONT_METADATA } from './data/officialMetadata';
import { CURATED_PROFILES } from './data/profiles';
import { SUBSET_LABELS } from './taxonomy';
import type {
  CuratedFontProfile,
  FontCategory,
  FontRecord,
  FontRole,
  IndustryId,
  OfficialFontMetadata,
  StyleTag,
} from './types';
import { INDUSTRY_IDS, STYLE_TAG_IDS } from './types';

const CATEGORY_INDUSTRY_BASELINE: Record<FontCategory, Record<IndustryId, number>> = {
  serif: { technology: 0.42, saas: 0.42, ai: 0.36, fintech: 0.55, banking: 0.68, finance: 0.65, web3: 0.34, healthcare: 0.56, education: 0.68, fashion: 0.62, luxury: 0.68, ecommerce: 0.48, gaming: 0.33, consulting: 0.58, creative: 0.62, hospitality: 0.62, media: 0.6, realestate: 0.62 },
  sans: { technology: 0.6, saas: 0.6, ai: 0.56, fintech: 0.62, banking: 0.62, finance: 0.6, web3: 0.5, healthcare: 0.6, education: 0.56, fashion: 0.5, luxury: 0.46, ecommerce: 0.6, gaming: 0.54, consulting: 0.6, creative: 0.56, hospitality: 0.54, media: 0.56, realestate: 0.56 },
  slab: { technology: 0.54, saas: 0.52, ai: 0.42, fintech: 0.56, banking: 0.6, finance: 0.56, web3: 0.44, healthcare: 0.54, education: 0.6, fashion: 0.4, luxury: 0.44, ecommerce: 0.58, gaming: 0.56, consulting: 0.56, creative: 0.54, hospitality: 0.56, media: 0.56, realestate: 0.6 },
  display: { technology: 0.4, saas: 0.38, ai: 0.36, fintech: 0.38, banking: 0.34, finance: 0.36, web3: 0.42, healthcare: 0.32, education: 0.42, fashion: 0.48, luxury: 0.42, ecommerce: 0.5, gaming: 0.62, consulting: 0.34, creative: 0.56, hospitality: 0.44, media: 0.54, realestate: 0.32 },
  mono: { technology: 0.72, saas: 0.66, ai: 0.68, fintech: 0.64, banking: 0.48, finance: 0.54, web3: 0.68, healthcare: 0.46, education: 0.52, fashion: 0.3, luxury: 0.28, ecommerce: 0.42, gaming: 0.58, consulting: 0.48, creative: 0.52, hospitality: 0.34, media: 0.48, realestate: 0.38 },
};

const CATEGORY_STYLE_BASELINE: Record<FontCategory, Record<StyleTag, number>> = {
  serif: { editorial: 0.45, geometric: 0.15, minimal: 0.25, brutalist: 0.05, classic: 0.5, contemporary: 0.3, futuristic: 0.05, experimental: 0.15, swiss: 0.1, 'modern-classic': 0.4, warm: 0.35, soft: 0.3 },
  sans: { editorial: 0.15, geometric: 0.35, minimal: 0.5, brutalist: 0.08, classic: 0.1, contemporary: 0.5, futuristic: 0.2, experimental: 0.15, swiss: 0.4, 'modern-classic': 0.12, warm: 0.2, soft: 0.25 },
  slab: { editorial: 0.35, geometric: 0.25, minimal: 0.25, brutalist: 0.12, classic: 0.25, contemporary: 0.45, futuristic: 0.1, experimental: 0.15, swiss: 0.15, 'modern-classic': 0.15, warm: 0.4, soft: 0.3 },
  display: { editorial: 0.35, geometric: 0.2, minimal: 0.15, brutalist: 0.2, classic: 0.1, contemporary: 0.4, futuristic: 0.3, experimental: 0.4, swiss: 0.1, 'modern-classic': 0.1, warm: 0.15, soft: 0.1 },
  mono: { editorial: 0.2, geometric: 0.2, minimal: 0.5, brutalist: 0.15, classic: 0.05, contemporary: 0.5, futuristic: 0.35, experimental: 0.3, swiss: 0.4, 'modern-classic': 0.05, warm: 0.05, soft: 0.05 },
};

const ROLE_LABELS: Record<FontRole, string> = {
  heading: 'Display & headings',
  body: 'Body & reading',
  ui: 'Interface',
  accent: 'Accents & labels',
};

const CATEGORY_STACK_FALLBACK: Record<FontCategory, string> = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  slab: 'Rockwell, "Roboto Slab", Georgia, serif',
  display: '"Arial Black", Impact, sans-serif',
  mono: 'ui-monospace, "SFMono-Regular", Consolas, monospace',
};

const SUBSET_ORDER = [
  'latin', 'latin-ext', 'cyrillic', 'cyrillic-ext', 'greek', 'greek-ext', 'vietnamese',
  'devanagari', 'hebrew', 'arabic', 'math', 'symbols',
];

function coverageFromSubsets(subsets: string[]): string[] {
  return SUBSET_ORDER.filter((subset) => subsets.includes(subset)).map((subset) => SUBSET_LABELS[subset] ?? subset);
}

function buildRecord(official: OfficialFontMetadata, profile: CuratedFontProfile): FontRecord {
  return {
    id: official.id,
    family: official.family,
    googleCategory: official.googleCategory,
    designers: official.designers,
    subsets: official.subsets,
    weights: official.weights,
    hasItalic: official.hasItalic,
    axes: official.axes,
    variable: official.variable,
    license: official.license,
    source: official.source,
    webFormats: official.webFormats,
    dateAdded: official.dateAdded,
    lastModified: official.lastModified,
    category: profile.category,
    classification: profile.classification,
    roles: profile.roles,
    rolesLabel: profile.roles.map((role) => ROLE_LABELS[role]).join(' · '),
    fontStyles: official.styles,
    strokeContrast: profile.strokeContrast,
    xHeight: profile.xHeight,
    proportions: profile.proportions,
    letterforms: profile.letterforms,
    visualWeight: profile.visualWeight,
    character: profile.character,
    summary: profile.summary,
    personality: profile.personality,
    industries: profile.industries,
    styleAffinity: profile.styleAffinity,
    recommendedUsage: profile.recommendedUsage,
    avoid: profile.avoid ?? [],
    pairingNote: profile.pairingNote ?? {},
    stack: `"${official.family}", ${CATEGORY_STACK_FALLBACK[profile.category]}`,
    coverage: coverageFromSubsets(official.subsets),
  };
}

function buildFontDatabase(): FontRecord[] {
  const profileById = new Map(CURATED_PROFILES.map((profile) => [profile.id, profile]));
  const records = OFFICIAL_FONT_METADATA.map((official) => {
    const profile = profileById.get(official.id);
    if (!profile) throw new Error(`Missing curated profile for verified font ${official.family}`);
    return buildRecord(official, profile as CuratedFontProfile);
  });
  if (records.length !== CURATED_PROFILES.length) {
    throw new Error('Font database mismatch between official metadata and curated profiles.');
  }
  const seen = new Set<string>();
  for (const record of records) {
    if (seen.has(record.id)) throw new Error(`Duplicate font id: ${record.id}`);
    seen.add(record.id);
  }
  return records;
}

/** 52 real, verified typefaces: official metadata merged with curated profiles. */
export const FONT_DATABASE: readonly FontRecord[] = buildFontDatabase();

const FONT_BY_ID = new Map(FONT_DATABASE.map((font) => [font.id, font]));

export function getFont(id: string): FontRecord {
  const font = FONT_BY_ID.get(id);
  if (!font) throw new Error(`Unknown font id: ${id}`);
  return font;
}

export function industryAffinity(font: FontRecord, industry: IndustryId): number {
  return font.industries[industry] ?? CATEGORY_INDUSTRY_BASELINE[font.category][industry];
}

export function styleAffinity(font: FontRecord, style: StyleTag): number {
  return font.styleAffinity[style] ?? CATEGORY_STYLE_BASELINE[font.category][style];
}

export function categoryLabel(category: FontCategory): string {
  return {
    serif: 'Serif',
    sans: 'Sans-serif',
    slab: 'Slab serif',
    display: 'Display',
    mono: 'Monospace',
  }[category];
}

/** Human-readable list of supported languages/scripts from verified subsets. */
export function fontCoverage(font: FontRecord): string[] {
  return font.coverage;
}

export const FONT_CATEGORY_STACKS = CATEGORY_STACK_FALLBACK;

/** Used for validation in tests: every industry + style must resolve for every font. */
export const FONT_BASELINES = {
  industries: CATEGORY_INDUSTRY_BASELINE,
  styles: CATEGORY_STYLE_BASELINE,
};

export const ALL_INDUSTRY_IDS = INDUSTRY_IDS;
export const ALL_STYLE_TAGS = STYLE_TAG_IDS;

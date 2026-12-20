import type {
  Complexity,
  FontRecord,
  HierarchyToken,
  HierarchyTokenId,
  PersonalityVector,
  SpecimenCopy,
  StyleTag,
  WeightedTag,
} from './types';

export interface ScaleInput {
  primary: FontRecord;
  secondary: FontRecord;
  accent?: FontRecord;
  accentItalic?: boolean;
  styleScores: WeightedTag<StyleTag>[];
  persona: PersonalityVector;
  complexity: Complexity;
  copy: SpecimenCopy;
}

export interface ScaleResult {
  tokens: HierarchyToken[];
  scale: { basePx: number; ratio: number };
}

/** Picks the supported weight closest to the recommended target. Never invents a weight. */
export function nearestSupportedWeight(font: Pick<FontRecord, 'weights'>, target: number): number {
  let best = font.weights[0];
  for (const weight of font.weights) {
    const distance = Math.abs(weight - target);
    const bestDistance = Math.abs(best - target);
    if (distance < bestDistance || (distance === bestDistance && weight < best)) best = weight;
  }
  return best;
}

function fmt(value: number, digits = 3): string {
  return String(Number(value.toFixed(digits)));
}

export function pxToRem(px: number): string {
  return `${fmt(px / 16, 4)}rem`;
}

/** Builds a fluid clamp that hits `minPx` at 375px and `maxPx` at 1440px. */
export function fluidSize(minPx: number, maxPx: number): string {
  if (minPx === maxPx) return pxToRem(minPx);
  const slope = (maxPx - minPx) / (1440 - 375);
  const slopeVw = slope * 100;
  const interceptRem = (minPx - slope * 375) / 16;
  const sign = interceptRem >= 0 ? '+' : '-';
  return `clamp(${pxToRem(minPx)}, ${fmt(interceptRem, 4)}rem ${sign} ${fmt(Math.abs(slopeVw), 3)}vw, ${pxToRem(maxPx)})`;
}

function trackingEm(value: number): string {
  const rounded = Number(value.toFixed(3));
  return rounded === 0 ? '0em' : `${rounded}em`;
}

function headingTightness(font: FontRecord): number {
  if (font.category === 'sans') return 1;
  if (font.category === 'display') return font.proportions === 'extended' ? 0.8 : font.proportions === 'condensed' ? 0.35 : 0.6;
  if (font.category === 'serif') return font.proportions === 'condensed' ? 0.4 : 0.6;
  if (font.category === 'slab') return 0.5;
  return 0.9;
}

function displayLineHeight(primary: FontRecord): number {
  if (primary.visualWeight === 'heavy') return 0.92;
  if (primary.category === 'serif') return primary.strokeContrast >= 4 ? 0.98 : 1.02;
  if (primary.category === 'display') return 0.96;
  if (primary.category === 'slab') return 0.98;
  if (primary.category === 'mono') return 1.04;
  return 1;
}

function h1LineHeight(primary: FontRecord): number {
  if (primary.visualWeight === 'heavy') return 0.98;
  if (primary.category === 'serif') return 1.05;
  if (primary.category === 'sans') return 1.04;
  if (primary.category === 'slab') return 1.07;
  if (primary.category === 'mono') return 1.08;
  return 1.02;
}

function fixed(minPx: number, maxPx = minPx): { minPx: number; maxPx: number; fluidSize: string } {
  return { minPx, maxPx, fluidSize: fluidSize(minPx, maxPx) };
}

function fluid(minPx: number, maxPx: number): { minPx: number; maxPx: number; fluidSize: string } {
  return { minPx, maxPx, fluidSize: fluidSize(minPx, maxPx) };
}

function pickRatio(input: ScaleInput): number {
  const style = (id: StyleTag) => input.styleScores.find((entry) => entry.id === id)?.score ?? 0;
  const { primary, persona, complexity } = input;
  const expressive =
    primary.category === 'mono' ||
    style('experimental') >= 0.55 ||
    style('brutalist') >= 0.5 ||
    style('futuristic') >= 0.7 ||
    (primary.category === 'display' && primary.proportions === 'extended');
  if (complexity === 'experimental' && expressive) return 1.414;
  const editorial =
    style('editorial') >= 0.68 ||
    style('modern-classic') >= 0.65 ||
    (primary.category === 'serif' && primary.strokeContrast >= 4) ||
    persona.elegant + persona.sophisticated >= 1.38;
  if (editorial) return 1.333;
  return 1.25;
}

export function generateHierarchy(input: ScaleInput): ScaleResult {
  const { primary, secondary, accent, copy } = input;
  const basePx = 16;
  const ratio = pickRatio(input);
  const h3Px = Math.round(Math.max(24, basePx * ratio ** 2));
  const h2Px = Math.round(Math.max(30, basePx * ratio ** 3));
  const h1Px = Math.round(Math.max(44, basePx * ratio ** 4));
  const displayPx = Math.round(Math.min(104, Math.max(72, h1Px * 1.66)));

  const displayMin = Math.max(40, Math.round(displayPx * 0.52));
  const h1Min = Math.max(32, Math.round(h1Px * 0.68));
  const h2Min = Math.max(26, Math.round(h2Px * 0.78));
  const h3Min = Math.max(20, Math.round(h3Px * 0.86));

  const tightness = headingTightness(primary);
  const displayWeight = nearestSupportedWeight(primary, primary.visualWeight === 'light' ? 600 : 700);
  const h1Weight = nearestSupportedWeight(primary, 700);
  const h2Weight = nearestSupportedWeight(primary, 600);
  const h3Weight = nearestSupportedWeight(primary, primary.weights.includes(600) ? 600 : 500);
  const bodyWeight = nearestSupportedWeight(secondary, 400);
  const captionWeight = nearestSupportedWeight(secondary, 500);
  const buttonWeight = nearestSupportedWeight(secondary, 600);
  const labelFont = accent && accent.category === 'mono' ? accent : secondary;
  const labelWeight = nearestSupportedWeight(labelFont, labelFont.category === 'mono' ? 500 : 600);
  const labelRole: HierarchyToken['fontRole'] = accent && accent.category === 'mono' ? 'accent' : 'secondary';

  const bodyLineHeight = secondary.category === 'serif' || secondary.category === 'slab' ? 1.62 : secondary.category === 'mono' ? 1.55 : 1.58;

  const bodyTokens: Omit<HierarchyToken, 'lineHeight' | 'letterSpacing'>[] = [
    {
      id: 'bodyLarge', label: 'Body Large', fontRole: 'secondary', family: secondary.family, weight: bodyWeight,
      ...fluid(18, 20), textTransform: 'none',
      usage: 'Intro paragraphs and lead summaries.', sample: copy.body,
    },
    {
      id: 'body', label: 'Body Regular', fontRole: 'secondary', family: secondary.family, weight: bodyWeight,
      ...fixed(16), textTransform: 'none',
      usage: 'Default reading size for long-form copy.', sample: copy.body,
    },
    {
      id: 'bodySmall', label: 'Body Small', fontRole: 'secondary', family: secondary.family, weight: bodyWeight,
      ...fixed(14), textTransform: 'none',
      usage: 'Secondary descriptions, dense UI and supporting detail.', sample: copy.caption,
    },
    {
      id: 'caption', label: 'Caption', fontRole: 'secondary', family: secondary.family, weight: captionWeight,
      ...fixed(12), textTransform: 'none',
      usage: 'Image captions, metadata and supporting notes.', sample: copy.caption,
    },
    {
      id: 'button', label: 'Button', fontRole: 'secondary', family: secondary.family, weight: buttonWeight,
      ...fixed(15), textTransform: 'none',
      usage: 'Primary and secondary actions; write in sentence case.', sample: copy.primaryCta,
    },
    {
      id: 'label', label: 'Label', fontRole: labelRole, family: labelFont.family, weight: labelWeight,
      ...fixed(11), textTransform: 'uppercase',
      usage: 'Eyebrows, tags and field labels; set uppercase with generous tracking.', sample: copy.eyebrow,
    },
  ];

  const bodyLookup: Record<string, { lineHeight: number; letterSpacing: string }> = {
    bodyLarge: { lineHeight: Number((bodyLineHeight - 0.03).toFixed(2)), letterSpacing: '0em' },
    body: { lineHeight: Number(bodyLineHeight.toFixed(2)), letterSpacing: '0em' },
    bodySmall: { lineHeight: 1.55, letterSpacing: '0.002em' },
    caption: { lineHeight: 1.45, letterSpacing: '0.012em' },
    button: { lineHeight: 1.15, letterSpacing: '0.01em' },
    label: { lineHeight: 1.3, letterSpacing: labelFont.category === 'mono' ? '0.1em' : '0.12em' },
  };

  const headingTokens: Omit<HierarchyToken, 'lineHeight' | 'letterSpacing'>[] = [
    {
      id: 'display', label: 'Display / Hero', fontRole: 'primary', family: primary.family, weight: displayWeight,
      ...fluid(displayMin, displayPx), textTransform: 'none',
      usage: 'Hero statements and campaign headlines; one per view.', sample: copy.headline,
    },
    {
      id: 'h1', label: 'H1', fontRole: 'primary', family: primary.family, weight: h1Weight,
      ...fluid(h1Min, h1Px), textTransform: 'none',
      usage: 'Page titles and primary section openers.', sample: copy.subheadline,
    },
    {
      id: 'h2', label: 'H2', fontRole: 'primary', family: primary.family, weight: h2Weight,
      ...fluid(h2Min, h2Px), textTransform: 'none',
      usage: 'Major sections and feature introductions.', sample: 'Designed around what matters.',
    },
    {
      id: 'h3', label: 'H3', fontRole: 'primary', family: primary.family, weight: h3Weight,
      ...fluid(h3Min, h3Px), textTransform: 'none',
      usage: 'Subsections, cards and compact feature headings.', sample: 'Details that earn their place.',
    },
  ];

  const headingStyles: Record<string, { lineHeight: number; letterSpacing: string }> = {
    display: { lineHeight: displayLineHeight(primary), letterSpacing: trackingEm(-0.036 * tightness) },
    h1: { lineHeight: h1LineHeight(primary), letterSpacing: trackingEm(-0.028 * tightness) },
    h2: { lineHeight: primary.category === 'display' ? 1.06 : primary.category === 'slab' ? 1.16 : primary.category === 'serif' ? 1.14 : 1.12, letterSpacing: trackingEm(-0.018 * tightness) },
    h3: { lineHeight: primary.category === 'display' ? 1.12 : primary.category === 'serif' ? 1.25 : primary.category === 'slab' ? 1.26 : primary.category === 'mono' ? 1.25 : 1.22, letterSpacing: trackingEm(-0.01 * tightness) },
  };

  const tokens: HierarchyToken[] = [
    ...headingTokens.map((token) => ({ ...token, ...headingStyles[token.id] })),
    ...bodyTokens.map((token) => ({ ...token, ...bodyLookup[token.id] })),
  ];

  return { tokens, scale: { basePx, ratio } };
}



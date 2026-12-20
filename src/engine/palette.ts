import type { IndustryId, SpecimenPalette } from './types';

interface PaletteDefinition {
  id: string;
  palette: SpecimenPalette;
  industries: IndustryId[];
}

/**
 * Specimen-sheet palettes. The app chrome stays ink-on-paper; only the live
 * specimen takes on the generated palette's accent so type remains the hero.
 * None of these are presented as WCAG-certified values — UI text pairs in the
 * specimen meet at least 4.5:1 by construction, and exports carry the note.
 */
const PALETTES: PaletteDefinition[] = [
  {
    id: 'ember',
    industries: ['creative', 'media', 'luxury', 'realestate', 'consulting'],
    palette: { ink: '#1B1714', paper: '#F7F1E7', surface: '#FCF8F0', accent: '#D4471D', accentSoft: '#F3D8CB', muted: '#756D63', border: '#DDD3C3' },
  },
  {
    id: 'cobalt',
    industries: ['technology', 'saas', 'ai', 'consulting', 'finance', 'web3'],
    palette: { ink: '#131827', paper: '#F2F4F9', surface: '#F9FAFD', accent: '#2447D8', accentSoft: '#DCE3FB', muted: '#626A80', border: '#D2D8E6' },
  },
  {
    id: 'forest',
    industries: ['healthcare', 'education', 'hospitality', 'realestate', 'luxury'],
    palette: { ink: '#15201A', paper: '#F1F4EC', surface: '#F9FBF5', accent: '#1E6447', accentSoft: '#D5E5DA', muted: '#647068', border: '#D1D9CD' },
  },
  {
    id: 'ochre',
    industries: ['luxury', 'hospitality', 'fashion', 'finance', 'banking', 'education'],
    palette: { ink: '#231A11', paper: '#F7F0E2', surface: '#FCF7EC', accent: '#AE6411', accentSoft: '#F1DDBF', muted: '#7A6C59', border: '#E3D6BF' },
  },
  {
    id: 'plum',
    industries: ['fashion', 'creative', 'media', 'luxury', 'ecommerce'],
    palette: { ink: '#21141E', paper: '#F6EFF3', surface: '#FCF8FA', accent: '#772B5C', accentSoft: '#ECD6E4', muted: '#776572', border: '#E1D1DB' },
  },
  {
    id: 'teal',
    industries: ['fintech', 'banking', 'healthcare', 'web3', 'technology', 'gaming'],
    palette: { ink: '#0F2021', paper: '#EEF5F4', surface: '#F8FCFB', accent: '#0A686F', accentSoft: '#CEE6E7', muted: '#5E7172', border: '#CBDDDC' },
  },
  {
    id: 'graphite',
    industries: ['gaming', 'technology', 'ai', 'fashion', 'creative', 'ecommerce'],
    palette: { ink: '#171717', paper: '#F1F0ED', surface: '#FAF9F6', accent: '#3142D9', accentSoft: '#DEE2FC', muted: '#6C6A65', border: '#D6D3CC' },
  },
];

function hash(input: string): number {
  let value = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    value ^= input.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

export function pickPalette(seed: number, industry: IndustryId, salt = ''): SpecimenPalette {
  const matching = PALETTES.filter((entry) => entry.industries.includes(industry));
  const pool = matching.length > 0 ? matching : PALETTES;
  const index = hash(`${industry}:${seed}:${salt}`) % pool.length;
  return { ...pool[index].palette };
}

export const PALETTE_IDS = PALETTES.map((entry) => entry.id);

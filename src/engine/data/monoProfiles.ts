import type { CuratedFontProfile } from '../types';
import { p, type IndustryMap, type StyleMap } from './helpers';

const industries: Record<string, IndustryMap> = {
  'ibm-plex-mono': { technology: 0.94, saas: 0.86, ai: 0.92, fintech: 0.86, banking: 0.72, finance: 0.8, web3: 0.9, healthcare: 0.64, education: 0.66, gaming: 0.66, creative: 0.66 },
  'jetbrains-mono': { technology: 0.97, ai: 0.94, saas: 0.9, web3: 0.92, fintech: 0.8, gaming: 0.72, education: 0.7, creative: 0.64 },
  'space-mono': { web3: 0.9, gaming: 0.84, technology: 0.8, ai: 0.78, creative: 0.84, media: 0.74, ecommerce: 0.62, fintech: 0.6, education: 0.5 },
  'dm-mono': { technology: 0.9, saas: 0.88, ai: 0.86, fintech: 0.8, web3: 0.82, creative: 0.7, media: 0.7, education: 0.6, healthcare: 0.58 },
};

const styles: Record<string, StyleMap> = {
  'ibm-plex-mono': { swiss: 0.7, futuristic: 0.6, minimal: 0.62, contemporary: 0.72, experimental: 0.46, brutalist: 0.34, editorial: 0.36 },
  'jetbrains-mono': { futuristic: 0.72, minimal: 0.64, contemporary: 0.8, swiss: 0.54, experimental: 0.5, brutalist: 0.34, geometric: 0.3 },
  'space-mono': { futuristic: 0.74, experimental: 0.86, brutalist: 0.58, contemporary: 0.68, editorial: 0.5, geometric: 0.46 },
  'dm-mono': { minimal: 0.86, contemporary: 0.82, swiss: 0.66, futuristic: 0.48, geometric: 0.4, editorial: 0.44, experimental: 0.28 },
};

export const MONO_PROFILES: CuratedFontProfile[] = [
  {
    id: 'ibm-plex-mono', category: 'mono', classification: 'Humanist monospace',
    roles: ['accent', 'heading', 'body', 'ui'], strokeContrast: 2, xHeight: 'high', proportions: 'normal',
    letterforms: ['humanist mono skeleton', 'slab-like serifs on i and l', 'distinctive zero', 'engineered rhythm'],
    visualWeight: 'flexible', character: ['technical', 'engineered', 'readable'],
    summary: 'IBM’s humanist monospace is readable enough for short copy and ideal for labels, data and technical accents within a broader system.',
    personality: p(66, 20, 26, 56, 44, 92, 22, 38, 54, 34, 48, 62, 68, 34),
    industries: industries['ibm-plex-mono'], styleAffinity: styles['ibm-plex-mono'],
    recommendedUsage: ['Eyebrow labels, tags and metadata', 'Code and data tables', 'Technical subheads at modest sizes', 'Accents inside sans or serif systems'],
    avoid: ['Long body copy', 'Luxury hero headlines'],
  },
  {
    id: 'jetbrains-mono', category: 'mono', classification: 'Engineering monospace',
    roles: ['accent', 'heading', 'body', 'ui'], strokeContrast: 2, xHeight: 'high', proportions: 'normal',
    letterforms: ['tall x-height', 'distinctive ligatures', 'increased letter height', 'developer-focused clarity'],
    visualWeight: 'flexible', character: ['technical', 'developer', 'precise'],
    summary: 'JetBrains’ coding mono with tall x-height, generous spacing and programming ligatures. Clear, contemporary and unapologetically technical.',
    personality: p(78, 8, 22, 48, 40, 96, 32, 28, 56, 36, 44, 72, 58, 42),
    industries: industries['jetbrains-mono'], styleAffinity: styles['jetbrains-mono'],
    recommendedUsage: ['Code snippets and API docs', 'Technical eyebrow and data labels', 'Developer-tool accents', 'Short technical headlines'],
    avoid: ['Luxury and hospitality hero copy', 'Long marketing paragraphs'],
  },
  {
    id: 'space-mono', category: 'mono', classification: 'Quirky geometric monospace',
    roles: ['accent', 'heading'], strokeContrast: 3, xHeight: 'high', proportions: 'normal',
    letterforms: ['eccentric details', 'retro-futurist geometry', 'fixed-width rhythm', 'slab-ish serifs'],
    visualWeight: 'medium', character: ['quirky', 'technical', 'experimental'],
    summary: 'Colophon’s characterful monospace, built for display and short accents where technical structure meets a playful, retro-futurist streak.',
    personality: p(62, 10, 20, 48, 42, 88, 64, 24, 32, 72, 46, 78, 32, 78),
    industries: industries['space-mono'], styleAffinity: styles['space-mono'],
    recommendedUsage: ['Tech and creative headline accents', 'Event and merchandise graphics', 'Short quirky labels', 'Experimental digital brands'],
    avoid: ['Long body copy', 'Regulated finance communications'],
  },
  {
    id: 'dm-mono', category: 'mono', classification: 'Low-contrast monospace',
    roles: ['accent', 'ui'], strokeContrast: 1, xHeight: 'high', proportions: 'normal',
    letterforms: ['monolinear mono', 'compact width', 'clean geometric skeleton', 'softened details'],
    visualWeight: 'medium', character: ['quiet', 'technical', 'minimal'],
    summary: 'Colophon’s restrained monospace pairs low contrast with quiet geometry. It is ideal for subtle UI metadata and editorial detail.',
    personality: p(74, 10, 36, 40, 44, 86, 20, 38, 74, 22, 52, 60, 52, 18),
    industries: industries['dm-mono'], styleAffinity: styles['dm-mono'],
    recommendedUsage: ['Metadata, labels and captions', 'Quiet technical accents', 'UI counters and codes', 'Editorial footnotes'],
    avoid: ['Large display headlines', 'Long body copy'],
  },
];

import type { CuratedFontProfile } from '../types';
import { p, type IndustryMap, type StyleMap } from './helpers';

const industries: Record<string, IndustryMap> = {
  'barlow-condensed': { media: 0.86, gaming: 0.82, ecommerce: 0.74, technology: 0.72, saas: 0.7, creative: 0.78, consulting: 0.56, fashion: 0.56, hospitality: 0.54, fintech: 0.6 },
  'oswald': { media: 0.92, gaming: 0.82, ecommerce: 0.76, creative: 0.78, consulting: 0.52, technology: 0.64, saas: 0.62, education: 0.58, hospitality: 0.56, fashion: 0.52 },
  'anton': { gaming: 0.94, media: 0.9, ecommerce: 0.8, creative: 0.86, fashion: 0.7, hospitality: 0.66, technology: 0.38, education: 0.42 },
  'syne': { creative: 0.95, gaming: 0.84, fashion: 0.82, media: 0.88, technology: 0.66, saas: 0.6, web3: 0.78, ecommerce: 0.68, hospitality: 0.6 },
  'unbounded': { web3: 0.96, ai: 0.86, gaming: 0.86, technology: 0.86, saas: 0.72, creative: 0.8, fintech: 0.6, media: 0.62, ecommerce: 0.52 },
  'michroma': { gaming: 0.9, web3: 0.88, technology: 0.84, ai: 0.8, creative: 0.72, media: 0.66, fintech: 0.48 },
};

const styles: Record<string, StyleMap> = {
  'barlow-condensed': { editorial: 0.8, contemporary: 0.8, brutalist: 0.56, minimal: 0.42, geometric: 0.34, futuristic: 0.42, swiss: 0.42, warm: 0.16 },
  'oswald': { editorial: 0.86, brutalist: 0.58, minimal: 0.44, contemporary: 0.72, classic: 0.24, futuristic: 0.26, swiss: 0.36, warm: 0.1 },
  'anton': { brutalist: 0.82, editorial: 0.86, contemporary: 0.66, experimental: 0.56, minimal: 0.24, futuristic: 0.22, geometric: 0.14, warm: 0.12 },
  'syne': { experimental: 0.9, futuristic: 0.72, contemporary: 0.88, geometric: 0.7, editorial: 0.6, brutalist: 0.44, minimal: 0.24, warm: 0.12 },
  'unbounded': { futuristic: 0.95, experimental: 0.82, contemporary: 0.82, geometric: 0.5, brutalist: 0.42, minimal: 0.26, editorial: 0.32 },
  'michroma': { futuristic: 0.95, experimental: 0.72, brutalist: 0.48, geometric: 0.5, contemporary: 0.6, minimal: 0.3 },
};

export const SANS_PROFILES_C: CuratedFontProfile[] = [
  {
    id: 'barlow-condensed', category: 'sans', classification: 'Condensed grotesque',
    roles: ['heading', 'accent'], strokeContrast: 2, xHeight: 'high', proportions: 'condensed',
    letterforms: ['space-efficient condensed widths', 'slightly rounded corners', 'low-contrast strokes', 'signage clarity'],
    visualWeight: 'flexible', character: ['urgent', 'editorial', 'sporty'],
    summary: 'The condensed companion to Barlow, designed for tight headlines, stats and signage with a clean, slightly softened finish.',
    personality: p(68, 16, 36, 66, 42, 46, 24, 40, 48, 58, 46, 46, 58, 28),
    industries: industries['barlow-condensed'], styleAffinity: styles['barlow-condensed'],
    recommendedUsage: ['Data-rich headlines and stats', 'Sports and gaming accents', 'Editorial sidebars', 'Efficient uppercase labels'],
    avoid: ['Long body copy', 'Soft luxury brands'],
  },
  {
    id: 'oswald', category: 'sans', classification: 'Condensed gothic',
    roles: ['heading', 'accent'], strokeContrast: 2, xHeight: 'high', proportions: 'condensed',
    letterforms: ['condensed gothic caps', 'heavy verticals', 'tight apertures', 'newsstand boldness'],
    visualWeight: 'flexible', character: ['bold', 'newsy', 'direct'],
    summary: 'A condensed gothic derived from classic alternate gothics. It brings headline urgency and crisp, efficient labels to editorial systems.',
    personality: p(62, 28, 22, 78, 36, 40, 22, 28, 42, 60, 38, 38, 72, 24),
    industries: industries['oswald'], styleAffinity: styles['oswald'],
    recommendedUsage: ['News and media headlines', 'Bold uppercase labels', 'Sports and gaming hierarchy', 'Tight display subheads'],
    avoid: ['Body copy', 'Gentle, soft brands'],
  },
  {
    id: 'anton', category: 'display', classification: 'Heavy condensed display',
    roles: ['heading'], strokeContrast: 2, xHeight: 'high', proportions: 'condensed',
    letterforms: ['impact-style ultra-bold', 'tight spacing at scale', 'condensed caps', 'poster-dominant presence'],
    visualWeight: 'heavy', character: ['loud', 'direct', 'pop'],
    summary: 'A single-weight heavy condensed display sans built to command posters, covers and hero statements. Best used loud and large.',
    personality: p(58, 16, 8, 88, 30, 14, 44, 8, 22, 86, 36, 36, 58, 48),
    industries: industries['anton'], styleAffinity: styles['anton'],
    recommendedUsage: ['Hero posters and covers', 'Gaming, sport and fashion campaigns', 'Event and merch headlines', 'Big, short statements'],
    avoid: ['Body copy', 'Formal finance and quiet luxury'],
  },
  {
    id: 'syne', category: 'display', classification: 'Artistic geometric display sans',
    roles: ['heading', 'accent'], strokeContrast: 2, xHeight: 'high', proportions: 'extended',
    letterforms: ['wide, idiosyncratic caps', 'art-world geometry', 'distinctive G and R', 'expanded heavy weights'],
    visualWeight: 'flexible', character: ['artistic', 'experimental', 'contemporary'],
    summary: 'Designed for art institutions: geometric, slightly eccentric, with wide capitals and a gallery-ready point of view.',
    personality: p(84, 4, 42, 54, 40, 40, 48, 52, 30, 92, 44, 88, 36, 82),
    industries: industries['syne'], styleAffinity: styles['syne'],
    recommendedUsage: ['Art and culture brands', 'Experimental campaign heroes', 'Fashion and music identities', 'Distinctive event graphics'],
    avoid: ['Body copy', 'Conservative finance and healthcare'],
  },
  {
    id: 'unbounded', category: 'display', classification: 'Extended display sans',
    roles: ['heading', 'accent'], strokeContrast: 2, xHeight: 'high', proportions: 'extended',
    letterforms: ['wide extended caps', 'futuristic curves', 'heavy display weights', 'crypto-native voice'],
    visualWeight: 'flexible', character: ['futuristic', 'expansive', 'bold'],
    summary: 'A Polkadot-ecosystem display sans with extended, futuristic capitals and a strong Web3 and deep-tech voice. More than a font, it is a stance.',
    personality: p(92, 2, 32, 58, 40, 86, 44, 42, 38, 76, 44, 90, 42, 68),
    industries: industries['unbounded'], styleAffinity: styles['unbounded'],
    recommendedUsage: ['Web3, AI and gaming heroes', 'Futuristic event identities', 'Short uppercase labels', 'Launch campaign statements'],
    avoid: ['Long body copy', 'Muted luxury and heritage brands'],
  },
  {
    id: 'michroma', category: 'display', classification: 'Square futuristic display',
    roles: ['heading', 'accent'], strokeContrast: 2, xHeight: 'high', proportions: 'extended',
    letterforms: ['squared techno caps', 'uniform monolinear strokes', 'wide track stance', 'retro-futurist sci-fi'],
    visualWeight: 'regular', character: ['sci-fi', 'technical', 'retro-future'],
    summary: 'A wide, squared display sans with a classic sci-fi and techno voice. Single-weight and deliberately niche, it is best used with intent.',
    personality: p(80, 4, 22, 56, 24, 88, 22, 36, 34, 64, 26, 74, 52, 64),
    industries: industries['michroma'], styleAffinity: styles['michroma'],
    recommendedUsage: ['Sci-fi and gaming titles', 'Tech event identities', 'Short edgy labels', 'Retro-futurist posters'],
    avoid: ['Body copy', 'Warm service brands'],
  },
];

import type { CSSProperties } from 'react';
import type { GeneratedSystem, HierarchyToken, HierarchyTokenId, SpecimenCopy } from '../engine/types';

export type TokenMap = Record<HierarchyTokenId, HierarchyToken>;

export function tokenMap(system: Pick<GeneratedSystem, 'hierarchy'>): TokenMap {
  const map = {} as TokenMap;
  for (const token of system.hierarchy) map[token.id] = token;
  return map;
}

export function tokenFontStack(system: Pick<GeneratedSystem, 'primary' | 'secondary' | 'accent'>, token: HierarchyToken): string {
  if (token.fontRole === 'primary') return system.primary.stack;
  if (token.fontRole === 'accent' && system.accent) return system.accent.stack;
  return system.secondary.stack;
}

export function tokenInlineStyle(
  system: Pick<GeneratedSystem, 'primary' | 'secondary' | 'accent'>,
  token: HierarchyToken,
  overrides: CSSProperties = {},
): CSSProperties {
  return {
    fontFamily: tokenFontStack(system, token),
    fontSize: token.fluidSize,
    fontWeight: token.weight,
    lineHeight: token.lineHeight,
    letterSpacing: token.letterSpacing,
    textTransform: token.textTransform === 'uppercase' ? 'uppercase' : 'none',
    ...overrides,
  };
}

/** Live sample copy for a token, so edits in the specimen flow into the ledger. */
export function sampleForToken(token: HierarchyToken, copy: SpecimenCopy): string {
  switch (token.id) {
    case 'display':
      return copy.headline;
    case 'h1':
      return copy.subheadline;
    case 'h2':
      return copy.statValue;
    case 'h3':
      return 'Designed around what matters.';
    case 'bodyLarge':
      return copy.body;
    case 'body':
      return copy.body;
    case 'bodySmall':
      return copy.caption;
    case 'caption':
      return copy.caption;
    case 'button':
      return copy.primaryCta;
    case 'label':
      return copy.eyebrow;
    default:
      return token.sample;
  }
}

/** Good default secondary sample when the sample text is too long for a cell. */
export function shortSampleForToken(token: HierarchyToken, copy: SpecimenCopy, maxLength = 46): string {
  const source = sampleForToken(token, copy).replace(/\s+/g, ' ').trim();
  if (source.length <= maxLength) return source;
  const cut = source.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 16 ? lastSpace : maxLength).trimEnd()}…`;
}

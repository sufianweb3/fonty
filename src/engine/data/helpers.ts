import type { IndustryId, PersonalityVector, StyleTag } from '../types';

export type StyleMap = Partial<Record<StyleTag, number>>;
export type IndustryMap = Partial<Record<IndustryId, number>>;

/** Builds a 14-dimension personality vector from 0–100 editorial calibrations. */
export const p = (
  modern: number,
  traditional: number,
  elegant: number,
  authoritative: number,
  friendly: number,
  technical: number,
  playful: number,
  sophisticated: number,
  minimal: number,
  expressive: number,
  approachable: number,
  innovative: number,
  serious: number,
  experimental: number,
): PersonalityVector => ({
  modern: modern / 100,
  traditional: traditional / 100,
  elegant: elegant / 100,
  authoritative: authoritative / 100,
  friendly: friendly / 100,
  technical: technical / 100,
  playful: playful / 100,
  sophisticated: sophisticated / 100,
  minimal: minimal / 100,
  expressive: expressive / 100,
  approachable: approachable / 100,
  innovative: innovative / 100,
  serious: serious / 100,
  experimental: experimental / 100,
});

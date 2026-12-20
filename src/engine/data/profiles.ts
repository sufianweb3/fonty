import type { CuratedFontProfile } from '../types';
import { MONO_PROFILES } from './monoProfiles';
import { SANS_PROFILES_A } from './sansProfilesA';
import { SANS_PROFILES_B } from './sansProfilesB';
import { SANS_PROFILES_C } from './sansProfilesC';
import { SANS_PROFILES_D } from './sansProfilesD';
import { SERIF_PROFILES_A } from './serifProfilesA';
import { SERIF_PROFILES_B } from './serifProfilesB';

export const CURATED_PROFILES: CuratedFontProfile[] = [
  ...SERIF_PROFILES_A,
  ...SERIF_PROFILES_B,
  ...SANS_PROFILES_A,
  ...SANS_PROFILES_B,
  ...SANS_PROFILES_C,
  ...SANS_PROFILES_D,
  ...MONO_PROFILES,
];

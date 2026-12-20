import {
  DEFAULT_SCORING_WEIGHTS,
  EMPTY_FILTERS,
  sanitizeFilters,
  generateSystem,
} from '../engine';
import type { ExploreFilters, GeneratedSystem, GenerationRequest, HistoryEntry, ScoringWeights } from '../engine';

/** Derives the recency lists the engine uses for diversity from generation history. */
export function recencyFromHistory(history: HistoryEntry[]): Pick<
  GenerationRequest,
  'recentPairIds' | 'recentFontIds' | 'recentStrategyIds' | 'recentPersonas'
> {
  const recentPairIds: string[] = [];
  const recentFontIds: string[] = [];
  const recentStrategyIds: string[] = [];
  const recentPersonas = [];
  for (const entry of history) {
    const system = entry.system;
    recentPairIds.push(system.id);
    recentFontIds.push(system.primary.id, system.secondary.id);
    if (system.accent) recentFontIds.push(system.accent.id);
    recentStrategyIds.push(system.strategy.id);
    recentPersonas.push(system.persona);
    if (recentPairIds.length >= 24) break;
  }
  return {
    recentPairIds,
    recentFontIds: recentFontIds.slice(0, 48),
    recentStrategyIds: recentStrategyIds.slice(0, 24),
    recentPersonas: recentPersonas.slice(0, 10),
  };
}

export interface GenerateOptions {
  filters?: ExploreFilters;
  history?: HistoryEntry[];
  seed: number;
  sequence: number;
  weights?: Partial<ScoringWeights>;
  now?: string;
}

/** Pure generation wrapper used by the app: takes history and seed bookkeeping. */
export function generateNextSystem(options: GenerateOptions): GeneratedSystem {
  const filters = sanitizeFilters(options.filters ?? EMPTY_FILTERS);
  const recency = recencyFromHistory(options.history ?? []);
  return generateSystem({
    filters,
    seed: options.seed,
    sequence: options.sequence,
    weights: { ...DEFAULT_SCORING_WEIGHTS, ...(options.weights ?? {}) },
    ...recency,
    ...(options.now ? { now: options.now } : {}),
  });
}

/** Rebuilds a system deterministically from a saved seed and filter set. */
export function regenerateFromSeed(seed: number, filters: ExploreFilters, sequence = seed): GeneratedSystem {
  return generateSystem({
    filters: sanitizeFilters(filters),
    seed: Math.max(1, Math.floor(seed)),
    sequence,
    recentPairIds: [],
    recentFontIds: [],
    recentStrategyIds: [],
    recentPersonas: [],
  });
}

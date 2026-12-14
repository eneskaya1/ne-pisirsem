import { useMemo, useState } from 'react';

import { INGREDIENTS_BY_ID, PRODUCE, RECIPES } from '@data/index';

import { seededRandom, suggest, type Suggestion } from '@/engine/suggest';
import { useSessionStore } from '@/store/session';
import { useUserStore } from '@/store/user';
import type { Filters } from '@/types';

/** Ranked suggestions for the current filters, history, favorites and session. */
export function useSuggestions(opts: { filters?: Filters; pantry?: string[] } = {}): Suggestion[] {
  const savedFilters = useUserStore((s) => s.filters);
  const history = useUserStore((s) => s.history);
  const favorites = useUserStore((s) => s.favorites);
  const rejected = useSessionStore((s) => s.rejected);
  const seed = useSessionStore((s) => s.seed);
  const filters = opts.filters ?? savedFilters;
  const pantry = opts.pantry;
  // Fixed per mount: the recency rule works in days, so a screen-lifetime "now" is precise enough.
  const [now] = useState(() => Date.now());

  return useMemo(
    () =>
      suggest(RECIPES, {
        filters,
        now,
        history,
        favorites,
        rejected,
        pantry,
        ingredients: INGREDIENTS_BY_ID,
        produce: PRODUCE,
        random: seededRandom(seed),
      }),
    [filters, now, history, favorites, rejected, seed, pantry],
  );
}

import { SUGGESTION_WEIGHTS, type SuggestionWeights } from '@/config/suggestion';
import type { CookedEntry, Filters, Ingredient, MealType, Recipe } from '@/types';

import { applyFilters, totalMinutes } from './filters';
import { matchPantry, type PantryMatch } from './pantry';
import { monthOf, seasonOf, seasonalMatch, type ProduceCalendar } from './season';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SuggestContext {
  filters: Filters;
  /** epoch ms */
  now: number;
  history: CookedEntry[];
  favorites: string[];
  /** "Not this one" taps in this session, by recipe id. */
  rejected: Record<string, number>;
  /** Ingredient ids the user has. Omit to ignore ingredient matching. */
  pantry?: string[];
  ingredients: ReadonlyMap<string, Ingredient>;
  /** Monthly produce calendar. Omit to judge season by each recipe's `season` tag only. */
  produce?: ProduceCalendar;
  /** Returns a number in [0, 1). Inject a seeded one for tests. */
  random?: () => number;
  weights?: SuggestionWeights;
}

/** Why a dish was suggested. The UI turns these into a localized explanation string. */
export type Reason =
  | { code: 'pantry'; have: number; total: number }
  /** `produce`: the dish's fresh ingredients in season now (empty when judged by its season tag). */
  | { code: 'inSeason'; produce: string[] }
  | { code: 'favorite' }
  | { code: 'rated'; rating: number }
  | { code: 'quick'; minutes: number }
  | { code: 'recentlyCooked'; daysAgo: number };

export interface Suggestion {
  recipe: Recipe;
  score: number;
  reasons: Reason[];
  pantryMatch?: PantryMatch;
}

/** Mean rating the user gave this recipe, or null if never rated. */
export function averageRating(recipeId: string, history: CookedEntry[]): number | null {
  const ratings = history.filter((h) => h.recipeId === recipeId && h.rating).map((h) => h.rating!);
  return ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
}

/** Days since the dish was last cooked, or null if never. */
export function daysSinceCooked(
  recipeId: string,
  history: CookedEntry[],
  now: number,
): number | null {
  let last = -Infinity;
  for (const h of history) if (h.recipeId === recipeId && h.at > last) last = h.at;
  return last === -Infinity ? null : Math.max(0, (now - last) / DAY_MS);
}

export function isRecentlyCooked(
  recipeId: string,
  history: CookedEntry[],
  now: number,
  days: number = SUGGESTION_WEIGHTS.recencyDays,
): boolean {
  const d = daysSinceCooked(recipeId, history, now);
  return d !== null && d < days;
}

/** Meal types that make a meal on their own; everything else is a side or a dessert. */
const MEAL_COURSES: ReadonlySet<MealType> = new Set<MealType>([
  'kahvalti',
  'corba',
  'ana-yemek',
  'zeytinyagli',
  'hamur-isi',
]);

/** Score one recipe. Pure apart from `ctx.random`. */
export function scoreRecipe(recipe: Recipe, ctx: SuggestContext): Suggestion {
  const w = ctx.weights ?? SUGGESTION_WEIGHTS;
  const random = ctx.random ?? Math.random;
  const reasons: Reason[] = [];
  let score = 0;
  let pantryMatch: PantryMatch | undefined;

  if (ctx.pantry) {
    pantryMatch = matchPantry(recipe, new Set(ctx.pantry), ctx.ingredients);
    score += w.ingredientMatch * pantryMatch.ratio;
    const total = pantryMatch.have.length + pantryMatch.missing.length;
    if (pantryMatch.have.length > 0)
      reasons.push({ code: 'pantry', have: pantryMatch.have.length, total });
  }

  const match = ctx.produce ? seasonalMatch(recipe, monthOf(ctx.now), ctx.produce) : null;
  const tracked = match ? match.inSeason.length + match.outOfSeason.length : 0;
  if (match && tracked > 0) {
    score += (w.inSeason * match.inSeason.length) / tracked;
    score -= (w.outOfSeason * match.outOfSeason.length) / tracked;
    if (match.inSeason.length) reasons.push({ code: 'inSeason', produce: match.inSeason });
  } else if (recipe.season.includes(seasonOf(new Date(ctx.now)))) {
    score += w.inSeason;
    // Only worth saying when the dish is not an all-year one.
    if (recipe.season.length < 4) reasons.push({ code: 'inSeason', produce: [] });
  }

  if (ctx.favorites.includes(recipe.id)) {
    score += w.favorite;
    reasons.push({ code: 'favorite' });
  }

  const rating = averageRating(recipe.id, ctx.history);
  if (rating !== null) {
    score += (rating - 3) * w.ratingPerStar;
    if (rating >= 4) reasons.push({ code: 'rated', rating: Math.round(rating * 10) / 10 });
  }

  const days = daysSinceCooked(recipe.id, ctx.history, ctx.now);
  if (days !== null && days < w.recencyDays) {
    score -= w.recencyPenalty;
    reasons.push({ code: 'recentlyCooked', daysAgo: Math.floor(days) });
  }

  if (ctx.filters.mealTypes.length === 0 && !recipe.mealType.some((m) => MEAL_COURSES.has(m))) {
    score -= w.sideDishPenalty;
  }

  score -= (ctx.rejected[recipe.id] ?? 0) * w.notThisOnePenalty;
  score += random() * w.randomness;

  const minutes = totalMinutes(recipe);
  if (minutes <= 30) reasons.push({ code: 'quick', minutes });

  return { recipe, score, reasons, pantryMatch };
}

/**
 * Rank recipes for "Bugün ne pişirsem?".
 * 1. Hard filters remove dishes that don't match.
 * 2. Dishes cooked in the last `recencyDays` are removed too, unless nothing else is left.
 * 3. The rest are scored and sorted, best first.
 */
export function suggest(recipes: Recipe[], ctx: SuggestContext): Suggestion[] {
  const w = ctx.weights ?? SUGGESTION_WEIGHTS;
  const filtered = applyFilters(recipes, ctx.filters);
  const fresh = filtered.filter(
    (r) => !isRecentlyCooked(r.id, ctx.history, ctx.now, w.recencyDays),
  );
  const pool = fresh.length > 0 ? fresh : filtered;
  return pool.map((r) => scoreRecipe(r, ctx)).sort((a, b) => b.score - a.score);
}

/** Deterministic PRNG (mulberry32) for reproducible tests and shuffles. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

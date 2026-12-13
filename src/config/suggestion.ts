/**
 * Weights for the suggestion score. Tune here; the engine reads nothing else.
 * Final score = sum of the terms below. Higher is better.
 */
export const SUGGESTION_WEIGHTS = {
  /** Multiplied by the share of required ingredients the user has (0..1). Only used when a pantry is given. */
  ingredientMatch: 4,
  /** Bonus when today's season is one of the recipe's seasons. */
  inSeason: 1,
  /** Bonus for a favorited recipe. */
  favorite: 1.5,
  /** Per star above 3 of the user's average rating (a 1-star average gives -0.8 with 0.4). */
  ratingPerStar: 0.4,
  /** Subtracted when the dish was cooked within `recencyDays`. Only matters if no alternative exists. */
  recencyPenalty: 6,
  /** Subtracted for every "Not this one" tap in this session. */
  notThisOnePenalty: 3,
  /**
   * Subtracted from side dishes and desserts (salads, pilafs, sweets) when no meal type is
   * filtered, so "What should I cook today?" leads with a meal. They stay one quick chip away.
   */
  sideDishPenalty: 2,
  /** Upper bound of the random term, drawn uniformly from [0, randomness). */
  randomness: 1,
  /** Window for the recency rule, in days. */
  recencyDays: 7,
  /** Recipes with at most this many missing ingredients appear in "Dolapta ne var?". */
  maxMissingForPantry: 2,
} as const;

export type SuggestionWeights = { -readonly [K in keyof typeof SUGGESTION_WEIGHTS]: number };

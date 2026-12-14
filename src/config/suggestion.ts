/**
 * Weights for the suggestion score. Tune here; the engine reads nothing else.
 * Final score = sum of the terms below. Higher is better.
 */
export const SUGGESTION_WEIGHTS = {
  /** Multiplied by the share of required ingredients the user has (0..1). Only used when a pantry is given. */
  ingredientMatch: 4,
  /**
   * Bonus for a dish in season. With the produce calendar it is scaled by the share of the dish's
   * fresh ingredients that are in season this month; dishes without fresh produce fall back to
   * their `season` tag.
   */
  inSeason: 1,
  /** Scaled by the share of the dish's fresh ingredients that are out of season this month. */
  outOfSeason: 0.5,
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

/**
 * Variety penalties for the weekly planner, subtracted from a dish's suggestion score.
 * They outweigh the random term (1) and the favourite bonus (1.5), so variety wins over taste
 * unless no varied dish is left. Tune here.
 */
export const PLANNER_WEIGHTS = {
  /** A neighbouring day already has the same kind of meat (meatless dishes never clash). */
  sameMeatNextDay: 3,
  /** A neighbouring day already has the same main ingredient. */
  sameMainNextDay: 3,
  /** Both this dish and a neighbouring day's dish are heavy. */
  heavyNextDay: 2,
  /** Per dish already planned with the same kind of meat in the 7 days, beyond the first. */
  meatTypeRepeat: 2,
  /** Adding this meat dish would make more than `maxMeatDays` meat days in the week. */
  tooManyMeatDays: 2,
  maxMeatDays: 4,
} as const;

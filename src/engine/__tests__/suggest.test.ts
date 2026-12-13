import { RECIPES } from '@data/index';

import { SUGGESTION_WEIGHTS } from '@/config/suggestion';
import { EMPTY_FILTERS, type CookedEntry } from '@/types';

import {
  averageRating,
  daysSinceCooked,
  isRecentlyCooked,
  scoreRecipe,
  seededRandom,
  suggest,
  type SuggestContext,
} from '../suggest';
import { DAY, NOW, dictOf, makeIngredient, makeRecipe } from './fixtures';

const dict = dictOf(
  makeIngredient('et'),
  makeIngredient('patlican'),
  makeIngredient('domates'),
  makeIngredient('tuz', { isPantryStaple: true }),
);

const noRandom = () => 0;

function ctx(overrides: Partial<SuggestContext> = {}): SuggestContext {
  return {
    filters: EMPTY_FILTERS,
    now: NOW,
    history: [],
    favorites: [],
    rejected: {},
    ingredients: dict,
    random: noRandom,
    ...overrides,
  };
}

describe('history helpers', () => {
  const history: CookedEntry[] = [
    { recipeId: 'a', at: NOW - 10 * DAY, rating: 5 },
    { recipeId: 'a', at: NOW - 2 * DAY, rating: 3 },
    { recipeId: 'b', at: NOW - 1 * DAY },
  ];

  it('averages ratings and ignores unrated entries', () => {
    expect(averageRating('a', history)).toBe(4);
    expect(averageRating('b', history)).toBeNull();
    expect(averageRating('zzz', history)).toBeNull();
  });

  it('uses the most recent cook date', () => {
    expect(daysSinceCooked('a', history, NOW)).toBeCloseTo(2);
    expect(daysSinceCooked('zzz', history, NOW)).toBeNull();
  });

  it('flags dishes cooked within the window', () => {
    expect(isRecentlyCooked('a', history, NOW)).toBe(true);
    expect(isRecentlyCooked('a', history, NOW, 1)).toBe(false);
    expect(isRecentlyCooked('zzz', history, NOW)).toBe(false);
  });

  it('clamps future-dated entries to 0 days', () => {
    expect(daysSinceCooked('x', [{ recipeId: 'x', at: NOW + DAY }], NOW)).toBe(0);
  });
});

describe('scoreRecipe', () => {
  it('rewards season, favorites and good ratings and explains why', () => {
    const summer = makeRecipe({ id: 's', season: ['yaz'], prepMin: 5, cookMin: 10 });
    const s = scoreRecipe(
      summer,
      ctx({ favorites: ['s'], history: [{ recipeId: 's', at: NOW - 30 * DAY, rating: 5 }] }),
    );
    expect(s.score).toBeCloseTo(
      SUGGESTION_WEIGHTS.inSeason +
        SUGGESTION_WEIGHTS.favorite +
        2 * SUGGESTION_WEIGHTS.ratingPerStar,
    );
    expect(s.reasons.map((r) => r.code)).toEqual(['inSeason', 'favorite', 'rated', 'quick']);
  });

  it('does not mention season for all-year dishes, but still scores it', () => {
    const s = scoreRecipe(makeRecipe({ id: 'x' }), ctx());
    expect(s.score).toBeCloseTo(SUGGESTION_WEIGHTS.inSeason);
    expect(s.reasons).toEqual([]);
  });

  it('gives no season bonus out of season', () => {
    const s = scoreRecipe(makeRecipe({ id: 'w', season: ['kis'] }), ctx());
    expect(s.score).toBe(0);
  });

  it('penalises low ratings without a "rated" reason', () => {
    const s = scoreRecipe(
      makeRecipe({ id: 'x', season: ['kis'] }),
      ctx({ history: [{ recipeId: 'x', at: NOW - 30 * DAY, rating: 1 }] }),
    );
    expect(s.score).toBeCloseTo(-2 * SUGGESTION_WEIGHTS.ratingPerStar);
    expect(s.reasons).toEqual([]);
  });

  it('applies recency and "not this one" penalties', () => {
    const r = makeRecipe({ id: 'x', season: ['kis'] });
    const s = scoreRecipe(
      r,
      ctx({ history: [{ recipeId: 'x', at: NOW - 3 * DAY }], rejected: { x: 2 } }),
    );
    expect(s.score).toBeCloseTo(
      -SUGGESTION_WEIGHTS.recencyPenalty - 2 * SUGGESTION_WEIGHTS.notThisOnePenalty,
    );
    expect(s.reasons).toContainEqual({ code: 'recentlyCooked', daysAgo: 3 });
  });

  it('scores ingredient match and ignores pantry staples', () => {
    const r = makeRecipe({
      id: 'k',
      season: ['kis'],
      ingredients: [
        { ingredientId: 'patlican', amount: 1, unit: 'adet' },
        { ingredientId: 'domates', amount: 1, unit: 'adet' },
        { ingredientId: 'tuz', amount: 1, unit: 'tutam' },
      ],
    });
    const s = scoreRecipe(r, ctx({ pantry: ['patlican'] }));
    expect(s.score).toBeCloseTo(SUGGESTION_WEIGHTS.ingredientMatch * 0.5);
    expect(s.reasons).toContainEqual({ code: 'pantry', have: 1, total: 2 });
    expect(s.pantryMatch?.missing).toEqual(['domates']);
  });

  it('adds no pantry reason when nothing matches', () => {
    const s = scoreRecipe(makeRecipe({ id: 'k', season: ['kis'] }), ctx({ pantry: ['domates'] }));
    expect(s.reasons.find((r) => r.code === 'pantry')).toBeUndefined();
  });

  it('uses the random term within [0, randomness)', () => {
    const r = makeRecipe({ id: 'x', season: ['kis'] });
    const s = scoreRecipe(r, ctx({ random: () => 0.5 }));
    expect(s.score).toBeCloseTo(0.5 * SUGGESTION_WEIGHTS.randomness);
  });

  it('falls back to Math.random and default weights', () => {
    const { random: _random, ...rest } = ctx();
    const s = scoreRecipe(makeRecipe({ id: 'x', season: ['kis'] }), rest);
    expect(s.score).toBeGreaterThanOrEqual(0);
    expect(s.score).toBeLessThan(SUGGESTION_WEIGHTS.randomness);
  });

  it('honours custom weights', () => {
    const s = scoreRecipe(
      makeRecipe({ id: 'x' }),
      ctx({ weights: { ...SUGGESTION_WEIGHTS, inSeason: 10 } }),
    );
    expect(s.score).toBe(10);
  });
});

describe('suggest', () => {
  const recipes = [
    makeRecipe({ id: 'a', mealType: ['corba'] }),
    makeRecipe({ id: 'b', mealType: ['ana-yemek'] }),
    makeRecipe({ id: 'c', mealType: ['ana-yemek'] }),
  ];

  it('applies hard filters', () => {
    const out = suggest(recipes, ctx({ filters: { ...EMPTY_FILTERS, mealTypes: ['corba'] } }));
    expect(out.map((s) => s.recipe.id)).toEqual(['a']);
  });

  it('never suggests a dish cooked in the last 7 days when alternatives exist', () => {
    const history: CookedEntry[] = [
      { recipeId: 'b', at: NOW - 6.9 * DAY, rating: 5 },
      { recipeId: 'c', at: NOW - 1 * DAY, rating: 5 },
    ];
    for (let seed = 0; seed < 50; seed++) {
      const out = suggest(
        recipes,
        ctx({ history, favorites: ['b', 'c'], random: seededRandom(seed) }),
      );
      expect(out.map((s) => s.recipe.id)).toEqual(['a']);
    }
  });

  it('falls back to recently cooked dishes, least-recent ranked first, if nothing else matches', () => {
    const history: CookedEntry[] = [
      { recipeId: 'b', at: NOW - 1 * DAY },
      { recipeId: 'c', at: NOW - 2 * DAY },
    ];
    const out = suggest(
      recipes,
      ctx({ history, filters: { ...EMPTY_FILTERS, mealTypes: ['ana-yemek'] } }),
    );
    expect(out.map((s) => s.recipe.id).sort()).toEqual(['b', 'c']);
    expect(out.every((s) => s.reasons.some((r) => r.code === 'recentlyCooked'))).toBe(true);
  });

  it('allows a dish again after 7 days', () => {
    const out = suggest(
      recipes,
      ctx({
        history: [{ recipeId: 'b', at: NOW - 7 * DAY }],
        filters: { ...EMPTY_FILTERS, mealTypes: ['ana-yemek'] },
      }),
    );
    expect(out.map((s) => s.recipe.id).sort()).toEqual(['b', 'c']);
  });

  it('sorts by score and pushes rejected dishes down', () => {
    const out = suggest(recipes, ctx({ favorites: ['c'], rejected: { a: 1 } }));
    expect(out.map((s) => s.recipe.id)).toEqual(['c', 'b', 'a']);
  });

  it('returns an empty list when filters exclude everything', () => {
    expect(suggest(recipes, ctx({ filters: { ...EMPTY_FILTERS, diet: 'vegan' } }))).toEqual([]);
  });

  it('respects a custom recency window', () => {
    const out = suggest(
      recipes,
      ctx({
        history: [{ recipeId: 'a', at: NOW - 2 * DAY }],
        weights: { ...SUGGESTION_WEIGHTS, recencyDays: 1 },
      }),
    );
    expect(out).toHaveLength(3);
  });
});

describe('seededRandom', () => {
  it('is deterministic and within [0, 1)', () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    for (let i = 0; i < 100; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('side dishes when no meal type is chosen', () => {
  const main = makeRecipe({ id: 'main', season: ['kis'] });
  const dessert = makeRecipe({ id: 'dessert', mealType: ['tatli'], season: ['kis'] });
  const both = makeRecipe({ id: 'both', mealType: ['meze-salata', 'ana-yemek'], season: ['kis'] });

  it('ranks a dessert below a meal when unfiltered', () => {
    const d = scoreRecipe(dessert, ctx());
    expect(scoreRecipe(main, ctx()).score - d.score).toBe(SUGGESTION_WEIGHTS.sideDishPenalty);
    expect(scoreRecipe(both, ctx()).score).toBe(scoreRecipe(main, ctx()).score);
  });

  it('does not penalise sides once the user picks a meal type', () => {
    const filtered = ctx({ filters: { ...EMPTY_FILTERS, mealTypes: ['tatli'] } });
    expect(scoreRecipe(dessert, filtered).score).toBe(scoreRecipe(main, filtered).score);
  });

  it('leads with a meal on real data for every seed', () => {
    const sides = new Set(['tatli', 'meze-salata', 'pilav-makarna']);
    for (let seed = 0; seed < 50; seed++) {
      const [top] = suggest(RECIPES, ctx({ random: seededRandom(seed), ingredients: new Map() }));
      expect(top!.recipe.mealType.every((m) => sides.has(m))).toBe(false);
    }
  });
});

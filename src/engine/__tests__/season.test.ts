import { PRODUCE, RECIPES_BY_ID } from '@data/index';

import { SUGGESTION_WEIGHTS } from '@/config/suggestion';

import {
  monthOf,
  produceArriving,
  produceInSeason,
  seasonOf,
  seasonalMatch,
  type ProduceCalendar,
} from '../season';
import { scoreRecipe, type SuggestContext } from '../suggest';
import { validateProduce } from '../validateData';
import { NOW, makeRecipe } from './fixtures';

const CAL: ProduceCalendar = new Map([
  ['kabak', [5, 6, 7, 8, 9]],
  ['pirasa', [11, 12, 1, 2, 3]],
  ['bezelye', [4, 5, 6]],
]);

describe('calendar helpers', () => {
  it('reads the month and season of a date', () => {
    expect(monthOf(NOW)).toBe(7); // fixtures: 15 July
    expect(monthOf(new Date(2026, 0, 1).getTime())).toBe(1);
    expect(seasonOf(new Date(2026, 11, 14))).toBe('kis');
  });

  it('lists what is in season and what just arrived', () => {
    expect(produceInSeason(CAL, 5)).toEqual(['kabak', 'bezelye']);
    expect(produceArriving(CAL, 5)).toEqual(['kabak']);
    expect(produceArriving(CAL, 11)).toEqual(['pirasa']);
    expect(produceArriving(CAL, 1)).toEqual([]); // December → January wraps around
  });

  it('splits a recipe by in-season and out-of-season produce, skipping optional and all-year items', () => {
    const r = makeRecipe({
      id: 'r',
      ingredients: [
        { ingredientId: 'kabak', amount: 2, unit: 'adet' },
        { ingredientId: 'pirasa', amount: 1, unit: 'adet' },
        { ingredientId: 'bezelye', amount: 1, unit: 'su bardağı', optional: true },
        { ingredientId: 'sogan', amount: 1, unit: 'adet' },
        { ingredientId: 'kabak', amount: 1, unit: 'adet' },
      ],
    });
    expect(seasonalMatch(r, 7, CAL)).toEqual({ inSeason: ['kabak'], outOfSeason: ['pirasa'] });
  });
});

describe('scoreRecipe with the produce calendar', () => {
  const ctx = (o: Partial<SuggestContext> = {}): SuggestContext => ({
    filters: {
      mealTypes: ['ana-yemek'],
      maxTime: null,
      difficulty: null,
      diet: null,
      meatTypes: [],
      regions: [],
      seasons: [],
    },
    now: NOW,
    history: [],
    favorites: [],
    rejected: {},
    ingredients: new Map(),
    produce: CAL,
    random: () => 0,
    ...o,
  });
  const withIngs = (id: string, ...ings: string[]) =>
    makeRecipe({
      id,
      cookMin: 60,
      ingredients: ings.map((ingredientId) => ({ ingredientId, amount: 1, unit: 'adet' as const })),
    });

  it('rewards a dish whose produce is in season and names it', () => {
    const s = scoreRecipe(withIngs('a', 'kabak'), ctx());
    expect(s.score).toBeCloseTo(SUGGESTION_WEIGHTS.inSeason);
    expect(s.reasons).toEqual([{ code: 'inSeason', produce: ['kabak'] }]);
  });

  it('penalizes out-of-season produce, in proportion', () => {
    expect(scoreRecipe(withIngs('b', 'pirasa'), ctx()).score).toBeCloseTo(
      -SUGGESTION_WEIGHTS.outOfSeason,
    );
    const half = scoreRecipe(withIngs('c', 'kabak', 'pirasa'), ctx());
    expect(half.score).toBeCloseTo(
      SUGGESTION_WEIGHTS.inSeason / 2 - SUGGESTION_WEIGHTS.outOfSeason / 2,
    );
    expect(half.reasons).toEqual([{ code: 'inSeason', produce: ['kabak'] }]);
  });

  it('falls back to the season tag for dishes without fresh produce', () => {
    const summer = makeRecipe({ id: 'd', season: ['yaz'], cookMin: 60 });
    expect(scoreRecipe(summer, ctx()).reasons).toEqual([{ code: 'inSeason', produce: [] }]);
    const winter = makeRecipe({ id: 'e', season: ['kis'], cookMin: 60 });
    expect(scoreRecipe(winter, ctx()).score).toBe(0);
  });
});

describe('bundled produce calendar', () => {
  it('passes validation and has winter and summer produce', () => {
    const { readFileSync } = jest.requireActual<typeof import('node:fs')>('node:fs');
    const read = (f: string) => JSON.parse(readFileSync(`${__dirname}/../../../data/${f}`, 'utf8'));
    expect(validateProduce(read('produce.v1.json'), read('ingredients.v1.json'))).toEqual([]);
    expect(produceInSeason(PRODUCE, 1)).toContain('pirasa');
    expect(produceInSeason(PRODUCE, 7)).toContain('patlican');
    expect(produceInSeason(PRODUCE, 7)).not.toContain('pirasa');
  });

  it('suggests patlıcan dishes in summer and not in winter', () => {
    const karniyarik = RECIPES_BY_ID.get('karniyarik')!;
    expect(seasonalMatch(karniyarik, 7, PRODUCE).outOfSeason).toEqual([]);
    expect(seasonalMatch(karniyarik, 1, PRODUCE).inSeason).toEqual([]);
  });
});

describe('validateProduce', () => {
  const dict = {
    schemaVersion: 1,
    ingredients: [
      { id: 'kabak', isPantryStaple: false },
      { id: 'tuz', isPantryStaple: true },
    ],
  };
  const check = (produce: unknown[]) => validateProduce({ schemaVersion: 1, produce }, dict);

  it('accepts a valid entry', () => {
    expect(check([{ ingredientId: 'kabak', months: [5, 6] }])).toEqual([]);
  });

  it('rejects unknown, duplicate and staple ingredients and bad months', () => {
    const issues = check([
      { ingredientId: 'nope', months: [1] },
      { ingredientId: 'kabak', months: [0, 13] },
      { ingredientId: 'kabak', months: [1, 1] },
      { ingredientId: 'tuz', months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
      'x',
    ]).map((i) => i.message);
    expect(issues).toEqual([
      'unknown ingredient "nope"',
      'months must be 1–11 distinct whole numbers from 1 to 12',
      'duplicate ingredient "kabak"',
      'months must be 1–11 distinct whole numbers from 1 to 12',
      '"tuz" is a pantry staple',
      'months must be 1–11 distinct whole numbers from 1 to 12',
      'not an object',
    ]);
    expect(validateProduce(null, dict)[0]!.message).toMatch(/schemaVersion/);
  });
});

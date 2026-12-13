import { INGREDIENTS } from '@data/index';

import { EMPTY_FILTERS } from '@/types';

import {
  activeFilterKeys,
  applyFilters,
  clearFilter,
  matchesFilters,
  suggestRelaxations,
  totalMinutes,
} from '../filters';
import {
  matchPantry,
  rankByPantry,
  requiredIngredientIds,
  resolveIngredient,
  searchIngredients,
} from '../pantry';
import { seasonOf } from '../season';
import { normalizeText } from '../text';
import { dictOf, makeIngredient, makeRecipe } from './fixtures';

describe('filters', () => {
  const quickVegan = makeRecipe({
    id: 'qv',
    prepMin: 5,
    cookMin: 5,
    difficulty: 1,
    diet: { vegetarian: true, vegan: true, glutenFree: true },
    meatType: 'yok',
    region: 'Ege',
    season: ['yaz'],
    mealType: ['zeytinyagli'],
  });
  const slowMeat = makeRecipe({
    id: 'sm',
    prepMin: 30,
    cookMin: 60,
    difficulty: 3,
    meatType: 'kuzu',
    region: 'Güneydoğu',
    season: ['kis'],
  });
  const veggie = makeRecipe({
    id: 'vg',
    diet: { vegetarian: true, vegan: false, glutenFree: false },
    meatType: 'yok',
  });

  it('computes total minutes', () => {
    expect(totalMinutes(slowMeat)).toBe(90);
  });

  it('passes everything with empty filters', () => {
    expect(applyFilters([quickVegan, slowMeat, veggie], EMPTY_FILTERS)).toHaveLength(3);
  });

  it.each([
    [{ maxTime: 15 as const }, ['qv']],
    [{ maxTime: 60 as const }, ['qv', 'vg']],
    [{ maxTime: 'over60' as const }, ['sm']],
    [{ difficulty: 3 as const }, ['sm']],
    [{ diet: 'vegan' as const }, ['qv']],
    [{ diet: 'vegetarian' as const }, ['qv', 'vg']],
    [{ meatTypes: ['kuzu' as const] }, ['sm']],
    [{ regions: ['Ege' as const] }, ['qv']],
    [{ seasons: ['kis' as const] }, ['sm', 'vg']],
    [{ mealTypes: ['zeytinyagli' as const] }, ['qv']],
  ])('filters by %o', (partial, expected) => {
    const out = applyFilters([quickVegan, slowMeat, veggie], { ...EMPTY_FILTERS, ...partial });
    expect(out.map((r) => r.id)).toEqual(expected);
  });

  it('matches meal types by any overlap', () => {
    const r = makeRecipe({ id: 'm', mealType: ['ana-yemek', 'hamur-isi'] });
    expect(matchesFilters(r, { ...EMPTY_FILTERS, mealTypes: ['hamur-isi'] })).toBe(true);
  });

  it('lists and clears active filters', () => {
    const f = { ...EMPTY_FILTERS, diet: 'vegan' as const, regions: ['Ege' as const] };
    expect(activeFilterKeys(f)).toEqual(['diet', 'regions']);
    expect(clearFilter(f, 'diet').diet).toBeNull();
    expect(clearFilter(f, 'regions').regions).toEqual([]);
  });

  it('suggests which filter to remove when nothing matches', () => {
    const f = { ...EMPTY_FILTERS, diet: 'vegan' as const, meatTypes: ['kuzu' as const] };
    expect(applyFilters([quickVegan, slowMeat, veggie], f)).toEqual([]);
    expect(suggestRelaxations([quickVegan, slowMeat, veggie], f)).toEqual([
      { key: 'diet', count: 1 },
      { key: 'meatTypes', count: 1 },
    ]);
  });
});

describe('pantry matching', () => {
  const dict = dictOf(
    makeIngredient('patlican'),
    makeIngredient('kiyma'),
    makeIngredient('domates'),
    makeIngredient('tuz', { isPantryStaple: true }),
    makeIngredient('maydanoz'),
  );
  const karniyarik = makeRecipe({
    id: 'karniyarik',
    ingredients: [
      { ingredientId: 'patlican', amount: 6, unit: 'adet' },
      { ingredientId: 'kiyma', amount: 300, unit: 'gr' },
      { ingredientId: 'domates', amount: 2, unit: 'adet' },
      { ingredientId: 'domates', amount: 1, unit: 'adet', note: 'üstü için' },
      { ingredientId: 'tuz', amount: 1, unit: 'çay kaşığı' },
      { ingredientId: 'maydanoz', amount: 1, unit: 'demet', optional: true },
    ],
  });
  const salad = makeRecipe({
    id: 'salad',
    ingredients: [{ ingredientId: 'domates', amount: 2, unit: 'adet' }],
  });
  const stapleOnly = makeRecipe({
    id: 'staple',
    ingredients: [{ ingredientId: 'tuz', amount: 1, unit: 'tutam' }],
  });

  it('ignores staples, optional items and duplicates', () => {
    expect(requiredIngredientIds(karniyarik, dict)).toEqual(['patlican', 'kiyma', 'domates']);
  });

  it('reports have, missing and ratio', () => {
    expect(matchPantry(karniyarik, new Set(['patlican', 'domates']), dict)).toEqual({
      have: ['patlican', 'domates'],
      missing: ['kiyma'],
      ratio: 2 / 3,
    });
    expect(matchPantry(stapleOnly, new Set(), dict).ratio).toBe(1);
  });

  it('ranks by fewest missing and drops recipes that use nothing selected', () => {
    const out = rankByPantry([karniyarik, salad, stapleOnly], new Set(['domates']), dict, 2);
    expect(out.map((x) => x.recipe.id)).toEqual(['salad', 'karniyarik']);
    expect(out[1]!.match.missing).toEqual(['patlican', 'kiyma']);
    expect(rankByPantry([karniyarik], new Set(['domates']), dict, 1)).toEqual([]);
  });

  it('breaks ties by ratio, then match count, then name', () => {
    const a = makeRecipe({
      id: 'a',
      name_tr: 'B',
      ingredients: [
        { ingredientId: 'domates', amount: 1, unit: 'adet' },
        { ingredientId: 'kiyma', amount: 1, unit: 'gr' },
      ],
    });
    const b = makeRecipe({ id: 'b', name_tr: 'A', ingredients: salad.ingredients });
    const c = makeRecipe({ id: 'c', name_tr: 'C', ingredients: salad.ingredients });
    const out = rankByPantry([a, c, b], new Set(['domates', 'kiyma']), dict, 2);
    expect(out.map((x) => x.recipe.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('ingredient search', () => {
  it('finds by alias, accent-insensitive ("salca" → domates salçası)', () => {
    expect(searchIngredients('salca', INGREDIENTS).map((i) => i.id)).toContain('domates-salcasi');
    expect(resolveIngredient('salça', INGREDIENTS)).toBe('domates-salcasi');
    expect(resolveIngredient('Domates Salçası', INGREDIENTS)).toBe('domates-salcasi');
    expect(resolveIngredient('tomato paste', INGREDIENTS)).toBe('domates-salcasi');
    expect(resolveIngredient('unicorn', INGREDIENTS)).toBeNull();
  });

  it('ranks exact name matches first', () => {
    expect(searchIngredients('domates', INGREDIENTS)[0]!.id).toBe('domates');
    expect(searchIngredients('biber', INGREDIENTS)[0]!.id).toBe('biber-salcasi');
  });

  it('finds substrings and word prefixes', () => {
    expect(searchIngredients('fasul', INGREDIENTS).map((i) => i.id)).toEqual(
      expect.arrayContaining(['kuru-fasulye', 'taze-fasulye']),
    );
    expect(searchIngredients('lican', INGREDIENTS).map((i) => i.id)).toContain('patlican');
  });

  it('lists non-staples for an empty query and respects the limit', () => {
    const all = searchIngredients('', INGREDIENTS, 500);
    expect(all.every((i) => !i.isPantryStaple)).toBe(true);
    expect(searchIngredients('', INGREDIENTS, 3)).toHaveLength(3);
  });
});

describe('text and season helpers', () => {
  it('normalizes Turkish text', () => {
    expect(normalizeText('  İMAM   Bayıldı ')).toBe('imam bayildi');
    expect(normalizeText('ÇĞÖŞÜ çğöşü')).toBe('cgosu cgosu');
  });

  it('maps months to seasons', () => {
    expect(seasonOf(new Date(2026, 0, 10))).toBe('kis');
    expect(seasonOf(new Date(2026, 3, 10))).toBe('ilkbahar');
    expect(seasonOf(new Date(2026, 6, 10))).toBe('yaz');
    expect(seasonOf(new Date(2026, 9, 10))).toBe('sonbahar');
    expect(seasonOf(new Date(2026, 11, 10))).toBe('kis');
  });
});

import { INGREDIENTS_BY_ID, RECIPES, RECIPES_BY_ID } from '@data/index';

import type { ShoppingItem } from '@/types';

import { COURSES, MAX_MENU_POINTS, buildMenu, checkMenu, menuMinutes } from '../menu';
import { addToShoppingList, groupShoppingList, recipeToShopping } from '../shopping';
import { seededRandom } from '../suggest';
import {
  clockNow,
  createTimer,
  isDone,
  isRunning,
  pauseTimer,
  remainingSec,
  resetTimer,
  startTimer,
  stepTimerSec,
} from '../timers';
import { DAY, NOW, dictOf, makeIngredient, makeRecipe } from './fixtures';

const byId = (id: string) => RECIPES_BY_ID.get(id)!;

describe('buildMenu (real data)', () => {
  it('fills all five courses with a balanced, non-repeating menu for many seeds', () => {
    for (let seed = 0; seed < 200; seed++) {
      const menu = buildMenu(RECIPES, { random: seededRandom(seed), now: NOW });
      for (const c of COURSES) {
        expect(menu[c]).not.toBeNull();
        expect(menu[c]!.mealType).toContain(c);
      }
      const check = checkMenu(menu);
      expect(check.heavyCount).toBeLessThanOrEqual(1);
      expect(check.points).toBeLessThanOrEqual(MAX_MENU_POINTS);
      expect(check.repeatedMainIngredients).toEqual([]);
      expect(check.balanced).toBe(true);
    }
  });

  it('respects a vegetarian diet', () => {
    for (let seed = 0; seed < 30; seed++) {
      const menu = buildMenu(RECIPES, { diet: 'vegetarian', random: seededRandom(seed) });
      for (const r of Object.values(menu)) if (r) expect(r.diet.vegetarian).toBe(true);
    }
  });

  it('keeps locked courses and never re-picks an excluded dish', () => {
    const karniyarik = byId('karniyarik');
    for (let seed = 0; seed < 30; seed++) {
      const menu = buildMenu(RECIPES, {
        locked: { 'ana-yemek': karniyarik },
        exclude: { tatli: ['sutlac'] },
        random: seededRandom(seed),
      });
      expect(menu['ana-yemek']).toBe(karniyarik);
      expect(menu.tatli?.id).not.toBe('sutlac');
      // karnıyarık is heavy and built on eggplant: no other heavy course, no imam bayıldı
      expect(Object.values(menu).filter((r) => r?.weight === 'heavy')).toHaveLength(1);
      expect(Object.values(menu).filter((r) => r?.mainIngredient === 'patlican')).toHaveLength(1);
    }
  });

  it('prefers dishes that pair with the main course', () => {
    // With no randomness, the pairing bonus decides: kuru fasulye pairs with pirinç pilavı.
    const menu = buildMenu(RECIPES, {
      locked: { 'ana-yemek': byId('kuru-fasulye') },
      random: () => 0,
    });
    expect(menu['pilav-makarna']?.id).toBe('pirinc-pilavi');
  });

  it('leaves a course empty when nothing fits and avoids recently cooked dishes', () => {
    const soupA = makeRecipe({ id: 'a', mealType: ['corba'], mainIngredient: 'x' });
    const soupB = makeRecipe({ id: 'b', mealType: ['corba'], mainIngredient: 'y' });
    const menu = buildMenu([soupA, soupB], {
      history: [{ recipeId: 'a', at: NOW - DAY }],
      now: NOW,
      random: () => 0.5,
    });
    expect(menu.corba?.id).toBe('b');
    expect(menu.tatli).toBeNull();
    expect(buildMenu([]).corba).toBeNull();
  });

  it('flags unbalanced menus', () => {
    const heavy = (id: string, main: string) =>
      makeRecipe({ id, weight: 'heavy', mainIngredient: main });
    const check = checkMenu({ corba: heavy('a', 'x'), 'ana-yemek': heavy('b', 'x') });
    expect(check).toEqual({
      points: 6,
      heavyCount: 2,
      repeatedMainIngredients: ['x'],
      balanced: false,
    });
  });

  it('estimates total cooking time', () => {
    const menu = buildMenu(RECIPES, { random: seededRandom(3) });
    const times = Object.values(menu).map((r) => r!.prepMin + r!.cookMin);
    expect(menuMinutes(menu)).toBeGreaterThanOrEqual(Math.max(...times));
    expect(menuMinutes(buildMenu([]))).toBe(0);
  });
});

describe('shopping list', () => {
  const dict = dictOf(
    makeIngredient('domates'),
    makeIngredient('sut'),
    makeIngredient('tuz', { isPantryStaple: true }),
  );
  let n = 0;
  const makeId = () => `id${++n}`;
  beforeEach(() => {
    n = 0;
  });

  it('builds lines from a recipe, scaled, without staples or optional items', () => {
    const r = makeRecipe({
      id: 'r',
      servings: 4,
      ingredients: [
        { ingredientId: 'domates', amount: 2, unit: 'adet' },
        { ingredientId: 'tuz', amount: 1, unit: 'tutam' },
        { ingredientId: 'sut', amount: 1, unit: 'su bardağı', optional: true },
      ],
    });
    expect(recipeToShopping(r, dict, { servings: 8 })).toEqual([
      { ingredientId: 'domates', amount: 4, unit: 'adet', recipeId: 'r' },
    ]);
    expect(recipeToShopping(r, dict, { only: new Set(['sut']) })).toEqual([]);
  });

  it('merges duplicates and combines quantities when units match', () => {
    let list: ShoppingItem[] = [];
    list = addToShoppingList(
      list,
      [
        { ingredientId: 'domates', amount: 2, unit: 'adet', recipeId: 'a' },
        { ingredientId: 'sut', amount: 1, unit: 'su bardağı', recipeId: 'a' },
      ],
      makeId,
    );
    list = addToShoppingList(
      list,
      [
        { ingredientId: 'domates', amount: 3, unit: 'adet', recipeId: 'b' },
        { ingredientId: 'sut', amount: 1, unit: 'lt', recipeId: 'b' },
        { ingredientId: 'domates', amount: 500, unit: 'gr', recipeId: 'b' },
      ],
      makeId,
    );
    expect(list).toEqual([
      {
        id: 'id1',
        ingredientId: 'domates',
        amount: 5,
        unit: 'adet',
        checked: false,
        sources: ['a', 'b'],
      },
      {
        id: 'id2',
        ingredientId: 'sut',
        amount: 1.2,
        unit: 'lt',
        checked: false,
        sources: ['a', 'b'],
      },
      {
        id: 'id3',
        ingredientId: 'domates',
        amount: 500,
        unit: 'gr',
        checked: false,
        sources: ['b'],
      },
    ]);
  });

  it('does not merge into checked lines, and merges amount-less lines', () => {
    const list: ShoppingItem[] = [
      { id: 'x', ingredientId: 'domates', amount: 2, unit: 'adet', checked: true, sources: ['a'] },
      { id: 'y', ingredientId: 'sut', amount: null, unit: null, checked: false, sources: ['a'] },
    ];
    const out = addToShoppingList(
      list,
      [
        { ingredientId: 'domates', amount: 1, unit: 'adet', recipeId: 'a' },
        { ingredientId: 'sut', amount: null, unit: null, recipeId: 'b' },
        { ingredientId: 'sut', amount: 1, unit: 'lt', recipeId: 'b' },
      ],
      makeId,
    );
    expect(out.map((i) => [i.ingredientId, i.amount, i.checked, i.sources])).toEqual([
      ['domates', 2, true, ['a']],
      ['sut', null, false, ['a', 'b']],
      ['domates', 1, false, ['a']],
      ['sut', 1, false, ['b']],
    ]);
    expect(list[0]!.sources).toEqual(['a']); // input not mutated
  });

  it('merges a whole menu from real data', () => {
    const menu = buildMenu(RECIPES, { random: seededRandom(7) });
    const inputs = Object.values(menu).flatMap((r) => recipeToShopping(r!, INGREDIENTS_BY_ID));
    const list = addToShoppingList([], inputs, makeId);
    const keys = list.map((i) => `${i.ingredientId}|${i.unit}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(list.every((i) => !INGREDIENTS_BY_ID.get(i.ingredientId)!.isPantryStaple)).toBe(true);
  });

  it('groups by category with unchecked items first', () => {
    const d = dictOf(
      makeIngredient('a', { category: 'sebze' }),
      makeIngredient('b', { category: 'sebze' }),
    );
    const groups = groupShoppingList(
      [
        { id: '1', ingredientId: 'a', amount: 1, unit: 'adet', checked: true, sources: [] },
        { id: '2', ingredientId: 'b', amount: 1, unit: 'adet', checked: false, sources: [] },
        { id: '3', ingredientId: 'zzz', amount: 1, unit: 'adet', checked: false, sources: [] },
      ],
      d,
    );
    expect(groups.map((g) => [g.category, g.items.map((i) => i.id)])).toEqual([
      ['sebze', ['2', '1']],
      ['diger', ['3']],
    ]);
  });
});

describe('timers', () => {
  const step = (text_tr: string, text_en: string, timerSec?: number) => ({
    order: 1,
    text_tr,
    text_en,
    timerSec,
  });

  it('prefers timerSec from data', () => {
    expect(stepTimerSec(step('25 dakika', '25 minutes', 99), 'tr')).toBe(99);
  });

  it.each([
    ['Kısık ateşte 25 dakika pişirin.', 'tr', 1500],
    ['2-3 dk soteleyin.', 'tr', 120],
    ['1 saat bekletin.', 'tr', 3600],
    ['1,5 saat haşlayın.', 'tr', 5400],
    ['30 saniye çırpın.', 'tr', 30],
    ['Karıştırın.', 'tr', null],
  ] as const)('parses "%s"', (text, lang, expected) => {
    expect(stepTimerSec(step(text, ''), lang)).toBe(expected);
  });

  it.each([
    ['Simmer for 25 minutes.', 1500],
    ['Cook 2–3 minutes.', 120],
    ['Rest for 1 hour.', 3600],
    ['Whisk 30 seconds.', 30],
    ['Bake 10 mins.', 600],
    ['Serve.', null],
  ] as const)('parses "%s"', (text, expected) => {
    expect(stepTimerSec(step('', text), 'en')).toBe(expected);
  });

  it('counts down from the clock and survives pause/resume', () => {
    let t = createTimer('t', 'Pilav', 600);
    expect(isRunning(t)).toBe(false);
    expect(remainingSec(t, 0)).toBe(600);
    t = startTimer(t, 1_000);
    expect(startTimer(t, 5_000)).toBe(t); // already running
    expect(remainingSec(t, 61_000)).toBe(540);
    t = pauseTimer(t, 61_000);
    expect(pauseTimer(t, 99_000)).toBe(t); // already paused
    expect(remainingSec(t, 500_000)).toBe(540); // paused: time does not pass
    t = startTimer(t, 500_000);
    expect(isDone(t, 500_000 + 539_000)).toBe(false);
    expect(isDone(t, 500_000 + 540_000)).toBe(true);
    expect(remainingSec(t, 2_000_000)).toBe(0);
    expect(resetTimer(t)).toMatchObject({ endsAt: null, pausedRemainingSec: 600 });
  });
});

describe('clockNow', () => {
  it('returns the wall clock', () => {
    const before = Date.now();
    expect(clockNow()).toBeGreaterThanOrEqual(before);
  });
});

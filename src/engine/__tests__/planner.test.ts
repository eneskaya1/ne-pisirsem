import { RECIPES, RECIPES_BY_ID } from '@data/index';

import type { Recipe } from '@/types';

import {
  PLAN_DAYS,
  dayKey,
  fillPlan,
  isDinner,
  placeInPlan,
  plannedDay,
  prunePlan,
  swapDay,
  upcomingDays,
  varietyPenalty,
} from '../planner';
import { seededRandom } from '../suggest';
import { DAY, NOW, makeRecipe } from './fixtures';

const week = (plan: Record<string, string>) =>
  upcomingDays(NOW).map((d) => (plan[d.key] ? RECIPES_BY_ID.get(plan[d.key]!)! : null));

describe('dates', () => {
  it('lists today and the next six days as local date keys', () => {
    const days = upcomingDays(NOW);
    expect(days).toHaveLength(PLAN_DAYS);
    expect(days[0]!.key).toBe(dayKey(NOW));
    expect(days[6]!.key).toBe(dayKey(NOW + 6 * DAY));
    expect(new Set(days.map((d) => d.key)).size).toBe(PLAN_DAYS);
  });

  it('crosses month and year boundaries', () => {
    const nye = new Date(2026, 11, 29, 20).getTime();
    expect(upcomingDays(nye).map((d) => d.key)).toEqual([
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
      '2027-01-04',
    ]);
  });

  it('prunes days before today and keeps today', () => {
    const plan = { [dayKey(NOW - DAY)]: 'a', [dayKey(NOW)]: 'b', [dayKey(NOW + DAY)]: 'c' };
    expect(prunePlan(plan, NOW)).toEqual({ [dayKey(NOW)]: 'b', [dayKey(NOW + DAY)]: 'c' });
  });
});

describe('fillPlan (real data)', () => {
  it('fills all seven evenings with distinct dinners and varied meat, for many seeds', () => {
    for (let seed = 0; seed < 200; seed++) {
      const plan = fillPlan(RECIPES, {}, { now: NOW, random: seededRandom(seed) });
      const w = week(plan);
      expect(w.every((r) => r && isDinner(r))).toBe(true);
      const dishes = w as Recipe[];
      expect(new Set(dishes.map((r) => r.id)).size).toBe(PLAN_DAYS);
      for (let i = 1; i < dishes.length; i++) {
        const [a, b] = [dishes[i - 1]!, dishes[i]!];
        if (a.meatType !== 'yok') expect(b.meatType).not.toBe(a.meatType);
        expect(b.mainIngredient).not.toBe(a.mainIngredient);
        expect(a.weight === 'heavy' && b.weight === 'heavy').toBe(false);
      }
      expect(dishes.filter((r) => r.meatType !== 'yok').length).toBeLessThanOrEqual(4);
    }
  });

  it('keeps planned days and fills only the empty ones', () => {
    const days = upcomingDays(NOW);
    const fixed = { [days[2]!.key]: 'manti', [days[5]!.key]: 'imam-bayildi' };
    const plan = fillPlan(RECIPES, fixed, { now: NOW, random: seededRandom(3) });
    expect(plan[days[2]!.key]).toBe('manti');
    expect(plan[days[5]!.key]).toBe('imam-bayildi');
    expect(Object.keys(plan)).toHaveLength(PLAN_DAYS);
    expect(Object.values(plan).filter((id) => id === 'manti')).toHaveLength(1);
  });

  it('fills only the requested days', () => {
    const key = upcomingDays(NOW)[4]!.key;
    expect(Object.keys(fillPlan(RECIPES, {}, { now: NOW, days: [key] }))).toEqual([key]);
  });

  it('respects a vegan diet', () => {
    for (let seed = 0; seed < 30; seed++) {
      const plan = fillPlan(RECIPES, {}, { now: NOW, diet: 'vegan', random: seededRandom(seed) });
      expect(Object.values(plan).every((id) => RECIPES_BY_ID.get(id)!.diet.vegan)).toBe(true);
    }
  });

  it('avoids a dish cooked in the last week', () => {
    for (let seed = 0; seed < 50; seed++) {
      const plan = fillPlan(
        RECIPES,
        {},
        {
          now: NOW,
          random: seededRandom(seed),
          history: [{ recipeId: 'karniyarik', at: NOW - DAY }],
        },
      );
      // Allowed back only once the 7 days since cooking are over (the last planned day).
      const days = upcomingDays(NOW);
      expect(days.slice(0, 5).some((d) => plan[d.key] === 'karniyarik')).toBe(false);
    }
  });

  it('leaves a day empty when no dish is left', () => {
    const only = [makeRecipe({ id: 'a' }), makeRecipe({ id: 'b', mainIngredient: 'b' })];
    const plan = fillPlan(only, {}, { now: NOW, random: seededRandom(1) });
    expect(Object.keys(plan)).toHaveLength(2);
  });
});

describe('swapDay', () => {
  it('changes only that day, to a different dish', () => {
    const days = upcomingDays(NOW);
    const plan = fillPlan(RECIPES, {}, { now: NOW, random: seededRandom(7) });
    for (let seed = 0; seed < 20; seed++) {
      const next = swapDay(RECIPES, plan, days[3]!.key, { now: NOW, random: seededRandom(seed) });
      expect(next[days[3]!.key]).not.toBe(plan[days[3]!.key]);
      for (const d of days) if (d.key !== days[3]!.key) expect(next[d.key]).toBe(plan[d.key]);
    }
  });

  it('keeps the dish when there is no alternative', () => {
    const key = dayKey(NOW);
    const plan = { [key]: 'a' };
    expect(swapDay([makeRecipe({ id: 'a' })], plan, key, { now: NOW })).toBe(plan);
  });
});

describe('varietyPenalty', () => {
  const beef = makeRecipe({
    id: 'beef',
    meatType: 'dana',
    mainIngredient: 'dana',
    weight: 'heavy',
  });
  const beef2 = makeRecipe({
    id: 'beef2',
    meatType: 'dana',
    mainIngredient: 'x',
    weight: 'medium',
  });
  const veg = makeRecipe({ id: 'veg', meatType: 'yok', mainIngredient: 'v', weight: 'heavy' });

  it('is zero for an unrelated meatless neighbour', () => {
    const veg2 = makeRecipe({ id: 'veg2', meatType: 'yok', mainIngredient: 'w', weight: 'light' });
    expect(varietyPenalty(veg2, 1, [veg, null, null])).toBe(0);
  });

  it('adds up meat, heavy and main-ingredient clashes with neighbours', () => {
    // same meat next day (3) + second beef dish in the week (2) + heavy after heavy (2)
    const heavyBeef = { ...beef2, weight: 'heavy' as const };
    expect(varietyPenalty(heavyBeef, 1, [beef, null])).toBe(7);
    expect(varietyPenalty(veg, 1, [veg, null])).toBe(3 + 2); // same main ingredient + heavy
  });

  it('penalizes a fifth meat day', () => {
    const meats = ['kuzu', 'tavuk', 'balik', 'kiyma'] as const;
    const w = meats.map((m) => makeRecipe({ id: m, meatType: m, mainIngredient: m }));
    expect(varietyPenalty(beef2, 6, [...w, null, null, null])).toBe(2);
  });
});

describe('placeInPlan', () => {
  it('puts a dish on a day, replacing what was there', () => {
    expect(placeInPlan({ a: 'x', b: 'y' }, 'b', 'z')).toEqual({ a: 'x', b: 'z' });
  });

  it('moves a dish that was already planned on another day', () => {
    const next = placeInPlan({ a: 'x', b: 'y' }, 'c', 'x');
    expect(next).toEqual({ b: 'y', c: 'x' });
    expect(plannedDay(next, 'x')).toBe('c');
    expect(plannedDay(next, 'nope')).toBeUndefined();
  });
});

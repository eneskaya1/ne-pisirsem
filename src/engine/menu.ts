import type { CookedEntry, DietFilter, Recipe, Weight } from '@/types';

import { totalMinutes } from './filters';
import { isRecentlyCooked } from './suggest';

/** A traditional set meal, in serving order. */
export const COURSES = ['corba', 'ana-yemek', 'pilav-makarna', 'meze-salata', 'tatli'] as const;
export type Course = (typeof COURSES)[number];

/** The order courses are chosen in: the main course anchors the rest. */
const PICK_ORDER: Course[] = ['ana-yemek', 'corba', 'pilav-makarna', 'meze-salata', 'tatli'];

export const WEIGHT_POINTS: Record<Weight, number> = { light: 1, medium: 2, heavy: 3 };
/** Max weight points for a 5-course menu: e.g. heavy main + medium pilaf + 3 light courses = 8. */
export const MAX_MENU_POINTS = 9;
export const MAX_HEAVY = 1;

export type Menu = Record<Course, Recipe | null>;

export interface MenuOptions {
  diet?: DietFilter | null;
  /** Courses the user kept; they are never changed. */
  locked?: Partial<Record<Course, Recipe>>;
  /** Recipe ids to avoid per course (e.g. the one being swapped out). */
  exclude?: Partial<Record<Course, string[]>>;
  history?: CookedEntry[];
  now?: number;
  random?: () => number;
  /** Only dishes that can be cooked in this many minutes (e.g. the time left before iftar). */
  maxMinutes?: number;
}

export interface MenuCheck {
  points: number;
  heavyCount: number;
  repeatedMainIngredients: string[];
  balanced: boolean;
}

export function checkMenu(menu: Partial<Menu>): MenuCheck {
  const picked = Object.values(menu).filter((r): r is Recipe => !!r);
  const points = picked.reduce((sum, r) => sum + WEIGHT_POINTS[r.weight], 0);
  const heavyCount = picked.filter((r) => r.weight === 'heavy').length;
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const r of picked) {
    if (seen.has(r.mainIngredient)) repeated.add(r.mainIngredient);
    seen.add(r.mainIngredient);
  }
  return {
    points,
    heavyCount,
    repeatedMainIngredients: [...repeated],
    balanced: heavyCount <= MAX_HEAVY && points <= MAX_MENU_POINTS && repeated.size === 0,
  };
}

export function dietOk(r: Recipe, diet: DietFilter | null | undefined): boolean {
  if (diet === 'vegan') return r.diet.vegan;
  if (diet === 'vegetarian') return r.diet.vegetarian;
  return true;
}

const pairs = (a: Recipe, b: Recipe) => a.pairsWith.includes(b.id) || b.pairsWith.includes(a.id);

/**
 * Build a balanced menu greedily: main course first, then the rest.
 * A candidate is allowed only if the menu stays balanced and the remaining courses can still be
 * filled with light dishes. Among allowed candidates we prefer dishes that "pair" with what is
 * already chosen, avoid ones cooked in the last 7 days, and add randomness for variety.
 * A course is `null` when no dish fits.
 */
export function buildMenu(recipes: Recipe[], opts: MenuOptions = {}): Menu {
  const random = opts.random ?? Math.random;
  const now = opts.now ?? Date.now();
  const history = opts.history ?? [];
  const menu: Menu = {
    corba: null,
    'ana-yemek': null,
    'pilav-makarna': null,
    'meze-salata': null,
    tatli: null,
  };
  for (const c of COURSES) menu[c] = opts.locked?.[c] ?? null;

  const order = PICK_ORDER.filter((c) => !menu[c]);
  order.forEach((course, i) => {
    const remainingAfter = order.length - i - 1;
    const picked = Object.values(menu).filter((r): r is Recipe => !!r);
    const used = new Set(picked.map((r) => r.id));
    const base = checkMenu(menu);

    const candidates = recipes.filter((r) => {
      if (!r.mealType.includes(course) || used.has(r.id)) return false;
      if (opts.exclude?.[course]?.includes(r.id)) return false;
      if (!dietOk(r, opts.diet)) return false;
      if (opts.maxMinutes !== undefined && totalMinutes(r) > opts.maxMinutes) return false;
      if (picked.some((p) => p.mainIngredient === r.mainIngredient)) return false;
      const heavy = base.heavyCount + (r.weight === 'heavy' ? 1 : 0);
      const points = base.points + WEIGHT_POINTS[r.weight] + remainingAfter * WEIGHT_POINTS.light;
      return heavy <= MAX_HEAVY && points <= MAX_MENU_POINTS;
    });

    let best: Recipe | null = null;
    let bestScore = -Infinity;
    for (const r of candidates) {
      let score = random();
      if (picked.some((p) => pairs(p, r))) score += 1;
      if (isRecentlyCooked(r.id, history, now)) score -= 2;
      if (score > bestScore) {
        best = r;
        bestScore = score;
      }
    }
    menu[course] = best;
  });
  return menu;
}

/** Rough time to cook the whole menu: the longest dish plus a third of the others (things overlap). */
export function menuMinutes(menu: Menu): number {
  const times = Object.values(menu)
    .filter((r): r is Recipe => !!r)
    .map(totalMinutes)
    .sort((a, b) => b - a);
  if (!times.length) return 0;
  const [longest, ...rest] = times as [number, ...number[]];
  return Math.round(longest + rest.reduce((a, b) => a + b, 0) / 3);
}

import { PLANNER_WEIGHTS } from '@/config/suggestion';
import { EMPTY_FILTERS, type CookedEntry, type DietFilter, type Recipe } from '@/types';

import type { ProduceCalendar } from './season';
import { scoreRecipe } from './suggest';

/** Days shown in the planner: today and the next six. */
export const PLAN_DAYS = 7;

/** Planned dinners: local date key ("2026-12-14") → recipe id. Days without a dish are absent. */
export type Plan = Record<string, string>;

export interface PlanDay {
  key: string;
  /** Local noon of that day, epoch ms (noon keeps DST shifts from moving it to another day). */
  at: number;
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
  month: number;
  date: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date of `ms` as "YYYY-MM-DD". */
export function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Today and the following days, in order. */
export function upcomingDays(now: number, count: number = PLAN_DAYS): PlanDay[] {
  const today = new Date(now);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i, 12);
    return {
      key: dayKey(d.getTime()),
      at: d.getTime(),
      weekday: d.getDay(),
      month: d.getMonth(),
      date: d.getDate(),
    };
  });
}

/** Drop days before today, so the stored plan doesn't grow forever. */
export function prunePlan(plan: Plan, now: number): Plan {
  const today = dayKey(now);
  return Object.fromEntries(Object.entries(plan).filter(([k]) => k >= today));
}

/** A dish that makes a dinner on its own: a main course or an olive-oil vegetable dish. */
export const isDinner = (r: Recipe) =>
  r.mealType.includes('ana-yemek') || r.mealType.includes('zeytinyagli');

function dietOk(r: Recipe, diet: DietFilter | null | undefined): boolean {
  if (diet === 'vegan') return r.diet.vegan;
  if (diet === 'vegetarian') return r.diet.vegetarian;
  return true;
}

export interface FillOptions {
  now?: number;
  diet?: DietFilter | null;
  history?: CookedEntry[];
  favorites?: string[];
  /** Monthly produce calendar, so each evening favours what is in season that month. */
  produce?: ProduceCalendar;
  /** Day keys to fill. Defaults to every empty day in the window. Filled days are never changed. */
  days?: string[];
  /** Recipe ids not to use, per day key (e.g. the dish being swapped out). */
  exclude?: Record<string, string[]>;
  random?: () => number;
}

/** Variety penalty for putting `r` on day `i` of `week`, given the dishes already planned. */
export function varietyPenalty(r: Recipe, i: number, week: (Recipe | null)[]): number {
  const w = PLANNER_WEIGHTS;
  let penalty = 0;
  for (const n of [week[i - 1], week[i + 1]]) {
    if (!n) continue;
    if (r.meatType !== 'yok' && n.meatType === r.meatType) penalty += w.sameMeatNextDay;
    if (n.mainIngredient === r.mainIngredient) penalty += w.sameMainNextDay;
    if (r.weight === 'heavy' && n.weight === 'heavy') penalty += w.heavyNextDay;
  }
  if (r.meatType !== 'yok') {
    const others = week.filter((p, j): p is Recipe => !!p && j !== i);
    const sameMeat = others.filter((p) => p.meatType === r.meatType).length;
    penalty += sameMeat * w.meatTypeRepeat;
    const meatDays = others.filter((p) => p.meatType !== 'yok').length + 1;
    if (meatDays > w.maxMeatDays) penalty += w.tooManyMeatDays;
  }
  return penalty;
}

/**
 * Fill empty days of the coming week with dinners, earliest day first.
 * Each candidate gets the usual suggestion score for that day (season, favourites, ratings,
 * recently cooked) minus a variety penalty against the days around it and the rest of the week.
 * A dish appears at most once in the week. A day stays empty only when no dish is left.
 */
export function fillPlan(recipes: Recipe[], plan: Plan, opts: FillOptions = {}): Plan {
  const now = opts.now ?? Date.now();
  const random = opts.random ?? Math.random;
  const days = upcomingDays(now);
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const week = days.map((d) => (plan[d.key] ? (byId.get(plan[d.key]!) ?? null) : null));
  const targets = new Set(opts.days ?? days.map((d) => d.key));
  const pool = recipes.filter((r) => isDinner(r) && dietOk(r, opts.diet));
  const next: Plan = { ...plan };

  days.forEach((day, i) => {
    if (week[i] || !targets.has(day.key)) return;
    const used = new Set(week.filter((r): r is Recipe => !!r).map((r) => r.id));
    const excluded = new Set(opts.exclude?.[day.key] ?? []);
    let best: Recipe | null = null;
    let bestScore = -Infinity;
    for (const r of pool) {
      if (used.has(r.id) || excluded.has(r.id)) continue;
      const { score } = scoreRecipe(r, {
        filters: EMPTY_FILTERS,
        now: day.at,
        history: opts.history ?? [],
        favorites: opts.favorites ?? [],
        rejected: {},
        ingredients: new Map(),
        produce: opts.produce,
        random,
      });
      const total = score - varietyPenalty(r, i, week);
      if (total > bestScore) {
        best = r;
        bestScore = total;
      }
    }
    if (best) {
      week[i] = best;
      next[day.key] = best.id;
    }
  });
  return next;
}

/**
 * Re-roll one day: keep the rest of the week and pick a different dish.
 * If no other dish fits, the day keeps its dish.
 */
export function swapDay(recipes: Recipe[], plan: Plan, key: string, opts: FillOptions = {}): Plan {
  const current = plan[key];
  const rest = { ...plan };
  delete rest[key];
  const next = fillPlan(recipes, rest, {
    ...opts,
    days: [key],
    exclude: current ? { ...opts.exclude, [key]: [current] } : opts.exclude,
  });
  return next[key] ? next : plan;
}

/** Put a dish on a day. If it was planned on another day, it moves (a dish appears once a week). */
export function placeInPlan(plan: Plan, key: string, recipeId: string): Plan {
  const next = Object.fromEntries(Object.entries(plan).filter(([, id]) => id !== recipeId));
  next[key] = recipeId;
  return next;
}

/** The day key a dish is planned on, if any. */
export function plannedDay(plan: Plan, recipeId: string): string | undefined {
  return Object.keys(plan).find((k) => plan[k] === recipeId);
}

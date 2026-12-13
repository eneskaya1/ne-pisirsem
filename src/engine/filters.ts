import type { Filters, Recipe } from '@/types';

export const totalMinutes = (r: Recipe): number => r.prepMin + r.cookMin;

export function matchesFilters(r: Recipe, f: Filters): boolean {
  if (f.mealTypes.length && !r.mealType.some((m) => f.mealTypes.includes(m))) return false;
  if (f.maxTime !== null) {
    const t = totalMinutes(r);
    if (f.maxTime === 'over60' ? t <= 60 : t > f.maxTime) return false;
  }
  if (f.difficulty !== null && r.difficulty !== f.difficulty) return false;
  if (f.diet === 'vegan' && !r.diet.vegan) return false;
  if (f.diet === 'vegetarian' && !r.diet.vegetarian) return false;
  if (f.meatTypes.length && !f.meatTypes.includes(r.meatType)) return false;
  if (f.regions.length && !f.regions.includes(r.region)) return false;
  if (f.seasons.length && !r.season.some((s) => f.seasons.includes(s))) return false;
  return true;
}

export const applyFilters = (recipes: Recipe[], f: Filters): Recipe[] =>
  recipes.filter((r) => matchesFilters(r, f));

export type FilterKey = keyof Filters;

export function activeFilterKeys(f: Filters): FilterKey[] {
  return (Object.keys(f) as FilterKey[]).filter((k) => {
    const v = f[k];
    return Array.isArray(v) ? v.length > 0 : v !== null;
  });
}

export function clearFilter(f: Filters, key: FilterKey): Filters {
  const v = f[key];
  return { ...f, [key]: Array.isArray(v) ? [] : null };
}

/**
 * For the empty state: which single active filter, if removed, would give results?
 * Sorted by how many recipes the removal brings back (most first).
 */
export function suggestRelaxations(
  recipes: Recipe[],
  f: Filters,
): { key: FilterKey; count: number }[] {
  return activeFilterKeys(f)
    .map((key) => ({ key, count: applyFilters(recipes, clearFilter(f, key)).length }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);
}

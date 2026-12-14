import type { Recipe, Season } from '@/types';

/** Northern-hemisphere meteorological seasons (Türkiye). */
export function seasonOf(date: Date): Season {
  const m = date.getMonth(); // 0 = January
  if (m >= 2 && m <= 4) return 'ilkbahar';
  if (m >= 5 && m <= 7) return 'yaz';
  if (m >= 8 && m <= 10) return 'sonbahar';
  return 'kis';
}

/** Fresh ingredient id → months (1–12) it is in season. Ingredients not listed are all-year. */
export type ProduceCalendar = ReadonlyMap<string, readonly number[]>;

/** Calendar month of a timestamp, 1 = January. */
export const monthOf = (ms: number): number => new Date(ms).getMonth() + 1;

/** Ingredient ids in season in `month`, in calendar order. */
export function produceInSeason(calendar: ProduceCalendar, month: number): string[] {
  return [...calendar].filter(([, months]) => months.includes(month)).map(([id]) => id);
}

/** In season this month but not last month: just arrived at the market. */
export function produceArriving(calendar: ProduceCalendar, month: number): string[] {
  const prev = month === 1 ? 12 : month - 1;
  return produceInSeason(calendar, month).filter((id) => !calendar.get(id)!.includes(prev));
}

export interface SeasonalMatch {
  /** The recipe's seasonal ingredients that are in season this month. */
  inSeason: string[];
  /** Its seasonal ingredients that are out of season this month. */
  outOfSeason: string[];
}

/** Split a recipe's required, seasonal ingredients by whether they are in season in `month`. */
export function seasonalMatch(
  recipe: Recipe,
  month: number,
  calendar: ProduceCalendar,
): SeasonalMatch {
  const inSeason = new Set<string>();
  const outOfSeason = new Set<string>();
  for (const ri of recipe.ingredients) {
    const months = calendar.get(ri.ingredientId);
    if (!months || ri.optional) continue;
    (months.includes(month) ? inSeason : outOfSeason).add(ri.ingredientId);
  }
  return { inSeason: [...inSeason], outOfSeason: [...outOfSeason] };
}

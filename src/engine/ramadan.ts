import type { CookedEntry, DietFilter, Recipe } from '@/types';

import { totalMinutes } from './filters';
import { buildMenu, dietOk, menuMinutes, type Menu, type MenuOptions } from './menu';
import { isRecentlyCooked } from './suggest';
import { fastTimes, trDate, type FastTimes } from './sun';

/** Cities to pick for imsak / iftar times (province centres). */
export interface City {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export const CITIES: City[] = [
  { id: 'adana', name: 'Adana', lat: 37.0, lon: 35.3213 },
  { id: 'ankara', name: 'Ankara', lat: 39.9334, lon: 32.8597 },
  { id: 'antalya', name: 'Antalya', lat: 36.8969, lon: 30.7133 },
  { id: 'bursa', name: 'Bursa', lat: 40.1885, lon: 29.061 },
  { id: 'denizli', name: 'Denizli', lat: 37.7765, lon: 29.0864 },
  { id: 'diyarbakir', name: 'Diyarbakır', lat: 37.9144, lon: 40.2306 },
  { id: 'edirne', name: 'Edirne', lat: 41.6771, lon: 26.5557 },
  { id: 'erzurum', name: 'Erzurum', lat: 39.9055, lon: 41.2658 },
  { id: 'eskisehir', name: 'Eskişehir', lat: 39.7767, lon: 30.5206 },
  { id: 'gaziantep', name: 'Gaziantep', lat: 37.0662, lon: 37.3833 },
  { id: 'hatay', name: 'Hatay', lat: 36.2021, lon: 36.1603 },
  { id: 'istanbul', name: 'İstanbul', lat: 41.0082, lon: 28.9784 },
  { id: 'izmir', name: 'İzmir', lat: 38.4237, lon: 27.1428 },
  { id: 'kayseri', name: 'Kayseri', lat: 38.7312, lon: 35.4787 },
  { id: 'kocaeli', name: 'Kocaeli', lat: 40.7654, lon: 29.9408 },
  { id: 'konya', name: 'Konya', lat: 37.8746, lon: 32.4932 },
  { id: 'malatya', name: 'Malatya', lat: 38.3552, lon: 38.3095 },
  { id: 'mersin', name: 'Mersin', lat: 36.8121, lon: 34.6415 },
  { id: 'samsun', name: 'Samsun', lat: 41.2867, lon: 36.33 },
  { id: 'sanliurfa', name: 'Şanlıurfa', lat: 37.1591, lon: 38.7969 },
  { id: 'trabzon', name: 'Trabzon', lat: 41.0027, lon: 39.7168 },
  { id: 'van', name: 'Van', lat: 38.5012, lon: 43.373 },
];
export const DEFAULT_CITY = 'istanbul';
export const cityById = (id: string): City =>
  CITIES.find((c) => c.id === id) ?? CITIES.find((c) => c.id === DEFAULT_CITY)!;

const DAY = 86400000;

/** Today's and tomorrow's times in Türkiye's calendar, for a city. */
export function fastDays(now: number, city: City): { today: FastTimes; tomorrow: FastTimes } {
  return {
    today: fastTimes(trDate(now), city.lat, city.lon)!,
    tomorrow: fastTimes(trDate(now + DAY), city.lat, city.lon)!,
  };
}

/** Less than this before iftar, the menu is planned for tomorrow's iftar instead. */
export const IFTAR_CUTOFF_MIN = 30;

export interface IftarTarget {
  /** The iftar being planned for, epoch ms. */
  at: number;
  isToday: boolean;
  /** Minutes left to cook; undefined when planning for tomorrow (no limit). */
  maxMinutes?: number;
}

export function iftarTarget(now: number, city: City): IftarTarget {
  const { today, tomorrow } = fastDays(now, city);
  const left = Math.floor((today.iftar - now) / 60000);
  if (left >= IFTAR_CUTOFF_MIN) return { at: today.iftar, isToday: true, maxMinutes: left };
  return { at: tomorrow.iftar, isToday: false };
}

/** What comes next: the fast is on until iftar, or it is the night and sahur ends at imsak. */
export type FastPhase = { kind: 'fasting'; until: number } | { kind: 'night'; until: number };

export function fastPhase(now: number, city: City): FastPhase {
  const { today, tomorrow } = fastDays(now, city);
  if (now < today.imsak) return { kind: 'night', until: today.imsak };
  if (now < today.iftar) return { kind: 'fasting', until: today.iftar };
  return { kind: 'night', until: tomorrow.imsak };
}

/** An iftar menu: the five-course set meal, limited to what is ready by iftar. */
export function buildIftarMenu(
  recipes: Recipe[],
  target: IftarTarget,
  opts: Omit<MenuOptions, 'maxMinutes'> = {},
): Menu {
  return buildMenu(recipes, { ...opts, maxMinutes: target.maxMinutes });
}

/** Latest time to start a dish so it is on the table at `at`. */
export const startBy = (r: Recipe, at: number) => at - totalMinutes(r) * 60000;

/** When to go into the kitchen for the whole menu (dishes overlap; see `menuMinutes`). */
export const menuStartBy = (menu: Menu, at: number) => at - menuMinutes(menu) * 60000;

// ── Sahur ────────────────────────────────────────────────────────────────────────────────────

/**
 * Sahur in three parts: something quick to cook in the small hours, a light side, and a pastry
 * made the evening before. Salty cured meat and spicy dishes are left out: they make the fast
 * thirstier.
 */
export const SAHUR_SLOTS = ['quick', 'side', 'evening'] as const;
export type SahurSlot = (typeof SAHUR_SLOTS)[number];
export type SahurMenu = Record<SahurSlot, Recipe | null>;

/** Most a sahur dish may take, cooked at 4 in the morning. */
export const SAHUR_QUICK_MIN = 30;
const THIRSTY_INGREDIENTS = ['sucuk', 'pastirma'];
const THIRSTY_TAGS = ['acılı'];

const thirsty = (r: Recipe) =>
  r.ingredients.some((i) => THIRSTY_INGREDIENTS.includes(i.ingredientId)) ||
  r.tags.some((t) => THIRSTY_TAGS.includes(t));

const isBreakfast = (r: Recipe) => r.mealType.includes('kahvalti');

export function sahurFits(slot: SahurSlot, r: Recipe): boolean {
  if (thirsty(r)) return false;
  const min = totalMinutes(r);
  switch (slot) {
    case 'quick':
      return isBreakfast(r) && !r.mealType.includes('hamur-isi') && min <= SAHUR_QUICK_MIN;
    case 'side':
      return (
        r.weight === 'light' &&
        min <= SAHUR_QUICK_MIN &&
        (r.mealType.includes('corba') || r.mealType.includes('meze-salata'))
      );
    case 'evening':
      return isBreakfast(r) && min > SAHUR_QUICK_MIN;
  }
}

export interface SahurOptions {
  diet?: DietFilter | null;
  history?: CookedEntry[];
  now?: number;
  random?: () => number;
  locked?: Partial<Record<SahurSlot, Recipe>>;
  exclude?: Partial<Record<SahurSlot, string[]>>;
}

export function buildSahurMenu(recipes: Recipe[], opts: SahurOptions = {}): SahurMenu {
  const random = opts.random ?? Math.random;
  const now = opts.now ?? Date.now();
  const history = opts.history ?? [];
  const menu: SahurMenu = { quick: null, side: null, evening: null };
  for (const slot of SAHUR_SLOTS) menu[slot] = opts.locked?.[slot] ?? null;
  for (const slot of SAHUR_SLOTS) {
    if (menu[slot]) continue;
    const picked = Object.values(menu).filter((r): r is Recipe => !!r);
    let best: Recipe | null = null;
    let bestScore = -Infinity;
    for (const r of recipes) {
      if (!sahurFits(slot, r) || !dietOk(r, opts.diet)) continue;
      if (opts.exclude?.[slot]?.includes(r.id)) continue;
      if (picked.some((p) => p.id === r.id || p.mainIngredient === r.mainIngredient)) continue;
      let score = random();
      if (isRecentlyCooked(r.id, history, now)) score -= 2;
      if (score > bestScore) {
        best = r;
        bestScore = score;
      }
    }
    menu[slot] = best;
  }
  return menu;
}

import type { TFunction } from 'i18next';

import { INGREDIENTS_BY_ID } from '@data/index';

import type { Reason } from '@/engine/suggest';
import { formatAmount, metricHint } from '@/engine/units';
import type { Ingredient, Recipe, Unit } from '@/types';

import type { Lang } from './index';

/**
 * Turkish 3rd-person possessive suffix after a number, following vowel harmony of how the
 * number is read: 1'i, 2'si, 3'ü, 4'ü, 5'i, 6'sı, 7'si, 8'i, 9'u, 10'u, 20'si, 40'ı, 100'ü.
 */
export function turkishPossessiveSuffix(n: number): string {
  const ones = ["'ü", "'i", "'si", "'ü", "'ü", "'i", "'sı", "'si", "'i", "'u"]; // index 0 unused for ones
  const tens = ["'ü", "'u", "'si", "'u", "'ı", "'si", "'ı", "'i", "'i", "'ı"]; // 0→100 (yüz), 10 on, 20 yirmi ...
  const abs = Math.abs(Math.trunc(n));
  if (abs === 0) return "'ı"; // sıfır
  if (abs % 10 !== 0) return ones[abs % 10]!;
  if (abs % 100 !== 0) return tens[(abs / 10) % 10]!;
  if (abs % 1000 !== 0) return "'ü"; // yüz
  return "'i"; // bin
}

/** "Elindeki 5 malzemeden 4'ü var · Mevsiminde" */
export function formatReasons(reasons: Reason[], t: TFunction, lang: Lang): string {
  const parts = reasons
    .filter((r) => r.code !== 'recentlyCooked')
    .map((r) => {
      switch (r.code) {
        case 'pantry':
          return t('reasons.pantry', {
            have: r.have,
            total: r.total,
            suffix: lang === 'tr' ? turkishPossessiveSuffix(r.have) : '',
          });
        case 'inSeason':
          return r.produce.length
            ? t('reasons.inSeasonWith', { items: produceList(r.produce, lang) })
            : t('reasons.inSeason');
        case 'favorite':
          return t('reasons.favorite');
        case 'rated':
          return t('reasons.rated', { rating: r.rating });
        case 'quick':
          return t('reasons.quick', { minutes: r.minutes });
      }
    });
  const recent = reasons.find((r) => r.code === 'recentlyCooked');
  if (recent) parts.push(t('reasons.recentlyCooked', { count: recent.daysAgo }));
  return parts.length ? parts.join(' · ') : t('reasons.fallback');
}

/** "kabak, domates" — ingredient names in lower case, with Turkish casing rules in Turkish. */
export function produceList(ids: string[], lang: Lang): string {
  const locale = lang === 'tr' ? 'tr-TR' : 'en-US';
  return ids
    .map((id) => ingredientName(INGREDIENTS_BY_ID.get(id), lang, id).toLocaleLowerCase(locale))
    .join(', ');
}

export const recipeName = (r: Recipe) => r.name_tr; // dish names always stay in Turkish
export const recipeDescription = (r: Recipe, lang: Lang) =>
  lang === 'en' ? r.description_en : r.description_tr;
export const ingredientName = (i: Ingredient | undefined, lang: Lang, fallback = '') =>
  i ? (lang === 'en' ? i.name_en : i.name_tr) : fallback;

/** "2 su bardağı (≈ 400 ml)" / "2 cup (≈ 400 ml)" / "3" for plain counts in English. */
export function formatQuantity(
  amount: number,
  unit: Unit,
  t: TFunction,
  opts: { metric?: boolean } = {},
): string {
  const unitLabel = t(`units.${unit}`);
  const base = unitLabel ? `${formatAmount(amount)} ${unitLabel}` : formatAmount(amount);
  const hint = opts.metric === false ? null : metricHint(amount, unit);
  return hint ? `${base} (${hint})` : base;
}

/** "1 sa 15 dk" / "1 h 15 min" style durations for timers and totals. */
export function formatDuration(totalSec: number, lang: Lang): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const [hu, mu, su] = lang === 'tr' ? ['sa', 'dk', 'sn'] : ['h', 'min', 's'];
  const parts: string[] = [];
  if (h) parts.push(`${h} ${hu}`);
  if (m) parts.push(`${m} ${mu}`);
  if (sec || parts.length === 0) parts.push(`${sec} ${su}`);
  return parts.join(' ');
}

/** "04:59" clock face for a running timer. */
export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.ceil(totalSec));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** "Pazartesi, 14 Ara" / "Monday, 14 Dec"; index 0 is "Bugün" / "Today" and index 1 "Yarın" / "Tomorrow". */
export function formatPlanDay(
  day: { weekday: number; month: number; date: number },
  index: number,
  t: TFunction,
): string {
  const label = t('planner.dayLabel', {
    weekday: t(`planner.weekdays.${day.weekday}`),
    date: day.date,
    month: t(`planner.months.${day.month}`),
  });
  if (index === 0) return `${t('planner.today')} · ${label}`;
  if (index === 1) return `${t('planner.tomorrow')} · ${label}`;
  return label;
}

/** "Bu akşam" / "Yarın akşam" / "Çarşamba akşamı" — tonight / tomorrow / Wednesday. */
export function formatEvening(day: { weekday: number }, index: number, t: TFunction): string {
  if (index === 0) return t('planner.tonight');
  if (index === 1) return t('planner.tomorrowEvening');
  return t('planner.weekdayEvening', { weekday: t(`planner.weekdays.${day.weekday}`) });
}

/** "2 sa 14 dk" / "14 dk" until `until`. */
export function formatLeft(now: number, until: number, t: TFunction): string {
  const total = Math.max(0, Math.ceil((until - now) / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? t('ramadan.hoursMinutes', { h, m }) : t('ramadan.minutes', { m });
}

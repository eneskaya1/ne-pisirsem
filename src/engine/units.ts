import type { Unit } from '@/types';

export type Dimension = 'weight' | 'volume' | 'count';

interface UnitInfo {
  dimension: Dimension;
  /** Multiplier to the dimension's base unit (gr for weight, ml for volume). Null for counts. */
  toBase: number | null;
}

/** Turkish kitchen measures, using the common standard: 1 su bardağı = 200 ml. */
export const UNIT_INFO: Record<Unit, UnitInfo> = {
  gr: { dimension: 'weight', toBase: 1 },
  kg: { dimension: 'weight', toBase: 1000 },
  ml: { dimension: 'volume', toBase: 1 },
  lt: { dimension: 'volume', toBase: 1000 },
  'su bardağı': { dimension: 'volume', toBase: 200 },
  'çay bardağı': { dimension: 'volume', toBase: 100 },
  'yemek kaşığı': { dimension: 'volume', toBase: 15 },
  'tatlı kaşığı': { dimension: 'volume', toBase: 10 },
  'çay kaşığı': { dimension: 'volume', toBase: 5 },
  adet: { dimension: 'count', toBase: null },
  diş: { dimension: 'count', toBase: null },
  demet: { dimension: 'count', toBase: null },
  tutam: { dimension: 'count', toBase: null },
  dilim: { dimension: 'count', toBase: null },
  paket: { dimension: 'count', toBase: null },
};

export function isKnownUnit(u: string): u is Unit {
  return Object.prototype.hasOwnProperty.call(UNIT_INFO, u);
}

export function toBase(amount: number, unit: Unit): { amount: number; unit: Unit } {
  const info = UNIT_INFO[unit];
  if (info.toBase === null) return { amount, unit };
  return { amount: amount * info.toBase, unit: info.dimension === 'weight' ? 'gr' : 'ml' };
}

/** Two amounts can be added if they share a unit, or share a measurable dimension. */
export function canCombine(a: Unit, b: Unit): boolean {
  if (a === b) return true;
  const ia = UNIT_INFO[a];
  const ib = UNIT_INFO[b];
  return ia.dimension === ib.dimension && ia.toBase !== null && ib.toBase !== null;
}

/** Add two quantities. Returns null when units cannot be combined. */
export function combine(
  a: { amount: number; unit: Unit },
  b: { amount: number; unit: Unit },
): { amount: number; unit: Unit } | null {
  if (a.unit === b.unit) return { amount: a.amount + b.amount, unit: a.unit };
  if (!canCombine(a.unit, b.unit)) return null;
  const x = toBase(a.amount, a.unit);
  const y = toBase(b.amount, b.unit);
  return normalize({ amount: x.amount + y.amount, unit: x.unit });
}

/** 1500 gr → 1.5 kg, 1200 ml → 1.2 lt. */
export function normalize(q: { amount: number; unit: Unit }): { amount: number; unit: Unit } {
  if (q.unit === 'gr' && q.amount >= 1000) return { amount: q.amount / 1000, unit: 'kg' };
  if (q.unit === 'ml' && q.amount >= 1000) return { amount: q.amount / 1000, unit: 'lt' };
  return q;
}

/** Metric hint shown next to Turkish measures, e.g. "2 su bardağı" → "≈ 400 ml". */
export function metricHint(amount: number, unit: Unit): string | null {
  const info = UNIT_INFO[unit];
  if (info.toBase === null || info.toBase === 1 || unit === 'kg' || unit === 'lt') return null;
  return `≈ ${formatAmount(amount * info.toBase)} ${info.dimension === 'weight' ? 'g' : 'ml'}`;
}

const FRACTIONS: [number, string][] = [
  [0.25, '¼'],
  [0.333, '⅓'],
  [0.5, '½'],
  [0.666, '⅔'],
  [0.75, '¾'],
];

/** Friendly number: 0.5 → "½", 1.5 → "1½", 2.34 → "2.3", 250 → "250". */
export function formatAmount(n: number): string {
  if (n >= 20) return String(Math.round(n));
  const whole = Math.floor(n);
  const frac = n - whole;
  if (frac < 0.05) return String(whole);
  if (frac > 0.95) return String(whole + 1);
  for (const [v, s] of FRACTIONS) {
    if (Math.abs(frac - v) < 0.04) return whole === 0 ? s : `${whole}${s}`;
  }
  return String(Math.round(n * 10) / 10);
}

/** Scale an amount for a new serving count. */
export function scaleAmount(amount: number, fromServings: number, toServings: number): number {
  if (fromServings <= 0) return amount;
  return (amount * toServings) / fromServings;
}

import type { RecipeStep } from '@/types';

const TR_RE = /(\d+(?:[.,]\d+)?)\s*(?:[-–]\s*\d+\s*)?(saat|sa\b|dakika|dk\b|saniye|sn\b)/i;
const EN_RE =
  /(\d+(?:\.\d+)?)\s*(?:(?:[-–]|to)\s*\d+\s*)?(hours?|hrs?\b|minutes?|mins?\b|seconds?|secs?\b)/i;

/**
 * Seconds for a step's timer. Uses `timerSec` from the data when present; otherwise looks for a
 * duration in the step text ("25 dakika", "2–3 minutes" → the first number). Null if none.
 */
export function stepTimerSec(step: RecipeStep, lang: 'tr' | 'en'): number | null {
  if (step.timerSec) return step.timerSec;
  const text = lang === 'en' ? step.text_en : step.text_tr;
  const m = (lang === 'en' ? EN_RE : TR_RE).exec(text);
  if (!m) return null;
  const n = parseFloat(m[1]!.replace(',', '.'));
  const unit = m[2]!.toLowerCase();
  if (unit.startsWith('sa') && unit !== 'saniye') return Math.round(n * 3600);
  if (unit.startsWith('h')) return Math.round(n * 3600);
  if (unit === 'saniye' || unit === 'sn' || unit.startsWith('sec')) return Math.round(n);
  return Math.round(n * 60);
}

/**
 * A countdown that survives the app being backgrounded: while running it stores the end time,
 * not a ticking counter, so the remaining time is always computed from the clock.
 */
export interface Timer {
  id: string;
  label: string;
  durationSec: number;
  /** epoch ms when it will finish; null when paused or not started */
  endsAt: number | null;
  /** seconds left while paused */
  pausedRemainingSec: number;
}

export function createTimer(id: string, label: string, durationSec: number): Timer {
  return { id, label, durationSec, endsAt: null, pausedRemainingSec: durationSec };
}

export function startTimer(t: Timer, now: number): Timer {
  if (t.endsAt !== null) return t;
  return { ...t, endsAt: now + t.pausedRemainingSec * 1000 };
}

export function pauseTimer(t: Timer, now: number): Timer {
  if (t.endsAt === null) return t;
  return { ...t, endsAt: null, pausedRemainingSec: remainingSec(t, now) };
}

export function resetTimer(t: Timer): Timer {
  return { ...t, endsAt: null, pausedRemainingSec: t.durationSec };
}

export function remainingSec(t: Timer, now: number): number {
  if (t.endsAt === null) return t.pausedRemainingSec;
  return Math.max(0, (t.endsAt - now) / 1000);
}

/** Wall clock in ms. Wrapped so components can read it in event handlers only. */
export const clockNow = (): number => Date.now();

export const isRunning = (t: Timer) => t.endsAt !== null;
export const isDone = (t: Timer, now: number) => remainingSec(t, now) <= 0;

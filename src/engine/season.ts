import type { Season } from '@/types';

/** Northern-hemisphere meteorological seasons (Türkiye). */
export function seasonOf(date: Date): Season {
  const m = date.getMonth(); // 0 = January
  if (m >= 2 && m <= 4) return 'ilkbahar';
  if (m >= 5 && m <= 7) return 'yaz';
  if (m >= 8 && m <= 10) return 'sonbahar';
  return 'kis';
}

import i18n from '@/i18n';

import {
  formatClock,
  formatDuration,
  formatQuantity,
  formatReasons,
  turkishPossessiveSuffix,
} from '../format';
import en from '../en';
import tr from '../tr';

/** Every leaf key path in a nested object. */
function keys(o: object, prefix = ''): string[] {
  return Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('translations', () => {
  it('have the same keys in Turkish and English', () => {
    expect(keys(en).sort()).toEqual(keys(tr).sort());
  });

  it('use correct Turkish characters', () => {
    expect(tr.home.suggestButton).toBe('Bugün ne pişirsem?');
    expect(tr.region['İç Anadolu']).toBe('İç Anadolu');
  });
});

describe('turkishPossessiveSuffix', () => {
  it.each([
    [1, "'i"],
    [2, "'si"],
    [3, "'ü"],
    [4, "'ü"],
    [5, "'i"],
    [6, "'sı"],
    [7, "'si"],
    [8, "'i"],
    [9, "'u"],
    [10, "'u"],
    [20, "'si"],
    [30, "'u"],
    [40, "'ı"],
    [50, "'si"],
    [60, "'ı"],
    [70, "'i"],
    [80, "'i"],
    [90, "'ı"],
    [100, "'ü"],
    [1000, "'i"],
    [0, "'ı"],
    [14, "'ü"],
  ])('%i → %s', (n, s) => {
    expect(turkishPossessiveSuffix(n)).toBe(s);
  });
});

describe('formatReasons', () => {
  const t = i18n.getFixedT('tr');
  const tEn = i18n.getFixedT('en');

  it('builds the Turkish explanation string', () => {
    expect(
      formatReasons(
        [
          { code: 'pantry', have: 4, total: 5 },
          { code: 'inSeason', season: 'yaz' },
        ],
        t,
        'tr',
      ),
    ).toBe("Elindeki 5 malzemeden 4'ü var · Mevsiminde");
  });

  it('builds the English explanation string', () => {
    expect(
      formatReasons(
        [
          { code: 'pantry', have: 2, total: 3 },
          { code: 'favorite' },
          { code: 'rated', rating: 4.5 },
          { code: 'quick', minutes: 20 },
        ],
        tEn,
        'en',
      ),
    ).toBe('You have 2 of 3 ingredients · A favourite · You rated it 4.5 · Ready in 20 min');
  });

  it('puts the recency note last and falls back when there is no reason', () => {
    expect(
      formatReasons(
        [
          { code: 'recentlyCooked', daysAgo: 2 },
          { code: 'quick', minutes: 15 },
        ],
        t,
        'tr',
      ),
    ).toBe('15 dakikada hazır · 2 gün önce pişirdin');
    expect(formatReasons([{ code: 'recentlyCooked', daysAgo: 0 }], t, 'tr')).toBe('Bugün pişirdin');
    expect(formatReasons([], t, 'tr')).toBe('Sana özel seçtik');
  });
});

describe('quantities and durations', () => {
  it('formats quantities per language', () => {
    expect(formatQuantity(2, 'su bardağı', i18n.getFixedT('tr'))).toBe('2 su bardağı (≈ 400 ml)');
    expect(formatQuantity(0.5, 'su bardağı', i18n.getFixedT('en'))).toBe('½ cup (≈ 100 ml)');
    expect(formatQuantity(3, 'adet', i18n.getFixedT('en'))).toBe('3');
    expect(formatQuantity(3, 'adet', i18n.getFixedT('tr'), { metric: false })).toBe('3 adet');
  });

  it('formats durations and clocks', () => {
    expect(formatDuration(4500, 'tr')).toBe('1 sa 15 dk');
    expect(formatDuration(90, 'en')).toBe('1 min 30 s');
    expect(formatDuration(0, 'en')).toBe('0 s');
    expect(formatClock(299.2)).toBe('05:00');
    expect(formatClock(3725)).toBe('1:02:05');
    expect(formatClock(-5)).toBe('00:00');
  });
});

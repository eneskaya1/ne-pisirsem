import {
  canCombine,
  combine,
  formatAmount,
  isKnownUnit,
  metricHint,
  normalize,
  scaleAmount,
  toBase,
} from '../units';

describe('units', () => {
  it('recognises known units', () => {
    expect(isKnownUnit('su bardağı')).toBe(true);
    expect(isKnownUnit('cup')).toBe(false);
    expect(isKnownUnit('toString')).toBe(false);
  });

  it('converts to base units', () => {
    expect(toBase(2, 'su bardağı')).toEqual({ amount: 400, unit: 'ml' });
    expect(toBase(1.5, 'kg')).toEqual({ amount: 1500, unit: 'gr' });
    expect(toBase(3, 'adet')).toEqual({ amount: 3, unit: 'adet' });
  });

  it('knows which units combine', () => {
    expect(canCombine('adet', 'adet')).toBe(true);
    expect(canCombine('su bardağı', 'ml')).toBe(true);
    expect(canCombine('gr', 'kg')).toBe(true);
    expect(canCombine('gr', 'ml')).toBe(false);
    expect(canCombine('adet', 'demet')).toBe(false);
  });

  it('combines quantities', () => {
    expect(combine({ amount: 2, unit: 'adet' }, { amount: 1, unit: 'adet' })).toEqual({
      amount: 3,
      unit: 'adet',
    });
    expect(combine({ amount: 1, unit: 'su bardağı' }, { amount: 2, unit: 'yemek kaşığı' })).toEqual(
      { amount: 230, unit: 'ml' },
    );
    expect(combine({ amount: 800, unit: 'gr' }, { amount: 0.5, unit: 'kg' })).toEqual({
      amount: 1.3,
      unit: 'kg',
    });
    expect(combine({ amount: 1, unit: 'adet' }, { amount: 100, unit: 'gr' })).toBeNull();
  });

  it('normalizes large base amounts', () => {
    expect(normalize({ amount: 1200, unit: 'ml' })).toEqual({ amount: 1.2, unit: 'lt' });
    expect(normalize({ amount: 999, unit: 'gr' })).toEqual({ amount: 999, unit: 'gr' });
    expect(normalize({ amount: 2, unit: 'adet' })).toEqual({ amount: 2, unit: 'adet' });
  });

  it('gives a metric hint only for Turkish measures', () => {
    expect(metricHint(2, 'su bardağı')).toBe('≈ 400 ml');
    expect(metricHint(1, 'yemek kaşığı')).toBe('≈ 15 ml');
    expect(metricHint(250, 'gr')).toBeNull();
    expect(metricHint(1, 'lt')).toBeNull();
    expect(metricHint(1, 'kg')).toBeNull();
    expect(metricHint(2, 'adet')).toBeNull();
  });

  it.each([
    [0.5, '½'],
    [1.5, '1½'],
    [0.25, '¼'],
    [0.75, '¾'],
    [1 / 3, '⅓'],
    [2 / 3, '⅔'],
    [2, '2'],
    [2.02, '2'],
    [2.98, '3'],
    [2.4, '2.4'],
    [250, '250'],
    [33.3, '33'],
  ])('formats %p as %p', (n, s) => {
    expect(formatAmount(n)).toBe(s);
  });

  it('scales amounts by servings', () => {
    expect(scaleAmount(2, 4, 6)).toBe(3);
    expect(scaleAmount(2, 4, 2)).toBe(1);
    expect(scaleAmount(2, 0, 2)).toBe(2);
  });
});

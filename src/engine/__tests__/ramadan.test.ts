import { RECIPES } from '@data/index';

import { totalMinutes } from '../filters';
import { COURSES } from '../menu';
import {
  CITIES,
  IFTAR_CUTOFF_MIN,
  SAHUR_QUICK_MIN,
  SAHUR_SLOTS,
  buildIftarMenu,
  buildSahurMenu,
  cityById,
  fastPhase,
  iftarTarget,
  sahurFits,
  startBy,
} from '../ramadan';
import { seededRandom } from '../suggest';
import { fastTimes, trClock, trDate } from '../sun';
import { makeRecipe } from './fixtures';

/** Diyanet's published imsak and akşam (namazvakitleri.diyanet.gov.tr, read 15 Dec 2026). */
const DIYANET: [string, string, string, string][] = [
  ['istanbul', '2026-12-15', '06:42', '17:43'],
  ['istanbul', '2026-12-31', '06:50', '17:52'],
  ['istanbul', '2027-01-14', '06:50', '18:05'],
  ['ankara', '2026-12-15', '06:25', '17:31'],
  ['ankara', '2026-12-31', '06:33', '17:40'],
  ['ankara', '2027-01-14', '06:33', '17:53'],
];
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const at = (iso: string) => new Date(iso).getTime(); // ISO with an explicit +03:00 offset

describe('imsak and iftar times', () => {
  it.each(DIYANET)(
    '%s %s matches the Diyanet calendar to within a minute',
    (id, date, imsak, aksam) => {
      const c = cityById(id);
      const [y, m, d] = date.split('-').map(Number) as [number, number, number];
      const t = fastTimes([y, m, d], c.lat, c.lon)!;
      expect(t.date).toBe(date);
      expect(Math.abs(minutes(trClock(t.imsak)) - minutes(imsak))).toBeLessThanOrEqual(1);
      expect(Math.abs(minutes(trClock(t.iftar)) - minutes(aksam))).toBeLessThanOrEqual(1);
    },
  );

  it('uses Türkiye time (UTC+3) for the calendar date', () => {
    expect(trDate(at('2026-12-15T23:30:00+03:00'))).toEqual([2026, 12, 15]);
    expect(trDate(at('2026-12-16T00:10:00+03:00'))).toEqual([2026, 12, 16]);
    expect(trClock(at('2026-12-15T17:43:00+03:00'))).toBe('17:43');
  });

  it('works for every city in the list, in the right order', () => {
    for (const c of CITIES) {
      const t = fastTimes([2027, 2, 20], c.lat, c.lon)!;
      expect(t.imsak).toBeLessThan(t.iftar);
      const h = minutes(trClock(t.iftar)) / 60;
      expect(h).toBeGreaterThan(17);
      expect(h).toBeLessThan(19.5); // late February: west (Edirne) to east (Van)
    }
  });
});

describe('the day around the fast', () => {
  const ist = cityById('istanbul');

  it('counts down to iftar in the day and to imsak at night', () => {
    expect(fastPhase(at('2026-12-15T13:00:00+03:00'), ist).kind).toBe('fasting');
    const evening = fastPhase(at('2026-12-15T20:00:00+03:00'), ist);
    expect(evening.kind).toBe('night');
    expect(trDate(evening.until)).toEqual([2026, 12, 16]);
    const early = fastPhase(at('2026-12-16T04:00:00+03:00'), ist);
    expect(early.kind).toBe('night');
    expect(trDate(early.until)).toEqual([2026, 12, 16]);
  });

  it('plans for today’s iftar with the time left, or tomorrow’s when it is too late', () => {
    const noon = iftarTarget(at('2026-12-15T13:00:00+03:00'), ist);
    expect(noon.isToday).toBe(true);
    expect(noon.maxMinutes).toBe(minutes(trClock(noon.at)) - 13 * 60);
    const late = iftarTarget(noon.at - (IFTAR_CUTOFF_MIN - 1) * 60000, ist);
    expect(late.isToday).toBe(false);
    expect(late.maxMinutes).toBeUndefined();
    expect(trDate(late.at)).toEqual([2026, 12, 16]);
  });
});

describe('iftar menu', () => {
  it('only uses dishes that are ready by iftar, and says when to start each', () => {
    const iftar = at('2026-12-15T17:44:00+03:00');
    for (let seed = 0; seed < 50; seed++) {
      const menu = buildIftarMenu(
        RECIPES,
        { at: iftar, isToday: true, maxMinutes: 60 },
        {
          random: seededRandom(seed),
        },
      );
      for (const c of COURSES) if (menu[c]) expect(totalMinutes(menu[c]!)).toBeLessThanOrEqual(60);
      expect(menu.corba).not.toBeNull();
      expect(menu['ana-yemek']).not.toBeNull();
    }
    const r = makeRecipe({ id: 'x', prepMin: 15, cookMin: 45 });
    expect(trClock(startBy(r, iftar))).toBe('16:44');
  });

  it('has no time limit when planning for tomorrow', () => {
    const menu = buildIftarMenu(RECIPES, { at: 0, isToday: false }, { random: seededRandom(3) });
    expect(COURSES.every((c) => menu[c])).toBe(true);
  });
});

describe('sahur menu', () => {
  const byId = (id: string) => RECIPES.find((r) => r.id === id)!;

  it('keeps out salty and spicy dishes, and slow ones at 4 am', () => {
    expect(sahurFits('quick', byId('menemen'))).toBe(true);
    expect(sahurFits('quick', byId('sucuklu-yumurta'))).toBe(false); // sucuk
    expect(sahurFits('side', byId('acili-ezme'))).toBe(false); // acılı
    expect(sahurFits('side', byId('cacik'))).toBe(true);
    expect(sahurFits('quick', byId('pisi'))).toBe(false); // 75 min
    expect(sahurFits('evening', byId('pisi'))).toBe(true);
    expect(sahurFits('evening', byId('menemen'))).toBe(false);
  });

  it('fills every slot with distinct dishes, for any seed and for vegans', () => {
    for (let seed = 0; seed < 100; seed++) {
      for (const diet of [null, 'vegan'] as const) {
        const menu = buildSahurMenu(RECIPES, { random: seededRandom(seed), diet });
        const picked = SAHUR_SLOTS.map((s) => menu[s]);
        if (diet === null) expect(picked.every(Boolean)).toBe(true);
        const ok = picked.filter((r) => r !== null);
        expect(new Set(ok.map((r) => r.mainIngredient)).size).toBe(ok.length);
        for (const s of SAHUR_SLOTS) if (menu[s]) expect(sahurFits(s, menu[s]!)).toBe(true);
        if (menu.quick) expect(totalMinutes(menu.quick)).toBeLessThanOrEqual(SAHUR_QUICK_MIN);
        if (diet === 'vegan') expect(ok.every((r) => r.diet.vegan)).toBe(true);
      }
    }
  });

  it('keeps locked slots and never repeats the swapped-out dish', () => {
    const first = buildSahurMenu(RECIPES, { random: seededRandom(1) });
    for (let seed = 0; seed < 30; seed++) {
      const next = buildSahurMenu(RECIPES, {
        random: seededRandom(seed),
        locked: { quick: first.quick!, evening: first.evening! },
        exclude: { side: [first.side!.id] },
      });
      expect(next.quick).toBe(first.quick);
      expect(next.evening).toBe(first.evening);
      expect(next.side?.id).not.toBe(first.side!.id);
    }
  });
});

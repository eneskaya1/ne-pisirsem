import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import i18n from '@/i18n';
import { useSessionStore } from '@/store/session';
import { useUserStore } from '@/store/user';
import { EMPTY_FILTERS } from '@/types';

const APP = './src/app';

beforeEach(async () => {
  useUserStore.setState({
    language: 'tr',
    filters: EMPTY_FILTERS,
    favorites: [],
    history: [],
    pantry: [],
    shopping: [],
    plan: {},
    ramadan: { on: false, cityId: 'istanbul' },
  });
  useSessionStore.setState({ rejected: {}, seed: 1 });
  await act(() => i18n.changeLanguage('tr'));
});

describe('home → suggestion', () => {
  it('suggests a dish in one tap, with an explanation', async () => {
    await renderRouter(APP, { initialUrl: '/' });
    expect(screen.getByText('Bugün ne pişirsem?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('suggest-button'));
    expect(await screen.findByTestId('suggest-screen')).toBeTruthy();
    expect(screen.getByTestId('suggestion-name').props.children).toBeTruthy();
    expect(screen.getByTestId('suggestion-reason')).toBeTruthy();
  });

  it('"Not this one" and "Shuffle" always show a different dish', async () => {
    await renderRouter(APP, { initialUrl: '/suggest' });
    const name = () => screen.getByTestId('suggestion-name').props.children as string;
    const first = name();
    await fireEvent.press(screen.getByTestId('not-this'));
    const second = name();
    expect(second).not.toBe(first);
    expect(Object.values(useSessionStore.getState().rejected)).toEqual([1]);
    await fireEvent.press(screen.getByTestId('shuffle'));
    expect(name()).not.toBe(second);
  });

  it('respects quick filters from the home screen', async () => {
    await renderRouter(APP, { initialUrl: '/' });
    await fireEvent.press(screen.getByTestId('quick-corba'));
    expect(useUserStore.getState().filters.mealTypes).toEqual(['corba']);
    await fireEvent.press(screen.getByTestId('suggest-button'));
    await screen.findByTestId('suggest-screen');
    expect(screen.getByTestId('suggestion-name').props.children).toMatch(/Çorba/);
  });

  it('shows a helpful empty state and lets the user remove a filter', async () => {
    useUserStore.setState({
      filters: { ...EMPTY_FILTERS, diet: 'vegan', meatTypes: ['kuzu'] },
    });
    await renderRouter(APP, { initialUrl: '/suggest' });
    expect(screen.getByTestId('suggest-empty')).toBeTruthy();
    expect(screen.getByText(/"Beslenme" filtresini kaldır/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('relax-diet'));
    expect(await screen.findByTestId('suggest-screen')).toBeTruthy();
    expect(useUserStore.getState().filters.diet).toBeNull();
  });
});

describe('recipe detail', () => {
  it('scales ingredient amounts with the serving count', async () => {
    await renderRouter(APP, { initialUrl: '/recipe/mercimek-corbasi' });
    expect(screen.getByTestId('servings-value').props.children).toBe('4 kişilik');
    expect(screen.getByTestId('qty-0').props.children).toBe('1 su bardağı');
    await fireEvent.press(screen.getByTestId('servings-dec'));
    await fireEvent.press(screen.getByTestId('servings-dec'));
    expect(screen.getByTestId('qty-0').props.children).toBe('½ su bardağı');
    expect(screen.getByText('≈ 100 ml')).toBeTruthy();
  });

  it('toggles favorite and records "Pişirdim" with a rating', async () => {
    await renderRouter(APP, { initialUrl: '/recipe/menemen' });
    await fireEvent.press(screen.getByTestId('favorite-toggle'));
    expect(useUserStore.getState().favorites).toEqual(['menemen']);
    await fireEvent.press(screen.getByTestId('cooked-button'));
    await fireEvent.press(screen.getByTestId('star-5'));
    const [entry] = useUserStore.getState().history;
    expect(entry).toMatchObject({ recipeId: 'menemen', rating: 5 });
    expect(screen.getByText('Geçmişine eklendi')).toBeTruthy();
  });

  it('shows a not-found state for unknown ids', async () => {
    await renderRouter(APP, { initialUrl: '/recipe/nope' });
    expect(screen.getByText('Tarif bulunamadı')).toBeTruthy();
  });
});

describe('language', () => {
  it('switches the UI to English while dish names stay Turkish', async () => {
    await renderRouter(APP, { initialUrl: '/recipe/imam-bayildi' });
    expect(screen.getByText('Malzemeler')).toBeTruthy();
    await act(async () => {
      useUserStore.getState().setLanguage('en');
    });
    expect(await screen.findByText('Ingredients')).toBeTruthy();
    expect(screen.getAllByText('İmam Bayıldı').length).toBeGreaterThan(0);
    expect(screen.getByText('Eggplant')).toBeTruthy();
  });
});

describe('Dolapta ne var?', () => {
  it('ranks dishes by what you have and lists what is missing', async () => {
    await renderRouter(APP, { initialUrl: '/pantry' });
    expect(screen.getByText(/Elindeki malzemeleri seç/)).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('pantry-search'), 'patl');
    await fireEvent.press(screen.getByTestId('ing-patlican'));
    await fireEvent.changeText(screen.getByTestId('pantry-search'), 'kıyma');
    await fireEvent.press(screen.getByTestId('ing-kiyma'));
    expect(useUserStore.getState().pantry).toEqual(['patlican', 'kiyma']);
    // Karnıyarık needs 8 non-staple ingredients, so 2 are not enough: helpful empty state.
    expect(screen.getByTestId('pantry-no-match')).toBeTruthy();

    for (const [q, id] of [
      ['kuru fas', 'kuru-fasulye'],
      ['kuşbaşı', 'dana-kusbasi'],
      ['soğan', 'sogan'],
      ['salça', 'domates-salcasi'],
    ] as const) {
      await fireEvent.changeText(screen.getByTestId('pantry-search'), q);
      await fireEvent.press(screen.getByTestId(`ing-${id}`));
    }
    expect(screen.getByTestId('pantry-result-kuru-fasulye')).toBeTruthy();
    expect(screen.getByText(/4\/5 malzeme · Eksik: Biber salçası/)).toBeTruthy();
  });

  it('finds ingredients by synonym ("salça")', async () => {
    await renderRouter(APP, { initialUrl: '/pantry' });
    await fireEvent.changeText(screen.getByTestId('pantry-search'), 'salça');
    expect(screen.getByTestId('ing-domates-salcasi')).toBeTruthy();
  });

  it('shows "all there" when nothing but staples is missing', async () => {
    useUserStore.setState({ pantry: ['yumurta', 'domates', 'sivri-biber', 'tereyagi'] });
    await renderRouter(APP, { initialUrl: '/pantry' });
    expect(screen.getByTestId('pantry-result-menemen')).toBeTruthy();
    expect(screen.getAllByText(/Hepsi var/).length).toBeGreaterThan(0);
  });
});

describe('favorites and history', () => {
  it('lists favorites and history, and history feeds suggestions', async () => {
    useUserStore.setState({
      favorites: ['sutlac'],
      history: [{ recipeId: 'mercimek-corbasi', at: Date.now() - 60_000, rating: 4 }],
    });
    await renderRouter(APP, { initialUrl: '/favorites' });
    expect(screen.getByText('Sütlaç')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('tab-history'));
    expect(screen.getByTestId('history-mercimek-corbasi')).toBeTruthy();
    expect(screen.getByText(/★★★★☆/)).toBeTruthy();
  });

  it('never suggests a soup cooked today while other soups exist', async () => {
    useUserStore.setState({
      filters: { ...EMPTY_FILTERS, mealTypes: ['corba'] },
      history: [{ recipeId: 'mercimek-corbasi', at: Date.now() - 60_000 }],
    });
    // The engine tests cover many random seeds; here we check the wiring end to end.
    await renderRouter(APP, { initialUrl: '/suggest' });
    expect(screen.getByTestId('suggestion-name').props.children).not.toBe('Mercimek Çorbası');
  });
});

describe('Sofra kur', () => {
  it('builds a five-course menu, swaps a course and adds it all to the shopping list', async () => {
    await renderRouter(APP, { initialUrl: '/menu' });
    for (const c of ['corba', 'ana-yemek', 'pilav-makarna', 'meze-salata', 'tatli'])
      expect(screen.getByTestId(`course-${c}`)).toBeTruthy();
    const soupId = () =>
      screen.getAllByTestId(/^menu-corba-/)[0]!.props.testID.replace('menu-corba-', '') as string;
    const before = soupId();
    await fireEvent.press(screen.getByTestId('swap-corba'));
    expect(soupId()).not.toBe(before);

    await fireEvent.press(screen.getByTestId('menu-add-all'));
    const list = useUserStore.getState().shopping;
    expect(list.length).toBeGreaterThan(5);
    const keys = list.map((i) => `${i.ingredientId}|${i.unit}`);
    expect(new Set(keys).size).toBe(keys.length); // duplicates were merged
  });
});

describe('Haftalık plan', () => {
  it('fills the week, swaps and removes a day, and sends it to the shopping list', async () => {
    await renderRouter(APP, { initialUrl: '/' });
    await fireEvent.press(screen.getByTestId('tile-planner'));
    expect(await screen.findByTestId('planner-screen')).toBeTruthy();
    expect(screen.getByText(/^Bugün · /)).toBeTruthy();
    expect(screen.getAllByTestId(/^plan-empty-/)).toHaveLength(7);

    await fireEvent.press(screen.getByTestId('planner-fill'));
    expect(screen.queryAllByTestId(/^plan-empty-/)).toHaveLength(0);
    const plan = useUserStore.getState().plan;
    expect(new Set(Object.values(plan)).size).toBe(7);

    await fireEvent.press(screen.getByTestId('plan-swap-2'));
    const after = useUserStore.getState().plan;
    const changed = Object.keys(plan).filter((k) => after[k] !== plan[k]);
    expect(changed).toHaveLength(1);

    await fireEvent.press(screen.getByTestId('plan-remove-0'));
    expect(screen.getByTestId('plan-empty-0')).toBeTruthy();
    expect(Object.keys(useUserStore.getState().plan)).toHaveLength(6);

    await fireEvent.press(screen.getByTestId('planner-add-all'));
    expect(await screen.findByTestId('shopping-screen')).toBeTruthy();
    expect(useUserStore.getState().shopping.length).toBeGreaterThan(5);
  });
});

describe('add to plan from a recipe', () => {
  it('plans a dish for an evening, moves it, and removes it', async () => {
    await renderRouter(APP, { initialUrl: '/recipe/karniyarik' });
    expect(screen.getByText('Haftalık plana ekle')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('add-to-plan'));
    expect(screen.getByTestId('plan-day-modal')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('pick-day-0'));
    expect(Object.values(useUserStore.getState().plan)).toEqual(['karniyarik']);
    expect(screen.getByText('Planda: Bu akşam')).toBeTruthy();
    expect(screen.getByText('Bu akşam için plana eklendi')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('add-to-plan'));
    await fireEvent.press(screen.getByTestId('pick-day-1'));
    expect(Object.values(useUserStore.getState().plan)).toEqual(['karniyarik']);
    expect(screen.getByText('Planda: Yarın akşam')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('add-to-plan'));
    await fireEvent.press(screen.getByTestId('unplan'));
    expect(useUserStore.getState().plan).toEqual({});
    expect(screen.getByText('Haftalık plana ekle')).toBeTruthy();
  });

  it('is only offered for dishes that make a dinner', async () => {
    await renderRouter(APP, { initialUrl: '/recipe/sutlac' });
    expect(screen.queryByTestId('add-to-plan')).toBeNull();
  });
});

describe('Mevsim takvimi', () => {
  it('shows what is fresh in a month and the dishes that use it', async () => {
    await renderRouter(APP, { initialUrl: '/' });
    await fireEvent.press(screen.getByTestId('tile-season'));
    expect(await screen.findByTestId('season-screen')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('month-7'));
    expect(screen.getByText('Temmuz’da taze olanlar')).toBeTruthy();
    expect(screen.getByTestId('produce-patlican')).toBeTruthy();
    expect(screen.queryByTestId('produce-pirasa')).toBeNull();
    expect(screen.getByTestId('season-dish-karniyarik')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('month-12'));
    expect(screen.getByTestId('produce-pirasa')).toBeTruthy();
    expect(screen.queryByTestId('season-dish-karniyarik')).toBeNull();
    expect(screen.getAllByText('Mevsiminde: ıspanak').length).toBeGreaterThan(0);
  });
});

describe('Ramazan', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the day’s times, an iftar menu timed to iftar, a sahur menu, and the home countdown', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-15T13:00:00+03:00') });
    await renderRouter(APP, { initialUrl: '/' });
    await fireEvent.press(screen.getByTestId('tile-ramadan'));
    expect(await screen.findByTestId('ramadan-screen')).toBeTruthy();

    // İstanbul, 15 Dec 2026: Diyanet's akşam is 17:43; we compute 17:44.
    expect(screen.getByText('17:44')).toBeTruthy();
    expect(screen.getByTestId('ramadan-countdown').props.children).toBe('İftara 4 sa 44 dk');
    expect(screen.getByTestId('iftar-plan').props.children).toMatch(/^Bugünkü iftar saat 17:44\./);
    expect(screen.getByTestId('iftar-corba-recipe')).toBeTruthy();
    expect(screen.getAllByText(/^En geç saat \d\d:\d\d başla$/).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByTestId('ramadan-city'));
    await fireEvent.press(screen.getByTestId('city-ankara'));
    expect(useUserStore.getState().ramadan.cityId).toBe('ankara');
    expect(screen.getByText('17:31')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('tab-sahur'));
    expect(screen.getByTestId('sahur-quick-recipe')).toBeTruthy();
    expect(screen.getByTestId('sahur-evening-recipe')).toBeTruthy();
    expect(screen.queryByText('Sucuklu Yumurta')).toBeNull();

    await fireEvent(screen.getByTestId('ramadan-mode'), 'valueChange', true);
    expect(useUserStore.getState().ramadan.on).toBe(true);
    await act(() => router.back());
    expect(await screen.findByText('İftara 4 sa 31 dk')).toBeTruthy();
    // A long flow; with a cold Jest cache, loading the app alone can take most of the 5 s default.
  }, 20000);
});

describe('shopping list', () => {
  it('adds only missing ingredients from a recipe and lets you check items off', async () => {
    useUserStore.setState({ pantry: ['kirmizi-mercimek'] });
    await renderRouter(APP, { initialUrl: '/recipe/mercimek-corbasi' });
    await fireEvent.press(screen.getByTestId('add-to-list'));
    const ids = useUserStore.getState().shopping.map((i) => i.ingredientId);
    expect(ids).toEqual(['sogan', 'havuc', 'un', 'tereyagi', 'limon']);
    expect(ids).not.toContain('kirmizi-mercimek'); // already have it
    expect(ids).not.toContain('tuz'); // staple
    expect(ids).not.toContain('patates'); // optional
  });

  it('checks off and removes bought items', async () => {
    useUserStore.getState().addToShopping([
      { ingredientId: 'sogan', amount: 1, unit: 'adet', recipeId: 'menemen' },
      { ingredientId: 'sogan', amount: 2, unit: 'adet', recipeId: 'karniyarik' },
      { ingredientId: 'yumurta', amount: 4, unit: 'adet', recipeId: 'menemen' },
    ]);
    await renderRouter(APP, { initialUrl: '/shopping' });
    expect(screen.getByText('2 ürün alınacak')).toBeTruthy();
    expect(screen.getByText(/Menemen, Karnıyarık/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('shop-sogan'));
    expect(screen.getByText('1 ürün alınacak')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('remove-checked'));
    expect(useUserStore.getState().shopping.map((i) => i.ingredientId)).toEqual(['yumurta']);
  });

  it('shows an empty state', async () => {
    await renderRouter(APP, { initialUrl: '/shopping' });
    expect(screen.getByTestId('shopping-empty')).toBeTruthy();
  });
});

describe('cooking mode', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('walks through steps, runs a timer and records the dish when finished', async () => {
    jest.useFakeTimers({ now: new Date('2026-07-01T12:00:00Z') });
    await renderRouter(APP, { initialUrl: '/cook/tavuk-sote' });
    expect(screen.getByTestId('cook-progress').props.children[0]).toBe('Adım 1 / 4');
    expect(screen.getByTestId('timer-clock').props.children).toBe('06:00');

    await fireEvent.press(screen.getByTestId('timer-start'));
    await act(async () => {
      jest.advanceTimersByTime(61_000);
    });
    expect(screen.getByTestId('timer-clock').props.children).toBe('04:59');
    await fireEvent.press(screen.getByTestId('timer-toggle')); // pause
    await act(async () => {
      jest.advanceTimersByTime(30_000);
    });
    expect(screen.getByTestId('timer-clock').props.children).toBe('04:59');
    await fireEvent.press(screen.getByTestId('timer-toggle')); // resume
    await act(async () => {
      jest.advanceTimersByTime(300_000);
    });
    expect(screen.getByTestId('timer-done')).toBeTruthy();

    for (let i = 0; i < 3; i++) await fireEvent.press(screen.getByTestId('cook-next'));
    expect(screen.getByTestId('cook-progress').props.children[0]).toBe('Adım 4 / 4');
    await fireEvent.press(screen.getByTestId('cook-next')); // finish
    await fireEvent.press(screen.getByTestId('star-4'));
    expect(useUserStore.getState().history[0]).toMatchObject({ recipeId: 'tavuk-sote', rating: 4 });
  });
});

describe('timer notifications', () => {
  const schedule = jest.mocked(Notifications.scheduleNotificationAsync);
  const cancel = jest.mocked(Notifications.cancelScheduledNotificationAsync);

  beforeEach(() => {
    schedule.mockClear();
    cancel.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const tick = (ms: number) =>
    act(async () => {
      jest.advanceTimersByTime(ms);
    });

  it('schedules on start/resume, cancels on pause, reset and exit', async () => {
    jest.useFakeTimers({ now: new Date('2026-07-01T12:00:00Z') });
    await renderRouter(APP, { initialUrl: '/cook/tavuk-sote' });
    await fireEvent.press(screen.getByTestId('timer-start'));
    expect(schedule).toHaveBeenCalledTimes(1);
    expect(schedule.mock.calls[0]![0]).toMatchObject({
      content: { title: '⏰ Süre doldu!', body: 'Tavuk Sote · 1. adım' },
      trigger: { type: 'timeInterval', seconds: 360 },
    });
    const firstId = await schedule.mock.results[0]!.value;

    await tick(60_000);
    await fireEvent.press(screen.getByTestId('timer-toggle')); // pause
    await tick(0);
    expect(cancel).toHaveBeenCalledWith(firstId);

    await tick(30_000);
    await fireEvent.press(screen.getByTestId('timer-toggle')); // resume with 5 min left
    expect(schedule).toHaveBeenCalledTimes(2);
    expect(schedule.mock.calls[1]![0].trigger).toMatchObject({ seconds: 300 });

    await fireEvent.press(screen.getByTestId('timer-reset'));
    await tick(0);
    expect(cancel).toHaveBeenLastCalledWith(await schedule.mock.results[1]!.value);

    await fireEvent.press(screen.getByTestId('timer-start'));
    const lastId = await schedule.mock.results[2]!.value;
    await act(async () => router.replace('/')); // leaving cook mode unmounts it
    await tick(0);
    expect(screen.queryByTestId('cook-screen')).toBeNull();
    expect(cancel).toHaveBeenLastCalledWith(lastId);
  });
});

describe('i18n on every screen', () => {
  const routes = [
    '/',
    '/suggest',
    '/filters',
    '/recipe/hunkar-begendi',
    '/pantry',
    '/favorites',
    '/menu',
    '/planner',
    '/season',
    '/ramadan',
    '/shopping',
    '/cook/manti',
  ];

  /** All rendered strings in the current tree. */
  function allText(): string[] {
    const out: string[] = [];
    const walk = (node: unknown): void => {
      if (typeof node === 'string') out.push(node);
      else if (Array.isArray(node)) node.forEach(walk);
      else if (node && typeof node === 'object' && 'children' in node)
        walk((node as { children: unknown }).children);
    };
    walk(screen.toJSON());
    return out;
  }

  const cases = (['tr', 'en'] as const).flatMap((lang) =>
    routes.map((url) => [lang, url] as const),
  );

  it.each(cases)('[%s] %s renders translated text only', async (lang, url) => {
    useUserStore.setState({
      language: lang,
      pantry: ['yumurta', 'domates'],
      favorites: ['menemen'],
      history: [{ recipeId: 'menemen', at: Date.now() - 1000, rating: 5 }],
    });
    useUserStore
      .getState()
      .addToShopping([{ ingredientId: 'sogan', amount: 2, unit: 'adet', recipeId: 'menemen' }]);
    await act(() => i18n.changeLanguage(lang));
    await renderRouter(APP, { initialUrl: url });
    const texts = allText();
    expect(texts.length).toBeGreaterThan(3);
    expect(texts.filter((s) => /^[a-zA-Z]+\.[a-zA-Z.]+$/.test(s.trim()))).toEqual([]);
  });

  it('keeps Turkish characters in dish names in English mode', async () => {
    useUserStore.setState({ language: 'en' });
    await act(() => i18n.changeLanguage('en'));
    await renderRouter(APP, { initialUrl: '/recipe/hunkar-begendi' });
    expect(screen.getAllByText('Hünkar Beğendi').length).toBeGreaterThan(0);
    expect(screen.getByText('Ingredients')).toBeTruthy();
    expect(screen.getByText(/Tips \(püf noktası\)/)).toBeTruthy();
  });
});

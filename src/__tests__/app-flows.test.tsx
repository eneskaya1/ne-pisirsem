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

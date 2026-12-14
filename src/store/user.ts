import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Lang } from '@/i18n';
import type { Plan } from '@/engine/planner';
import { DEFAULT_CITY } from '@/engine/ramadan';
import { addToShoppingList, type ShoppingInput } from '@/engine/shopping';
import { EMPTY_FILTERS, type CookedEntry, type Filters, type ShoppingItem } from '@/types';

import { kvStorage } from './storage';

export interface UserState {
  language: Lang | null;
  filters: Filters;
  favorites: string[];
  history: CookedEntry[];
  pantry: string[];
  shopping: ShoppingItem[];
  /** Weekly planner: date key → recipe id. */
  plan: Plan;
  /** Ramadan mode: shown on Home with the iftar countdown, and the city for the times. */
  ramadan: { on: boolean; cityId: string };

  setLanguage: (lang: Lang) => void;
  setFilters: (filters: Filters) => void;
  toggleFavorite: (recipeId: string) => void;
  markCooked: (recipeId: string, rating?: CookedEntry['rating'], at?: number) => void;
  rateEntry: (at: number, rating: CookedEntry['rating']) => void;
  removeHistoryEntry: (at: number) => void;
  togglePantry: (ingredientId: string) => void;
  clearPantry: () => void;
  addToShopping: (inputs: ShoppingInput[]) => void;
  toggleShoppingItem: (id: string) => void;
  removeCheckedShopping: () => void;
  clearShopping: () => void;
  setPlan: (plan: Plan) => void;
  removePlanDay: (key: string) => void;
  setRamadan: (patch: Partial<UserState['ramadan']>) => void;
}

let idCounter = 0;
const newId = () => `${Date.now().toString(36)}-${(idCounter++).toString(36)}`;

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      language: null,
      filters: EMPTY_FILTERS,
      favorites: [],
      history: [],
      pantry: [],
      shopping: [],
      plan: {},
      ramadan: { on: false, cityId: DEFAULT_CITY },

      setLanguage: (language) => set({ language }),
      setFilters: (filters) => set({ filters }),
      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id)
            ? s.favorites.filter((f) => f !== id)
            : [id, ...s.favorites],
        })),
      markCooked: (recipeId, rating, at = Date.now()) =>
        set((s) => ({ history: [{ recipeId, at, ...(rating ? { rating } : {}) }, ...s.history] })),
      rateEntry: (at, rating) =>
        set((s) => ({ history: s.history.map((h) => (h.at === at ? { ...h, rating } : h)) })),
      removeHistoryEntry: (at) => set((s) => ({ history: s.history.filter((h) => h.at !== at) })),
      togglePantry: (id) =>
        set((s) => ({
          pantry: s.pantry.includes(id) ? s.pantry.filter((p) => p !== id) : [...s.pantry, id],
        })),
      clearPantry: () => set({ pantry: [] }),
      addToShopping: (inputs) =>
        set((s) => ({ shopping: addToShoppingList(s.shopping, inputs, newId) })),
      toggleShoppingItem: (id) =>
        set((s) => ({
          shopping: s.shopping.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)),
        })),
      removeCheckedShopping: () => set((s) => ({ shopping: s.shopping.filter((i) => !i.checked) })),
      clearShopping: () => set({ shopping: [] }),
      setPlan: (plan) => set({ plan }),
      removePlanDay: (key) =>
        set((s) => ({
          plan: Object.fromEntries(Object.entries(s.plan).filter(([k]) => k !== key)),
        })),
      setRamadan: (patch) => set((s) => ({ ramadan: { ...s.ramadan, ...patch } })),
    }),
    {
      name: 'ne-pisirsem/user',
      version: 1,
      storage: kvStorage,
    },
  ),
);

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Lang } from '@/i18n';
import { EMPTY_FILTERS, type CookedEntry, type Filters } from '@/types';

import { kvStorage } from './storage';

export interface UserState {
  language: Lang | null;
  filters: Filters;
  favorites: string[];
  history: CookedEntry[];
  pantry: string[];

  setLanguage: (lang: Lang) => void;
  setFilters: (filters: Filters) => void;
  toggleFavorite: (recipeId: string) => void;
  markCooked: (recipeId: string, rating?: CookedEntry['rating'], at?: number) => void;
  rateEntry: (at: number, rating: CookedEntry['rating']) => void;
  removeHistoryEntry: (at: number) => void;
  togglePantry: (ingredientId: string) => void;
  clearPantry: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      language: null,
      filters: EMPTY_FILTERS,
      favorites: [],
      history: [],
      pantry: [],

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
    }),
    {
      name: 'ne-pisirsem/user',
      version: 1,
      storage: kvStorage,
    },
  ),
);

import Storage from 'expo-sqlite/kv-store';
import { createJSONStorage } from 'zustand/middleware';

/** Zustand persist storage backed by expo-sqlite's key-value store (works offline, ships with Expo Go). */
export const kvStorage = createJSONStorage(() => ({
  getItem: (key: string) => Storage.getItem(key),
  setItem: (key: string, value: string) => Storage.setItem(key, value),
  removeItem: (key: string) => Storage.removeItem(key),
}));

import { createJSONStorage } from 'zustand/middleware';

/**
 * Web build: Zustand persist storage backed by the browser's localStorage.
 * expo-sqlite needs SharedArrayBuffer (COOP/COEP headers) on the web, which static hosts such as
 * GitHub Pages cannot send. Native builds use ./storage.ts (expo-sqlite) instead.
 */
export const kvStorage = createJSONStorage(() => localStorage);

import { create } from 'zustand';

/** In-memory state that should reset when the app restarts. */
interface SessionState {
  /** "Not this one" taps per recipe id. */
  rejected: Record<string, number>;
  /** Seed for the suggestion random term; bumped by "Shuffle". */
  seed: number;
  reject: (recipeId: string) => void;
  shuffle: () => void;
}

export const useSessionStore = create<SessionState>()((set) => ({
  rejected: {},
  seed: Date.now() % 100000,
  reject: (id) => set((s) => ({ rejected: { ...s.rejected, [id]: (s.rejected[id] ?? 0) + 1 } })),
  shuffle: () => set((s) => ({ seed: s.seed + 1 })),
}));

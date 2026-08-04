/**
 * Recent search terms.
 *
 * Only searches that settled with results get recorded — remembering typos
 * and dead-end queries would make the chips worse than nothing.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import { zustandStorage, StorageKeys } from '@/lib/storage';

const MAX_TERMS = 8;

type SearchHistoryState = {
  /** Newest first. */
  terms: string[];
  record: (term: string) => void;
  remove: (term: string) => void;
  clear: () => void;
};

export const useSearchHistory = create<SearchHistoryState>()(
  persist(
    (set, get) => ({
      terms: [],

      record: (term) => {
        const clean = term.trim();
        if (clean.length < 2) return;
        const rest = get().terms.filter((t) => t.toLowerCase() !== clean.toLowerCase());
        set({ terms: [clean, ...rest].slice(0, MAX_TERMS) });
      },

      remove: (term) => set({ terms: get().terms.filter((t) => t !== term) }),

      clear: () => set({ terms: [] }),
    }),
    {
      name: StorageKeys.recentSearches,
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);

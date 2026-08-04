/**
 * Recently viewed products.
 *
 * Device-local, like the wishlist: it needs no account and the payloads are
 * full product cards, so the rail renders offline. Ordered newest-first and
 * capped — a browsing trail, not an archive.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import { zustandStorage, StorageKeys } from '@/lib/storage';
import type { ProductCardData } from '@/lib/shopify/types';

const MAX_RECENTS = 20;

type RecentsState = {
  /** Newest first. */
  items: ProductCardData[];
  record: (product: ProductCardData) => void;
  clear: () => void;
};

export const useRecents = create<RecentsState>()(
  persist(
    (set, get) => ({
      items: [],

      record: (product) => {
        const rest = get().items.filter((p) => p.id !== product.id);
        set({ items: [product, ...rest].slice(0, MAX_RECENTS) });
      },

      clear: () => set({ items: [] }),
    }),
    {
      name: StorageKeys.recentlyViewed,
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);

export const selectRecents = (s: RecentsState) => s.items;

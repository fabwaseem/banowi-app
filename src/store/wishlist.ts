/**
 * Wishlist.
 *
 * Local-only and deliberately so: saving a wishlist server-side needs customer
 * accounts, and this store is COD — most buyers never register. A device-local
 * list still does the real job, which is letting someone park an item and come
 * back to it, and it costs nothing to build.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import { zustandStorage, StorageKeys } from '@/lib/storage';
import type { ProductCardData } from '@/lib/shopify/types';

type WishlistState = {
  /** Full card payloads, so the wishlist renders offline without refetching. */
  items: Record<string, ProductCardData>;
  toggle: (product: ProductCardData) => void;
  remove: (id: string) => void;
  clear: () => void;
};

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: {},

      toggle: (product) => {
        const next = { ...get().items };
        if (next[product.id]) delete next[product.id];
        else next[product.id] = product;
        set({ items: next });
      },

      remove: (id) => {
        const next = { ...get().items };
        delete next[id];
        set({ items: next });
      },

      clear: () => set({ items: {} }),
    }),
    {
      name: StorageKeys.wishlist,
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);

/** Narrow selector so a card only re-renders when its own state flips. */
export const selectIsWishlisted = (id: string) => (s: WishlistState) => Boolean(s.items[id]);

export const selectWishlistCount = (s: WishlistState) => Object.keys(s.items).length;

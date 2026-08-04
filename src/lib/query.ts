/**
 * React Query configuration.
 *
 * The cache is persisted to MMKV so a cold launch paints the last-seen catalog
 * immediately and revalidates behind it. On a patchy mobile connection that is
 * the difference between a usable app and a spinner.
 */

import { QueryClient } from '@tanstack/react-query';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';

import { storage } from './storage';
import { ShopifyError } from './shopify/client';
import type { ShopFilters } from './shopify/types';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000, // Catalog data barely moves; don't refetch on every focus.
      gcTime: 24 * 60 * 60_000,
      retry: (failureCount, error) => {
        // The client already retried transport failures. Anything deterministic
        // (404, bad query) must not be retried again here.
        if (error instanceof ShopifyError && !error.retryable) return false;
        return failureCount < 1;
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
  },
});

export const persister = createSyncStoragePersister({
  storage: {
    getItem: (key) => storage.getString(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => void storage.remove(key),
  },
  key: 'banowi.queryCache',
  // Cart and checkout state are owned by the cart store, not the query cache.
  throttleTime: 1_000,
});

/**
 * Query keys in one place. Screens import from here rather than writing array
 * literals, so invalidation can't silently miss a cache entry after a rename.
 */
export const qk = {
  collections: () => ['collections'] as const,
  collectionPreview: (handle: string) => ['collection-preview', handle] as const,
  collection: (handle: string, sortId: string) => ['collection', handle, sortId] as const,
  product: (handle: string) => ['product', handle] as const,
  recommendations: (productId: string) => ['recommendations', productId] as const,
  search: (query: string, sortId: string) => ['search', query, sortId] as const,
  /**
   * Every facet is part of the key, so changing one refetches rather than
   * showing the previous filter's results under the new chips.
   */
  shop: (f: ShopFilters, sortId: string) =>
    ['shop', f.collectionHandle, f.inStockOnly, f.minPrice, f.maxPrice, sortId] as const,
} as const;

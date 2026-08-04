/** React Query bindings for the Storefront API. */

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import * as api from './api';
import { qk } from '@/lib/query';
import { DEFAULT_SORT, type SortOption } from './types';

export function useCollections() {
  return useQuery({
    queryKey: qk.collections(),
    queryFn: () => api.fetchCollections(),
  });
}

export function useCollectionPreview(handle: string | undefined, first = 8) {
  return useQuery({
    queryKey: qk.collectionPreview(handle ?? ''),
    queryFn: () => api.fetchCollectionPreview(handle!, first),
    enabled: Boolean(handle),
  });
}

export function useCollection(handle: string | undefined, sort: SortOption = DEFAULT_SORT) {
  return useInfiniteQuery({
    queryKey: qk.collection(handle ?? '', sort.id),
    enabled: Boolean(handle),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => api.fetchCollection({ handle: handle!, after: pageParam, sort }),
    getNextPageParam: (last) => (last.pageInfo.hasNextPage ? last.pageInfo.endCursor : undefined),
  });
}

export function useProduct(handle: string | undefined) {
  return useQuery({
    queryKey: qk.product(handle ?? ''),
    queryFn: () => api.fetchProduct(handle!),
    enabled: Boolean(handle),
  });
}

export function useRecommendations(productId: string | undefined) {
  return useQuery({
    queryKey: qk.recommendations(productId ?? ''),
    queryFn: () => api.fetchRecommendations(productId!),
    enabled: Boolean(productId),
    staleTime: 30 * 60_000,
  });
}

export function useProductSearch(query: string, sort: SortOption = DEFAULT_SORT) {
  const trimmed = query.trim();
  return useInfiniteQuery({
    queryKey: qk.search(trimmed, sort.id),
    // Two characters is where results stop being noise; it also avoids firing a
    // query on every first keystroke.
    enabled: trimmed.length >= 2,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => api.searchProducts({ query: trimmed, after: pageParam, sort }),
    getNextPageParam: (last) => (last.pageInfo.hasNextPage ? last.pageInfo.endCursor : undefined),
  });
}

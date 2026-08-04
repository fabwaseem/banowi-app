import { useMemo, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';

import { Text } from '@/components/ui/Text';
import { HScroll } from '@/components/ui/HScroll';
import { ErrorState, EmptyState } from '@/components/ui/ErrorState';
import { ProductGrid } from '@/components/commerce/ProductGrid';
import { useTheme } from '@/theme/ThemeProvider';
import { useCollection } from '@/lib/shopify/hooks';
import { SORT_OPTIONS, DEFAULT_SORT, type SortOption } from '@/lib/shopify/types';

export default function CollectionScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const theme = useTheme();
  const [sort, setSort] = useState<SortOption>(DEFAULT_SORT);

  const { data, isLoading, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useCollection(handle, sort);

  const products = useMemo(() => data?.pages.flatMap((p) => p.products) ?? [], [data]);
  const title = data?.pages[0]?.title ?? '';

  if (isError) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: theme.colors.background }}>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Stack.Screen options={{ title }} />

      <ProductGrid
        products={products}
        isLoading={isLoading}
        isFetchingNextPage={isFetchingNextPage}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
        }}
        ListEmptyComponent={
          <EmptyState title="Nothing here yet" detail="This category has no products right now." />
        }
        ListHeaderComponent={
          <View style={{ paddingBottom: theme.space.base }}>
            <HScroll
              contentContainerStyle={{
                gap: theme.space.sm,
                alignItems: 'center',
                paddingVertical: theme.space.sm,
              }}
            >
              {SORT_OPTIONS.map((option) => {
                const isActive = option.id === sort.id;
                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isActive }}
                    onPress={() => setSort(option)}
                    style={{
                      paddingHorizontal: theme.space.base,
                      paddingVertical: theme.space.sm,
                      borderRadius: theme.radius.pill,
                      backgroundColor: isActive ? theme.colors.primary : theme.colors.surface,
                    }}
                  >
                    <Text
                      variant="caption"
                      style={{ color: isActive ? theme.colors.onPrimary : theme.colors.textSecondary }}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </HScroll>
          </View>
        }
      />
    </View>
  );
}

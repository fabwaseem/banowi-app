import { useMemo, useState, useEffect } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Text } from '@/components/ui/Text';
import { ErrorState, EmptyState } from '@/components/ui/ErrorState';
import { ProductGrid } from '@/components/commerce/ProductGrid';
import { useTheme } from '@/theme/ThemeProvider';
import { useProductSearch } from '@/lib/shopify/hooks';

export default function SearchScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');

  // Debounce so a fast typist fires one request, not eight.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(input), 300);
    return () => clearTimeout(timer);
  }, [input]);

  const { data, isLoading, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useProductSearch(query);

  const products = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);
  const hasQuery = query.trim().length >= 2;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top }}>
      <View style={{ paddingHorizontal: theme.layout.screenPadding, paddingVertical: theme.space.md }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: theme.colors.surface,
            borderRadius: theme.radius.md,
            paddingHorizontal: theme.space.md,
            height: 46,
          }}
        >
          <Ionicons name="search" size={18} color={theme.colors.textTertiary} />
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Search Banowi"
            placeholderTextColor={theme.colors.textTertiary}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            accessibilityLabel="Search products"
            style={{
              flex: 1,
              marginLeft: theme.space.sm,
              fontSize: 15,
              color: theme.colors.textPrimary,
            }}
          />
          {input.length > 0 && (
            <Pressable onPress={() => setInput('')} hitSlop={8} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={theme.colors.textTertiary} />
            </Pressable>
          )}
        </View>
      </View>

      {!hasQuery ? (
        <EmptyState
          icon="search-outline"
          title="What are you looking for?"
          detail="Search across the whole Banowi catalogue."
        />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <ProductGrid
          products={products}
          isLoading={isLoading}
          isFetchingNextPage={isFetchingNextPage}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
          }}
          ListEmptyComponent={
            <EmptyState
              icon="alert-circle-outline"
              title={`No results for "${query}"`}
              detail="Try a different word or browse the categories."
            />
          }
          ListHeaderComponent={
            products.length > 0 ? (
              <Text variant="caption" tone="secondary" style={{ paddingVertical: theme.space.md }}>
                {products.length}
                {hasNextPage ? '+' : ''} results
              </Text>
            ) : null
          }
        />
      )}
    </View>
  );
}

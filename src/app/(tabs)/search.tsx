import { useMemo, useState, useEffect } from 'react';
import { View, TextInput, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { Text } from '@/components/ui/Text';
import { ErrorState, EmptyState } from '@/components/ui/ErrorState';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { ProductGrid } from '@/components/commerce/ProductGrid';
import { RecentsRail } from '@/components/commerce/RecentsRail';
import { useTheme } from '@/theme/ThemeProvider';
import { useProductSearch, useCollections } from '@/lib/shopify/hooks';
import { useSearchHistory } from '@/store/searchHistory';
import { SORT_OPTIONS, DEFAULT_SORT, type SortOption } from '@/lib/shopify/types';

export default function SearchScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOption>(DEFAULT_SORT);

  // Debounce so a fast typist fires one request, not eight.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(input), 300);
    return () => clearTimeout(timer);
  }, [input]);

  const { data, isLoading, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useProductSearch(query, sort);

  const products = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);
  const hasQuery = query.trim().length >= 2;

  // Only queries that actually found something become history — remembering
  // typos would make the chips worse than nothing.
  const recordSearch = useSearchHistory((s) => s.record);
  useEffect(() => {
    if (hasQuery && products.length > 0) recordSearch(query);
  }, [hasQuery, products.length, query, recordSearch]);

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
        <Discovery onSearch={setInput} />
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
              <View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: theme.space.sm, paddingTop: theme.space.sm }}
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
                          style={{
                            color: isActive ? theme.colors.onPrimary : theme.colors.textSecondary,
                          }}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <Text variant="caption" tone="secondary" style={{ paddingVertical: theme.space.md }}>
                  {products.length}
                  {hasNextPage ? '+' : ''} results
                </Text>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}

/**
 * What the tab shows before a query: recent searches, the catalogue's
 * categories, and the shopper's own browsing trail. Every element is a
 * one-tap way back into products — the tab should never feel like a dead end.
 */
function Discovery({ onSearch }: { onSearch: (term: string) => void }) {
  const theme = useTheme();
  const router = useRouter();

  const terms = useSearchHistory((s) => s.terms);
  const removeTerm = useSearchHistory((s) => s.remove);
  const clearTerms = useSearchHistory((s) => s.clear);
  const { data: collections } = useCollections();

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: theme.space.xxl }}
    >
      {terms.length > 0 && (
        <View style={{ marginTop: theme.space.sm, marginBottom: theme.space.xl }}>
          <SectionHeader
            title="Recent searches"
            action={{ label: 'Clear', onPress: clearTerms, accessibilityLabel: 'Clear recent searches' }}
          />
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.space.sm,
              paddingHorizontal: theme.layout.screenPadding,
            }}
          >
            {terms.map((term) => (
              <Pressable
                key={term}
                accessibilityRole="button"
                accessibilityLabel={`Search for ${term}`}
                onPress={() => onSearch(term)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingLeft: theme.space.md,
                  paddingRight: theme.space.sm,
                  paddingVertical: theme.space.sm,
                  borderRadius: theme.radius.pill,
                  backgroundColor: theme.colors.surface,
                  gap: 6,
                }}
              >
                <Ionicons name="time-outline" size={14} color={theme.colors.textTertiary} />
                <Text variant="callout" tone="secondary">
                  {term}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${term} from recent searches`}
                  hitSlop={8}
                  onPress={() => removeTerm(term)}
                >
                  <Ionicons name="close" size={14} color={theme.colors.textTertiary} />
                </Pressable>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {collections && collections.length > 0 && (
        <View style={{ marginTop: terms.length > 0 ? 0 : theme.space.sm, marginBottom: theme.space.xl }}>
          <SectionHeader title="Browse categories" />
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.space.sm,
              paddingHorizontal: theme.layout.screenPadding,
            }}
          >
            {collections.map((c) => (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                accessibilityLabel={`Browse ${c.title}`}
                onPress={() => router.push(`/collection/${c.handle}`)}
                style={{
                  paddingHorizontal: theme.space.base,
                  paddingVertical: theme.space.sm,
                  borderRadius: theme.radius.pill,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                }}
              >
                <Text variant="callout">{c.title}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <RecentsRail />

      {terms.length === 0 && (!collections || collections.length === 0) && (
        <EmptyState
          icon="search-outline"
          title="What are you looking for?"
          detail="Search across the whole Banowi catalogue."
        />
      )}
    </ScrollView>
  );
}

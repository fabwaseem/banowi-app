import { useMemo, useState, useEffect, useRef } from 'react';
import { View, TextInput, Pressable, ScrollView, Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { ErrorState, EmptyState } from '@/components/ui/ErrorState';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { HScroll } from '@/components/ui/HScroll';
import { ProductGrid } from '@/components/commerce/ProductGrid';
import { RecentsRail } from '@/components/commerce/RecentsRail';
import { useTabBarSpace } from '@/components/navigation/useTabBarSpace';
import { useTheme } from '@/theme/ThemeProvider';
import { fontFor } from '@/theme/tokens';
import { enterUp, enterFade } from '@/theme/transitions';
import { useProductSearch, useCollections } from '@/lib/shopify/hooks';
import { useSearchHistory } from '@/store/searchHistory';
import { SORT_OPTIONS, DEFAULT_SORT, type SortOption } from '@/lib/shopify/types';

export default function SearchScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();

  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOption>(DEFAULT_SORT);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  // Drives the focus ring. A shared value rather than state so the border and
  // background interpolate on the UI thread while the keyboard is animating in.
  const focus = useSharedValue(0);
  const fieldStyle = useAnimatedStyle(() => ({
    borderColor: withTiming(
      focus.value ? theme.colors.primary : theme.colors.border,
      { duration: theme.motion.fast },
    ),
    backgroundColor: withTiming(
      focus.value ? theme.colors.surfaceElevated : theme.colors.surface,
      { duration: theme.motion.fast },
    ),
    // Timing, not spring: a field that overshoots its own size on focus reads
    // as a wobble rather than a response.
    transform: [{ scale: withTiming(focus.value ? 1.01 : 1, { duration: theme.motion.fast }) }],
  }));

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
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: theme.layout.screenPadding,
          paddingVertical: theme.space.md,
        }}
      >
        <Animated.View
          layout={LinearTransition.duration(200)}
          style={[
            {
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              borderRadius: theme.radius.md,
              borderWidth: 1.5,
              paddingHorizontal: theme.space.md,
              height: 46,
            },
            fieldStyle,
          ]}
        >
          <Ionicons
            name="search"
            size={18}
            color={focused ? theme.colors.primary : theme.colors.textTertiary}
          />
          <TextInput
            ref={inputRef}
            value={input}
            onChangeText={setInput}
            onFocus={() => {
              setFocused(true);
              focus.value = 1;
            }}
            onBlur={() => {
              setFocused(false);
              focus.value = 0;
            }}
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
              fontFamily: fontFor('body', '400'),
              color: theme.colors.textPrimary,
            }}
          />
          {input.length > 0 && (
            <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(120)}>
              <Pressable onPress={() => setInput('')} hitSlop={8} accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={18} color={theme.colors.textTertiary} />
              </Pressable>
            </Animated.View>
          )}
        </Animated.View>

        {/* Only while the field is live — a permanent Cancel is dead weight on
            a tab that is itself the search screen. */}
        {(focused || input.length > 0) && (
          <Animated.View
            entering={FadeIn.duration(140)}
            exiting={FadeOut.duration(120)}
            layout={LinearTransition.duration(200)}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel search"
              hitSlop={8}
              onPress={() => {
                setInput('');
                inputRef.current?.blur();
                Keyboard.dismiss();
              }}
              style={{ paddingLeft: theme.space.md, paddingVertical: theme.space.sm }}
            >
              <Text variant="bodyMedium" style={{ color: theme.colors.primary }}>
                Cancel
              </Text>
            </Pressable>
          </Animated.View>
        )}
      </View>

      {!hasQuery ? (
        <Discovery onSearch={setInput} bottomInset={tabBarSpace} />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <ProductGrid
          products={products}
          bottomInset={tabBarSpace}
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
              <Animated.View entering={enterFade()}>
                <HScroll
                  contentContainerStyle={{
                    gap: theme.space.sm,
                    alignItems: 'center',
                    paddingTop: theme.space.sm,
                  }}
                >
                  {SORT_OPTIONS.map((option, i) => (
                    <Animated.View key={option.id} entering={enterUp(i)}>
                      <SortChip
                        option={option}
                        active={option.id === sort.id}
                        onPress={() => setSort(option)}
                      />
                    </Animated.View>
                  ))}
                </HScroll>
                <Text variant="caption" tone="secondary" style={{ paddingVertical: theme.space.md }}>
                  {products.length}
                  {hasNextPage ? '+' : ''} results
                </Text>
              </Animated.View>
            ) : null
          }
        />
      )}
    </View>
  );
}

/**
 * Sort chip.
 *
 * The fill cross-fades instead of snapping, which is what stops a row of
 * chips from flickering when the selection moves. The label colour is a hard
 * switch on purpose — interpolating text colour needs an `Animated.Text` and
 * a second worklet for a change nobody perceives at this size.
 */
function SortChip({
  option,
  active,
  onPress,
}: {
  option: SortOption;
  active: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const pressed = useSharedValue(0);
  const progress = useDerivedValue(() =>
    withTiming(active ? 1 : 0, { duration: theme.motion.fast }),
  );

  const style = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [theme.colors.surface, theme.colors.primary],
    ),
    transform: [{ scale: withSpring(1 - pressed.value * 0.04, theme.motion.spring) }],
  }));

  return (
    // The radius has to live on the same view as the animated fill, or the
    // background paints as a rectangle behind a rounded child.
    <Animated.View style={[{ borderRadius: theme.radius.pill, overflow: 'hidden' }, style]}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected: active }}
        onPress={onPress}
        onPressIn={() => {
          pressed.value = 1;
        }}
        onPressOut={() => {
          pressed.value = 0;
        }}
        style={{
          paddingHorizontal: theme.space.base,
          paddingVertical: theme.space.sm,
        }}
      >
        <Text
          variant="caption"
          style={{ color: active ? theme.colors.onPrimary : theme.colors.textSecondary }}
        >
          {option.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/**
 * What the tab shows before a query: recent searches, the catalogue's
 * categories, and the shopper's own browsing trail. Every element is a
 * one-tap way back into products — the tab should never feel like a dead end.
 */
function Discovery({
  onSearch,
  bottomInset,
}: {
  onSearch: (term: string) => void;
  bottomInset: number;
}) {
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
      contentContainerStyle={{ paddingBottom: theme.space.xxl + bottomInset }}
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
            {terms.map((term, i) => (
              <Animated.View
                key={term}
                entering={enterUp(i)}
                exiting={FadeOut.duration(120)}
                layout={LinearTransition.duration(200)}
              >
              <Pressable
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
              </Animated.View>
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
            {collections.map((c, i) => (
              <Animated.View key={c.id} entering={enterUp(i)}>
                <Pressable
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
              </Animated.View>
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

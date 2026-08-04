import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Pressable,
  Modal,
  TextInput,
  StyleSheet,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { HScroll } from '@/components/ui/HScroll';
import { ErrorState, EmptyState } from '@/components/ui/ErrorState';
import { ProductGrid } from '@/components/commerce/ProductGrid';
import { useTabBarSpace } from '@/components/navigation/useTabBarSpace';
import { useTheme } from '@/theme/ThemeProvider';
import { fontFor } from '@/theme/tokens';
import { enterUp } from '@/theme/transitions';
import { useShopProducts, useCollections } from '@/lib/shopify/hooks';
import {
  SORT_OPTIONS,
  DEFAULT_SORT,
  EMPTY_FILTERS,
  activeFilterCount,
  type ShopFilters,
  type SortOption,
} from '@/lib/shopify/types';

/**
 * Shop — the whole catalogue, filtered.
 *
 * Home is merchandising (curated rails, the daily deal); this is the flat list
 * for someone who wants to see everything and narrow it down. The two facets
 * are deliberately the same ones banowi.com publishes — availability and
 * price — so a shopper who used the website is not offered a different set of
 * controls here.
 */
export default function ShopScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();

  const [filters, setFilters] = useState<ShopFilters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortOption>(DEFAULT_SORT);
  const [sheetOpen, setSheetOpen] = useState(false);

  /**
   * Collapsing header.
   *
   * The title and category strip scroll away with the products; the filter and
   * sort bar stops at the top and stays. Both live in one absolutely
   * positioned block that slides up by exactly the height of the part that is
   * allowed to leave — so the bar lands flush at the top rather than being a
   * second, duplicated copy that pops in.
   *
   * Heights are measured rather than hardcoded because the title, the chips
   * and the bar all grow with the OS font-size setting.
   */
  const scrollY = useSharedValue(0);
  const [collapsibleHeight, setCollapsibleHeight] = useState(0);
  const [barHeight, setBarHeight] = useState(0);

  // A plain callback, not `useAnimatedScrollHandler` — see `ProductGrid`'s
  // `onScroll` docs. Assigning to a shared value keeps the header animation on
  // the UI thread and triggers no React render, so the cost here is one number
  // crossing per scroll event.
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.value = e.nativeEvent.contentOffset.y;
    },
    [scrollY],
  );

  const headerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        // Clamped at 0 so an over-scroll bounce does not drag the header down
        // and leave a gap above it.
        translateY: -Math.min(Math.max(scrollY.value, 0), collapsibleHeight),
      },
    ],
  }));

  const { data: collections } = useCollections();
  const { data, isLoading, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useShopProducts(filters, sort);

  const products = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);
  const filterCount = activeFilterCount(filters);

  const setCategory = (handle: string | null) =>
    setFilters((f) => ({ ...f, collectionHandle: handle }));

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top }}>
      {isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <ProductGrid
          products={products}
          isLoading={isLoading}
          topInset={collapsibleHeight + barHeight}
          bottomInset={tabBarSpace}
          onScroll={onScroll}
          isFetchingNextPage={isFetchingNextPage}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
          }}
          ListEmptyComponent={
            <EmptyState
              icon="funnel-outline"
              title="Nothing matches those filters"
              detail="Try widening the price range or clearing a filter."
              action={{ label: 'Clear filters', onPress: () => setFilters(EMPTY_FILTERS) }}
            />
          }
        />
      )}

      <Animated.View
        style={[
          {
            position: 'absolute',
            top: insets.top,
            left: 0,
            right: 0,
            zIndex: 5,
            backgroundColor: theme.colors.background,
          },
          headerStyle,
        ]}
      >
        {/* The part allowed to scroll away. */}
        <View onLayout={(e) => setCollapsibleHeight(e.nativeEvent.layout.height)}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: theme.layout.screenPadding,
              paddingTop: theme.space.sm,
            }}
          >
            <Text variant="h1">Shop</Text>
            {/* Blank while loading rather than "0 items" — a real zero and a
                not-yet-known zero look identical otherwise. */}
            {!isLoading && (
              <Text variant="caption" tone="tertiary">
                {products.length}
                {hasNextPage ? '+' : ''} items
              </Text>
            )}
          </View>

          {/* Category chips. "All" first so clearing the scope is always one tap.

              `alignItems: 'center'` is load-bearing. A horizontal ScrollView
              lays its content out as a row, and a row defaults to
              `alignItems: 'stretch'`, so a direct child with no intrinsic
              height grows to the full height of the scroller — which is why
              "All" once rendered as a giant lozenge while the mapped chips,
              wrapped in an `Animated.View` that absorbed the stretch, did not. */}
          <HScroll
            style={{ flexGrow: 0 }}
            contentContainerStyle={{
              gap: theme.space.sm,
              alignItems: 'center',
              paddingHorizontal: theme.layout.screenPadding,
              paddingVertical: theme.space.md,
            }}
          >
            <CategoryChip
              label="All"
              active={filters.collectionHandle === null}
              onPress={() => setCategory(null)}
            />
            {collections?.map((c, i) => (
              <Animated.View key={c.id} entering={enterUp(i)}>
                <CategoryChip
                  label={c.title}
                  active={filters.collectionHandle === c.handle}
                  onPress={() => setCategory(c.handle)}
                />
              </Animated.View>
            ))}
          </HScroll>
        </View>

        {/* The part that stays: filter + sort bar. */}
        <View
          onLayout={(e) => setBarHeight(e.nativeEvent.layout.height)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.space.sm,
            paddingHorizontal: theme.layout.screenPadding,
            // Symmetric padding so the bar still looks deliberate once it is
            // pinned and the chips above it are gone.
            paddingTop: theme.space.md,
            paddingBottom: theme.space.md,
            backgroundColor: theme.colors.background,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: theme.colors.border,
          }}
        >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            filterCount > 0 ? `Filters, ${filterCount} active` : 'Filters'
          }
          onPress={() => setSheetOpen(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: theme.space.base,
            paddingVertical: theme.space.sm,
            borderRadius: theme.radius.pill,
            borderWidth: 1.5,
            borderColor: filterCount > 0 ? theme.colors.primary : theme.colors.border,
            backgroundColor: filterCount > 0 ? theme.colors.primarySubtle : 'transparent',
          }}
        >
          <Ionicons
            name="options-outline"
            size={15}
            color={filterCount > 0 ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text
            variant="caption"
            style={{ color: filterCount > 0 ? theme.colors.primary : theme.colors.textSecondary }}
          >
            {filterCount > 0 ? `Filters (${filterCount})` : 'Filters'}
          </Text>
        </Pressable>

        <HScroll
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: theme.space.sm, alignItems: 'center' }}
        >
          {SORT_OPTIONS.map((option) => (
            <CategoryChip
              key={option.id}
              label={option.label}
              active={option.id === sort.id}
              onPress={() => setSort(option)}
            />
          ))}
          </HScroll>
        </View>
      </Animated.View>

      {/*
        Masks the status-bar strip.

        The collapsing header is absolutely positioned at `insets.top` and
        slides upward, so the part that scrolls away travels into the region
        above it rather than being clipped by anything. Without this, the last
        sliver of the category chips sits behind the clock. Drawn after the
        header, with a higher zIndex, so it covers whatever passes underneath.
      */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top,
          zIndex: 6,
          backgroundColor: theme.colors.background,
        }}
      />

      <FilterSheet
        open={sheetOpen}
        filters={filters}
        onClose={() => setSheetOpen(false)}
        onApply={(next) => {
          setFilters(next);
          setSheetOpen(false);
        }}
      />
    </View>
  );
}

function CategoryChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        paddingHorizontal: theme.space.base,
        paddingVertical: theme.space.sm,
        borderRadius: theme.radius.pill,
        backgroundColor: active ? theme.colors.primary : theme.colors.surface,
      }}
    >
      <Text
        variant="caption"
        numberOfLines={1}
        style={{ color: active ? theme.colors.onPrimary : theme.colors.textSecondary }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Filter sheet.
 *
 * Edits a draft copy and only lifts it on Apply. Committing each keystroke
 * would fire a Storefront request per digit typed into the price fields.
 */
function FilterSheet({
  open,
  filters,
  onClose,
  onApply,
}: {
  open: boolean;
  filters: ShopFilters;
  onClose: () => void;
  onApply: (next: ShopFilters) => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(filters);

  // Re-seed each time it opens, so a cancelled edit does not persist.
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(filters);
  }

  /** Blank clears the bound; anything non-numeric is ignored rather than NaN'd. */
  const parseBound = (text: string): number | null => {
    const digits = text.replace(/[^0-9]/g, '');
    return digits.length ? Number(digits) : null;
  };

  return (
    <Modal visible={open} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View
        entering={FadeIn.duration(180)}
        exiting={FadeOut.duration(150)}
        style={{ flex: 1, backgroundColor: theme.colors.scrim, justifyContent: 'flex-end' }}
      >
        <Pressable style={{ flex: 1 }} accessibilityLabel="Close filters" onPress={onClose} />

        <Animated.View
          entering={SlideInDown.duration(240)}
          style={{
            backgroundColor: theme.colors.background,
            borderTopLeftRadius: theme.radius.xxl,
            borderTopRightRadius: theme.radius.xxl,
            paddingHorizontal: theme.layout.screenPadding,
            paddingTop: theme.space.md,
            paddingBottom: insets.bottom + theme.space.base,
          }}
        >
          <View style={{ alignItems: 'center', marginBottom: theme.space.base }}>
            <View
              style={{
                width: 38,
                height: 4,
                borderRadius: 2,
                backgroundColor: theme.colors.borderStrong,
              }}
            />
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: theme.space.lg,
            }}
          >
            <Text variant="h2">Filters</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reset filters"
              hitSlop={8}
              onPress={() => setDraft({ ...EMPTY_FILTERS, collectionHandle: draft.collectionHandle })}
            >
              <Text variant="bodyMedium" style={{ color: theme.colors.primary }}>
                Reset
              </Text>
            </Pressable>
          </View>

          {/* Availability */}
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: draft.inStockOnly }}
            accessibilityLabel="In stock only"
            onPress={() => setDraft((d) => ({ ...d, inStockOnly: !d.inStockOnly }))}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: theme.space.md,
            }}
          >
            <Text variant="body">In stock only</Text>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: theme.radius.sm,
                borderWidth: 2,
                alignItems: 'center',
                justifyContent: 'center',
                borderColor: draft.inStockOnly ? theme.colors.primary : theme.colors.borderStrong,
                backgroundColor: draft.inStockOnly ? theme.colors.primary : 'transparent',
              }}
            >
              {draft.inStockOnly && <Ionicons name="checkmark" size={15} color={theme.colors.onPrimary} />}
            </View>
          </Pressable>

          {/* Price */}
          <Text variant="bodyMedium" style={{ marginTop: theme.space.md, marginBottom: theme.space.sm }}>
            Price range
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space.md }}>
            <PriceInput
              label="Min"
              value={draft.minPrice}
              onChange={(v) => setDraft((d) => ({ ...d, minPrice: v }))}
              parse={parseBound}
            />
            <Text variant="body" tone="tertiary">
              —
            </Text>
            <PriceInput
              label="Max"
              value={draft.maxPrice}
              onChange={(v) => setDraft((d) => ({ ...d, maxPrice: v }))}
              parse={parseBound}
            />
          </View>

          <Button
            label="Show results"
            size="lg"
            fullWidth
            haptic="medium"
            onPress={() => {
              // A reversed range returns nothing and looks broken, so order the
              // bounds for the shopper instead of making them fix it.
              const { minPrice, maxPrice } = draft;
              const ordered =
                minPrice != null && maxPrice != null && minPrice > maxPrice
                  ? { ...draft, minPrice: maxPrice, maxPrice: minPrice }
                  : draft;
              onApply(ordered);
            }}
            style={{ marginTop: theme.space.xl }}
          />
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function PriceInput({
  label,
  value,
  onChange,
  parse,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  parse: (text: string) => number | null;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        flex: 1,
        borderWidth: 1.5,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.md,
        paddingHorizontal: theme.space.md,
        paddingVertical: theme.space.sm,
      }}
    >
      <Text variant="caption" tone="tertiary">
        {label}
      </Text>
      <TextInput
        value={value == null ? '' : String(value)}
        onChangeText={(t) => onChange(parse(t))}
        keyboardType="number-pad"
        placeholder="Any"
        placeholderTextColor={theme.colors.textTertiary}
        accessibilityLabel={`${label} price`}
        style={{
          fontSize: 15,
          fontFamily: fontFor('body', '500'),
          color: theme.colors.textPrimary,
          padding: 0,
        }}
      />
    </View>
  );
}

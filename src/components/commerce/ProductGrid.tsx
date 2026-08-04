import { useCallback } from 'react';
import {
  View,
  useWindowDimensions,
  ActivityIndicator,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';

import { ProductCard } from './ProductCard';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/theme/ThemeProvider';
import type { ProductCardData } from '@/lib/shopify/types';

const COLUMNS = 2;

type Props = {
  products: ProductCardData[];
  isLoading?: boolean;
  isFetchingNextPage?: boolean;
  onEndReached?: () => void;
  ListHeaderComponent?: React.ReactElement | null;
  ListEmptyComponent?: React.ReactElement | null;
  /**
   * Extra bottom padding. Tab screens pass `useTabBarSpace()` so the last row
   * clears the floating bar; pushed screens have no bar and pass nothing.
   */
  bottomInset?: number;
  /**
   * Room reserved at the top for a header that floats over the list. The
   * collapsing header on the Shop tab is absolutely positioned, so without
   * this the first row of products would start underneath it.
   */
  topInset?: number;
  /**
   * Scroll callback, for screens driving a collapsing header.
   *
   * Must be a plain function, not a Reanimated `useAnimatedScrollHandler`.
   * FlashList's RecyclerView composes scroll handling itself and calls
   * `props.onScroll(event)` directly; a worklet handler is an object rather
   * than a callable, so passing one crashes with "undefined is not a function"
   * partway through a scroll. Assign to a shared value inside this instead —
   * the animation still runs on the UI thread, only the value crosses over.
   */
  onScroll?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

/**
 * Two-column product grid on FlashList.
 *
 * FlashList over FlatList because these lists run long (a collection can be a
 * few hundred SKUs) and cell recycling is what keeps scrolling smooth on the
 * budget Android hardware that dominates this store's traffic.
 */
export function ProductGrid({
  products,
  isLoading,
  isFetchingNextPage,
  onEndReached,
  ListHeaderComponent,
  ListEmptyComponent,
  bottomInset = 0,
  topInset = 0,
  onScroll,
}: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();

  const gutter = theme.layout.screenPadding;
  const gap = theme.space.md;

  // FlashList splits the row into equal cells, so the card has to be narrower
  // than its cell and then pinned to the outside edge — left column left, right
  // column right. Sizing the card to `cell - gap` instead and letting it sit
  // left in both cells leaves a lopsided margin down the right of the screen.
  const cellWidth = (width - gutter * 2) / COLUMNS;
  const cardWidth = cellWidth - gap / 2;

  const renderItem = useCallback(
    ({ item, index }: { item: ProductCardData; index: number }) => (
      <View style={{ width: cellWidth, alignItems: index % COLUMNS === 0 ? 'flex-start' : 'flex-end' }}>
        <ProductCard product={item} width={cardWidth} />
      </View>
    ),
    [cardWidth, cellWidth],
  );

  if (isLoading) {
    return (
      <View style={{ flex: 1 }}>
        {ListHeaderComponent}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: gap,
            rowGap: theme.space.xl,
            paddingHorizontal: gutter,
            paddingTop: theme.space.base + topInset,
          }}
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <ProductCardSkeleton key={i} width={cardWidth} />
          ))}
        </View>
      </View>
    );
  }

  return (
    <FlashList
      data={products}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      numColumns={COLUMNS}
      ListHeaderComponent={ListHeaderComponent}
      ListEmptyComponent={ListEmptyComponent}
      onScroll={onScroll}
      scrollEventThrottle={16}
      contentContainerStyle={{
        paddingHorizontal: gutter,
        paddingTop: topInset,
        paddingBottom: theme.space.xxl + bottomInset,
      }}
      ItemSeparatorComponent={() => <View style={{ height: theme.space.xl }} />}
      showsVerticalScrollIndicator={false}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.6}
      ListFooterComponent={
        isFetchingNextPage ? (
          <View style={{ paddingVertical: theme.space.xl }}>
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        ) : null
      }
    />
  );
}

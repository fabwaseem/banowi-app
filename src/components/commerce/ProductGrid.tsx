import { useCallback } from 'react';
import { View, useWindowDimensions, ActivityIndicator } from 'react-native';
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
}: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();

  const gutter = theme.layout.screenPadding;
  const gap = theme.space.md;
  const cardWidth = (width - gutter * 2 - gap * (COLUMNS - 1)) / COLUMNS;

  const renderItem = useCallback(
    ({ item }: { item: ProductCardData }) => <ProductCard product={item} width={cardWidth} />,
    [cardWidth],
  );

  if (isLoading) {
    return (
      <View style={{ flex: 1 }}>
        {ListHeaderComponent}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap,
            paddingHorizontal: gutter,
            paddingTop: theme.space.base,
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
      contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: theme.space.xxl }}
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

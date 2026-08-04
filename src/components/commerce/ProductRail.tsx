import { View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import Animated from 'react-native-reanimated';

import { ProductCard } from './ProductCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/theme/ThemeProvider';
import { enterRight } from '@/theme/transitions';
import { useCollectionPreview } from '@/lib/shopify/hooks';

const CARD_WIDTH = 156;

type Props = {
  handle: string;
  /** Overrides the collection's own title. */
  title?: string;
};

/**
 * Horizontal product rail for one collection.
 *
 * Renders nothing at all when the collection is empty or missing — a heading
 * over a blank strip looks like a bug, and Banowi's catalog is still filling
 * out category by category.
 */
export function ProductRail({ handle, title }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const { data, isLoading, isError } = useCollectionPreview(handle);

  if (isError) return null;

  if (isLoading) {
    return (
      <View style={{ marginBottom: theme.space.xxl }}>
        <View style={{ paddingHorizontal: theme.layout.screenPadding, marginBottom: theme.space.base }}>
          <View style={{ width: 140, height: 21 }} />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: theme.layout.screenPadding, gap: theme.space.md }}
        >
          {[0, 1, 2].map((i) => (
            <ProductCardSkeleton key={i} width={CARD_WIDTH} />
          ))}
        </ScrollView>
      </View>
    );
  }

  if (!data || data.products.length === 0) return null;

  return (
    <View style={{ marginBottom: theme.space.xxl }}>
      <SectionHeader
        title={title ?? data.collection.title}
        action={{
          label: 'See all',
          accessibilityLabel: `See all in ${data.collection.title}`,
          onPress: () => router.push(`/collection/${handle}`),
        }}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + theme.space.md}
        snapToAlignment="start"
        contentContainerStyle={{
          paddingHorizontal: theme.layout.screenPadding,
          gap: theme.space.md,
        }}
      >
        {/* Safe to animate on mount here: a rail is a plain ScrollView, so
            cells are never recycled. The same `entering` on a FlashList cell
            replays every time a row is reused and reads as flicker. */}
        {data.products.map((p, i) => (
          <Animated.View key={p.id} entering={enterRight(i)}>
            <ProductCard product={p} width={CARD_WIDTH} />
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

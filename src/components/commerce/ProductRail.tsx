import { View, ScrollView, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ProductCard } from './ProductCard';
import { Text } from '@/components/ui/Text';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/theme/ThemeProvider';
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
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: theme.layout.screenPadding,
          marginBottom: theme.space.base,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View
            style={{
              width: 3,
              height: 18,
              borderRadius: 2,
              backgroundColor: theme.colors.accent,
              marginRight: theme.space.sm,
            }}
          />
          <Text variant="h2" numberOfLines={1}>
            {title ?? data.collection.title}
          </Text>
        </View>

        <Link href={`/collection/${handle}`} asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`See all in ${data.collection.title}`}
            hitSlop={8}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: theme.space.md,
              paddingVertical: 5,
              borderRadius: theme.radius.pill,
              backgroundColor: theme.colors.primarySubtle,
            }}
          >
            <Text variant="caption" style={{ color: theme.colors.primary }}>
              See all
            </Text>
            <Ionicons name="chevron-forward" size={13} color={theme.colors.primary} />
          </Pressable>
        </Link>
      </View>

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
        {data.products.map((p) => (
          <ProductCard key={p.id} product={p} width={CARD_WIDTH} />
        ))}
      </ScrollView>
    </View>
  );
}

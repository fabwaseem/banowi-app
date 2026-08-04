import { View, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { ProductCard } from './ProductCard';
import { FeatureCard } from './FeatureCard';
import { Text } from '@/components/ui/Text';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { HScroll } from '@/components/ui/HScroll';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/theme/ThemeProvider';
import { useCollectionPreview } from '@/lib/shopify/hooks';

/**
 * How a collection is laid out on the home screen.
 *
 * `rail`      — horizontal scroll of thumbnails. The workhorse.
 * `grid`      — a static 2×2. Reads as a curated set rather than a queue.
 * `spotlight` — one large image-led card over a pair of thumbnails.
 * `banner`    — the collection's own artwork as a lead-in, then a rail.
 */
export type SectionVariant = 'rail' | 'grid' | 'spotlight' | 'banner';

const RAIL_CARD_WIDTH = 156;

type Props = {
  handle: string;
  variant?: SectionVariant;
  /** Overrides the collection's own title. */
  title?: string;
};

/**
 * One collection, rendered in one of several shapes.
 *
 * Home used to map every collection through an identical rail, which made a
 * long scroll read as one repeated element — the eye stops distinguishing the
 * sections and starts skipping them. Alternating the structure gives each
 * section its own silhouette without needing different data.
 *
 * Renders nothing when the collection is empty or missing: a heading over a
 * blank strip looks like a bug, and this catalogue is still filling out.
 */
export function CollectionSection({ handle, variant = 'rail', title }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();

  // The grid and spotlight variants need four products; a rail can use more.
  const { data, isLoading, isError } = useCollectionPreview(handle, 8);

  const gutter = theme.layout.screenPadding;
  const gap = theme.space.md;
  const contentWidth = width - gutter * 2;
  const halfWidth = (contentWidth - gap) / 2;

  if (isError) return null;

  if (isLoading) {
    return (
      <View style={{ marginBottom: theme.space.xxl }}>
        <View style={{ paddingHorizontal: gutter, marginBottom: theme.space.base }}>
          <View style={{ width: 140, height: 21 }} />
        </View>
        <HScroll contentContainerStyle={{ paddingHorizontal: gutter, gap }}>
          {[0, 1, 2].map((i) => (
            <ProductCardSkeleton key={i} width={RAIL_CARD_WIDTH} />
          ))}
        </HScroll>
      </View>
    );
  }

  if (!data || data.products.length === 0) return null;

  const { collection, products } = data;
  const heading = title ?? collection.title;
  const seeAll = {
    label: 'See all',
    accessibilityLabel: `See all in ${collection.title}`,
    onPress: () => router.push(`/collection/${handle}`),
  };

  // Falls back to a rail when there is too little to fill the richer layouts —
  // a 2×2 with two holes in it looks broken, not sparse.
  const resolved: SectionVariant =
    (variant === 'grid' || variant === 'spotlight') && products.length < 3 ? 'rail' : variant;

  return (
    <View style={{ marginBottom: theme.space.xxl }}>
      {resolved !== 'banner' && <SectionHeader title={heading} action={seeAll} />}

      {resolved === 'rail' && (
        <HScroll
          decelerationRate="fast"
          snapToInterval={RAIL_CARD_WIDTH + gap}
          snapToAlignment="start"
          contentContainerStyle={{ paddingHorizontal: gutter, gap }}
        >
          {products.map((p) => (
            <ProductCard key={p.id} product={p} width={RAIL_CARD_WIDTH} />
          ))}
        </HScroll>
      )}

      {resolved === 'grid' && (
        <View style={[styles.grid, { paddingHorizontal: gutter, gap }]}>
          {products.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} width={halfWidth} />
          ))}
        </View>
      )}

      {resolved === 'spotlight' && (
        <View style={{ paddingHorizontal: gutter }}>
          <FeatureCard product={products[0]!} width={contentWidth} />
          <View style={[styles.grid, { gap, marginTop: gap }]}>
            {products.slice(1, 3).map((p) => (
              <ProductCard key={p.id} product={p} width={halfWidth} />
            ))}
          </View>
        </View>
      )}

      {resolved === 'banner' && (
        <>
          <CollectionBanner
            title={heading}
            imageUrl={collection.image?.url}
            width={contentWidth}
            onPress={seeAll.onPress}
          />
          <HScroll
            decelerationRate="fast"
            snapToInterval={132 + gap}
            snapToAlignment="start"
            contentContainerStyle={{ paddingHorizontal: gutter, gap, paddingTop: gap }}
          >
            {products.map((p) => (
              <ProductCard key={p.id} product={p} width={132} compact />
            ))}
          </HScroll>
        </>
      )}
    </View>
  );
}

/**
 * The collection's own artwork as a section lead-in.
 *
 * Doubles as the heading for this variant, which is why the shared
 * `SectionHeader` is skipped — two titles stacked on one section is noise.
 * Collections without artwork get the brand gradient rather than a broken
 * image box; several on this store have none.
 */
function CollectionBanner({
  title,
  imageUrl,
  width,
  onPress,
}: {
  title: string;
  imageUrl: string | undefined;
  width: number;
  onPress: () => void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Shop ${title}`}
      onPress={onPress}
      style={{
        width,
        height: Math.round(width * 0.32),
        marginHorizontal: theme.layout.screenPadding,
        borderRadius: theme.radius.lg,
        overflow: 'hidden',
        justifyContent: 'flex-end',
        backgroundColor: theme.colors.navy,
      }}
    >
      {imageUrl ? (
        <Image
          source={imageUrl}
          contentFit="cover"
          transition={200}
          cachePolicy="memory-disk"
          style={StyleSheet.absoluteFill}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <LinearGradient
          colors={theme.gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}

      <LinearGradient
        colors={theme.gradients.imageScrim}
        locations={theme.gradientLocations.imageScrim}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.bannerBody}>
        <Text variant="h2" numberOfLines={1} style={{ color: '#FFFFFF', flex: 1 }}>
          {title}
        </Text>
        <View style={styles.bannerCta}>
          <Text variant="caption" style={{ color: '#FFFFFF' }}>
            Shop all
          </Text>
          <Ionicons name="arrow-forward" size={13} color="#FFFFFF" />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  bannerBody: { flexDirection: 'row', alignItems: 'flex-end', padding: 16, gap: 12 },
  bannerCta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});

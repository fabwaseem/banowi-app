import { memo, useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Link } from 'expo-router';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { formatMoney, discountPercent } from '@/lib/format';
import { useWishlist, selectIsWishlisted } from '@/store/wishlist';
import { useCart } from '@/store/cart';
import type { ProductCardData, Product } from '@/lib/shopify/types';

type Props = {
  product: ProductCardData;
  width: number;
  /** Hides the quick-add button where it would crowd the layout. */
  compact?: boolean;
};

/**
 * Grid / rail cell.
 *
 * `memo`'d and driven entirely by props — FlashList recycles these hard, and
 * anything captured from a parent render shows up as scroll stutter.
 *
 * Note the structure: `Link asChild` requires its child to take a *single*
 * style object, so the press animation lives on an inner Animated.View rather
 * than on the Pressable itself. Passing `style={[a, b]}` here throws at runtime.
 */
export const ProductCard = memo(function ProductCard({ product, width, compact }: Props) {
  const theme = useTheme();
  const pressed = useSharedValue(0);
  const heartScale = useSharedValue(1);

  const isWishlisted = useWishlist(selectIsWishlisted(product.id));
  const toggleWishlist = useWishlist((s) => s.toggle);

  const price = product.priceRange.minVariantPrice;
  const compareAt = product.compareAtPriceRange?.minVariantPrice;
  const pct = discountPercent(price, compareAt);
  const soldOut = !product.availableForSale;
  // A price range means variants differ; "from Rs 899" is honest, a single
  // number is not.
  const isRange = product.priceRange.maxVariantPrice.amount !== price.amount;

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(1 - pressed.value * 0.03, theme.motion.spring) }],
  }));

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const onHeart = useCallback(() => {
    heartScale.value = withSequence(
      withTiming(1.35, { duration: 130 }),
      withSpring(1, theme.motion.spring),
    );
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleWishlist(product);
  }, [heartScale, product, theme.motion.spring, toggleWishlist]);

  return (
    <Link href={`/product/${product.handle}`} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${product.title}, ${formatMoney(price)}${soldOut ? ', sold out' : ''}`}
        onPressIn={() => {
          pressed.value = 1;
        }}
        onPressOut={() => {
          pressed.value = 0;
        }}
        style={{ width }}
      >
        <Animated.View style={cardStyle}>
          <View
            style={[
              styles.imageWrap,
              {
                height: width,
                borderRadius: theme.radius.lg,
                backgroundColor: theme.colors.surface,
              },
            ]}
          >
            <Image
              source={product.featuredImage?.url}
              placeholder={{ blurhash: 'L6PZfSjE.AyE_3t7t7R**0o#DgR4' }}
              contentFit="cover"
              transition={180}
              recyclingKey={product.id}
              cachePolicy="memory-disk"
              style={StyleSheet.absoluteFill}
              accessibilityIgnoresInvertColors
            />

            {/* Scrim only where it earns its keep — behind the sold-out state. */}
            {soldOut && (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.scrim }]}>
                <View style={styles.soldOutCenter}>
                  <View
                    style={{
                      paddingHorizontal: theme.space.md,
                      paddingVertical: 6,
                      borderRadius: theme.radius.pill,
                      backgroundColor: 'rgba(255,255,255,0.94)',
                    }}
                  >
                    <Text variant="overline" style={{ color: theme.colors.textPrimary }}>
                      SOLD OUT
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {pct !== null && !soldOut && (
              <View
                style={[
                  styles.chip,
                  { backgroundColor: theme.colors.accent, borderRadius: theme.radius.sm },
                ]}
              >
                <Text variant="overline" style={{ color: theme.colors.onAccent }}>
                  −{pct}%
                </Text>
              </View>
            )}

            {/* Wishlist. Sits inside the Link's child but stops propagation so
                tapping the heart never navigates. */}
            <Animated.View style={[styles.heart, heartStyle]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                hitSlop={8}
                onPress={onHeart}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: theme.radius.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: theme.isDark
                    ? 'rgba(19,27,43,0.86)'
                    : 'rgba(255,255,255,0.92)',
                  ...theme.elevation(1),
                }}
              >
                <Ionicons
                  name={isWishlisted ? 'heart' : 'heart-outline'}
                  size={16}
                  color={isWishlisted ? theme.colors.accent : theme.colors.textSecondary}
                />
              </Pressable>
            </Animated.View>

            {!compact && !soldOut && <QuickAdd product={product} />}
          </View>

          <View style={{ paddingTop: theme.space.md }}>
            {product.vendor ? (
              <Text variant="overline" tone="tertiary" numberOfLines={1}>
                {product.vendor.toUpperCase()}
              </Text>
            ) : null}

            <Text
              variant="callout"
              numberOfLines={2}
              style={{ marginTop: product.vendor ? theme.space.xs : 0, minHeight: 40 }}
            >
              {product.title}
            </Text>

            <View style={styles.priceRow}>
              {isRange ? (
                <Text variant="caption" tone="tertiary" style={{ marginRight: 4 }}>
                  from
                </Text>
              ) : null}
              <Text
                variant="bodyMedium"
                style={{
                  color: pct !== null ? theme.colors.priceSale : theme.colors.textPrimary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {formatMoney(price)}
              </Text>
              {pct !== null && (
                <Text
                  variant="caption"
                  style={{
                    color: theme.colors.priceCompare,
                    textDecorationLine: 'line-through',
                    marginLeft: theme.space.sm,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {formatMoney(compareAt)}
                </Text>
              )}
            </View>
          </View>
        </Animated.View>
      </Pressable>
    </Link>
  );
});

/**
 * One-tap add for single-variant products.
 *
 * Most of this catalogue has exactly one variant, so making people open the
 * product page to add a phone charger is pure friction. Multi-variant products
 * get no button — they genuinely need a choice first.
 */
function QuickAdd({ product }: { product: ProductCardData }) {
  const theme = useTheme();
  const addItem = useCart((s) => s.addItem);
  const scale = useSharedValue(1);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[styles.quickAdd, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add ${product.title} to bag`}
        hitSlop={6}
        onPress={() => {
          scale.value = withSequence(
            withTiming(0.85, { duration: 90 }),
            withSpring(1, theme.motion.spring),
          );
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          // The card only has a price range, not variant IDs — the product
          // route resolves the variant. Handled by the product screen.
          void addItemFromCard(product, addItem);
        }}
        style={{
          width: 34,
          height: 34,
          borderRadius: theme.radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.accent,
          ...theme.elevation(2),
        }}
      >
        <Ionicons name="add" size={20} color={theme.colors.onAccent} />
      </Pressable>
    </Animated.View>
  );
}

/**
 * Quick-add needs a variant ID, which the card payload does not carry.
 *
 * Checks the React Query cache before hitting the network: if the shopper has
 * already opened this product, or a rail prefetched it, the add is immediate.
 * Otherwise it costs one fetch. Products with more than one variant always go
 * to the detail page — there is a real choice to make.
 */
async function addItemFromCard(
  product: ProductCardData,
  addItem: (variantId: string, quantity?: number) => Promise<void>,
) {
  const { fetchProduct } = await import('@/lib/shopify/api');
  const { queryClient, qk } = await import('@/lib/query');
  const { router } = await import('expo-router');

  const goToProduct = () => router.push(`/product/${product.handle}`);

  try {
    const cached = queryClient.getQueryData<Product>(qk.product(product.handle));
    const full = cached ?? (await fetchProduct(product.handle));
    // Warm the cache so opening the page next is instant too.
    if (!cached) queryClient.setQueryData(qk.product(product.handle), full);

    const only = full.variants.length === 1 ? full.variants[0] : null;
    if (only?.availableForSale) await addItem(only.id, 1);
    else goToProduct();
  } catch {
    goToProduct();
  }
}

const styles = StyleSheet.create({
  imageWrap: { overflow: 'hidden', position: 'relative', width: '100%' },
  chip: { position: 'absolute', top: 8, left: 8, paddingHorizontal: 7, paddingVertical: 3 },
  heart: { position: 'absolute', top: 8, right: 8 },
  quickAdd: { position: 'absolute', bottom: 8, right: 8 },
  soldOutCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  // 8 == space.sm. StyleSheet.create runs at module load, before any theme
  // exists, so static styles cannot read from the provider.
  priceRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
});

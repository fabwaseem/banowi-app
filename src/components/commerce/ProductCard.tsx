import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Link } from 'expo-router';

import { Text } from '@/components/ui/Text';
import { Price } from '@/components/ui/Price';
import { useTheme } from '@/theme/ThemeProvider';
import { discountPercent } from '@/lib/format';
import type { ProductCardData } from '@/lib/shopify/types';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = {
  product: ProductCardData;
  width: number;
};

/**
 * Grid cell.
 *
 * `memo`'d and driven entirely by props — FlashList recycles these aggressively
 * and any closure captured from a parent render shows up as scroll stutter.
 */
export const ProductCard = memo(function ProductCard({ product, width }: Props) {
  const theme = useTheme();
  const pressed = useSharedValue(0);

  const pct = discountPercent(
    product.priceRange.minVariantPrice,
    product.compareAtPriceRange?.minVariantPrice,
  );
  const soldOut = !product.availableForSale;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(1 - pressed.value * 0.025, theme.motion.spring) }],
  }));

  return (
    <Link href={`/product/${product.handle}`} asChild>
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={product.title}
        onPressIn={() => {
          pressed.value = 1;
        }}
        onPressOut={() => {
          pressed.value = 0;
        }}
        style={[{ width }, animatedStyle]}
      >
        <View
          style={[
            styles.imageWrap,
            {
              width,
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

          {soldOut && (
            <View style={[styles.soldOut, { backgroundColor: theme.colors.scrim }]}>
              <Text variant="caption" style={{ color: '#FFFFFF' }}>
                Sold out
              </Text>
            </View>
          )}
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
            style={{ marginTop: product.vendor ? theme.space.xs : 0 }}
          >
            {product.title}
          </Text>

          <View style={{ marginTop: theme.space.sm }}>
            <Price
              price={product.priceRange.minVariantPrice}
              compareAt={product.compareAtPriceRange?.minVariantPrice}
              size="sm"
              showDiscountBadge={false}
            />
          </View>
        </View>
      </AnimatedPressable>
    </Link>
  );
});

const styles = StyleSheet.create({
  imageWrap: { overflow: 'hidden', position: 'relative' },
  chip: { position: 'absolute', top: 8, left: 8, paddingHorizontal: 6, paddingVertical: 3 },
  soldOut: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

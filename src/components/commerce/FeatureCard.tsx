import { StyleSheet, View, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { formatMoney, discountPercent } from '@/lib/format';
import type { ProductCardData } from '@/lib/shopify/types';

type Props = {
  product: ProductCardData;
  width: number;
  /** Landscape by default; a taller ratio suits a single hero slot. */
  ratio?: number;
};

/**
 * Large, image-led product card.
 *
 * The grid card is a thumbnail with the text underneath; this one runs the
 * type over the photograph so a single product can carry a whole section.
 * Having a second, structurally different card is what lets the home screen
 * vary its sections — with only one card component every section is forced
 * into the same shape.
 */
export function FeatureCard({ product, width, ratio = 0.68 }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const pressed = useSharedValue(0);

  const price = product.priceRange.minVariantPrice;
  const compareAt = product.compareAtPriceRange?.minVariantPrice;
  const pct = discountPercent(price, compareAt);
  const soldOut = !product.availableForSale;

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: withTiming(1 - pressed.value * 0.015, { duration: 120 }) }],
  }));

  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${product.title}, ${formatMoney(price)}${soldOut ? ', sold out' : ''}`}
        onPressIn={() => {
          pressed.value = 1;
        }}
        onPressOut={() => {
          pressed.value = 0;
        }}
        onPress={() => router.push(`/product/${product.handle}`)}
        style={{
          width,
          height: Math.round(width * ratio),
          borderRadius: theme.radius.xl,
          overflow: 'hidden',
          backgroundColor: theme.colors.surface,
          justifyContent: 'flex-end',
        }}
      >
        <Image
          source={product.featuredImage?.url}
          contentFit="cover"
          transition={200}
          cachePolicy="memory-disk"
          style={StyleSheet.absoluteFill}
          accessibilityIgnoresInvertColors
        />

        {/* Guarantees the title stays legible over photography we do not control. */}
        <LinearGradient
          colors={theme.gradients.imageScrim}
          locations={theme.gradientLocations.imageScrim}
          style={StyleSheet.absoluteFill}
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
          <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.scrim }]} />
        )}

        <View style={{ padding: theme.space.base }}>
          <Text variant="h3" numberOfLines={2} style={{ color: '#FFFFFF' }}>
            {product.title}
          </Text>

          <View style={styles.priceRow}>
            <Text variant="price" style={{ color: '#FFFFFF', fontVariant: ['tabular-nums'] }}>
              {formatMoney(price)}
            </Text>
            {pct !== null && (
              <Text
                variant="caption"
                style={{
                  color: 'rgba(255,255,255,0.75)',
                  textDecorationLine: 'line-through',
                  fontVariant: ['tabular-nums'],
                }}
              >
                {formatMoney(compareAt)}
              </Text>
            )}
            <View style={{ flex: 1 }} />
            <View style={styles.cta}>
              <Ionicons name="arrow-forward" size={15} color={theme.colors.textPrimary} />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chip: { position: 'absolute', top: 12, left: 12, paddingHorizontal: 7, paddingVertical: 3 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  cta: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

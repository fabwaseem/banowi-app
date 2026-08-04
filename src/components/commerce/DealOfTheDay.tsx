import { useEffect, useMemo, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useTheme } from '@/theme/ThemeProvider';
import { enterUp } from '@/theme/transitions';
import { useCollectionPreview } from '@/lib/shopify/hooks';
import { formatMoney, discountPercent } from '@/lib/format';

/**
 * One product from the deals collection, spotlighted for the day.
 *
 * The pick rotates deterministically with the calendar date, so everyone sees
 * the same deal all day and it changes overnight without any backend. Only
 * products with a real compare-at discount qualify; if none do, the section
 * hides rather than dress up a full-price item as a deal.
 *
 * Sourced from `trending` rather than `deals-bundles`: that collection is
 * currently empty on the live store, which meant this section silently never
 * rendered. Point it back at a deals collection once one is actually curated.
 */
export function DealOfTheDay({ handle = 'trending' }: { handle?: string }) {
  const theme = useTheme();
  const router = useRouter();
  const { data } = useCollectionPreview(handle, 10);
  const pressed = useSharedValue(0);

  const deal = useMemo(() => {
    const discounted = (data?.products ?? []).filter(
      (p) =>
        p.availableForSale &&
        discountPercent(p.priceRange.minVariantPrice, p.compareAtPriceRange?.minVariantPrice) !==
          null,
    );
    if (discounted.length === 0) return null;
    const daysSinceEpoch = Math.floor(Date.now() / 86_400_000);
    return discounted[daysSinceEpoch % discounted.length]!;
  }, [data]);

  // Re-render on the minute so "ends in" never reads stale while the screen
  // stays open across midnight.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withTiming(1 - pressed.value * 0.015, { duration: 120 }) }],
  }));

  if (!deal) return null;

  const price = deal.priceRange.minVariantPrice;
  const compareAt = deal.compareAtPriceRange?.minVariantPrice;
  const pct = discountPercent(price, compareAt);

  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const hoursLeft = Math.max(1, Math.ceil((midnight.getTime() - now) / 3_600_000));

  return (
    // Top margin only: the section below carries its own top spacing, so an
    // empty deals collection leaves the layout exactly as it was.
    <View style={{ marginTop: theme.space.xxl }}>
      <SectionHeader title="Deal of the day" />

      <Animated.View
        entering={enterUp()}
        style={[{ marginHorizontal: theme.layout.screenPadding }, cardStyle]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Deal of the day: ${deal.title}, ${formatMoney(price)}, ${pct}% off`}
          onPressIn={() => {
            pressed.value = 1;
          }}
          onPressOut={() => {
            pressed.value = 0;
          }}
          onPress={() => router.push(`/product/${deal.handle}`)}
        >
          <LinearGradient
            colors={theme.gradients.offer}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: theme.radius.xl,
              padding: theme.space.base,
              flexDirection: 'row',
              alignItems: 'center',
              ...theme.elevation(2),
            }}
          >
            <View
              style={{
                width: 108,
                height: 108,
                borderRadius: theme.radius.lg,
                overflow: 'hidden',
                backgroundColor: 'rgba(255,255,255,0.16)',
              }}
            >
              <Image
                source={deal.featuredImage?.url}
                contentFit="cover"
                transition={200}
                cachePolicy="memory-disk"
                style={StyleSheet.absoluteFill}
                accessibilityIgnoresInvertColors
              />
            </View>

            <View style={{ flex: 1, marginLeft: theme.space.base }}>
              <View style={styles.metaRow}>
                <View style={styles.pctChip}>
                  <Text variant="overline" style={{ color: '#FFFFFF' }}>
                    −{pct}%
                  </Text>
                </View>
                <View style={styles.timeRow}>
                  <Ionicons name="time-outline" size={12} color="rgba(255,255,255,0.9)" />
                  <Text variant="caption" style={{ color: 'rgba(255,255,255,0.9)' }}>
                    Ends in {hoursLeft}h
                  </Text>
                </View>
              </View>

              <Text
                variant="bodyMedium"
                numberOfLines={2}
                style={{ color: '#FFFFFF', marginTop: theme.space.sm }}
              >
                {deal.title}
              </Text>

              <View style={styles.priceRow}>
                <Text variant="price" style={{ color: '#FFFFFF', fontVariant: ['tabular-nums'] }}>
                  {formatMoney(price)}
                </Text>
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
                <View style={{ flex: 1 }} />
                <Ionicons name="arrow-forward-circle" size={26} color="#FFFFFF" />
              </View>
            </View>
          </LinearGradient>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pctChip: {
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
});

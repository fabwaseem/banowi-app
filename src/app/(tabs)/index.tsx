import { useCallback, useRef, useState } from 'react';
import { View, Pressable, RefreshControl, useWindowDimensions, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useScrollToTop } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';

import { Text } from '@/components/ui/Text';
import { Badge } from '@/components/ui/Badge';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import {
  CollectionSection,
  type SectionVariant,
} from '@/components/commerce/CollectionSection';
import { HeroCarousel } from '@/components/commerce/HeroCarousel';
import { CategoryTile } from '@/components/commerce/CategoryTile';
import { DealOfTheDay } from '@/components/commerce/DealOfTheDay';
import { RecentsRail } from '@/components/commerce/RecentsRail';
import { useTabBarSpace } from '@/components/navigation/useTabBarSpace';
import { useTheme } from '@/theme/ThemeProvider';
import { enterUp } from '@/theme/transitions';
import { useCollections } from '@/lib/shopify/hooks';
import { useWelcomeDiscount } from '@/lib/promotions';
import { isConfigured } from '@/lib/shopify/client';
import { useCart, selectCartCount } from '@/store/cart';

/** Rails shown first, in this order. Handles verified against the live store. */
const PRIORITY_HANDLES = [
  'best-sellers',
  'trending',
  'deals-bundles',
  'new-arrivals',
  'featured-items',
  'tech-electronics',
];

const HEADER_FADE_DISTANCE = 90;

/**
 * Layout rotation for the collection sections.
 *
 * Cycled by position rather than pinned per handle: handles change as the
 * catalogue is re-merchandised, and a hardcoded map would silently fall back
 * to one shape the moment a collection was renamed. Because the list has no
 * repeats, no two adjacent sections ever share a silhouette.
 */
const SECTION_VARIANTS: SectionVariant[] = ['rail', 'grid', 'spotlight', 'banner'];

export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const tabBarSpace = useTabBarSpace();
  const [refreshing, setRefreshing] = useState(false);

  const scrollY = useSharedValue(0);

  // Re-tapping the active tab scrolls back to the top. `TabBar` emits
  // `tabPress` before it early-returns on an already-focused tab, which is the
  // event this hook listens for.
  const scrollRef = useRef<Animated.ScrollView>(null);
  useScrollToTop(scrollRef);

  const { data: collections, isLoading, isError, error, refetch } = useCollections();
  const welcome = useWelcomeDiscount();
  const cartCount = useCart(selectCartCount);

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  /** Solid bar fades in as the large title scrolls away. */
  const stickyBarStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [40, HEADER_FADE_DISTANCE], [0, 1], Extrapolation.CLAMP),
  }));

  const largeTitleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, HEADER_FADE_DISTANCE], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollY.value, [0, HEADER_FADE_DISTANCE], [0, -12], Extrapolation.CLAMP) },
    ],
  }));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  }, [queryClient]);

  if (!isConfigured) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', paddingTop: insets.top, backgroundColor: theme.colors.background }}>
        <ErrorState title="Shopify isn't configured" error={new Error('missing env')} />
        <Text variant="caption" tone="secondary" align="center" style={{ paddingHorizontal: 32 }}>
          Copy .env.example to .env and add your Storefront API domain and token.
        </Text>
      </View>
    );
  }

  const handles = collections
    ? [
        ...PRIORITY_HANDLES.filter((h) => collections.some((c) => c.handle === h)),
        ...collections.map((c) => c.handle).filter((h) => !PRIORITY_HANDLES.includes(h)),
      ].slice(0, 8)
    : [];

  const tileSize = (width - theme.layout.screenPadding * 2 - theme.space.md * 3) / 4;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {/* Sticky condensed bar, revealed on scroll */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.stickyBar,
          stickyBarStyle,
          {
            height: insets.top + theme.layout.headerHeight,
            backgroundColor: theme.colors.background,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        <View style={{ paddingTop: insets.top, flex: 1, justifyContent: 'center' }}>
          <Text variant="h3" align="center">
            Banowi
          </Text>
        </View>
      </Animated.View>

      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingTop: insets.top + theme.space.sm,
          paddingBottom: tabBarSpace + theme.space.base,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
            progressViewOffset={insets.top}
          />
        }
      >
        {/* Header */}
        <Animated.View style={[styles.header, largeTitleStyle, { paddingHorizontal: theme.layout.screenPadding }]}>
          <View style={{ flex: 1 }}>
            <Text variant="overline" tone="tertiary">
              WELCOME TO
            </Text>
            <Text variant="display" style={{ marginTop: 2 }}>
              Banowi
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: theme.space.sm }}>
            <IconButton
              icon="search"
              label="Search products"
              onPress={() => router.push('/search')}
            />
            <IconButton
              icon="bag-handle-outline"
              label="View bag"
              badge={cartCount}
              onPress={() => router.push('/cart')}
            />
          </View>
        </Animated.View>

        {/* App-exclusive welcome offer */}
        {welcome.isEligible && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`App exclusive: ${welcome.label}`}
            onPress={() => router.push('/search')}
            style={{ marginHorizontal: theme.layout.screenPadding, marginBottom: theme.space.xl }}
          >
            <LinearGradient
              colors={theme.gradients.offer}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: theme.radius.lg,
                padding: theme.space.base,
                flexDirection: 'row',
                alignItems: 'center',
                ...theme.elevation(2),
              }}
            >
              <View style={styles.giftCircle}>
                <Ionicons name="gift" size={20} color="#FFFFFF" />
              </View>

              <View style={{ flex: 1, marginLeft: theme.space.md }}>
                <Text variant="bodyMedium" style={{ color: '#FFFFFF' }}>
                  App exclusive
                </Text>
                <Text variant="caption" style={{ color: 'rgba(255,255,255,0.9)', marginTop: 2 }}>
                  {welcome.label} — applied automatically.
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
            </LinearGradient>
          </Pressable>
        )}

        {isError ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : (
          <>
            <HeroCarousel collections={collections} isLoading={isLoading} />

            {/* Categories */}
            <SectionHeader title="Shop by category" />
            <View style={[styles.tileGrid, { paddingHorizontal: theme.layout.screenPadding, gap: theme.space.md }]}>
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <View key={i} style={{ width: tileSize }}>
                      <Skeleton width={tileSize} height={tileSize} radius={theme.radius.xl} />
                      <Skeleton width={tileSize * 0.8} height={10} style={{ marginTop: 8 }} />
                    </View>
                  ))
                : collections
                    ?.slice(0, 8)
                    .map((c, i) => (
                      <Animated.View key={c.id} entering={enterUp(i)}>
                        <CategoryTile collection={c} size={tileSize} />
                      </Animated.View>
                    ))}
            </View>

            {/* Today's spotlighted discount, rotates with the calendar date. */}
            <DealOfTheDay />

            {/* Shortcut back into the shopper's own browsing trail. */}
            <RecentsRail style={{ marginTop: theme.space.xxl }} />

            {/* Trust strip — COD is the biggest conversion lever in this market. */}
            <View
              style={[
                styles.trustStrip,
                {
                  marginHorizontal: theme.layout.screenPadding,
                  marginTop: theme.space.xxl,
                  marginBottom: theme.space.xxl,
                  backgroundColor: theme.colors.surface,
                  borderRadius: theme.radius.lg,
                  paddingVertical: theme.space.base,
                },
              ]}
            >
              {[
                { icon: 'cash-outline' as const, label: 'Cash on\ndelivery' },
                { icon: 'refresh-outline' as const, label: '7-day\nreturns' },
                { icon: 'car-outline' as const, label: 'Ships in\n2–4 days' },
                { icon: 'shield-checkmark-outline' as const, label: 'Verified\nsellers' },
              ].map((item) => (
                <View key={item.label} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                  <Ionicons name={item.icon} size={19} color={theme.colors.primary} />
                  <Text variant="caption" tone="secondary" align="center">
                    {item.label}
                  </Text>
                </View>
              ))}
            </View>

            {handles.map((handle, i) => (
              <CollectionSection
                key={handle}
                handle={handle}
                variant={SECTION_VARIANTS[i % SECTION_VARIANTS.length]!}
              />
            ))}
          </>
        )}
      </Animated.ScrollView>
    </View>
  );
}

function IconButton({
  icon,
  label,
  onPress,
  badge,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  badge?: number;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={{
        width: 42,
        height: 42,
        borderRadius: theme.radius.pill,
        backgroundColor: theme.colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={icon} size={20} color={theme.colors.textPrimary} />
      <Badge count={badge ?? 0} style={styles.badge} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stickyBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  header: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 20 },
  giftCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  trustStrip: { flexDirection: 'row' },
  // Positioning only — `Badge` owns its own size and ring.
  badge: { top: -2, right: -2 },
});

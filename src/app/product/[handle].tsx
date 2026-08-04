import { useEffect, useMemo, useState } from 'react';
import { View, Pressable, useWindowDimensions, StyleSheet, ScrollView, Share } from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeIn,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  interpolate,
  Extrapolation,
  withSequence,
  withTiming,
  withSpring,
} from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { Price } from '@/components/ui/Price';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { ProductCard } from '@/components/commerce/ProductCard';
import { useTheme } from '@/theme/ThemeProvider';
import { useProduct, useRecommendations } from '@/lib/shopify/hooks';
import { useCart, selectCartCount } from '@/store/cart';
import { useWishlist, selectIsWishlisted } from '@/store/wishlist';
import { useRecents } from '@/store/recents';
import { formatMoney } from '@/lib/format';
import type { Product, ProductVariant } from '@/lib/shopify/types';

const STORE_URL = 'https://banowi.com';

/** Strip the full product down to the card payload the recents store persists. */
function toCard(product: Product) {
  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    vendor: product.vendor,
    availableForSale: product.availableForSale,
    featuredImage: product.featuredImage,
    priceRange: product.priceRange,
    compareAtPriceRange: product.compareAtPriceRange,
  };
}

export default function ProductScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const { data: product, isLoading, isError, error, refetch } = useProduct(handle);
  const { data: recommendations } = useRecommendations(product?.id);

  const addItem = useCart((s) => s.addItem);
  const isMutating = useCart((s) => s.isMutating);
  const cartCount = useCart(selectCartCount);

  const isWishlisted = useWishlist(selectIsWishlisted(product?.id ?? ''));
  const toggleWishlist = useWishlist((s) => s.toggle);

  // Feeds the "Recently viewed" rails on home and search.
  const recordRecent = useRecents((s) => s.record);
  useEffect(() => {
    if (product) recordRecent(toCard(product));
  }, [product, recordRecent]);

  const [selected, setSelected] = useState<Record<string, string>>({});
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [added, setAdded] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  const scrollY = useSharedValue(0);
  const heartScale = useSharedValue(1);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const IMAGE_HEIGHT = width;

  /**
   * Parallax: the gallery scrolls at half speed and over-scales when pulled
   * down, which is the standard iOS product-detail feel.
   */
  const galleryStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [-IMAGE_HEIGHT, 0, IMAGE_HEIGHT], [-IMAGE_HEIGHT / 2, 0, IMAGE_HEIGHT * 0.5], Extrapolation.CLAMP) },
      { scale: interpolate(scrollY.value, [-IMAGE_HEIGHT, 0], [2.2, 1], Extrapolation.CLAMP) },
    ],
  }));

  const headerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [IMAGE_HEIGHT - 160, IMAGE_HEIGHT - 80], [0, 1], Extrapolation.CLAMP),
  }));

  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));

  const activeVariant: ProductVariant | null = useMemo(() => {
    if (!product) return null;
    if (product.variants.length === 1) return product.variants[0] ?? null;
    return (
      product.variants.find((v) => v.selectedOptions.every((o) => selected[o.name] === o.value)) ??
      null
    );
  }, [product, selected]);

  const needsSelection = Boolean(product && product.variants.length > 1 && !activeVariant);
  const soldOut = Boolean(activeVariant && !activeVariant.availableForSale);

  const gallery = useMemo(() => {
    if (!product) return [];
    const variantImage = activeVariant?.image?.url;
    const urls = product.images.map((i) => i.url);
    if (variantImage && !urls.includes(variantImage)) return [variantImage, ...urls];
    return urls.length ? urls : product.featuredImage ? [product.featuredImage.url] : [];
  }, [product, activeVariant]);

  async function handleShare() {
    if (!product) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Android shows only `message`, so the link has to live there; iOS gets a
    // proper `url` and keeps the message as the subject line.
    const url = `${STORE_URL}/products/${product.handle}`;
    try {
      await Share.share({ message: `${product.title} — ${url}`, url, title: product.title });
    } catch {
      // The user closing the share sheet is not an error worth surfacing.
    }
  }

  async function handleAdd() {
    if (!activeVariant) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await addItem(activeVariant.id, 1);
    if (!useCart.getState().error) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    }
  }

  if (isError) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: theme.colors.background }}>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </View>
    );
  }

  if (isLoading || !product) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <Skeleton width={width} height={IMAGE_HEIGHT} radius={0} />
        <View style={{ padding: theme.layout.screenPadding, gap: theme.space.md }}>
          <Skeleton width="70%" height={22} />
          <Skeleton width="40%" height={28} />
          <Skeleton width="100%" height={14} />
          <Skeleton width="90%" height={14} />
        </View>
      </View>
    );
  }

  const displayPrice = activeVariant?.price ?? product.priceRange.minVariantPrice;
  const displayCompare = activeVariant?.compareAtPrice ?? product.compareAtPriceRange?.minVariantPrice;
  const stock = activeVariant?.quantityAvailable;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Condensed header, fades in as the gallery scrolls past */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.stickyHeader,
          headerStyle,
          {
            height: insets.top + theme.layout.headerHeight,
            backgroundColor: theme.colors.background,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        <View style={{ paddingTop: insets.top, flex: 1, justifyContent: 'center', paddingHorizontal: 64 }}>
          <Text variant="h3" align="center" numberOfLines={1}>
            {product.title}
          </Text>
        </View>
      </Animated.View>

      {/* Floating controls, always tappable over the image */}
      <View style={[styles.floatingControls, { top: insets.top + 6 }]}>
        <CircleButton icon="chevron-back" label="Go back" onPress={() => router.back()} />
        <View style={{ flexDirection: 'row', gap: theme.space.sm }}>
          <Animated.View style={heartStyle}>
            <CircleButton
              icon={isWishlisted ? 'heart' : 'heart-outline'}
              tint={isWishlisted ? theme.colors.accent : undefined}
              label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              onPress={() => {
                heartScale.value = withSequence(
                  withTiming(1.3, { duration: 130 }),
                  withSpring(1, theme.motion.spring),
                );
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                toggleWishlist(product);
              }}
            />
          </Animated.View>
          <CircleButton icon="share-social-outline" label="Share product" onPress={() => void handleShare()} />
          <CircleButton
            icon="bag-handle-outline"
            label="View bag"
            badge={cartCount}
            onPress={() => router.push('/cart')}
          />
        </View>
      </View>

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Parallax gallery */}
        <Animated.View style={[{ width, height: IMAGE_HEIGHT, backgroundColor: theme.colors.surface }, galleryStyle]}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) =>
              setGalleryIndex(Math.round(e.nativeEvent.contentOffset.x / width))
            }
          >
            {gallery.map((url, i) => (
              <Image
                key={`${url}-${i}`}
                source={url}
                contentFit="cover"
                transition={200}
                cachePolicy="memory-disk"
                style={{ width, height: IMAGE_HEIGHT }}
                accessibilityIgnoresInvertColors
              />
            ))}
          </ScrollView>

          <LinearGradient
            colors={['rgba(0,0,0,0.28)', 'transparent']}
            style={[StyleSheet.absoluteFill, { height: 110 }]}
            pointerEvents="none"
          />

          {gallery.length > 1 && (
            <View style={styles.dots}>
              {gallery.map((_, i) => (
                <View
                  key={i}
                  style={{
                    width: i === galleryIndex ? 18 : 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: i === galleryIndex ? '#FFFFFF' : 'rgba(255,255,255,0.5)',
                  }}
                />
              ))}
            </View>
          )}
        </Animated.View>

        {/* Body sheet, overlapping the image */}
        <View
          style={{
            backgroundColor: theme.colors.background,
            borderTopLeftRadius: theme.radius.xxl,
            borderTopRightRadius: theme.radius.xxl,
            marginTop: -theme.space.xl,
            paddingTop: theme.space.lg,
            paddingHorizontal: theme.layout.screenPadding,
          }}
        >
          {product.vendor ? (
            <Text variant="overline" tone="tertiary">
              {product.vendor.toUpperCase()}
            </Text>
          ) : null}

          <Text variant="h1" style={{ marginTop: theme.space.xs }}>
            {product.title}
          </Text>

          <View style={{ marginTop: theme.space.md, flexDirection: 'row', alignItems: 'center' }}>
            <Price price={displayPrice} compareAt={displayCompare} size="lg" />
          </View>

          {/* Stock urgency, only when the number is real and low */}
          {stock != null && stock > 0 && stock <= 5 ? (
            <View
              style={[
                styles.urgency,
                { backgroundColor: theme.colors.accentSubtle, borderRadius: theme.radius.sm, marginTop: theme.space.md },
              ]}
            >
              <Ionicons name="flame" size={13} color={theme.colors.accent} />
              <Text variant="caption" style={{ color: theme.colors.accent, marginLeft: 5 }}>
                Only {stock} left in stock
              </Text>
            </View>
          ) : null}

          {/* Variants */}
          {product.variants.length > 1 &&
            product.options.map((option) => (
              <View key={option.id} style={{ marginTop: theme.space.xl }}>
                <Text variant="bodyMedium" style={{ marginBottom: theme.space.md }}>
                  {option.name}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.sm }}>
                  {option.optionValues.map((value) => {
                    const isActive = selected[option.name] === value.name;
                    return (
                      <Pressable
                        key={value.id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isActive }}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setSelected((prev) => ({ ...prev, [option.name]: value.name }));
                        }}
                        style={{
                          paddingHorizontal: theme.space.base,
                          paddingVertical: theme.space.md,
                          borderRadius: theme.radius.md,
                          borderWidth: 1.5,
                          borderColor: isActive ? theme.colors.primary : theme.colors.border,
                          backgroundColor: isActive ? theme.colors.primarySubtle : theme.colors.background,
                        }}
                      >
                        <Text
                          variant="callout"
                          style={{ color: isActive ? theme.colors.primary : theme.colors.textPrimary }}
                        >
                          {value.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}

          {/* Trust row */}
          <View
            style={[
              styles.trustRow,
              {
                marginTop: theme.space.xl,
                paddingVertical: theme.space.base,
                backgroundColor: theme.colors.surface,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            {[
              { icon: 'cash-outline' as const, label: 'Cash on\ndelivery' },
              { icon: 'refresh-outline' as const, label: '7-day\nreturns' },
              { icon: 'car-outline' as const, label: 'Ships in\n2–4 days' },
            ].map((item) => (
              <View key={item.label} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <Ionicons name={item.icon} size={19} color={theme.colors.primary} />
                <Text variant="caption" tone="secondary" align="center">
                  {item.label}
                </Text>
              </View>
            ))}
          </View>

          {/* Description */}
          {product.description ? (
            <View style={{ marginTop: theme.space.xl }}>
              <Text variant="h3" style={{ marginBottom: theme.space.md }}>
                Description
              </Text>
              <Text variant="body" tone="secondary" numberOfLines={descExpanded ? undefined : 5}>
                {product.description}
              </Text>
              {product.description.length > 220 && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setDescExpanded((v) => !v)}
                  hitSlop={8}
                  style={{ marginTop: theme.space.sm }}
                >
                  <Text variant="caption" style={{ color: theme.colors.primary }}>
                    {descExpanded ? 'Show less' : 'Read more'}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : null}
        </View>

        {/* Recommendations */}
        {recommendations && recommendations.length > 0 && (
          <View style={{ marginTop: theme.space.xxl }}>
            <SectionHeader title="You might also like" />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: theme.layout.screenPadding, gap: theme.space.md }}
            >
              {recommendations.slice(0, 8).map((p) => (
                <ProductCard key={p.id} product={p} width={156} compact />
              ))}
            </ScrollView>
          </View>
        )}
      </Animated.ScrollView>

      {/* Sticky add-to-bag with live price */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: theme.layout.screenPadding,
          paddingTop: theme.space.md,
          paddingBottom: insets.bottom + theme.space.md,
          backgroundColor: theme.colors.surfaceElevated,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.colors.border,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space.base,
          ...theme.elevation(3),
        }}
      >
        <View>
          <Text variant="caption" tone="tertiary">
            {needsSelection ? 'From' : 'Total'}
          </Text>
          <Text variant="price" style={{ fontVariant: ['tabular-nums'] }}>
            {formatMoney(displayPrice)}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          {added ? (
            <Animated.View entering={FadeIn.duration(150)}>
              <Button
                label="View bag"
                variant="secondary"
                size="lg"
                fullWidth
                leading={<Ionicons name="checkmark-circle" size={18} color={theme.colors.success} />}
                onPress={() => router.push('/cart')}
                haptic={false}
              />
            </Animated.View>
          ) : (
            <Button
              label={soldOut ? 'Sold out' : needsSelection ? 'Select options' : 'Add to bag'}
              variant="accent"
              size="lg"
              fullWidth
              loading={isMutating}
              disabled={soldOut || needsSelection}
              haptic={false}
              onPress={handleAdd}
            />
          )}
        </View>
      </View>
    </View>
  );
}

function CircleButton({
  icon,
  label,
  onPress,
  badge,
  tint,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  badge?: number;
  tint?: string;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={{
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.isDark ? 'rgba(19,27,43,0.9)' : 'rgba(255,255,255,0.94)',
        ...theme.elevation(1),
      }}
    >
      <Ionicons name={icon} size={19} color={tint ?? theme.colors.textPrimary} />
      {badge && badge > 0 ? (
        <View
          style={[
            styles.badge,
            { backgroundColor: theme.colors.accent, borderColor: theme.colors.background },
          ]}
        >
          <Text variant="overline" style={{ color: theme.colors.onAccent, fontSize: 9 }}>
            {badge > 9 ? '9+' : badge}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  floatingControls: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dots: {
    position: 'absolute',
    bottom: 36,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  urgency: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  trustRow: { flexDirection: 'row' },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
});

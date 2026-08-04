import { useMemo, useState } from 'react';
import { ScrollView, View, Pressable, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { Price } from '@/components/ui/Price';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { ProductCard } from '@/components/commerce/ProductCard';
import { useTheme } from '@/theme/ThemeProvider';
import { useProduct, useRecommendations } from '@/lib/shopify/hooks';
import { useCart } from '@/store/cart';
import type { ProductVariant } from '@/lib/shopify/types';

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

  const [selected, setSelected] = useState<Record<string, string>>({});
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [added, setAdded] = useState(false);

  /**
   * Resolve the chosen variant. Single-variant products (most of this catalog)
   * skip selection entirely — forcing a "Title: Default Title" chip onto a
   * simple product is the classic Shopify-app tell.
   */
  const activeVariant: ProductVariant | null = useMemo(() => {
    if (!product) return null;
    if (product.variants.length === 1) return product.variants[0] ?? null;

    const match = product.variants.find((v) =>
      v.selectedOptions.every((o) => selected[o.name] === o.value),
    );
    return match ?? null;
  }, [product, selected]);

  const needsSelection = Boolean(product && product.variants.length > 1 && !activeVariant);
  const soldOut = Boolean(activeVariant && !activeVariant.availableForSale);

  const gallery = useMemo(() => {
    if (!product) return [];
    // Lead with the selected variant's own image when it has one.
    const variantImage = activeVariant?.image?.url;
    const urls = product.images.map((i) => i.url);
    if (variantImage && !urls.includes(variantImage)) return [variantImage, ...urls];
    return urls.length ? urls : product.featuredImage ? [product.featuredImage.url] : [];
  }, [product, activeVariant]);

  async function handleAdd() {
    if (!activeVariant) return;
    await addItem(activeVariant.id, 1);
    const failed = useCart.getState().error;
    if (!failed) {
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
        <Skeleton width={width} height={width} radius={0} />
        <View style={{ padding: theme.layout.screenPadding, gap: theme.space.md }}>
          <Skeleton width="70%" height={22} />
          <Skeleton width="40%" height={26} />
          <Skeleton width="100%" height={14} />
          <Skeleton width="90%" height={14} />
        </View>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: '' }} />

      <ScrollView
        style={{ flex: 1, backgroundColor: theme.colors.background }}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Gallery */}
        <View style={{ width, height: width, backgroundColor: theme.colors.surface }}>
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
                style={{ width, height: width }}
                accessibilityIgnoresInvertColors
              />
            ))}
          </ScrollView>

          {gallery.length > 1 && (
            <View
              style={{
                position: 'absolute',
                bottom: theme.space.base,
                alignSelf: 'center',
                flexDirection: 'row',
                gap: 6,
              }}
            >
              {gallery.map((_, i) => (
                <View
                  key={i}
                  style={{
                    width: i === galleryIndex ? 18 : 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor:
                      i === galleryIndex ? theme.colors.primary : theme.colors.borderStrong,
                  }}
                />
              ))}
            </View>
          )}
        </View>

        <View style={{ padding: theme.layout.screenPadding }}>
          {product.vendor ? (
            <Text variant="overline" tone="tertiary">
              {product.vendor.toUpperCase()}
            </Text>
          ) : null}

          <Text variant="h1" style={{ marginTop: theme.space.xs }}>
            {product.title}
          </Text>

          <View style={{ marginTop: theme.space.md }}>
            <Price
              price={activeVariant?.price ?? product.priceRange.minVariantPrice}
              compareAt={activeVariant?.compareAtPrice ?? product.compareAtPriceRange?.minVariantPrice}
              size="lg"
            />
          </View>

          {/* Stock urgency — only when the number is real and low. */}
          {activeVariant?.quantityAvailable != null &&
          activeVariant.quantityAvailable > 0 &&
          activeVariant.quantityAvailable <= 5 ? (
            <Text variant="caption" style={{ color: theme.colors.accent, marginTop: theme.space.sm }}>
              Only {activeVariant.quantityAvailable} left
            </Text>
          ) : null}

          {/* Variant options */}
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
                        onPress={() =>
                          setSelected((prev) => ({ ...prev, [option.name]: value.name }))
                        }
                        style={{
                          paddingHorizontal: theme.space.base,
                          paddingVertical: theme.space.md,
                          borderRadius: theme.radius.md,
                          borderWidth: 1.5,
                          borderColor: isActive ? theme.colors.primary : theme.colors.border,
                          backgroundColor: isActive
                            ? theme.colors.primarySubtle
                            : theme.colors.background,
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

          {/* Trust row — COD is the single biggest conversion lever in this market. */}
          <View
            style={{
              flexDirection: 'row',
              marginTop: theme.space.xl,
              paddingVertical: theme.space.base,
              borderTopWidth: 1,
              borderBottomWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            {[
              { icon: 'cash-outline' as const, label: 'Cash on\ndelivery' },
              { icon: 'refresh-outline' as const, label: '7-day\nreturns' },
              { icon: 'car-outline' as const, label: 'Ships in\n2–4 days' },
            ].map((item) => (
              <View key={item.label} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <Ionicons name={item.icon} size={20} color={theme.colors.primary} />
                <Text variant="caption" tone="secondary" align="center">
                  {item.label}
                </Text>
              </View>
            ))}
          </View>

          {product.description ? (
            <View style={{ marginTop: theme.space.xl }}>
              <Text variant="h3" style={{ marginBottom: theme.space.md }}>
                Description
              </Text>
              <Text variant="body" tone="secondary">
                {product.description}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Recommendations */}
        {recommendations && recommendations.length > 0 && (
          <View style={{ marginTop: theme.space.lg }}>
            <Text
              variant="h2"
              style={{ paddingHorizontal: theme.layout.screenPadding, marginBottom: theme.space.base }}
            >
              You might also like
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: theme.layout.screenPadding,
                gap: theme.space.md,
              }}
            >
              {recommendations.slice(0, 8).map((p) => (
                <ProductCard key={p.id} product={p} width={156} />
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>

      {/* Sticky add-to-bag */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: theme.layout.screenPadding,
          paddingTop: theme.space.md,
          paddingBottom: insets.bottom + theme.space.md,
          backgroundColor: theme.colors.background,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space.md,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View bag"
          onPress={() => router.push('/cart')}
          style={{
            width: 52,
            height: 52,
            borderRadius: theme.radius.md,
            borderWidth: 1.5,
            borderColor: theme.colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="bag-handle-outline" size={22} color={theme.colors.textPrimary} />
        </Pressable>

        <View style={{ flex: 1 }}>
          {added ? (
            <Animated.View entering={FadeIn.duration(150)}>
              <Button
                label="Added to bag"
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
              label={
                soldOut ? 'Sold out' : needsSelection ? 'Select options' : 'Add to bag'
              }
              variant="accent"
              size="lg"
              fullWidth
              loading={isMutating}
              disabled={soldOut || needsSelection}
              haptic="medium"
              onPress={handleAdd}
            />
          )}
        </View>
      </View>
    </>
  );
}

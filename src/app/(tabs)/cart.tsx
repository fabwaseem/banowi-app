import { useEffect, useMemo, useRef } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Swipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { Price } from '@/components/ui/Price';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/ErrorState';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { HScroll } from '@/components/ui/HScroll';
import { ProductCard } from '@/components/commerce/ProductCard';
import { RecentsRail } from '@/components/commerce/RecentsRail';
import { useTabBarSpace } from '@/components/navigation/useTabBarSpace';
import { useTheme } from '@/theme/ThemeProvider';
import { useCart } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';
import { useCheckout } from '@/lib/checkout';
import { useRecommendations } from '@/lib/shopify/hooks';
import { FreeShippingBar } from '@/components/commerce/FreeShippingBar';
import { formatMoney } from '@/lib/format';
import type { CartLine, ProductCardData } from '@/lib/shopify/types';

export default function CartScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();

  const cart = useCart((s) => s.cart);
  const error = useCart((s) => s.error);
  const clearError = useCart((s) => s.clearError);
  const refresh = useCart((s) => s.refresh);
  const isMutating = useCart((s) => s.isMutating);

  const { openCheckout, canCheckout } = useCheckout({
    onCompleted: () => router.replace('/'),
  });

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const lines = cart?.lines ?? [];
  const appliedDiscounts = cart?.discountCodes.filter((d) => d.applicable) ?? [];

  // Sum what Shopify actually deducted, rather than restating the advertised
  // offer — the two can disagree if the discount is edited in the admin.
  const savedAmount = cart?.discountAllocations.reduce(
    (sum, a) => sum + Number(a.discountedAmount.amount),
    0,
  );
  const currencyCode = cart?.cost.totalAmount.currencyCode ?? 'PKR';

  if (lines.length === 0) {
    // Scrollable rather than a centred block: the recently-viewed rail turns a
    // dead end into a way back into the catalogue, which is the whole job of
    // an empty bag.
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: theme.colors.background }}
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingBottom: tabBarSpace + theme.space.base,
          flexGrow: 1,
          justifyContent: 'center',
        }}
        showsVerticalScrollIndicator={false}
      >
        <EmptyState
          icon="bag-handle"
          title="Your bag is empty"
          detail="Browse the catalogue and add something you like — cash on delivery is available on every order."
          action={{ label: 'Start shopping', onPress: () => router.push('/') }}
          secondaryAction={{ label: 'View saved items', onPress: () => router.push('/wishlist') }}
        />

        <RecentsRail title="Pick up where you left off" style={{ marginTop: theme.space.xxxl }} />
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top }}>
      <View style={{ paddingHorizontal: theme.layout.screenPadding, paddingVertical: theme.space.md }}>
        <Text variant="h1">Your bag</Text>
      </View>

      {error ? (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          style={{
            marginHorizontal: theme.layout.screenPadding,
            marginBottom: theme.space.md,
            padding: theme.space.md,
            borderRadius: theme.radius.md,
            backgroundColor: theme.colors.dangerSubtle,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <Ionicons name="alert-circle" size={18} color={theme.colors.danger} />
          <Text variant="caption" style={{ flex: 1, marginLeft: theme.space.sm, color: theme.colors.danger }}>
            {error}
          </Text>
          <Pressable onPress={clearError} hitSlop={8} accessibilityLabel="Dismiss error">
            <Ionicons name="close" size={16} color={theme.colors.danger} />
          </Pressable>
        </Animated.View>
      ) : null}

      <ScrollView
        contentContainerStyle={{ paddingBottom: theme.space.xl }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingHorizontal: theme.layout.screenPadding }}>
          {lines.map((line) => (
            <CartLineRow key={line.id} line={line} />
          ))}
          <Text variant="caption" tone="tertiary" style={{ marginTop: theme.space.sm }}>
            Swipe left to save for later, right to remove.
          </Text>
        </View>

        <CartRecommendations lines={lines} />
      </ScrollView>

      {/* Summary + checkout */}
      <View
        style={{
          paddingHorizontal: theme.layout.screenPadding,
          paddingTop: theme.space.base,
          // Clears the floating tab bar, which hovers over this panel.
          paddingBottom: tabBarSpace + theme.space.sm,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
          backgroundColor: theme.colors.surfaceElevated,
        }}
      >
        <FreeShippingBar subtotal={cart?.cost.subtotalAmount} />

        {appliedDiscounts.map((d) => (
          <View
            key={d.code}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              alignSelf: 'flex-start',
              marginBottom: theme.space.sm,
              paddingHorizontal: theme.space.sm,
              paddingVertical: 4,
              borderRadius: theme.radius.sm,
              backgroundColor: theme.colors.successSubtle,
            }}
          >
            <Ionicons name="pricetag" size={12} color={theme.colors.success} />
            <Text variant="caption" style={{ marginLeft: 5, color: theme.colors.success }}>
              {d.code} applied
            </Text>
          </View>
        ))}

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.space.xs }}>
          <Text variant="body" tone="secondary">
            Subtotal
          </Text>
          <Text variant="bodyMedium" style={{ fontVariant: ['tabular-nums'] }}>
            {formatMoney(cart?.cost.subtotalAmount)}
          </Text>
        </View>

        {savedAmount && savedAmount > 0 ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.space.xs }}>
            <Text variant="body" style={{ color: theme.colors.success }}>
              App discount
            </Text>
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.success, fontVariant: ['tabular-nums'] }}
            >
              −{formatMoney({ amount: String(savedAmount), currencyCode })}
            </Text>
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.space.base }}>
          <Text variant="h3">Total</Text>
          <Text variant="price" style={{ fontVariant: ['tabular-nums'] }}>
            {formatMoney(cart?.cost.totalAmount)}
          </Text>
        </View>

        <Text variant="caption" tone="tertiary" style={{ marginBottom: theme.space.md }}>
          Shipping calculated at checkout. Cash on delivery available.
        </Text>

        <Button
          label="Checkout"
          variant="accent"
          size="lg"
          fullWidth
          haptic="medium"
          loading={isMutating}
          disabled={!canCheckout}
          onPress={() => void openCheckout()}
        />
      </View>
    </View>
  );
}

/**
 * The wishlist stores product cards, so a cart line has to be rebuilt into
 * one. The single-unit price stands in for the range — exact enough for a
 * saved-items tile, and the product page always shows live data.
 */
function lineToCard(line: CartLine): ProductCardData {
  const price = line.cost.amountPerQuantity;
  return {
    id: line.merchandise.product.id,
    handle: line.merchandise.product.handle,
    title: line.merchandise.product.title,
    vendor: line.merchandise.product.vendor,
    availableForSale: line.merchandise.availableForSale,
    featuredImage: line.merchandise.image,
    priceRange: { minVariantPrice: price, maxVariantPrice: price },
    compareAtPriceRange: line.cost.compareAtAmountPerQuantity
      ? { minVariantPrice: line.cost.compareAtAmountPerQuantity }
      : null,
  };
}

function CartLineRow({ line }: { line: CartLine }) {
  const theme = useTheme();
  const setQuantity = useCart((s) => s.setLineQuantity);
  const removeLine = useCart((s) => s.removeLine);
  const pending = useCart((s) => s.pendingLineIds.includes(line.id));
  const swipeRef = useRef<SwipeableMethods>(null);

  const variantLabel = line.merchandise.selectedOptions
    .filter((o) => o.value !== 'Default Title')
    .map((o) => o.value)
    .join(' · ');

  /**
   * Dimming while a quantity change is in flight.
   *
   * This lives on an inner view deliberately. Reanimated's layout animations
   * (`layout`, `exiting`) animate opacity themselves, so an opacity style on
   * the same component fights them — that is the warning "Property 'opacity' of
   * AnimatedComponent(View) may be overwritten by a layout animation". Outer
   * view owns the layout animation, inner view owns opacity.
   */
  const pendingStyle = useAnimatedStyle(() => ({
    opacity: withTiming(pending ? 0.55 : 1, { duration: theme.motion.fast }),
  }));

  const saveForLater = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Direct store access: `toggle` would *remove* an already-saved product,
    // and "save for later" must never silently unsave one.
    const wishlist = useWishlist.getState();
    const card = lineToCard(line);
    if (!wishlist.items[card.id]) wishlist.toggle(card);
    void removeLine(line.id);
  };

  const remove = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    void removeLine(line.id);
  };

  return (
    <Animated.View layout={LinearTransition.duration(200)} exiting={FadeOut.duration(150)}>
      <Swipeable
        ref={swipeRef}
        friction={1.6}
        leftThreshold={64}
        rightThreshold={64}
        overshootLeft={false}
        overshootRight={false}
        /**
         * The swipe *is* the action — passing the threshold commits it, with
         * no second tap on a revealed button. The panels behind the row are
         * therefore inert backdrops that say what is about to happen, not
         * controls.
         *
         * The direction names read backwards at first: `RIGHT` is the panel
         * on the right-hand side, which is what a leftward swipe uncovers.
         */
        onSwipeableOpen={(direction) => {
          if (direction === SwipeDirection.RIGHT) saveForLater();
          else remove();
          // Both actions drop the row optimistically, so this is normally
          // moot — but if the mutation fails the store restores the line, and
          // without this it would come back stuck in the open position.
          swipeRef.current?.close();
        }}
        renderRightActions={() => (
          <SwipeBackdrop
            icon="heart"
            label="Save for later"
            background={theme.colors.navy}
            align="flex-end"
          />
        )}
        renderLeftActions={() => (
          <SwipeBackdrop
            icon="trash"
            label="Remove"
            background={theme.colors.danger}
            align="flex-start"
          />
        )}
      >
        <Animated.View
          style={[
            styles.row,
            { borderBottomColor: theme.colors.border, backgroundColor: theme.colors.background },
            pendingStyle,
          ]}
        >
          <Image
            source={line.merchandise.image?.url}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
            style={{
              width: 84,
              height: 84,
              borderRadius: theme.radius.md,
              backgroundColor: theme.colors.surface,
            }}
          />

          <View style={{ flex: 1, marginLeft: theme.space.md, justifyContent: 'space-between' }}>
            <View>
              <Text variant="callout" numberOfLines={2}>
                {line.merchandise.product.title}
              </Text>
              {variantLabel ? (
                <Text variant="caption" tone="tertiary" style={{ marginTop: 2 }}>
                  {variantLabel}
                </Text>
              ) : null}
              <View style={{ marginTop: theme.space.sm }}>
                <Price
                  price={line.cost.amountPerQuantity}
                  compareAt={line.cost.compareAtAmountPerQuantity}
                  size="sm"
                  showDiscountBadge={false}
                />
              </View>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: theme.space.sm,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.md,
                }}
              >
                <Stepper
                  icon="remove"
                  label="Decrease quantity"
                  disabled={pending}
                  onPress={() => void setQuantity(line.id, line.quantity - 1)}
                />
                <View style={{ minWidth: 34, alignItems: 'center' }}>
                  {pending ? (
                    <ActivityIndicator size="small" color={theme.colors.textTertiary} />
                  ) : (
                    <Text variant="bodyMedium" style={{ fontVariant: ['tabular-nums'] }}>
                      {line.quantity}
                    </Text>
                  )}
                </View>
                <Stepper
                  icon="add"
                  label="Increase quantity"
                  disabled={pending || !line.merchandise.availableForSale}
                  onPress={() => void setQuantity(line.id, line.quantity + 1)}
                />
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${line.merchandise.product.title}`}
                hitSlop={10}
                disabled={pending}
                onPress={remove}
              >
                <Ionicons name="trash-outline" size={18} color={theme.colors.textTertiary} />
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </Swipeable>
    </Animated.View>
  );
}

function Stepper({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: 'add' | 'remove';
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}
    >
      <Ionicons
        name={icon}
        size={16}
        color={disabled ? theme.colors.textTertiary : theme.colors.textPrimary}
      />
    </Pressable>
  );
}

/**
 * What sits behind a row mid-swipe.
 *
 * Deliberately not pressable: the gesture commits on release, so a button
 * here would be a target that never needs hitting. It is aligned to the edge
 * the swipe comes from, so the icon stays visible from the first few pixels
 * of the drag rather than appearing only once the row is most of the way over.
 */
function SwipeBackdrop({
  icon,
  label,
  background,
  align,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  background: string;
  align: 'flex-start' | 'flex-end';
}) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.swipeBackdrop, { backgroundColor: background, alignItems: align }]}
    >
      <View style={styles.swipeBackdropInner}>
        <Ionicons name={icon} size={20} color="#FFFFFF" />
        <Text variant="caption" style={{ color: '#FFFFFF', marginTop: 4 }}>
          {label}
        </Text>
      </View>
    </View>
  );
}

/**
 * "You might also like", seeded from the first item in the bag.
 *
 * One seed is enough: Shopify's recommendations are already blended, and one
 * request per cart render beats one per line. Anything already in the bag is
 * filtered out — recommending what someone is buying reads as a glitch.
 */
function CartRecommendations({ lines }: { lines: CartLine[] }) {
  const theme = useTheme();
  const firstProductId = lines[0]?.merchandise.product.id;
  const { data } = useRecommendations(firstProductId);

  const inCart = useMemo(
    () => new Set(lines.map((l) => l.merchandise.product.id)),
    [lines],
  );
  const suggestions = (data ?? []).filter((p) => !inCart.has(p.id) && p.availableForSale);

  if (suggestions.length === 0) return null;

  return (
    <View style={{ marginTop: theme.space.xxl }}>
      <SectionHeader title="You might also like" />
      <HScroll
        decelerationRate="fast"
        snapToInterval={132 + theme.space.md}
        snapToAlignment="start"
        contentContainerStyle={{
          paddingHorizontal: theme.layout.screenPadding,
          gap: theme.space.md,
        }}
      >
        {suggestions.slice(0, 8).map((p) => (
          <ProductCard key={p.id} product={p} width={132} compact />
        ))}
      </HScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  // 16 == space.base. Static styles are built at module load, before a theme
  // exists, so the themed border colour is merged in at the call site.
  row: {
    flexDirection: 'row',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  // Stretches to whatever the drag exposes, so there is never a bare gap
  // between the panel and the edge of the screen on a long swipe.
  swipeBackdrop: { flex: 1, justifyContent: 'center' },
  swipeBackdropInner: { width: 96, alignItems: 'center' },
});

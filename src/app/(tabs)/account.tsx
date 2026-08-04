import { View, ScrollView, Pressable, Linking, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';

import { Text } from '@/components/ui/Text';
import { ListSection, ListRow } from '@/components/ui/ListRow';
import { RecentsRail } from '@/components/commerce/RecentsRail';
import { useTabBarSpace } from '@/components/navigation/useTabBarSpace';
import { useTheme } from '@/theme/ThemeProvider';
import { useWelcomeDiscount } from '@/lib/promotions';
import { useWishlist, selectWishlistCount } from '@/store/wishlist';
import { useCart, selectCartCount } from '@/store/cart';
import { useRecents } from '@/store/recents';

const STORE_URL = 'https://banowi.com';
const WHATSAPP_NUMBER = process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP ?? '';

/**
 * Account — the shopper's own corner of the app.
 *
 * App preferences live in `/settings` now; what is left here is their stuff:
 * saved items, what they were looking at, their orders and how to get help.
 *
 * There is no sign-in yet. Rather than show a disabled button for it, the
 * header states plainly that no account is needed — which is true, because
 * this store is cash on delivery and checkout never asks anyone to register.
 */
export default function AccountScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();

  const welcome = useWelcomeDiscount();
  const wishlistCount = useWishlist(selectWishlistCount);
  const cartCount = useCart(selectCartCount);
  const recentsCount = useRecents((s) => s.items.length);

  const openWhatsApp = async () => {
    if (!WHATSAPP_NUMBER) return;
    const url = `https://wa.me/${WHATSAPP_NUMBER}`;
    if (await Linking.canOpenURL(url)) await Linking.openURL(url);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + theme.space.md,
        paddingBottom: tabBarSpace + theme.space.base,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ paddingHorizontal: theme.layout.screenPadding }}>
        <Text variant="h1">Account</Text>
      </View>

      {/* Identity card. Doubles as the welcome-offer slot while the offer is
          live, so an eligible shopper sees it the moment they land here. */}
      <LinearGradient
        colors={theme.gradients.brand}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          margin: theme.layout.screenPadding,
          borderRadius: theme.radius.xl,
          padding: theme.space.base,
          ...theme.elevation(2),
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={24} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1, marginLeft: theme.space.md }}>
            <Text variant="h3" style={{ color: '#FFFFFF' }}>
              Welcome to Banowi
            </Text>
            <Text variant="caption" style={{ color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>
              No account needed — we deliver cash on delivery.
            </Text>
          </View>
        </View>

        {welcome.isEligible ? (
          <View style={styles.offerStrip}>
            <Ionicons name="gift" size={15} color="#FFFFFF" />
            <Text variant="caption" style={{ color: '#FFFFFF', flex: 1 }}>
              {welcome.label} with code {welcome.code}
            </Text>
          </View>
        ) : null}
      </LinearGradient>

      {/* Quick stats — each one is a shortcut, not just a number. */}
      <View style={[styles.stats, { paddingHorizontal: theme.layout.screenPadding }]}>
        <StatTile
          icon="heart"
          label="Saved"
          value={wishlistCount}
          onPress={() => router.push('/wishlist')}
        />
        <StatTile
          icon="bag-handle"
          label="In bag"
          value={cartCount}
          onPress={() => router.push('/cart')}
        />
        <StatTile
          icon="time"
          label="Viewed"
          value={recentsCount}
          onPress={() => router.push('/search')}
        />
      </View>

      <ListSection title="Orders">
        <ListRow
          icon="cube-outline"
          label="Track an order"
          detail="Opens your order status on banowi.com"
          onPress={() => WebBrowser.openBrowserAsync(`${STORE_URL}/pages/track-order`)}
        />
        <ListRow
          icon="refresh-outline"
          label="Returns & refunds"
          detail="7-day returns on most items"
          onPress={() => WebBrowser.openBrowserAsync(`${STORE_URL}/policies/refund-policy`)}
          last
        />
      </ListSection>

      <ListSection title="Help">
        {WHATSAPP_NUMBER ? (
          <ListRow
            icon="logo-whatsapp"
            label="Chat on WhatsApp"
            detail="Fastest way to reach us"
            onPress={openWhatsApp}
          />
        ) : null}
        <ListRow
          icon="car-outline"
          label="Shipping & delivery"
          onPress={() => WebBrowser.openBrowserAsync(`${STORE_URL}/policies/shipping-policy`)}
        />
        <ListRow
          icon="settings-outline"
          label="Settings"
          detail="Appearance, notifications, data"
          onPress={() => router.push('/settings')}
          last
        />
      </ListSection>

      <RecentsRail style={{ marginTop: theme.space.xxl }} />
    </ScrollView>
  );
}

function StatTile({
  icon,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value} ${value === 1 ? 'item' : 'items'}`}
      onPress={onPress}
      style={{
        flex: 1,
        alignItems: 'center',
        paddingVertical: theme.space.base,
        borderRadius: theme.radius.lg,
        backgroundColor: theme.colors.surface,
      }}
    >
      <Ionicons name={icon} size={19} color={theme.colors.primary} />
      <Text variant="h3" style={{ marginTop: 6, fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
      <Text variant="caption" tone="tertiary">
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.28)',
  },
  stats: { flexDirection: 'row', gap: 10 },
});

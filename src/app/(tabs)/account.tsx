import { View, ScrollView, Pressable, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';

import { Text } from '@/components/ui/Text';
import { useTabBarSpace } from '@/components/navigation/useTabBarSpace';
import { useTheme } from '@/theme/ThemeProvider';
import { useThemePreference, type ThemePreference } from '@/theme/ThemeProvider';
import { useWelcomeDiscount } from '@/lib/promotions';
import { useWishlist, selectWishlistCount } from '@/store/wishlist';

const STORE_URL = 'https://banowi.com';
const WHATSAPP_NUMBER = process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP ?? '';

/**
 * Account tab.
 *
 * Customer login is intentionally not here yet — it needs the Customer Account
 * API and an OAuth redirect, which is its own piece of work. Order lookup goes
 * to WhatsApp, which is how this store already handles COD confirmations.
 */
export default function AccountScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const preference = useThemePreference((s) => s.preference);
  const setPreference = useThemePreference((s) => s.setPreference);
  const router = useRouter();
  const welcome = useWelcomeDiscount();
  const wishlistCount = useWishlist(selectWishlistCount);

  const openWhatsApp = async () => {
    if (!WHATSAPP_NUMBER) return;
    const url = `https://wa.me/${WHATSAPP_NUMBER}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) await Linking.openURL(url);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + theme.space.md,
        paddingBottom: tabBarSpace + theme.space.base,
      }}
    >
      <Text variant="h1" style={{ paddingHorizontal: theme.layout.screenPadding }}>
        Account
      </Text>

      {welcome.isEligible ? (
        <View
          style={{
            margin: theme.layout.screenPadding,
            padding: theme.space.base,
            borderRadius: theme.radius.lg,
            backgroundColor: theme.colors.primarySubtle,
          }}
        >
          <Text variant="bodyMedium" style={{ color: theme.colors.primary }}>
            Your welcome offer is active
          </Text>
          <Text variant="caption" tone="secondary" style={{ marginTop: 4 }}>
            {welcome.label}. Code {welcome.code} is applied to your first order.
          </Text>
        </View>
      ) : null}

      <Section title="Appearance">
        <View style={{ flexDirection: 'row', gap: theme.space.sm, paddingHorizontal: theme.layout.screenPadding }}>
          {(['system', 'light', 'dark'] as ThemePreference[]).map((option) => {
            const isActive = preference === option;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ selected: isActive }}
                onPress={() => setPreference(option)}
                style={{
                  flex: 1,
                  paddingVertical: theme.space.md,
                  borderRadius: theme.radius.md,
                  alignItems: 'center',
                  backgroundColor: isActive ? theme.colors.primary : theme.colors.surface,
                }}
              >
                <Text
                  variant="caption"
                  style={{ color: isActive ? theme.colors.onPrimary : theme.colors.textSecondary }}
                >
                  {option[0]!.toUpperCase() + option.slice(1)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title="Shopping">
        <Row
          icon="heart-outline"
          label={wishlistCount > 0 ? `Saved items (${wishlistCount})` : 'Saved items'}
          onPress={() => router.push('/wishlist')}
        />
      </Section>

      <Section title="Help">
        {WHATSAPP_NUMBER ? (
          <Row icon="logo-whatsapp" label="Chat on WhatsApp" onPress={openWhatsApp} />
        ) : null}
        <Row
          icon="cube-outline"
          label="Track an order"
          onPress={() => WebBrowser.openBrowserAsync(`${STORE_URL}/pages/track-order`)}
        />
        <Row
          icon="refresh-outline"
          label="Returns & refunds"
          onPress={() => WebBrowser.openBrowserAsync(`${STORE_URL}/policies/refund-policy`)}
        />
        <Row
          icon="car-outline"
          label="Shipping policy"
          onPress={() => WebBrowser.openBrowserAsync(`${STORE_URL}/policies/shipping-policy`)}
        />
        <Row
          icon="document-text-outline"
          label="Privacy policy"
          onPress={() => WebBrowser.openBrowserAsync(`${STORE_URL}/policies/privacy-policy`)}
        />
      </Section>

      <Text
        variant="caption"
        tone="tertiary"
        align="center"
        style={{ marginTop: theme.space.xl }}
      >
        Banowi v{Constants.expoConfig?.version ?? '1.0.0'}
      </Text>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ marginTop: theme.space.xl }}>
      <Text
        variant="overline"
        tone="tertiary"
        style={{ paddingHorizontal: theme.layout.screenPadding, marginBottom: theme.space.md }}
      >
        {title.toUpperCase()}
      </Text>
      {children}
    </View>
  );
}

function Row({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: theme.layout.screenPadding,
        paddingVertical: theme.space.base,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
      }}
    >
      <Ionicons name={icon} size={20} color={theme.colors.textSecondary} />
      <Text variant="body" style={{ flex: 1, marginLeft: theme.space.md }}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={theme.colors.textTertiary} />
    </Pressable>
  );
}

import { useState } from 'react';
import { View, ScrollView, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import { useQueryClient } from '@tanstack/react-query';

import { Text } from '@/components/ui/Text';
import { ListSection, ListRow } from '@/components/ui/ListRow';
import { useTheme, useThemePreference, type ThemePreference } from '@/theme/ThemeProvider';
import { useRecents } from '@/store/recents';
import { useSearchHistory } from '@/store/searchHistory';
import { useCart } from '@/store/cart';
import { usePushNotifications, enablePushNotifications } from '@/lib/notifications';
import { storage } from '@/lib/storage';

const STORE_URL = 'https://banowi.com';

/**
 * Settings — everything about the app rather than about the shopper.
 *
 * Split out of the Account tab so that tab can be about orders, saved items
 * and support. Appearance, notifications and stored data are app preferences
 * and were crowding it out.
 */
export default function SettingsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const preference = useThemePreference((s) => s.preference);
  const setPreference = useThemePreference((s) => s.setPreference);

  const pushEnabled = usePushNotifications((s) => s.enabled);
  const setPushEnabled = usePushNotifications((s) => s.setEnabled);
  const syncPushToken = useCart((s) => s.syncPushToken);
  const [pushBusy, setPushBusy] = useState(false);

  const recentsCount = useRecents((s) => s.items.length);
  const clearRecents = useRecents((s) => s.clear);
  const searchCount = useSearchHistory((s) => s.terms.length);
  const clearSearches = useSearchHistory((s) => s.clear);

  const onTogglePush = async (next: boolean) => {
    if (!next) {
      setPushEnabled(false);
      // Drops the token from the cart too, so an order placed after opting
      // out is not still tagged with this device.
      void syncPushToken();
      return;
    }

    setPushBusy(true);
    const result = await enablePushNotifications();
    setPushBusy(false);

    if (result.ok) {
      setPushEnabled(true, result.token);
      void syncPushToken();
      return;
    }

    // The OS only shows its dialog once per install, so a denial has to be
    // explained here — otherwise the switch just silently springs back.
    Alert.alert(
      result.reason === 'unsupported'
        ? 'Not available on this device'
        : 'Notifications are turned off',
      result.reason === 'unsupported'
        ? 'Push notifications need a real device — an emulator cannot receive them.'
        : 'Turn them on for Banowi in your device Settings, then come back here.',
    );
  };

  const confirmClearCache = () => {
    Alert.alert(
      'Clear cached data?',
      'Removes saved product and collection data. Your bag and saved items are not affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            queryClient.clear();
            storage.remove('banowi.queryCache');
          },
        },
      ],
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Stack.Screen options={{ title: 'Settings', headerShown: true }} />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + theme.space.xxl }}
        showsVerticalScrollIndicator={false}
      >
        <ListSection title="Appearance">
          <View style={{ padding: theme.space.base }}>
            <View style={{ flexDirection: 'row', gap: theme.space.sm }}>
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
                      backgroundColor: isActive
                        ? theme.colors.primary
                        : theme.colors.surfaceElevated,
                    }}
                  >
                    <Text
                      variant="caption"
                      style={{
                        color: isActive ? theme.colors.onPrimary : theme.colors.textSecondary,
                      }}
                    >
                      {option[0]!.toUpperCase() + option.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ListSection>

        <ListSection
          title="Notifications"
          footnote="Order updates are sent when your order is confirmed, dispatched and delivered."
        >
          <ListRow
            icon="notifications-outline"
            label="Push notifications"
            detail={pushBusy ? 'Requesting permission…' : undefined}
            toggle={{
              value: pushEnabled,
              onChange: (next) => void onTogglePush(next),
              disabled: pushBusy,
            }}
            last
          />
        </ListSection>

        <ListSection title="Data">
          <ListRow
            icon="time-outline"
            label="Recently viewed"
            value={String(recentsCount)}
            onPress={recentsCount > 0 ? clearRecents : undefined}
            detail={recentsCount > 0 ? 'Tap to clear' : 'Nothing stored'}
          />
          <ListRow
            icon="search-outline"
            label="Recent searches"
            value={String(searchCount)}
            onPress={searchCount > 0 ? clearSearches : undefined}
            detail={searchCount > 0 ? 'Tap to clear' : 'Nothing stored'}
          />
          <ListRow
            icon="trash-outline"
            label="Clear cached data"
            detail="Product and collection cache"
            onPress={confirmClearCache}
            destructive
            last
          />
        </ListSection>

        <ListSection title="Legal">
          <ListRow
            icon="document-text-outline"
            label="Privacy policy"
            onPress={() => WebBrowser.openBrowserAsync(`${STORE_URL}/policies/privacy-policy`)}
          />
          <ListRow
            icon="receipt-outline"
            label="Terms of service"
            onPress={() => WebBrowser.openBrowserAsync(`${STORE_URL}/policies/terms-of-service`)}
          />
          <ListRow
            icon="refresh-outline"
            label="Refund policy"
            onPress={() => WebBrowser.openBrowserAsync(`${STORE_URL}/policies/refund-policy`)}
          />
          <ListRow
            icon="car-outline"
            label="Shipping policy"
            onPress={() => WebBrowser.openBrowserAsync(`${STORE_URL}/policies/shipping-policy`)}
            last
          />
        </ListSection>

        <ListSection title="About">
          <ListRow
            icon="information-circle-outline"
            label="Version"
            value={Constants.expoConfig?.version ?? '1.0.0'}
          />
          <ListRow
            icon="globe-outline"
            label="Visit banowi.com"
            onPress={() => WebBrowser.openBrowserAsync(STORE_URL)}
            last
          />
        </ListSection>
      </ScrollView>
    </View>
  );
}

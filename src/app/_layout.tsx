import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from '@expo-google-fonts/outfit';
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from '@expo-google-fonts/manrope';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import {
  ShopifyCheckoutSheetProvider,
  ColorScheme,
} from '@shopify/checkout-sheet-kit';

import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { queryClient, persister } from '@/lib/query';
import { useCart } from '@/store/cart';
import { brand, fontFor } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Discards the persisted query cache when it no longer matches the code.
 *
 * `fetchCollections` filters out internal collections *client-side*, so that
 * decision is baked into whatever got written to MMKV. Changing the filter
 * therefore does not change what an existing install shows: the stale list is
 * restored on launch and, being inside `staleTime`, is not refetched — which
 * is exactly how a hidden collection kept appearing after it was hidden.
 *
 * Bump this whenever a change alters the *shape or content* of cached data
 * rather than just how it is rendered.
 */
const CACHE_VERSION = '2026-08-04-collections-filter';

function RootNavigator() {
  const theme = useTheme();
  const refreshCart = useCart((s) => s.refresh);

  // Outfit for headings, Manrope for body — the storefront's own pairing.
  const [fontsLoaded, fontError] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  // Prices, stock and discounts can move while the app sits in the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') void refreshCart();
    });
    return () => sub.remove();
  }, [refreshCart]);

  // Holding the splash until the faces resolve is what buys a bundled webfont
  // its zero-layout-shift claim: the first frame the shopper sees is already
  // in the right type. A load *failure* must not trap them there, so an error
  // releases the splash too and the OS default stands in.
  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.background },
          headerTintColor: theme.colors.textPrimary,
          headerTitleStyle: { fontSize: 17, fontFamily: fontFor('display', '600') },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="product/[handle]"
          options={{ headerTransparent: true, headerTitle: '', headerBackTitle: 'Back' }}
        />
        <Stack.Screen name="collection/[handle]" options={{ headerTitle: '' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{ persister, maxAge: 24 * 60 * 60 * 1000, buster: CACHE_VERSION }}
        >
          <ShopifyCheckoutSheetProvider
            configuration={{
              colorScheme: ColorScheme.automatic,
              preloading: true,
              colors: {
                android: {
                  light: {
                    backgroundColor: '#FFFFFF',
                    progressIndicator: brand.blue,
                    headerBackgroundColor: '#FFFFFF',
                    headerTextColor: brand.ink,
                  },
                  dark: {
                    backgroundColor: '#0B1220',
                    progressIndicator: '#3FA9E8',
                    headerBackgroundColor: '#0B1220',
                    headerTextColor: '#F2F5FA',
                  },
                },
              },
            }}
          >
            <ThemeProvider>
              <RootNavigator />
            </ThemeProvider>
          </ShopifyCheckoutSheetProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

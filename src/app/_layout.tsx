import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import {
  ShopifyCheckoutSheetProvider,
  ColorScheme,
} from '@shopify/checkout-sheet-kit';

import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { queryClient, persister } from '@/lib/query';
import { useCart } from '@/store/cart';
import { brand } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const theme = useTheme();
  const refreshCart = useCart((s) => s.refresh);

  // Prices, stock and discounts can move while the app sits in the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') void refreshCart();
    });
    return () => sub.remove();
  }, [refreshCart]);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.background },
          headerTintColor: theme.colors.textPrimary,
          headerTitleStyle: { fontSize: 17, fontWeight: '600' },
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
          persistOptions={{ persister, maxAge: 24 * 60 * 60 * 1000 }}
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

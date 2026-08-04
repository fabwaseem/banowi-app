import { useMemo } from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';

import { EmptyState } from '@/components/ui/ErrorState';
import { ProductGrid } from '@/components/commerce/ProductGrid';
import { useTheme } from '@/theme/ThemeProvider';
import { useWishlist } from '@/store/wishlist';

/**
 * Saved items.
 *
 * Reads entirely from local state — the stored payloads are full product cards,
 * so this renders offline with no network round trip. Prices can go stale;
 * tapping through to the product page always shows live pricing.
 */
export default function WishlistScreen() {
  const theme = useTheme();
  const router = useRouter();
  const items = useWishlist((s) => s.items);

  const products = useMemo(() => Object.values(items).reverse(), [items]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Stack.Screen options={{ title: 'Saved items', headerShown: true }} />

      {products.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title="Nothing saved yet"
          detail="Tap the heart on any product to keep it here for later."
          action={{ label: 'Browse products', onPress: () => router.push('/') }}
        />
      ) : (
        <ProductGrid products={products} />
      )}
    </View>
  );
}

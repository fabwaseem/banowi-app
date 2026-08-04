import { useMemo } from 'react';
import { View, Alert, Pressable } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Text } from '@/components/ui/Text';
import { EmptyState } from '@/components/ui/ErrorState';
import { ProductGrid } from '@/components/commerce/ProductGrid';
import { useTheme } from '@/theme/ThemeProvider';
import { useWishlist } from '@/store/wishlist';
import { pluralize } from '@/lib/format';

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
  const clear = useWishlist((s) => s.clear);

  const products = useMemo(() => Object.values(items).reverse(), [items]);

  const confirmClear = () => {
    Alert.alert('Clear saved items?', 'This removes everything from your saved list.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear all', style: 'destructive', onPress: clear },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Stack.Screen
        options={{
          title: 'Saved items',
          headerShown: true,
          headerRight: () =>
            products.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear all saved items"
                hitSlop={8}
                onPress={confirmClear}
              >
                <Ionicons name="trash-outline" size={20} color={theme.colors.textSecondary} />
              </Pressable>
            ) : null,
        }}
      />

      {products.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title="Nothing saved yet"
          detail="Tap the heart on any product to keep it here for later."
          action={{ label: 'Browse products', onPress: () => router.push('/') }}
        />
      ) : (
        <ProductGrid
          products={products}
          ListHeaderComponent={
            <Text variant="caption" tone="secondary" style={{ paddingVertical: theme.space.md }}>
              {products.length} saved {pluralize(products.length, 'item')}
            </Text>
          }
        />
      )}
    </View>
  );
}

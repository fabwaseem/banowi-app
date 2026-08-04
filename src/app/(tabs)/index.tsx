import { ScrollView, View, RefreshControl, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Link, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useState, useCallback } from 'react';

import { Text } from '@/components/ui/Text';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProductRail } from '@/components/commerce/ProductRail';
import { useTheme } from '@/theme/ThemeProvider';
import { useCollections } from '@/lib/shopify/hooks';
import { useWelcomeDiscount } from '@/lib/promotions';
import { isConfigured } from '@/lib/shopify/client';

/**
 * Rails shown first, in this order, when the store has these collections.
 * Handles verified against the live store — note it is `tech-electronics`,
 * not `electronics`.
 */
const PRIORITY_HANDLES = [
  'best-sellers',
  'trending',
  'deals-bundles',
  'new-arrivals',
  'featured-items',
  'tech-electronics',
];

export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const { data: collections, isLoading, isError, error, refetch } = useCollections();
  const welcome = useWelcomeDiscount();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  }, [queryClient]);

  if (!isConfigured) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', paddingTop: insets.top }}>
        <ErrorState
          title="Shopify isn't configured"
          error={new Error('missing env')}
          onRetry={undefined}
        />
        <Text variant="caption" tone="secondary" align="center" style={{ paddingHorizontal: 32 }}>
          Copy .env.example to .env and add your Storefront API domain and token.
        </Text>
      </View>
    );
  }

  // Order the rails: priority handles first, then whatever else the store has.
  const handles = collections
    ? [
        ...PRIORITY_HANDLES.filter((h) => collections.some((c) => c.handle === h)),
        ...collections.map((c) => c.handle).filter((h) => !PRIORITY_HANDLES.includes(h)),
      ].slice(0, 8)
    : [];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ paddingTop: insets.top + theme.space.sm, paddingBottom: theme.space.xxl }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
    >
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: theme.layout.screenPadding,
          marginBottom: theme.space.lg,
        }}
      >
        <View>
          <Text variant="overline" tone="tertiary">
            WELCOME TO
          </Text>
          <Text variant="display" style={{ marginTop: 2 }}>
            Banowi
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search products"
          onPress={() => router.push('/search')}
          hitSlop={8}
          style={{
            width: 42,
            height: 42,
            borderRadius: theme.radius.pill,
            backgroundColor: theme.colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="search" size={20} color={theme.colors.textPrimary} />
        </Pressable>
      </View>

      {/* App-exclusive welcome offer */}
      {welcome.isEligible && (
        <View
          style={{
            marginHorizontal: theme.layout.screenPadding,
            marginBottom: theme.space.xl,
            padding: theme.space.base,
            borderRadius: theme.radius.lg,
            backgroundColor: theme.colors.accentSubtle,
            borderWidth: 1,
            borderColor: theme.colors.accent,
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: theme.radius.pill,
              backgroundColor: theme.colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: theme.space.md,
            }}
          >
            <Ionicons name="gift" size={19} color={theme.colors.onAccent} />
          </View>

          <View style={{ flex: 1 }}>
            <Text variant="bodyMedium" style={{ color: theme.colors.accent }}>
              App exclusive
            </Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
              {welcome.label} — applied automatically at checkout.
            </Text>
          </View>
        </View>
      )}

      {/* Categories */}
      {isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <Text
            variant="h2"
            style={{ paddingHorizontal: theme.layout.screenPadding, marginBottom: theme.space.base }}
          >
            Shop by category
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: theme.layout.screenPadding,
              gap: theme.space.md,
            }}
            style={{ marginBottom: theme.space.xxl }}
          >
            {isLoading
              ? [0, 1, 2].map((i) => (
                  <Skeleton key={i} width={150} height={100} radius={theme.radius.lg} />
                ))
              : collections?.map((c) => (
                  <Link key={c.id} href={`/collection/${c.handle}`} asChild>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={c.title}
                      style={{
                        width: 150,
                        height: 100,
                        borderRadius: theme.radius.lg,
                        overflow: 'hidden',
                        backgroundColor: theme.colors.navy,
                        justifyContent: 'flex-end',
                      }}
                    >
                      {c.image?.url ? (
                        <Image
                          source={c.image.url}
                          contentFit="cover"
                          transition={180}
                          cachePolicy="memory-disk"
                          style={[StyleSheet.absoluteFill, { opacity: 0.55 }]}
                        />
                      ) : null}
                      <Text
                        variant="bodyMedium"
                        numberOfLines={2}
                        style={{ color: '#FFFFFF', padding: theme.space.md }}
                      >
                        {c.title}
                      </Text>
                    </Pressable>
                  </Link>
                ))}
          </ScrollView>

          {handles.map((handle) => (
            <ProductRail key={handle} handle={handle} />
          ))}
        </>
      )}
    </ScrollView>
  );
}

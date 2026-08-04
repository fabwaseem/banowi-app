import { View, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import type { Collection } from '@/lib/shopify/types';

/**
 * Icon fallbacks by collection handle.
 *
 * Several Banowi collections have no artwork yet, and a row of identical grey
 * boxes reads as broken. A themed icon over the brand gradient looks
 * intentional until real imagery is uploaded.
 */
const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  audio: 'headset',
  charging: 'flash',
  power: 'battery-charging',
  'desk-mounts': 'desktop',
  'kits-bundles': 'cube',
  'best-sellers': 'trophy',
  'home-kitchen': 'restaurant',
  'health-beauty': 'sparkles',
  'tech-electronics': 'hardware-chip',
  'storage-organizers': 'file-tray-stacked',
  'travel-bags': 'bag-handle',
  'new-arrivals': 'star',
  'deals-bundles': 'pricetag',
  trending: 'trending-up',
  'featured-items': 'ribbon',
  'pet-products': 'paw',
  'bulk-buy-deals': 'layers',
};

export function CategoryTile({ collection, size }: { collection: Collection; size: number }) {
  const theme = useTheme();
  const icon = ICONS[collection.handle] ?? 'grid';

  return (
    <Link href={`/collection/${collection.handle}`} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={collection.title}
        style={{ width: size, alignItems: 'center' }}
      >
        <View
          style={{
            width: size,
            height: size,
            borderRadius: theme.radius.xl,
            overflow: 'hidden',
            backgroundColor: theme.colors.primarySubtle,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {collection.image?.url ? (
            <>
              <Image
                source={collection.image.url}
                contentFit="cover"
                transition={180}
                cachePolicy="memory-disk"
                style={StyleSheet.absoluteFill}
                accessibilityIgnoresInvertColors
              />
              <LinearGradient
                colors={theme.gradients.imageScrim}
                locations={theme.gradientLocations.imageScrim}
                style={StyleSheet.absoluteFill}
              />
            </>
          ) : (
            <Ionicons name={icon} size={size * 0.36} color={theme.colors.primary} />
          )}
        </View>

        <Text
          variant="caption"
          align="center"
          numberOfLines={2}
          style={{ marginTop: theme.space.sm, width: size }}
        >
          {collection.title}
        </Text>
      </Pressable>
    </Link>
  );
}

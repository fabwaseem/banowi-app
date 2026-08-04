import { useRef, useState } from 'react';
import { View, ScrollView, Pressable, useWindowDimensions, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/theme/ThemeProvider';
import type { Collection } from '@/lib/shopify/types';

type Props = {
  collections: Collection[] | undefined;
  isLoading?: boolean;
};

/**
 * Full-bleed hero carousel over the store's own collection imagery.
 *
 * Built from real collections rather than a hardcoded banner list so it never
 * advertises a category that has been renamed or emptied. Collections without
 * artwork fall back to the brand gradient instead of a broken image box.
 */
export function HeroCarousel({ collections, isLoading }: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  const height = Math.round(width * 0.52);
  const slides = (collections ?? []).slice(0, 5);

  if (isLoading) {
    return (
      <View style={{ paddingHorizontal: theme.layout.screenPadding, marginBottom: theme.space.xl }}>
        <Skeleton width="100%" height={height} radius={theme.radius.xl} />
      </View>
    );
  }

  if (slides.length === 0) return null;

  const slideWidth = width - theme.layout.screenPadding * 2;

  return (
    <View style={{ marginBottom: theme.space.xl }}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={slideWidth + theme.space.md}
        snapToAlignment="start"
        contentContainerStyle={{
          paddingHorizontal: theme.layout.screenPadding,
          gap: theme.space.md,
        }}
        onMomentumScrollEnd={(e) =>
          setIndex(Math.round(e.nativeEvent.contentOffset.x / (slideWidth + theme.space.md)))
        }
      >
        {slides.map((collection) => (
          <HeroSlide
            key={collection.id}
            collection={collection}
            width={slideWidth}
            height={height}
          />
        ))}
      </ScrollView>

      {slides.length > 1 && (
        <View style={styles.dots}>
          {slides.map((slide, i) => (
            <Dot key={slide.id} active={i === index} />
          ))}
        </View>
      )}
    </View>
  );
}

function Dot({ active }: { active: boolean }) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => ({
    width: withTiming(active ? 20 : 6, { duration: theme.motion.fast }),
    opacity: withTiming(active ? 1 : 0.35, { duration: theme.motion.fast }),
  }));

  return (
    <Animated.View
      style={[{ height: 6, borderRadius: 3, backgroundColor: theme.colors.primary }, style]}
    />
  );
}

function HeroSlide({
  collection,
  width,
  height,
}: {
  collection: Collection;
  width: number;
  height: number;
}) {
  const theme = useTheme();
  const router = useRouter();
  const pressed = useSharedValue(0);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: withTiming(1 - pressed.value * 0.015, { duration: 120 }) }],
  }));

  return (
    <Animated.View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Shop ${collection.title}`}
        onPressIn={() => {
          pressed.value = 1;
        }}
        onPressOut={() => {
          pressed.value = 0;
        }}
        onPress={() => router.push(`/collection/${collection.handle}`)}
        style={{
          width,
          height,
          borderRadius: theme.radius.xl,
          overflow: 'hidden',
          backgroundColor: theme.colors.navy,
          justifyContent: 'flex-end',
        }}
      >
        {collection.image?.url ? (
          <Image
            source={collection.image.url}
            contentFit="cover"
            transition={220}
            cachePolicy="memory-disk"
            style={StyleSheet.absoluteFill}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <LinearGradient
            colors={theme.gradients.brand}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}

        {/* Guarantees legible text over photography we do not control. */}
        <LinearGradient
          colors={theme.gradients.imageScrim}
          locations={theme.gradientLocations.imageScrim}
          style={StyleSheet.absoluteFill}
        />

        <View style={{ padding: theme.space.lg }}>
          <View
            style={{
              alignSelf: 'flex-start',
              paddingHorizontal: theme.space.sm,
              paddingVertical: 3,
              borderRadius: theme.radius.sm,
              backgroundColor: theme.colors.accent,
              marginBottom: theme.space.sm,
            }}
          >
            <Text variant="overline" style={{ color: theme.colors.onAccent }}>
              SHOP NOW
            </Text>
          </View>

          <Text variant="h1" numberOfLines={2} style={{ color: '#FFFFFF' }}>
            {collection.title}
          </Text>

          <View style={styles.cta}>
            <Text variant="caption" style={{ color: 'rgba(255,255,255,0.92)' }}>
              Browse the collection
            </Text>
            <Ionicons name="arrow-forward" size={14} color="#FFFFFF" style={{ marginLeft: 4 }} />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', gap: 5, justifyContent: 'center', marginTop: 12 },
  cta: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
});

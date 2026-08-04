import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';

type Props = {
  width?: ViewStyle['width'];
  height?: number;
  radius?: number;
  style?: ViewStyle;
};

/**
 * Pulsing placeholder.
 *
 * Deliberately a pulse rather than a sweeping gradient: the sweep needs a
 * masked LinearGradient per element, which is measurably worse on the low-end
 * Android hardware most of this store's traffic comes from.
 */
export function Skeleton({ width = '100%', height = 16, radius, style }: Props) {
  const theme = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 700, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [progress]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: 0.55 + progress.value * 0.45 }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width,
          height,
          borderRadius: radius ?? theme.radius.sm,
          backgroundColor: theme.colors.skeleton,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

/** Matching placeholder for a product grid cell, so loading and loaded align. */
export function ProductCardSkeleton({ width }: { width: number }) {
  const theme = useTheme();
  return (
    <View style={{ width }}>
      <Skeleton width={width} height={width} radius={theme.radius.lg} />
      <View style={{ height: theme.space.md }} />
      <Skeleton width="85%" height={13} />
      <View style={{ height: theme.space.sm }} />
      <Skeleton width="55%" height={13} />
      <View style={{ height: theme.space.md }} />
      <Skeleton width="40%" height={17} />
    </View>
  );
}

export const skeletonStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
});

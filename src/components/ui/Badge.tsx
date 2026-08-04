import { useEffect, useRef } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  ZoomIn,
  ZoomOut,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Text } from './Text';
import { useTheme } from '@/theme/ThemeProvider';

type Props = {
  count: number;
  /** Ring colour, so the badge reads against whatever it is pinned to. */
  ringColor?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Count badge.
 *
 * Pops when the number goes *up* and stays still when it comes down —
 * adding something is worth celebrating, removing something is not, and a
 * badge that bounces on every decrement feels like a nag. Because the cart
 * count updates optimistically, this fires on tap rather than after the
 * round trip, which is most of what makes adding to the bag feel instant.
 */
export function Badge({ count, ringColor, style }: Props) {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const previous = useRef(count);

  useEffect(() => {
    if (count > previous.current) {
      // A restrained lift, not a bounce. This is a confirmation that the tap
      // registered, so it only has to be noticeable — 1.4 with a loose spring
      // drew the eye away from whatever the shopper was actually reading.
      scale.value = withSequence(
        withTiming(1.22, { duration: 110 }),
        withTiming(1, { duration: 130 }),
      );
    }
    previous.current = count;
  }, [count, scale]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  if (count <= 0) return null;

  return (
    <Animated.View
      entering={ZoomIn.duration(160)}
      exiting={ZoomOut.duration(140)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.badge,
        animatedStyle,
        {
          backgroundColor: theme.colors.accent,
          borderColor: ringColor ?? theme.colors.background,
        },
        style,
      ]}
    >
      <Text variant="overline" maxScale={1} style={{ color: theme.colors.onAccent, fontSize: 9 }}>
        {count > 9 ? '9+' : count}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
});

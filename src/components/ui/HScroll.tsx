import { StyleSheet, View, Pressable, type ScrollViewProps } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  runOnUI,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';

/** Ignore sub-pixel rounding so an indicator does not flicker at the extremes. */
const EPSILON = 4;
const FADE_WIDTH = 44;

type Props = ScrollViewProps & {
  /**
   * Colour the edge fade dissolves into. Defaults to the screen background;
   * pass the surface colour when the strip sits on a raised panel.
   */
  fadeColor?: string;
};

/**
 * Horizontal scroller with edge affordances.
 *
 * A row of chips that happens to end flush with the screen edge looks like a
 * complete row, so shoppers never learn there is more. This fades the content
 * out and shows a chevron on whichever side still has content — and only that
 * side, so the indicator doubles as a position cue.
 *
 * Scroll position lives in shared values, not state: these fire every frame,
 * and re-rendering a product rail on each one is exactly the kind of thing
 * that makes a list stutter on the low-end Android this store sells to.
 */
export function HScroll({
  children,
  fadeColor,
  style,
  onLayout,
  onContentSizeChange,
  ...rest
}: Props) {
  const theme = useTheme();
  const aref = useAnimatedRef<Animated.ScrollView>();

  const scrollX = useSharedValue(0);
  const contentWidth = useSharedValue(0);
  const viewportWidth = useSharedValue(0);

  // Keeps the measurements fresh while scrolling, but cannot be the only
  // source of them: this does not fire until the user actually scrolls, so on
  // its own both widths stay 0 and the right-hand indicator stays hidden until
  // the first drag — which is precisely the affordance it exists to provide.
  // `onLayout` and `onContentSizeChange` below seed them before that.
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollX.value = e.contentOffset.x;
    contentWidth.value = e.contentSize.width;
    viewportWidth.value = e.layoutMeasurement.width;
  });

  // Derived rather than styles built here, so each edge owns its own animation
  // and the shared value is all that crosses the component boundary — an
  // animated style object is not a plain `StyleProp` and cannot be passed as one.
  const showLeft = useDerivedValue(() => scrollX.value > EPSILON);
  const showRight = useDerivedValue(
    () => scrollX.value < Math.max(0, contentWidth.value - viewportWidth.value) - EPSILON,
  );

  /** Advance by most of a viewport, so a little context carries over. */
  const page = (direction: 1 | -1) => {
    runOnUI(() => {
      'worklet';
      const limit = Math.max(0, contentWidth.value - viewportWidth.value);
      const target = scrollX.value + direction * viewportWidth.value * 0.8;
      scrollTo(aref, Math.min(Math.max(0, target), limit), 0, true);
    })();
  };

  const fade = fadeColor ?? theme.colors.background;

  return (
    <View style={style}>
      <Animated.ScrollView
        ref={aref}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onLayout={(e) => {
          viewportWidth.value = e.nativeEvent.layout.width;
          onLayout?.(e);
        }}
        // Also fires when content arrives late — chips rendered from a query
        // that resolved after mount, for instance.
        onContentSizeChange={(w, h) => {
          contentWidth.value = w;
          onContentSizeChange?.(w, h);
        }}
        {...rest}
      >
        {children}
      </Animated.ScrollView>

      <Edge side="left" fade={fade} visible={showLeft} onPress={() => page(-1)} />
      <Edge side="right" fade={fade} visible={showRight} onPress={() => page(1)} />
    </View>
  );
}

function Edge({
  side,
  fade,
  visible,
  onPress,
}: {
  side: 'left' | 'right';
  fade: string;
  visible: SharedValue<boolean>;
  onPress: () => void;
}) {
  const theme = useTheme();
  const isLeft = side === 'left';

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: withTiming(visible.value ? 1 : 0, { duration: theme.motion.fast }),
  }));

  return (
    <Animated.View
      // box-none so only the chevron takes touches — a full-width catcher here
      // would swallow swipes that start near the edge.
      pointerEvents="box-none"
      style={[styles.edge, isLeft ? { left: 0 } : { right: 0 }, animatedStyle]}
    >
      <LinearGradient
        // 8-digit hex: the same colour at zero alpha, so the fade stays neutral
        // instead of drifting through grey the way `'transparent'` does.
        colors={isLeft ? [fade, `${fade}00`] : [`${fade}00`, fade]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isLeft ? 'Scroll left' : 'Scroll right'}
        onPress={onPress}
        hitSlop={8}
        style={[styles.button, isLeft ? { left: 0 } : { right: 0 }]}
      >
        <Ionicons
          name={isLeft ? 'chevron-back' : 'chevron-forward'}
          size={17}
          color={theme.colors.textSecondary}
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  edge: { position: 'absolute', top: 0, bottom: 0, width: FADE_WIDTH },
  button: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

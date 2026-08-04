import { useState } from 'react';
import { View, Pressable, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { Tabs } from 'expo-router';

import { Text } from '@/components/ui/Text';
import { Badge } from '@/components/ui/Badge';
import { useTheme } from '@/theme/ThemeProvider';
import { useCart, selectCartCount } from '@/store/cart';

/**
 * Derived from the public `Tabs` component rather than deep-imported from
 * `expo-router/build/...`. Same type, but it survives expo-router moving its
 * internals around.
 */
type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Filled when active, outline when not — the cheapest legible state change. */
const ICONS: Record<string, { on: keyof typeof Ionicons.glyphMap; off: keyof typeof Ionicons.glyphMap }> = {
  index: { on: 'home', off: 'home-outline' },
  shop: { on: 'grid', off: 'grid-outline' },
  search: { on: 'search', off: 'search-outline' },
  cart: { on: 'bag-handle', off: 'bag-handle-outline' },
  account: { on: 'person', off: 'person-outline' },
};

/**
 * Floating glass tab bar.
 *
 * Replaces the stock bar for two reasons. The visible one is that
 * `BottomTabItem` hardcodes `android_ripple: { borderless: true }`, which on
 * Android paints an unbounded grey circle that spills well outside the tab —
 * it is not reachable through `screenOptions`, so the only fix is to own the
 * button. The other is that a docked strip is the single most generic thing in
 * a mobile app; a floating bar with a sprung indicator reads as considered.
 *
 * Blur is iOS-only on purpose. `expo-blur` on Android composites a real
 * snapshot every frame, which is exactly the cost this store's budget-Android
 * traffic cannot pay — that side gets an opaque elevated surface instead, which
 * is indistinguishable at a glance and always smooth.
 */
export function TabBar({ state, descriptors, navigation }: TabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const cartCount = useCart(selectCartCount);
  const [barWidth, setBarWidth] = useState(0);

  const count = state.routes.length;
  const tabWidth = barWidth / count;
  // Wider than the old 64 now that the radius is squarer: a nearly-square pill
  // needs to frame the whole label to look intentional rather than clipped.
  const pillWidth = Math.min(tabWidth - theme.space.sm, 72);

  // Springs to the active tab. Driven off `state.index` during render rather
  // than an effect, so it never lags a tap by a frame.
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: withSpring(
          state.index * tabWidth + (tabWidth - pillWidth) / 2,
          theme.motion.spring,
        ),
      },
    ],
  }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.host, { paddingBottom: insets.bottom + theme.layout.tabBar.inset }]}
    >
      {/* Fades scrolling content out beneath the floating bar instead of
          letting it collide with the glass edge. */}
      <LinearGradient
        colors={[`${theme.colors.background}00`, theme.colors.background]}
        style={[styles.scrim, { height: theme.layout.tabBar.height + insets.bottom + 28 }]}
        pointerEvents="none"
      />

      <View
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
        style={{
          height: theme.layout.tabBar.height,
          marginHorizontal: theme.layout.screenPadding,
          borderRadius: theme.layout.tabBar.radius,
          overflow: 'hidden',
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.border,
          backgroundColor: Platform.OS === 'ios' ? 'transparent' : theme.colors.surfaceElevated,
          ...theme.elevation(3),
        }}
      >
        {Platform.OS === 'ios' && (
          <BlurView
            intensity={70}
            tint={theme.isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        )}
        {/* Blur alone reads washed out over busy product photography. */}
        {Platform.OS === 'ios' && (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(19,27,43,0.55)'
                  : 'rgba(255,255,255,0.6)',
              },
            ]}
          />
        )}

        {barWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicator,
              indicatorStyle,
              {
                width: pillWidth,
                height: theme.layout.tabBar.pillHeight,
                borderRadius: theme.layout.tabBar.pillRadius,
                backgroundColor: theme.colors.primarySubtle,
              },
            ]}
          />
        )}

        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key]!;
            const focused = state.index === index;
            const label =
              typeof options.title === 'string' ? options.title : route.name;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (focused || event.defaultPrevented) return;
              void Haptics.selectionAsync();
              navigation.navigate(route.name, route.params);
            };

            return (
              <TabItem
                key={route.key}
                routeName={route.name}
                label={label}
                focused={focused}
                badge={route.name === 'cart' ? cartCount : 0}
                onPress={onPress}
                onLongPress={() =>
                  navigation.emit({ type: 'tabLongPress', target: route.key })
                }
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

function TabItem({
  routeName,
  label,
  focused,
  badge,
  onPress,
  onLongPress,
}: {
  routeName: string;
  label: string;
  focused: boolean;
  badge: number;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const theme = useTheme();
  const icon = ICONS[routeName] ?? { on: 'ellipse', off: 'ellipse-outline' };
  const pressed = useSharedValue(0);

  // Focus lifts the icon, the finger pushes it back down. Combining both in
  // one transform keeps a rapid tap from fighting the focus spring.
  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: withSpring(
          (focused ? 1.08 : 1) - pressed.value * 0.12,
          theme.motion.spring,
        ),
      },
    ],
  }));

  const labelStyle = useAnimatedStyle(() => ({
    opacity: withTiming(focused ? 1 : 0.75, { duration: theme.motion.fast }),
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        pressed.value = 1;
      }}
      onPressOut={() => {
        pressed.value = 0;
      }}
      style={styles.item}
    >
      <Animated.View style={[styles.iconWrap, iconStyle]}>
        <Ionicons
          name={focused ? icon.on : icon.off}
          size={21}
          color={focused ? theme.colors.primary : theme.colors.textTertiary}
        />
        <Badge
          count={badge}
          ringColor={theme.isDark ? theme.colors.surfaceElevated : '#FFFFFF'}
          style={styles.badge}
        />
      </Animated.View>

      {/* Full width, or the wrapper shrinks to the text's own measured size
          and any label wider than that gets ellipsised — which is why these
          read "Sh…", "Sear…", "Accou…". `caption` rather than `overline`
          because overline's heavy tracking costs width for no benefit at
          this size, and Manrope is the more legible face small. */}
      <Animated.View style={[labelStyle, styles.labelWrap]}>
        <Text
          variant="caption"
          numberOfLines={1}
          maxScale={1.1}
          align="center"
          style={{
            fontSize: 10.5,
            letterSpacing: 0,
            // `caption` ships a 16pt line height for 12pt text. Rendering at
            // 10.5pt leaves ~5pt of unused leading, and a text box is padded
            // more below the baseline than above — so the glyphs sat high in
            // the pill and the gap under them read as too large even though
            // the pill and the content share a centre line. 14 hugs the text
            // while still clearing the descender on "Shop".
            lineHeight: 14,
            marginTop: 2,
            color: focused ? theme.colors.primary : theme.colors.textTertiary,
          }}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  row: { flexDirection: 'row', flex: 1 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  iconWrap: { alignItems: 'center', justifyContent: 'center' },
  labelWrap: { width: '100%' },
  // 8 == (tabBar.height - tabBar.pillHeight) / 2, centring the pill behind the
  // icon-and-label stack. Static styles cannot read the theme, so the two
  // numbers have to be kept in step by hand.
  indicator: { position: 'absolute', top: 8, left: 0 },
  // Positioning only — `Badge` owns its own size, ring and absolute placement.
  badge: { top: -6, right: -10 },
});

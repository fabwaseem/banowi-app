import { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { formatMoney } from '@/lib/format';
import type { MoneyV2 } from '@/lib/shopify/types';

/**
 * Free-shipping threshold, in store currency.
 *
 * Off unless `EXPO_PUBLIC_FREE_SHIPPING_THRESHOLD` is set — advertising free
 * shipping the store does not actually offer would be a promise broken at
 * checkout, which is worse than no bar at all. Set it only once a matching
 * rate exists in Shopify > Shipping and delivery.
 */
const THRESHOLD = Number(process.env.EXPO_PUBLIC_FREE_SHIPPING_THRESHOLD ?? '0');

export const freeShippingEnabled = Number.isFinite(THRESHOLD) && THRESHOLD > 0;

export function FreeShippingBar({ subtotal }: { subtotal: MoneyV2 | undefined }) {
  const theme = useTheme();
  const progress = useSharedValue(0);

  const amount = Number(subtotal?.amount ?? 0);
  const currencyCode = subtotal?.currencyCode ?? 'PKR';
  const remaining = Math.max(THRESHOLD - amount, 0);
  const qualified = remaining === 0;
  const ratio = THRESHOLD > 0 ? Math.min(amount / THRESHOLD, 1) : 0;

  useEffect(() => {
    progress.value = withTiming(ratio, { duration: 520, easing: Easing.out(Easing.cubic) });
  }, [ratio, progress]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  if (!freeShippingEnabled || !subtotal) return null;

  return (
    <View
      style={{
        backgroundColor: qualified ? theme.colors.successSubtle : theme.colors.surface,
        borderRadius: theme.radius.md,
        padding: theme.space.md,
        marginBottom: theme.space.base,
      }}
    >
      <View style={styles.row}>
        <Ionicons
          name={qualified ? 'checkmark-circle' : 'car-outline'}
          size={15}
          color={qualified ? theme.colors.success : theme.colors.textSecondary}
        />
        <Text
          variant="caption"
          style={{
            marginLeft: 6,
            flex: 1,
            color: qualified ? theme.colors.success : theme.colors.textSecondary,
          }}
        >
          {qualified
            ? 'You have unlocked free shipping'
            : `Add ${formatMoney({ amount: String(remaining), currencyCode })} more for free shipping`}
        </Text>
      </View>

      <View
        style={[
          styles.track,
          { backgroundColor: theme.colors.surfaceSunken, marginTop: theme.space.sm },
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            fillStyle,
            { backgroundColor: qualified ? theme.colors.success : theme.colors.primary },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  track: { height: 5, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
});

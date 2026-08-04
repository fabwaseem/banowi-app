import { View, StyleSheet } from 'react-native';

import { Text } from './Text';
import { useTheme } from '@/theme/ThemeProvider';
import { formatMoney, discountPercent } from '@/lib/format';
import type { MoneyV2 } from '@/lib/shopify/types';

type Props = {
  price: MoneyV2 | null | undefined;
  compareAt?: MoneyV2 | null;
  size?: 'sm' | 'md' | 'lg';
  /** Show the "-25%" chip beside the struck-through price. */
  showDiscountBadge?: boolean;
};

/**
 * Price with optional was-price and savings.
 *
 * The struck-through compare-at price only renders when it is genuinely higher —
 * Shopify happily returns a compareAtPrice equal to the price, and rendering
 * "Rs 1,299 ~~Rs 1,299~~" looks broken and erodes trust.
 */
export function Price({ price, compareAt, size = 'md', showDiscountBadge = true }: Props) {
  const theme = useTheme();
  const pct = discountPercent(price, compareAt);
  const onSale = pct !== null;

  const variant = size === 'lg' ? 'priceLarge' : size === 'sm' ? 'bodyMedium' : 'price';

  return (
    <View style={styles.row}>
      <Text
        variant={variant}
        style={{
          color: onSale ? theme.colors.priceSale : theme.colors.textPrimary,
          fontVariant: ['tabular-nums'],
        }}
      >
        {formatMoney(price)}
      </Text>

      {onSale && (
        <>
          <Text
            variant={size === 'lg' ? 'body' : 'caption'}
            style={{
              color: theme.colors.priceCompare,
              textDecorationLine: 'line-through',
              marginLeft: theme.space.sm,
              fontVariant: ['tabular-nums'],
            }}
          >
            {formatMoney(compareAt)}
          </Text>

          {showDiscountBadge && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: theme.colors.dangerSubtle,
                  borderRadius: theme.radius.sm,
                  marginLeft: theme.space.sm,
                },
              ]}
            >
              <Text variant="overline" style={{ color: theme.colors.priceSale }}>
                −{pct}%
              </Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  badge: { paddingHorizontal: 6, paddingVertical: 2 },
});

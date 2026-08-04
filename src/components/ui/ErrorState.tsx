import { View, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import { Text } from './Text';
import { Button } from './Button';
import { useTheme } from '@/theme/ThemeProvider';
import { ShopifyError } from '@/lib/shopify/client';

type Action = { label: string; onPress: () => void };

/**
 * Layered icon medallion.
 *
 * A bare outline glyph on an empty screen is the flattest thing in the app and
 * it shows — these screens are exactly where a shopper decides whether the app
 * is worth their time. Three stacked layers (soft halo, gradient disc, glyph)
 * cost nothing to render and read as deliberate.
 */
function Medallion({
  icon,
  colors,
  halo,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  colors: readonly [string, string, ...string[]];
  halo: string;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.halo, { backgroundColor: halo }]}>
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.disc, theme.elevation(2)]}
      >
        <Ionicons name={icon} size={34} color="#FFFFFF" />
      </LinearGradient>

      {/* Two off-centre dots. Pure decoration, but they break the perfect
          symmetry that makes centred empty states look like placeholders. */}
      <View style={[styles.dotLarge, { backgroundColor: colors[0], opacity: 0.5 }]} />
      <View style={[styles.dotSmall, { backgroundColor: colors[0], opacity: 0.3 }]} />
    </View>
  );
}

type Props = {
  error: unknown;
  onRetry?: () => void;
  /** Shown instead of the error message when the failure isn't the user's problem. */
  title?: string;
};

/**
 * Failure state.
 *
 * Shows Shopify's message only when it is actually addressed to a shopper
 * ("This product is no longer available"). Raw GraphQL errors get a generic
 * line instead — leaking schema details to a customer helps nobody.
 */
export function ErrorState({ error, onRetry, title }: Props) {
  const theme = useTheme();

  const isShopify = error instanceof ShopifyError;
  const offline = isShopify && error.retryable;
  const shopperFacing = isShopify && !error.graphQLErrors.length;

  const heading = title ?? (offline ? "Can't reach Banowi" : 'Something went wrong');
  const detail = offline
    ? 'Check your connection and try again.'
    : shopperFacing
      ? error.message
      : 'Please try again in a moment.';

  return (
    <View style={[styles.container, { paddingVertical: theme.space.xxxl }]}>
      <Medallion
        icon={offline ? 'cloud-offline' : 'alert-circle'}
        colors={['#8A919E', '#5A6270']}
        halo={theme.colors.surfaceSunken}
      />

      <Text variant="h2" align="center" style={{ marginTop: theme.space.xl }}>
        {heading}
      </Text>
      <Text
        variant="callout"
        tone="secondary"
        align="center"
        style={{ marginTop: theme.space.sm, marginBottom: theme.space.xl, maxWidth: 300 }}
      >
        {detail}
      </Text>

      {onRetry ? (
        <Button
          label="Try again"
          variant="secondary"
          leading={<Ionicons name="refresh" size={16} color={theme.colors.textPrimary} />}
          onPress={onRetry}
          style={{ alignSelf: 'center' }}
        />
      ) : null}
    </View>
  );
}

/** Neutral "nothing here" state — not an error, so it reads differently. */
export function EmptyState({
  icon = 'cube-outline',
  title,
  detail,
  action,
  secondaryAction,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  detail?: string;
  action?: Action;
  /** Rendered as a quiet text link under the primary button. */
  secondaryAction?: Action;
}) {
  const theme = useTheme();

  return (
    <View style={[styles.container, { paddingVertical: theme.space.huge }]}>
      <Medallion
        icon={icon}
        colors={theme.gradients.brand}
        halo={theme.colors.primarySubtle}
      />

      <Text variant="h2" align="center" style={{ marginTop: theme.space.xl }}>
        {title}
      </Text>

      {detail ? (
        <Text
          variant="callout"
          tone="secondary"
          align="center"
          style={{ marginTop: theme.space.sm, maxWidth: 300 }}
        >
          {detail}
        </Text>
      ) : null}

      {action ? (
        <Button
          label={action.label}
          size="lg"
          haptic="medium"
          onPress={action.onPress}
          // `Button` defaults to `alignSelf: 'flex-start'` so it does not
          // stretch in a column, and that beats this container's
          // `alignItems: 'center'`. Centring has to be asked for explicitly.
          style={{ marginTop: theme.space.xl, minWidth: 200, alignSelf: 'center' }}
        />
      ) : null}

      {secondaryAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={secondaryAction.label}
          hitSlop={10}
          onPress={secondaryAction.onPress}
          style={{ marginTop: theme.space.base }}
        >
          <Text variant="bodyMedium" style={{ color: theme.colors.primary }}>
            {secondaryAction.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingHorizontal: 24 },
  halo: {
    width: 116,
    height: 116,
    borderRadius: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disc: {
    width: 82,
    height: 82,
    borderRadius: 41,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotLarge: { position: 'absolute', top: 6, right: 10, width: 10, height: 10, borderRadius: 5 },
  dotSmall: { position: 'absolute', bottom: 12, left: 6, width: 6, height: 6, borderRadius: 3 },
});

import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Text } from './Text';
import { Button } from './Button';
import { useTheme } from '@/theme/ThemeProvider';
import { ShopifyError } from '@/lib/shopify/client';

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
    <View style={{ alignItems: 'center', paddingVertical: theme.space.xxxl, paddingHorizontal: theme.space.xl }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: theme.radius.pill,
          backgroundColor: theme.colors.surfaceSunken,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: theme.space.base,
        }}
      >
        <Ionicons
          name={offline ? 'cloud-offline-outline' : 'alert-circle-outline'}
          size={26}
          color={theme.colors.textTertiary}
        />
      </View>

      <Text variant="h3" align="center">
        {heading}
      </Text>
      <Text
        variant="callout"
        tone="secondary"
        align="center"
        style={{ marginTop: theme.space.sm, marginBottom: theme.space.xl }}
      >
        {detail}
      </Text>

      {onRetry ? <Button label="Try again" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

/** Neutral "nothing here" state — not an error, so it reads differently. */
export function EmptyState({
  icon = 'cube-outline',
  title,
  detail,
  action,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  detail?: string;
  action?: { label: string; onPress: () => void };
}) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: theme.space.huge, paddingHorizontal: theme.space.xl }}>
      <Ionicons name={icon} size={44} color={theme.colors.textTertiary} />
      <Text variant="h3" align="center" style={{ marginTop: theme.space.base }}>
        {title}
      </Text>
      {detail ? (
        <Text variant="callout" tone="secondary" align="center" style={{ marginTop: theme.space.sm }}>
          {detail}
        </Text>
      ) : null}
      {action ? (
        <Button label={action.label} onPress={action.onPress} style={{ marginTop: theme.space.xl }} />
      ) : null}
    </View>
  );
}

import { View, Pressable, Switch, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Text } from './Text';
import { useTheme } from '@/theme/ThemeProvider';

/** Grouped block of rows with a heading, as used on Account and Settings. */
export function ListSection({
  title,
  footnote,
  children,
  style,
}: {
  title?: string;
  /** Quiet line under the group — for explaining a toggle's consequences. */
  footnote?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View style={[{ marginTop: theme.space.xl }, style]}>
      {title ? (
        <Text
          variant="overline"
          tone="tertiary"
          style={{ paddingHorizontal: theme.layout.screenPadding, marginBottom: theme.space.sm }}
        >
          {title.toUpperCase()}
        </Text>
      ) : null}

      <View
        style={{
          marginHorizontal: theme.layout.screenPadding,
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.surface,
          overflow: 'hidden',
        }}
      >
        {children}
      </View>

      {footnote ? (
        <Text
          variant="caption"
          tone="tertiary"
          style={{
            paddingHorizontal: theme.layout.screenPadding + theme.space.xs,
            marginTop: theme.space.sm,
          }}
        >
          {footnote}
        </Text>
      ) : null}
    </View>
  );
}

type RowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  /** Second line, for state a shopper would otherwise have to tap to discover. */
  detail?: string;
  /** Right-aligned text, e.g. a count or the current value. */
  value?: string;
  /** Renders a switch instead of a chevron. */
  toggle?: { value: boolean; onChange: (next: boolean) => void; disabled?: boolean };
  onPress?: () => void;
  /** Tints the icon and label — for destructive rows like clearing data. */
  destructive?: boolean;
  /** Hides the separator; set on the last row of a group. */
  last?: boolean;
};

/**
 * One row.
 *
 * The icon sits in a tinted circle rather than floating loose: at a glance the
 * circles give the eye a column to track down, which a bare glyph on a
 * coloured card does not.
 */
export function ListRow({
  icon,
  label,
  detail,
  value,
  toggle,
  onPress,
  destructive,
  last,
}: RowProps) {
  const theme = useTheme();
  const tint = destructive ? theme.colors.danger : theme.colors.primary;

  const body = (
    <View
      style={[
        styles.row,
        {
          paddingHorizontal: theme.space.base,
          paddingVertical: theme.space.md,
          borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: destructive ? theme.colors.dangerSubtle : theme.colors.primarySubtle },
        ]}
      >
        <Ionicons name={icon} size={17} color={tint} />
      </View>

      <View style={{ flex: 1, marginLeft: theme.space.md }}>
        <Text variant="body" style={destructive ? { color: theme.colors.danger } : undefined}>
          {label}
        </Text>
        {detail ? (
          <Text variant="caption" tone="tertiary" style={{ marginTop: 2 }}>
            {detail}
          </Text>
        ) : null}
      </View>

      {value ? (
        <Text variant="callout" tone="secondary" style={{ marginRight: toggle ? 0 : 6 }}>
          {value}
        </Text>
      ) : null}

      {toggle ? (
        <Switch
          value={toggle.value}
          onValueChange={toggle.onChange}
          disabled={toggle.disabled}
          trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
          thumbColor="#FFFFFF"
        />
      ) : onPress ? (
        <Ionicons name="chevron-forward" size={16} color={theme.colors.textTertiary} />
      ) : null}
    </View>
  );

  // A switch row is operated by the switch. Wrapping it in a Pressable too
  // would give screen readers two competing controls for one setting.
  if (toggle || !onPress) return body;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  iconCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});

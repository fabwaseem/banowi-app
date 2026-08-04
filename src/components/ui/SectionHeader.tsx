import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Text } from './Text';
import { useTheme } from '@/theme/ThemeProvider';

type Props = {
  title: string;
  /** Renders a pill link on the right. */
  action?: { label: string; onPress: () => void; accessibilityLabel?: string };
};

/** The accent-tick section heading used across home, product and search. */
export function SectionHeader({ title, action }: Props) {
  const theme = useTheme();
  return (
    <View
      style={{
        paddingHorizontal: theme.layout.screenPadding,
        marginBottom: theme.space.base,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        <View
          style={{
            width: 3,
            height: 18,
            borderRadius: 2,
            backgroundColor: theme.colors.accent,
            marginRight: theme.space.sm,
          }}
        />
        <Text variant="h2" numberOfLines={1}>
          {title}
        </Text>
      </View>

      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.accessibilityLabel ?? action.label}
          hitSlop={8}
          onPress={action.onPress}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: theme.space.md,
            paddingVertical: 5,
            borderRadius: theme.radius.pill,
            backgroundColor: theme.colors.primarySubtle,
          }}
        >
          <Text variant="caption" style={{ color: theme.colors.primary }}>
            {action.label}
          </Text>
          <Ionicons name="chevron-forward" size={13} color={theme.colors.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

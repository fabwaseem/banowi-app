import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';

import { ProductCard } from './ProductCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useTheme } from '@/theme/ThemeProvider';
import { useRecents, selectRecents } from '@/store/recents';

const CARD_WIDTH = 132;

/**
 * "Recently viewed" rail, fed entirely from local state.
 *
 * Renders nothing until there is something to show — a first-launch user has
 * no trail, and an empty heading would read as a bug. Compact cards: this rail
 * is a shortcut back, not a merchandising surface.
 */
export function RecentsRail({
  title = 'Recently viewed',
  style,
}: {
  title?: string;
  /** Outer spacing, applied only when the rail actually renders. */
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const items = useRecents(selectRecents);
  const clear = useRecents((s) => s.clear);

  if (items.length === 0) return null;

  return (
    <View style={style}>
      <SectionHeader
        title={title}
        action={{ label: 'Clear', onPress: clear, accessibilityLabel: 'Clear recently viewed' }}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + theme.space.md}
        snapToAlignment="start"
        contentContainerStyle={{
          paddingHorizontal: theme.layout.screenPadding,
          gap: theme.space.md,
        }}
      >
        {items.map((p) => (
          <ProductCard key={p.id} product={p} width={CARD_WIDTH} compact />
        ))}
      </ScrollView>
    </View>
  );
}

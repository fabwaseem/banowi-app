import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';

/**
 * Vertical space the floating tab bar occupies.
 *
 * The bar hovers over content instead of docking, so nothing reserves room for
 * it automatically. Every tab screen must pad the bottom of its scrollable
 * content by this, or the last row sits underneath the glass.
 *
 * Lives apart from `TabBar` so screens can read the number without pulling the
 * blur and gradient work into their bundle.
 */
export function useTabBarSpace(): number {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return theme.layout.tabBar.height + theme.layout.tabBar.inset + insets.bottom;
}

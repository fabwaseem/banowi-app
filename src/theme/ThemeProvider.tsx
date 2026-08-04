import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import { themes, shared, type Theme } from './tokens';
import { zustandStorage, StorageKeys } from '@/lib/storage';

export type ThemePreference = 'system' | 'light' | 'dark';

type PreferenceState = {
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
};

export const useThemePreference = create<PreferenceState>()(
  persist(
    (set) => ({
      preference: 'system',
      setPreference: (preference) => set({ preference }),
    }),
    {
      name: StorageKeys.themePreference,
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);

const ThemeContext = createContext<Theme>({ ...themes.light, ...shared });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const preference = useThemePreference((s) => s.preference);

  const scheme = preference === 'system' ? (systemScheme ?? 'light') : preference;

  const theme = useMemo<Theme>(
    () => ({ ...themes[scheme === 'dark' ? 'dark' : 'light'], ...shared }),
    [scheme],
  );

  // Paint the window root to match, so overscroll and the gap behind the
  // navigation bar never flash white in dark mode.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => {});
  }, [theme.colors.background]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Platform, useColorScheme } from 'react-native';

import { palettes, type Palette, type ThemeMode } from './tokens';

export interface Theme {
  palette: Palette;
  headingFont: string;
  mode: ThemeMode;
}

// Both are installed with the operating system, so nothing is downloaded.
const HEADING_FONT: string = Platform.select({ ios: 'Georgia', default: 'serif' }) as string;

const ThemeContext = createContext<Theme | null>(null);

function themeFor(mode: ThemeMode): Theme {
  return { palette: palettes[mode], headingFont: HEADING_FONT, mode };
}

/** Follows the system light or dark setting unless `mode` overrides it. */
export function ThemeProvider({ children, mode }: { children: ReactNode; mode?: ThemeMode }) {
  const system = useColorScheme();
  const resolved: ThemeMode = mode ?? (system === 'dark' ? 'dark' : 'light');
  const value = useMemo(() => themeFor(resolved), [resolved]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Light theme outside a provider, so a component can be rendered on its own. */
export function useTheme(): Theme {
  return useContext(ThemeContext) ?? themeFor('light');
}

import { createContext, useContext, type ReactNode } from 'react';

import { fonts, palette, type Palette } from './tokens';

export interface Theme {
  palette: Palette;
  fonts: typeof fonts;
}

const THEME: Theme = { palette, fonts };

const ThemeContext = createContext<Theme | null>(null);

/**
 * The app's one theme. The restyle is light only, so the phone's dark setting
 * is not followed (design decision 2).
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return <ThemeContext.Provider value={THEME}>{children}</ThemeContext.Provider>;
}

/** The theme, also outside a provider, so a component can be rendered on its own. */
export function useTheme(): Theme {
  return useContext(ThemeContext) ?? THEME;
}

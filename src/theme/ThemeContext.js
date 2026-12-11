import React, { createContext, useContext, useState } from 'react';

const DARK_COLORS = {
  background: '#0C0E11',
  surface: '#14181E',
  surfaceAlt: '#1C212A',
  border: '#252B36',
  primary: '#E11D48',
  primarySoft: 'rgba(225, 29, 72, 0.15)',
  accent: '#00B87C',
  accentSoft: 'rgba(0, 184, 124, 0.15)',
  warning: '#FB7185',
  warningSoft: 'rgba(251, 113, 133, 0.15)',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  heroCardBg: '#14181E',
  heroText: '#F8FAFC',
  heroSubText: '#94A3B8',
};

const LIGHT_COLORS = {
  background: '#F4F6F9',
  surface: '#FFFFFF',
  surfaceAlt: '#E2E8F0',
  border: '#CBD5E1',
  primary: '#E11D48',
  primarySoft: 'rgba(225, 29, 72, 0.10)',
  accent: '#059669',
  accentSoft: 'rgba(5, 150, 105, 0.12)',
  warning: '#E11D48',
  warningSoft: 'rgba(225, 29, 72, 0.10)',
  textPrimary: '#0C0E11',
  textSecondary: '#475569',
  textMuted: '#64748B',
  heroCardBg: '#14181E',
  heroText: '#F8FAFC',
  heroSubText: '#CBD5E1',
};

const ThemeContext = createContext({
  isDark: true,
  colors: DARK_COLORS,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(true);
  const toggleTheme = () => setIsDark((prev) => !prev);
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  return (
    <ThemeContext.Provider value={{ isDark, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

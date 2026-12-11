import React, { createContext, useContext, useState } from 'react';

const DARK_COLORS = {
  background: '#0D0F12',
  surface: '#16191E',
  surfaceAlt: '#1F242B',
  border: '#262B33',
  primary: '#E11D48',
  primarySoft: 'rgba(225, 29, 72, 0.14)',
  accent: '#10B981',
  accentSoft: 'rgba(16, 185, 129, 0.14)',
  warning: '#F43F5E',
  warningSoft: 'rgba(244, 63, 94, 0.14)',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  heroCardBg: '#16191E',
  heroText: '#FFFFFF',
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
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  heroCardBg: '#16191E',
  heroText: '#FFFFFF',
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

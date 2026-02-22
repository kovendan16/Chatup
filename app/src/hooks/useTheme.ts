import { useState, useEffect } from 'react';
import { themeStorage } from '@/utils/localStorage';

export const useTheme = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>(themeStorage.get());

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    themeStorage.set(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const setLightTheme = () => setTheme('light');
  const setDarkTheme = () => setTheme('dark');

  return {
    theme,
    isDark: theme === 'dark',
    isLight: theme === 'light',
    toggleTheme,
    setLightTheme,
    setDarkTheme,
  };
};

export default useTheme;

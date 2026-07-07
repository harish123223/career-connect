// src/context/ThemeContext.jsx
// Manages dark/light/system theme with localStorage persistence

import { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  // 'light' | 'dark' | 'system'
  const [theme, setTheme] = useState(() => localStorage.getItem('cc_theme') || 'system');

  const getEffectiveTheme = (t) => {
    if (t === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return t;
  };

  const applyTheme = (t) => {
    const effective = getEffectiveTheme(t);
    document.documentElement.setAttribute('data-theme', effective);
  };

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem('cc_theme', theme);

    // Listen for system preference changes when in 'system' mode
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') applyTheme('system');
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  const changeTheme = (newTheme) => setTheme(newTheme);
  const effectiveTheme = getEffectiveTheme(theme);

  return (
    <ThemeContext.Provider value={{ theme, effectiveTheme, changeTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};

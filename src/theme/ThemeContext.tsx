import React, { createContext, useContext, useMemo } from 'react'
import { useColorScheme } from 'react-native'
import {
  lightColors,
  darkColors,
  lightAuthColors,
  darkAuthColors,
  type AppColors,
  type AuthColors,
} from './colors'

interface ThemeContextValue {
  isDark: boolean
  colors: AppColors
  authColors: AuthColors
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  colors: lightColors,
  authColors: lightAuthColors,
})

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const colorScheme = useColorScheme()
  const isDark = colorScheme === 'dark'

  const value = useMemo<ThemeContextValue>(
    () => ({
      isDark,
      colors: isDark ? darkColors : lightColors,
      authColors: isDark ? darkAuthColors : lightAuthColors,
    }),
    [isDark]
  )

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext)
}

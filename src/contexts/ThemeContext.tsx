import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { PORTAL_THEME_MODE_EVENT } from '@/lib/portalDarkMode'
import {
  COLOR_THEMES,
  applyColorTheme,
  getStoredColorTheme,
  type ColorThemeKey,
} from '@/lib/accessibility'

export type ThemeMode = 'light' | 'dark' | 'system'

export interface AccentColorOption {
  key: ColorThemeKey
  name: string
  label: string
  hex: string
  gradient: string
}

export interface ThemeModeOption {
  mode: ThemeMode
  label: string
}

export const THEME_MODE_OPTIONS: ThemeModeOption[] = [
  { mode: 'light', label: 'Claro' },
  { mode: 'dark', label: 'Escuro' },
  { mode: 'system', label: 'Sistema' },
]
export const THEME_MODE_LABELS: Record<ThemeMode, string> = {
  light: 'Claro',
  dark: 'Escuro',
  system: 'Sistema',
}
export const ACCENT_COLOR_OPTIONS: AccentColorOption[] = [
  {
    key: 'padrao',
    name: 'Violeta da Marca',
    label: 'Violeta',
    hex: '#7c3aed',
    gradient: 'linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)',
  },
  {
    key: 'azul',
    name: 'Azul Conexão',
    label: 'Azul',
    hex: '#3b82f6',
    gradient: 'linear-gradient(135deg, #2563eb 0%, #06b6d4 100%)',
  },
  {
    key: 'verde',
    name: 'Verde Esperança',
    label: 'Verde',
    hex: '#10b981',
    gradient: 'linear-gradient(135deg, #059669 0%, #14b8a6 100%)',
  },
  {
    key: 'rosa',
    name: 'Rosa Lançamento',
    label: 'Rosa',
    hex: '#ec4899',
    gradient: 'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)',
  },
]

interface ThemeContextType {
  themeMode: ThemeMode
  setThemeMode: (mode: ThemeMode) => void
  isDark: boolean
  accentColor: ColorThemeKey
  setAccentColor: (accent: ColorThemeKey) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | null>(null)

const STORAGE_THEME_MODE_KEY = 'comunidade-tema-mode'
const STORAGE_LEGACY_THEME_KEY = 'comunidade-tema'

function getInitialThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'light'
  const storedMode = localStorage.getItem(STORAGE_THEME_MODE_KEY)
  if (storedMode === 'light' || storedMode === 'dark' || storedMode === 'system') {
    return storedMode
  }
  const legacy = localStorage.getItem(STORAGE_LEGACY_THEME_KEY)
  if (legacy === 'dark') return 'dark'
  if (legacy === 'light') return 'light'
  return 'system'
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(getInitialThemeMode)
  const [accentColor, setAccentColorState] = useState<ColorThemeKey>(() => getStoredColorTheme())
  const [systemIsDark, setSystemIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  // Observa mudanças no prefers-color-scheme do sistema operacional
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => {
      setSystemIsDark(e.matches)
    }

    setSystemIsDark(mediaQuery.matches)
    mediaQuery.addEventListener('change', handler)
    return () => mediaQuery.removeEventListener('change', handler)
  }, [])

  const isDark = themeMode === 'system' ? systemIsDark : themeMode === 'dark'

  // Aplica classe dark no root e sincroniza localStorage
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', isDark)
    root.setAttribute('data-theme-mode', themeMode)

    try {
      localStorage.setItem(STORAGE_THEME_MODE_KEY, themeMode)
      localStorage.setItem(STORAGE_LEGACY_THEME_KEY, isDark ? 'dark' : 'light')
    } catch {
      // safe fallback
    }

    window.dispatchEvent(
      new CustomEvent('portalThemeChanged', {
        detail: { darkMode: isDark, themeMode, accentColor },
      }),
    )
  }, [isDark, themeMode, accentColor])

  // Aplica a cor de destaque (accent) selecionada
  useEffect(() => {
    applyColorTheme(accentColor)
  }, [accentColor])

  // Sincroniza com o modo global do portal (Edição Avançada → Aparência →
  // Modo Claro/Escuro): o evento dispara com o modo já gravado no localStorage
  // (portalDarkMode.applyPortalThemeMode) e o provider adota esse modo.
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ mode?: ThemeMode }>).detail
      const mode = detail?.mode
      if (mode === 'light' || mode === 'dark' || mode === 'system') {
        setThemeModeState(mode)
      }
    }
    window.addEventListener(PORTAL_THEME_MODE_EVENT, handler)
    return () => window.removeEventListener(PORTAL_THEME_MODE_EVENT, handler)
  }, [])

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode)
  }, [])

  const setAccentColor = useCallback((accent: ColorThemeKey) => {
    setAccentColorState(accent)
    applyColorTheme(accent)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeModeState((prev) => {
      if (prev === 'light') return 'dark'
      if (prev === 'dark') return 'system'
      return 'light'
    })
  }, [])

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        setThemeMode,
        isDark,
        accentColor,
        setAccentColor,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export function usePortalTheme(): ThemeContextType {
  const context = useContext(ThemeContext)
  if (!context) {
    // Fallback gracioso caso chamado fora do Provider
    const isDarkFallback =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
    return {
      themeMode: isDarkFallback ? 'dark' : 'light',
      setThemeMode: () => {},
      isDark: isDarkFallback,
      accentColor: 'padrao',
      setAccentColor: () => {},
      toggleTheme: () => {},
    }
  }
  return context
}

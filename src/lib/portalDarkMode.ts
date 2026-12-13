// Modo escuro global do portal MudarCurso — ponte entre o portal_config (Edição Avançada
// → Aparência → Modo de Tema) e o ThemeContext existente (classe `.dark` no <html>).
// O admin define o padrão do portal (claro/escuro/sistema); a preferência pessoal do
// usuário (chave `comunidade-tema-mode`) tem prioridade sobre o padrão do portal.
import type { PortalGlobalConfig } from '@/services/portalConfigService'

export type PortalThemeMode = 'light' | 'dark' | 'system'
export const PORTAL_THEME_MODES: PortalThemeMode[] = ['light', 'dark', 'system']

const PORTAL_CONFIG_LS_KEY = 'portal_config' // espelho local gravado por portalConfigService
const PERSONAL_THEME_KEY = 'comunidade-tema-mode' // preferência individual (ThemeContext)

export function normalizePortalThemeMode(raw: unknown): PortalThemeMode {
  return PORTAL_THEME_MODES.includes(raw as PortalThemeMode) ? (raw as PortalThemeMode) : 'light'
}

/** Modo que o portal deve usar ao carregar: preferência pessoal vence o padrão do admin */
export function resolveInitialThemeMode(): PortalThemeMode {
  try {
    const personal = localStorage.getItem(PERSONAL_THEME_KEY)
    if (personal === 'light' || personal === 'dark' || personal === 'system') return personal
  } catch {
    /* ignore */
  }
  return getPortalDefaultThemeMode() ?? 'system'
}

/** Modo definido pelo admin no portal_config (espelho local; null = nunca definido) */
export function getPortalDefaultThemeMode(): PortalThemeMode | null {
  try {
    const raw = localStorage.getItem(PORTAL_CONFIG_LS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PortalGlobalConfig>
    const mode = parsed?.appearance?.themeMode ?? parsed?.appearance?.defaultThemeMode
    return mode ? normalizePortalThemeMode(mode) : null
  } catch {
    return null
  }
}

/** A config salva pelo admin deve sobrescrever o espelho local da preferência? */
export function personalThemeShouldYield(): boolean {
  try {
    return localStorage.getItem(PERSONAL_THEME_KEY) === null
  } catch {
    return true
  }
}

/** Persiste o modo escolhido no admin dentro do espelho local do portal_config */
export function setPortalDefaultThemeModeInMirror(mode: PortalThemeMode) {
  try {
    const raw = localStorage.getItem(PORTAL_CONFIG_LS_KEY)
    const parsed = raw ? (JSON.parse(raw) as Record<string, any>) : {}
    parsed.appearance = { ...(parsed.appearance || {}), themeMode: mode }
    localStorage.setItem(PORTAL_CONFIG_LS_KEY, JSON.stringify(parsed))
    localStorage.setItem(PERSONAL_THEME_KEY, mode)
    window.dispatchEvent(
      new CustomEvent('portalConfigUpdated', { detail: { appearance: { themeMode: mode } } }),
    )
  } catch {
    /* ignore */
  }
}

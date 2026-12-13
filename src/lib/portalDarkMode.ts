// Modo claro/escuro do portal — ponte entre a config global (app_settings,
// portal_config → appearance.defaultThemeMode) e o ThemeContext existente.
//
// Sem CSS novo: o projeto já tem o CSS dark completo (main.css + classe .dark
// controlada pelo ThemeContext). Este módulo apenas sincroniza o localStorage
// lido pelo ThemeContext ('comunidade-tema-mode') e dispara o evento que
// reage a mudanças externas de modo (ex.: realtime de app_settings).

import { DEFAULT_PORTAL_CONFIG, type PortalGlobalConfig } from '@/services/portalConfigService'
import type { ThemeMode } from '@/contexts/ThemeContext'

export const PORTAL_THEME_MODE_EVENT = 'portal-theme-mode-sync'
export const THEME_MODE_STORAGE_KEY = 'comunidade-tema-mode'

/** Valores aceitos em appearance.defaultThemeMode */
export const THEME_MODES: ThemeMode[] = ['light', 'dark', 'system']

function toThemeMode(raw: unknown): ThemeMode | null {
  return raw === 'light' || raw === 'dark' || raw === 'system' ? raw : null
}

/**
 * Aplica o modo vindo da config do portal no ThemeContext: grava o localStorage
 * lido pelo provider e dispara o evento de sincronização (o ThemeContext re-cria
 * o estado a partir do storage quando recebe o evento).
 */
export function applyPortalThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_MODE_STORAGE_KEY, mode)
  } catch {
    // localStorage indisponível — segue com o evento apenas
  }
  window.dispatchEvent(new CustomEvent(PORTAL_THEME_MODE_EVENT, { detail: { mode } }))
}

/**
 * Resolve o modo declarado na config do portal (tolerante a config ausente/
 * quebrada). Não lê rede: recebe o objeto já carregado.
 */
export function resolvePortalThemeMode(config: PortalGlobalConfig | null | undefined): ThemeMode {
  const appearance = config?.appearance as
    | (PortalGlobalConfig['appearance'] & { themeMode?: ThemeMode })
    | undefined
  return toThemeMode(appearance?.themeMode) || toThemeMode(appearance?.defaultThemeMode) || 'system'
}

/**
 * Boot (App.tsx): aplica o modo salvo no localStorage. A config remota chega
 * depois via usePortalConfig → PortalThemeModeSync, que chama applyPortalThemeMode.
 */
export function initPortalThemeMode(): void {
  if (typeof window === 'undefined') return
  const stored = (() => {
    try {
      return localStorage.getItem(THEME_MODE_STORAGE_KEY)
    } catch {
      return null
    }
  })()
  applyPortalThemeMode(toThemeMode(stored) || resolvePortalThemeMode(null))
}

/**
 * Reage à config do portal (incl. realtime): quando o modo global muda,
 * aplica no ThemeContext (aplicação imediata no portal todo ao salvar).
 */
export function syncPortalThemeMode(config: PortalGlobalConfig | null | undefined): void {
  if (typeof window === 'undefined') return
  const next = resolvePortalThemeMode(config)
  let current: string | null = null
  try {
    current = localStorage.getItem(THEME_MODE_STORAGE_KEY)
  } catch {
    current = null
  }
  if (current !== next) applyPortalThemeMode(next)
}

/** Modo padrão declarado na config default (fallback de UI) */
export const DEFAULT_PORTAL_THEME_MODE: ThemeMode =
  resolvePortalThemeMode(null) === 'dark' ? 'dark' : resolvePortalThemeMode(null) // 'system' no DEFAULT_PORTAL_CONFIG

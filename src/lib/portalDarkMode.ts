import pb from '@/lib/pocketbase/client'
import { DEFAULT_PORTAL_CONFIG, type PortalGlobalConfig } from '@/services/portalConfigService'
import type { ThemeMode } from '@/contexts/ThemeContext'

/**
 * Modo escuro do portal — ponte entre a config global (portal_config,
 * appearance.defaultThemeMode) e o ThemeContext existente.
 *
 * Sem CSS novo: apenas sincroniza o localStorage lido pelo ThemeContext
 * ('comunidade-tema-mode') e dispara o evento que o provider escuta.
 */

export const PORTAL_THEME_MODE_EVENT = 'portal-theme-mode-sync'

function toThemeMode(raw: unknown): ThemeMode | null {
  return raw === 'light' || raw === 'dark' || raw === 'system' ? raw : null
}

/** Aplica o modo vindo da config do portal no ThemeContext (via evento + localStorage) */
export function applyPortalThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem('comunidade-tema-mode', mode)
  } catch {
    // localStorage indisponível — segue com o evento apenas
  }
  window.dispatchEvent(new CustomEvent(PORTAL_THEME_MODE_EVENT, { detail: { mode } }))
}

/**
 * Carrega a config do portal e aplica o modo de tema salvo.
 * Chamada 1x no boot (App). Silencioso: sem config ⇒ mantém o tema atual.
 */
export async function initPortalThemeMode(): Promise<void> {
  if (typeof window === 'undefined') return
  try {
    const record = await pb
      .collection('portal_config')
      .getFirstListItem<Record<string, unknown>>('', { requestKey: null })
    let parsed: Partial<PortalGlobalConfig> | null = null
    const raw = record?.value_text
    if (typeof raw === 'string') {
      parsed = JSON.parse(raw) as Partial<PortalGlobalConfig>
    } else if (raw && typeof raw === 'object') {
      parsed = raw as Partial<PortalGlobalConfig>
    }
    const mode = toThemeMode(
      (parsed?.appearance as PortalGlobalConfig['appearance'] | undefined)?.defaultThemeMode,
    )
    if (mode) applyPortalThemeMode(mode)
  } catch {
    // Sem config persistida ⇒ mantém default (DEFAULT_PORTAL_CONFIG.appearance.defaultThemeMode)
  }
}

/** Modo padrão declarado na config default (usado como fallback de UI) */
export const DEFAULT_PORTAL_THEME_MODE: ThemeMode =
  DEFAULT_PORTAL_CONFIG.appearance.defaultThemeMode === 'dark' ? 'dark' : 'system'

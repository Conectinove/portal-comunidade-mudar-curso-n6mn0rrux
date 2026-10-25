// Gerenciador centralizado de acessibilidade visual, auditiva e cognitiva do Portal MudarCurso
// Persistido em localStorage e sincronizado na coleção 'accessibility_preferences' no PocketBase
import pb from '@/lib/pocketbase/client'

export type ColorThemeKey = 'padrao' | 'azul' | 'verde' | 'rosa' | 'ambar'
export type FontSizeKey = 'padrao' | 'grande' | 'muito_grande'
export type TextSpacingLevel = 'normal' | 'amplo' | 'extra'
export type ColorBlindMode = 'nenhum' | 'protanopia' | 'deuteranopia' | 'tritanopia'

export interface ColorThemeDef {
  key: ColorThemeKey
  name: string
  label: string
  description: string
  primary: string // hsl string format: "H S% L%"
  primaryHex: string
  ring: string
  accentFrom: string
  accentTo: string
  previewGradient: string
  previewBadge: string
}

export interface FontSizeDef {
  key: FontSizeKey
  label: string
  percentage: string
  scale: string // ex: "100%", "112.5%", "125%"
  fontSizePx: string // ex: "16px", "18px", "20px"
  description: string
}

export interface AdvancedAccessibilityPreferences {
  colorTheme: ColorThemeKey
  fontSize: FontSizeKey
  highContrast: boolean
  reducedMotion: boolean
  dyslexicFont: boolean
  underlineLinks: boolean
  textSpacing: TextSpacingLevel
  largeCursor: boolean
  colorBlindMode: ColorBlindMode
  monochrome: boolean
  enhancedScreenReader: boolean
}

export const COLOR_THEMES: ColorThemeDef[] = [
  {
    key: 'padrao',
    name: 'Roxo Elétrico (Padrão)',
    label: 'Roxo',
    description: 'Identidade oficial MudarCurso com roxo violeta e fúcsia vibrante.',
    primary: '263 84% 58%', // #7c3aed / #8b5cf6
    primaryHex: '#8b5cf6',
    ring: '263 84% 58%',
    accentFrom: '#8b5cf6',
    accentTo: '#ec4899',
    previewGradient: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
    previewBadge: 'bg-violet-500',
  },
  {
    key: 'azul',
    name: 'Azul Conexão',
    label: 'Azul',
    description: 'Tom azul moderno focado em alta legibilidade e concentração.',
    primary: '217 91% 60%', // #3b82f6
    primaryHex: '#3b82f6',
    ring: '217 91% 60%',
    accentFrom: '#2563eb',
    accentTo: '#06b6d4',
    previewGradient: 'linear-gradient(135deg, #2563eb 0%, #06b6d4 100%)',
    previewBadge: 'bg-blue-500',
  },
  {
    key: 'verde',
    name: 'Verde Foco & Esperança',
    label: 'Verde',
    description: 'Tom verde esmeralda balanceado para conforto visual prolongado.',
    primary: '158 64% 45%', // #10b981
    primaryHex: '#10b981',
    ring: '158 64% 45%',
    accentFrom: '#059669',
    accentTo: '#14b8a6',
    previewGradient: 'linear-gradient(135deg, #059669 0%, #14b8a6 100%)',
    previewBadge: 'bg-emerald-500',
  },
  {
    key: 'rosa',
    name: 'Rosa Lançamento',
    label: 'Rosa',
    description: 'Tom vibrante de campanha e celebração de conquistas acadêmicas.',
    primary: '330 81% 60%', // #ec4899
    primaryHex: '#ec4899',
    ring: '330 81% 60%',
    accentFrom: '#ec4899',
    accentTo: '#f43f5e',
    previewGradient: 'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)',
    previewBadge: 'bg-pink-500',
  },
  {
    key: 'ambar',
    name: 'Âmbar Energia',
    label: 'Âmbar',
    description: 'Tom quente dourado/âmbar para foco, criatividade e motivação.',
    primary: '38 92% 50%', // #f59e0b
    primaryHex: '#f59e0b',
    ring: '38 92% 50%',
    accentFrom: '#f59e0b',
    accentTo: '#ef4444',
    previewGradient: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
    previewBadge: 'bg-amber-500',
  },
]

export const FONT_SIZES: FontSizeDef[] = [
  {
    key: 'padrao',
    label: 'Padrão (100%)',
    percentage: '100%',
    scale: '100%',
    fontSizePx: '16px',
    description: 'Tamanho padrão equilibrado para navegadores desktop e celulares.',
  },
  {
    key: 'grande',
    label: 'Grande (112%)',
    percentage: '112%',
    scale: '112.5%',
    fontSizePx: '18px',
    description: 'Aumento confortável para leitura sem perda de diagramação.',
  },
  {
    key: 'muito_grande',
    label: 'Muito grande (125%)',
    percentage: '125%',
    scale: '125%',
    fontSizePx: '20px',
    description: 'Máxima acessibilidade para estudantes com baixa visão ou cansaço visual.',
  },
]

export const DEFAULT_ACCESSIBILITY_PREFERENCES: AdvancedAccessibilityPreferences = {
  colorTheme: 'padrao',
  fontSize: 'padrao',
  highContrast: false,
  reducedMotion: false,
  dyslexicFont: false,
  underlineLinks: false,
  textSpacing: 'normal',
  largeCursor: false,
  colorBlindMode: 'nenhum',
  monochrome: false,
  enhancedScreenReader: false,
}

const STORAGE_THEME_KEY = 'mc_color_scheme'
const STORAGE_FONT_KEY = 'mc_font_size'
const STORAGE_ALL_PREFS_KEY = 'mc_accessibility_prefs'

export function getStoredColorTheme(): ColorThemeKey {
  if (typeof window === 'undefined') return 'padrao'
  const val = localStorage.getItem(STORAGE_THEME_KEY)
  if (val && COLOR_THEMES.some((t) => t.key === val)) {
    return val as ColorThemeKey
  }
  const legacy = localStorage.getItem('comunidade-accent')
  if (legacy === 'rosa') return 'rosa'
  if (legacy === 'oceano') return 'azul'
  if (legacy === 'ambar') return 'ambar'
  if (legacy === 'verde') return 'verde'
  return 'padrao'
}

export function getStoredFontSize(): FontSizeKey {
  if (typeof window === 'undefined') return 'padrao'
  const val = localStorage.getItem(STORAGE_FONT_KEY)
  if (val && FONT_SIZES.some((f) => f.key === val)) {
    return val as FontSizeKey
  }
  return 'padrao'
}

export function getStoredAccessibilityPreferences(): AdvancedAccessibilityPreferences {
  const defaults = {
    ...DEFAULT_ACCESSIBILITY_PREFERENCES,
    colorTheme: getStoredColorTheme(),
    fontSize: getStoredFontSize(),
  }

  if (typeof window === 'undefined') return defaults

  try {
    const raw = localStorage.getItem(STORAGE_ALL_PREFS_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw)
    return {
      ...defaults,
      ...parsed,
      colorTheme: COLOR_THEMES.some((t) => t.key === parsed.colorTheme)
        ? parsed.colorTheme
        : defaults.colorTheme,
      fontSize: FONT_SIZES.some((f) => f.key === parsed.fontSize)
        ? parsed.fontSize
        : defaults.fontSize,
      textSpacing: ['normal', 'amplo', 'extra'].includes(parsed.textSpacing)
        ? parsed.textSpacing
        : 'normal',
      colorBlindMode: ['nenhum', 'protanopia', 'deuteranopia', 'tritanopia'].includes(
        parsed.colorBlindMode,
      )
        ? parsed.colorBlindMode
        : 'nenhum',
    }
  } catch {
    return defaults
  }
}

// Aplicação de cada recurso individual no elemento <html> (root)
export function applyColorTheme(themeKey: ColorThemeKey) {
  if (typeof document === 'undefined') return
  const def = COLOR_THEMES.find((t) => t.key === themeKey) || COLOR_THEMES[0]
  const root = document.documentElement

  root.style.setProperty('--primary', def.primary)
  root.style.setProperty('--ring', def.ring)
  root.style.setProperty('--accent-from', def.accentFrom)
  root.style.setProperty('--accent-to', def.accentTo)
  root.style.setProperty('--theme-primary-hex', def.primaryHex)
  root.setAttribute('data-color-theme', def.key)

  try {
    localStorage.setItem(STORAGE_THEME_KEY, def.key)
    if (def.key === 'azul') localStorage.setItem('comunidade-accent', 'oceano')
    else if (def.key === 'rosa') localStorage.setItem('comunidade-accent', 'rosa')
    else if (def.key === 'ambar') localStorage.setItem('comunidade-accent', 'ambar')
    else if (def.key === 'verde') localStorage.setItem('comunidade-accent', 'verde')
    else localStorage.setItem('comunidade-accent', 'violeta')
  } catch {
    // ignorar
  }
}

export function applyFontSize(fontKey: FontSizeKey) {
  if (typeof document === 'undefined') return
  const def = FONT_SIZES.find((f) => f.key === fontKey) || FONT_SIZES[0]
  const root = document.documentElement

  root.style.fontSize = def.scale
  root.setAttribute('data-font-size', def.key)

  try {
    localStorage.setItem(STORAGE_FONT_KEY, def.key)
  } catch {
    // ignorar
  }
}

export function applyAccessibilityPreferences(prefs: AdvancedAccessibilityPreferences) {
  if (typeof document === 'undefined') return
  const root = document.documentElement

  // 1. Esquema de cores e tamanho de fonte
  applyColorTheme(prefs.colorTheme)
  applyFontSize(prefs.fontSize)

  // 2. Alto contraste
  if (prefs.highContrast) {
    root.classList.add('a11y-high-contrast')
    root.setAttribute('data-high-contrast', 'true')
  } else {
    root.classList.remove('a11y-high-contrast')
    root.removeAttribute('data-high-contrast')
  }

  // 3. Reduzir movimento
  if (prefs.reducedMotion) {
    root.classList.add('a11y-reduced-motion')
    root.setAttribute('data-reduced-motion', 'true')
  } else {
    root.classList.remove('a11y-reduced-motion')
    root.removeAttribute('data-reduced-motion')
  }

  // 4. Fonte amigável para dislexia
  if (prefs.dyslexicFont) {
    root.classList.add('a11y-dyslexic-font')
    root.setAttribute('data-dyslexic-font', 'true')
  } else {
    root.classList.remove('a11y-dyslexic-font')
    root.removeAttribute('data-dyslexic-font')
  }

  // 5. Sublinhar links
  if (prefs.underlineLinks) {
    root.classList.add('a11y-underline-links')
    root.setAttribute('data-underline-links', 'true')
  } else {
    root.classList.remove('a11y-underline-links')
    root.removeAttribute('data-underline-links')
  }

  // 6. Espaçamento de texto
  root.classList.remove('a11y-spacing-normal', 'a11y-spacing-amplo', 'a11y-spacing-extra')
  root.classList.add(`a11y-spacing-${prefs.textSpacing}`)
  root.setAttribute('data-text-spacing', prefs.textSpacing)

  // 7. Cursor ampliado
  if (prefs.largeCursor) {
    root.classList.add('a11y-large-cursor')
    root.setAttribute('data-large-cursor', 'true')
  } else {
    root.classList.remove('a11y-large-cursor')
    root.removeAttribute('data-large-cursor')
  }

  // 8. Modo daltônico
  root.classList.remove('a11y-cb-protanopia', 'a11y-cb-deuteranopia', 'a11y-cb-tritanopia')
  if (prefs.colorBlindMode && prefs.colorBlindMode !== 'nenhum') {
    root.classList.add(`a11y-cb-${prefs.colorBlindMode}`)
    root.setAttribute('data-colorblind-mode', prefs.colorBlindMode)
  } else {
    root.removeAttribute('data-colorblind-mode')
  }

  // 9. Monocromático
  if (prefs.monochrome) {
    root.classList.add('a11y-monochrome')
    root.setAttribute('data-monochrome', 'true')
  } else {
    root.classList.remove('a11y-monochrome')
    root.removeAttribute('data-monochrome')
  }

  // 10. Leitor de tela aprimorado / foco visível
  if (prefs.enhancedScreenReader) {
    root.classList.add('a11y-enhanced-screenreader')
    root.setAttribute('data-enhanced-screenreader', 'true')
  } else {
    root.classList.remove('a11y-enhanced-screenreader')
    root.removeAttribute('data-enhanced-screenreader')
  }

  // Salvar no localStorage de forma resiliente
  try {
    localStorage.setItem(STORAGE_ALL_PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // ignorar
  }

  // Disparar evento personalizado para sincronizar abas ou componentes escutando
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('accessibilityPreferencesChanged', { detail: prefs }))
  }
}

// Carregar preferências persistidas no PocketBase (ou default se deslogado / não configurado)
export async function fetchUserAccessibilityPreferences(): Promise<{
  preferences: AdvancedAccessibilityPreferences
  persistedInCloud: boolean
}> {
  const local = getStoredAccessibilityPreferences()
  const userId = pb.authStore.record?.id

  if (!userId) {
    return { preferences: local, persistedInCloud: false }
  }

  try {
    const record = await pb.collection('accessibility_preferences').getFirstListItem<{
      id: string
      user: string
      preferences: Partial<AdvancedAccessibilityPreferences>
    }>(`user = "${userId}"`)

    if (record && record.preferences && typeof record.preferences === 'object') {
      const merged: AdvancedAccessibilityPreferences = {
        ...local,
        ...record.preferences,
      }
      applyAccessibilityPreferences(merged)
      return { preferences: merged, persistedInCloud: true }
    }
  } catch (err: any) {
    // 404 é normal se o usuário ainda não gravou
    if (err?.status !== 404) {
      console.warn('Erro ao carregar accessibility_preferences:', err)
    }
  }

  return { preferences: local, persistedInCloud: false }
}

// Salvar preferências no PocketBase para o usuário atual + localStorage
export async function saveUserAccessibilityPreferences(
  prefs: AdvancedAccessibilityPreferences,
): Promise<{ success: boolean; persistedInCloud: boolean }> {
  // Aplica imediatamente em tempo real
  applyAccessibilityPreferences(prefs)

  const userId = pb.authStore.record?.id
  if (!userId) {
    return { success: true, persistedInCloud: false }
  }

  try {
    const existing = await pb
      .collection('accessibility_preferences')
      .getFirstListItem(`user = "${userId}"`)

    await pb.collection('accessibility_preferences').update(existing.id, {
      preferences: prefs,
    })

    return { success: true, persistedInCloud: true }
  } catch (err: any) {
    if (err?.status === 404) {
      try {
        await pb.collection('accessibility_preferences').create({
          user: userId,
          preferences: prefs,
        })
        return { success: true, persistedInCloud: true }
      } catch (createErr) {
        console.error('Erro ao criar accessibility_preferences:', createErr)
        return { success: true, persistedInCloud: false }
      }
    }
    console.error('Erro ao atualizar accessibility_preferences:', err)
    return { success: true, persistedInCloud: false }
  }
}

// Inicializa no boot da aplicação
export function initAccessibilitySettings() {
  if (typeof window === 'undefined') return
  const prefs = getStoredAccessibilityPreferences()
  applyAccessibilityPreferences(prefs)

  // Tenta sincronizar da nuvem em segundo plano se o usuário estiver autenticado
  if (pb.authStore.isValid && pb.authStore.record?.id) {
    fetchUserAccessibilityPreferences().catch(() => {
      /* fallback silently to local */
    })
  }

  // Escuta mudanças de authStore para puxar as preferências da nuvem no login
  pb.authStore.onChange(() => {
    if (pb.authStore.isValid && pb.authStore.record?.id) {
      fetchUserAccessibilityPreferences().catch(() => {
        /* fallback */
      })
    }
  })
}

/**
 * Sincroniza tema visual a partir de UserSettingsRecord (user_settings ou accessibility_preferences).
 * Chamado pelo AuthProvider ou componentes de configuração para assegurar aplicação global imediata.
 */
export function syncGlobalThemeFromSettings(settings: {
  accent?: string | null
  color_theme?: string | null
  font_size?: string | null
  brand_glow_tone?: string | null
}) {
  if (typeof document === 'undefined') return

  if (settings.color_theme && COLOR_THEMES.some((t) => t.key === settings.color_theme)) {
    applyColorTheme(settings.color_theme as ColorThemeKey)
  } else if (settings.accent) {
    if (settings.accent === 'rosa') applyColorTheme('rosa')
    else if (settings.accent === 'oceano') applyColorTheme('azul')
    else if (settings.accent === 'verde') applyColorTheme('verde')
    else if (settings.accent === 'ambar') applyColorTheme('ambar')
    else applyColorTheme('padrao')
  }

  if (settings.font_size && FONT_SIZES.some((f) => f.key === settings.font_size)) {
    applyFontSize(settings.font_size as FontSizeKey)
  }

  if (settings.brand_glow_tone) {
    try {
      localStorage.setItem('mc_brand_glow_tone', settings.brand_glow_tone)
    } catch {
      // quota fallback
    }
  }
}

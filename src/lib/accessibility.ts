// Gerenciador centralizado de temas de cor de destaque e acessibilidade visual (tamanho de fonte)
// Persistido em localStorage e sincronizado via CSS custom properties no root

export type ColorThemeKey = 'padrao' | 'azul' | 'verde' | 'rosa' | 'ambar'
export type FontSizeKey = 'padrao' | 'grande' | 'muito_grande'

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

const STORAGE_THEME_KEY = 'mc_color_scheme'
const STORAGE_FONT_KEY = 'mc_font_size'

export function getStoredColorTheme(): ColorThemeKey {
  if (typeof window === 'undefined') return 'padrao'
  const val = localStorage.getItem(STORAGE_THEME_KEY)
  if (val && COLOR_THEMES.some((t) => t.key === val)) {
    return val as ColorThemeKey
  }
  // Suporte a compatibilidade com 'comunidade-accent'
  const legacy = localStorage.getItem('comunidade-accent')
  if (legacy === 'rosa') return 'rosa'
  if (legacy === 'oceano') return 'azul'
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
    // Sincroniza retrocompatibilidade
    if (def.key === 'azul') localStorage.setItem('comunidade-accent', 'oceano')
    else if (def.key === 'rosa') localStorage.setItem('comunidade-accent', 'rosa')
    else localStorage.setItem('comunidade-accent', 'violeta')
  } catch {
    // ignorar falha de localStorage em modo privado estrito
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

// Inicializa no carregamento da aplicação
export function initAccessibilitySettings() {
  if (typeof window === 'undefined') return
  const theme = getStoredColorTheme()
  const font = getStoredFontSize()
  applyColorTheme(theme)
  applyFontSize(font)
}

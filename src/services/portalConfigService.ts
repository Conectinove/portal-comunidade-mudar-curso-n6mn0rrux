import pb from '@/lib/pocketbase/client'
import { applyColorTheme, COLOR_THEMES, type ColorThemeKey } from '@/lib/accessibility'
import { normalizeHexColor } from '@/lib/colorValidation'

const COLOR_THEME_KEYS = COLOR_THEMES.map((t) => t.key) as ColorThemeKey[]

export interface PortalNavItemConfig {
  id: string
  originalLabel: string
  label: string
  path: string
  visible: boolean
  order: number
}

export interface PortalSectionVisibilityConfig {
  id: string
  title: string
  description: string
  visible: boolean
}

export interface PortalLogoStudioConfig {
  text: string
  subtitle: string
  shape: 'circle' | 'square' | 'shield' | 'none'
  primaryColor: string
  bgColor: string
  textColor: string
  fontFamily: 'Poppins' | 'Inter' | 'Lato' | 'Montserrat' | 'Quicksand'
  iconType: 'star' | 'book' | 'rocket' | 'graduation' | 'sparkles' | 'award'
  dataUrl?: string
  mode?: 'monogram' | 'custom_image' // Modo de exibição da logo: monograma vetorial ou imagem customizada
  customImageUrl?: string // URL da imagem oficial (upload ou anexo da marca)
  syncFavicon?: boolean // Se true, altera o favicon da aba do navegador para a logo da marca
  gallery?: PortalLogoGalleryItem[] // Galeria de múltiplos logos enviados pelo admin
  activeLogoId?: string | null // Id do logo ATIVO da galeria (null = legacy, usa customImageUrl)
}

/** Um item da galeria de logos do portal (base64 dataUrl ou URL pública) */
export interface PortalLogoGalleryItem {
  id: string
  url: string // dataUrl base64 ou URL pública
  name: string // Nome do arquivo enviado ou rótulo
  createdAt?: string
}

export interface GoogleAdsPortalConfig {
  ads_conversion_id: string // Ex: AW-123456789
  enabled: boolean
  labels?: {
    purchase?: string
    lead_creative?: string
    company_partner?: string
    user_signup?: string
    certificate_issued?: string
    course_enrollment?: string
    lesson_completed?: string
    course_completed?: string
    track_challenge_claimed?: string
  }
}

export interface PortalAnalyticsEventsConfig {
  page_view?: boolean
  career_interest?: boolean
  course_access?: boolean
  lesson_complete?: boolean
  quiz?: boolean
  share?: boolean
  checkout_begin?: boolean
  purchase?: boolean
}

export interface PortalAnalyticsConfig {
  ga_measurement_id: string // Ex: G-XXXXXXXXXX
  enabled: boolean
  events?: PortalAnalyticsEventsConfig
}

export interface PortalForumThemeConfig {
  accentColor: string // Ex: #6B03ED
  cardStyle: 'padrao' | 'compacto' // Estilo dos cards de tópicos
  bannerTitle: string
  bannerSubtitle: string
  showLikesCount: boolean
  showViewsCount: boolean
  showRepliesCount: boolean
}

export interface PortalPrintedMaterialData {
  schoolName?: string
  instructorName?: string
  studentName?: string
  courseTitle?: string
  date?: string
  cityState?: string
  contactPhone?: string
  contactEmail?: string
  additionalText?: string
  workloadHours?: number
}

export type PortalModuleId =
  | 'ctlabs'
  | 'quizzes'
  | 'certificados'
  | 'gamificacao'
  | 'video_studio'
  | 'comunidade'
  | 'forum'
  | 'crm'
  | 'afiliados'
  | 'relatorios'

export interface PortalModulesConfig {
  ctlabs: boolean
  quizzes: boolean
  certificados: boolean
  gamificacao: boolean
  video_studio: boolean
  comunidade: boolean
  forum: boolean
  crm: boolean
  afiliados: boolean
  relatorios: boolean
}

// Padrão seguro: tudo ativado — portal nunca quebra para usuários novos/sem portal_config
export const DEFAULT_PORTAL_MODULES: PortalModulesConfig = {
  ctlabs: true,
  quizzes: true,
  certificados: true,
  gamificacao: true,
  video_studio: true,
  comunidade: true,
  forum: true,
  crm: true,
  afiliados: true,
  relatorios: true,
}

export const PORTAL_MODULES_META: Array<{
  id: PortalModuleId
  label: string
  description: string
}> = [
  {
    id: 'ctlabs',
    label: 'Laboratório Pedagógico (CtLabs)',
    description: 'Treinos de digitação e simulador prático',
  },
  {
    id: 'quizzes',
    label: 'Quizzes & Avaliações',
    description: 'Questionários de fixação interativos',
  },
  {
    id: 'certificados',
    label: 'Emissão de Certificados',
    description: 'Geração e validação de diplomas',
  },
  {
    id: 'gamificacao',
    label: 'Gamificação & Ranking',
    description: 'XP, ofensiva diária e pontuação',
  },
  {
    id: 'video_studio',
    label: 'Estúdio de Vídeo',
    description: 'Produção multimídia e gravação',
  },
  {
    id: 'comunidade',
    label: 'Comunidade & Grupos',
    description: 'Feed social e interação entre alunos',
  },
  {
    id: 'forum',
    label: 'Fórum de Dúvidas',
    description: 'Espaço para perguntas em lições',
  },
  {
    id: 'crm',
    label: 'CRM Educacional',
    description: 'Gestão de matrículas e funil de vendas',
  },
  {
    id: 'afiliados',
    label: 'Programa de Afiliados',
    description: 'Comissionamento e parceiros',
  },
  {
    id: 'relatorios',
    label: 'Relatórios Avançados',
    description: 'Telemetria e exportações completas',
  },
]

// Fallback seguro: config ausente/campo ausente ⇒ módulo ativado
export function isPortalModuleEnabled(
  config: PortalGlobalConfig | null | undefined,
  moduleId: PortalModuleId,
): boolean {
  const modules = (config?.modules || {}) as Partial<PortalModulesConfig>
  return modules[moduleId] !== false
}

export interface PortalGlobalConfig {
  appearance: {
    accentColor: string // Ex: #6B03ED
    colorTheme: ColorThemeKey
    defaultThemeMode: 'light' | 'dark' | 'system'
    themeMode?: 'light' | 'dark' | 'system' // Modo de tema global do portal (modo escuro) — 0.0.1126
    heroStyle: 'padrao' | 'gradiente' | 'minimalista'
    basePalette?: ColorThemeKey | null // Paleta Visual Base escolhida (fonte da verdade; null = customizada)
  }
  identity: {
    portalName: string
    tagline: string
    taglineUpper: string
    footerText: string
    contactEmail: string
    contactPhone: string
    faviconUrl?: string
  }
  forum?: PortalForumThemeConfig
  analytics?: PortalAnalyticsConfig
  google_ads?: GoogleAdsPortalConfig
  navigation: PortalNavItemConfig[]
  sections: PortalSectionVisibilityConfig[]
  logoStudio: PortalLogoStudioConfig
  printed_materials?: PortalPrintedMaterialData
  external_lms_webhook?: string
  modules?: PortalModulesConfig
  mobileNavigation?: PortalMobileNavigationConfig
  updated_at?: string
}

/** Estilo da navegação mobile (<640px): simples = barra atual, flutuante = pílula, lateral = gaveta */
export type MobileNavStyle = 'simples' | 'flutuante' | 'lateral'

export interface PortalMobileNavigationConfig {
  style: MobileNavStyle
  paths: string[] // Itens exibidos na barra mobile (paths das rotas, na ordem da barra)
  /** Submenus hierárquicos por path do item pai (menu lateral/gaveta MDS 1.1) */
  submenus?: Record<string, PortalMobileNavSubItem[]>
}

/** Subitem expansível de um item do menu lateral (MDS 1.1) */
export interface PortalMobileNavSubItem {
  label: string
  path: string
}

export const MOBILE_NAV_STYLES: MobileNavStyle[] = ['flutuante', 'lateral', 'simples']

/** Máximo de itens na barra mobile (a barra ainda tem o botão "Mais") */
export const MOBILE_NAV_MAX_ITEMS = 5

/** Itens que podem aparecer na navegação mobile */
export const MOBILE_NAV_CANDIDATES: Array<{ path: string; label: string }> = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/comunidade/feed', label: 'Feed' },
  { path: '/comunidade/eventos', label: 'Eventos' },
  { path: '/comunidade/grupos', label: 'Grupos' },
  { path: '/comunidade/ranking', label: 'Ranking' },
  { path: '/comunidade/recompensas', label: 'Recompensas' },
  { path: '/comunidade/assistente', label: 'Assistente' },
]

export const DEFAULT_MOBILE_NAV: PortalMobileNavigationConfig = {
  style: 'simples',
  paths: [
    '/dashboard',
    '/comunidade/feed',
    '/comunidade/eventos',
    '/comunidade/ranking',
    '/comunidade/assistente',
  ],
}

/** Normaliza a config da navegação mobile: estilo inválido ⇒ simples; paths desconhecidos descartados */
export function normalizeMobileNavigation(raw: unknown): PortalMobileNavigationConfig {
  const rec = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const style = MOBILE_NAV_STYLES.includes(rec.style as MobileNavStyle)
    ? (rec.style as MobileNavStyle)
    : 'simples'
  const known = new Set(MOBILE_NAV_CANDIDATES.map((c) => c.path))
  const paths = Array.isArray(rec.paths)
    ? rec.paths
        .filter((p): p is string => typeof p === 'string' && known.has(p))
        .slice(0, MOBILE_NAV_MAX_ITEMS)
    : DEFAULT_MOBILE_NAV.paths
  const submenus: Record<string, PortalMobileNavSubItem[]> = {}
  if (rec.submenus && typeof rec.submenus === 'object') {
    for (const [parent, list] of Object.entries(rec.submenus as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue
      const items = list
        .map((entry) => {
          const e = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>
          const label = typeof e.label === 'string' ? e.label : ''
          const path = typeof e.path === 'string' ? e.path : ''
          return label && path ? { label, path } : null
        })
        .filter((sub): sub is PortalMobileNavSubItem => sub !== null)
      if (items.length > 0) submenus[parent] = items
    }
  }
  return { style, paths: Array.from(new Set(paths)), submenus }
}

export const DEFAULT_PORTAL_NAV_ITEMS: PortalNavItemConfig[] = [
  {
    id: 'dashboard',
    originalLabel: 'Central do Aluno',
    label: 'Central do Aluno',
    path: '/dashboard',
    visible: true,
    order: 1,
  },
  {
    id: 'comunidade',
    originalLabel: 'Comunidade',
    label: 'Comunidade',
    path: '/comunidade',
    visible: true,
    order: 2,
  },
  {
    id: 'feed',
    originalLabel: 'Feed',
    label: 'Feed',
    path: '/comunidade/feed',
    visible: true,
    order: 3,
  },
  {
    id: 'sala-de-aula',
    originalLabel: 'Sala de Aula',
    label: 'Sala de Aula',
    path: '/comunidade/sala-de-aula',
    visible: true,
    order: 4,
  },
  {
    id: 'forum',
    originalLabel: 'Fórum',
    label: 'Fórum',
    path: '/comunidade/forum',
    visible: true,
    order: 5,
  },
  {
    id: 'webinars',
    originalLabel: 'Webinars',
    label: 'Webinars',
    path: '/comunidade/webinars',
    visible: true,
    order: 6,
  },
  {
    id: 'gamificacao',
    originalLabel: 'Gamificação & XP',
    label: 'Gamificação',
    path: '/comunidade/gamificacao',
    visible: true,
    order: 7,
  },
  {
    id: 'simulado',
    originalLabel: 'Simulado & Quiz',
    label: 'Simulado & Quiz',
    path: '/comunidade/simulado',
    visible: true,
    order: 8,
  },
  {
    id: 'eventos',
    originalLabel: 'Eventos',
    label: 'Eventos',
    path: '/comunidade/eventos',
    visible: true,
    order: 9,
  },
  {
    id: 'grupos',
    originalLabel: 'Grupos',
    label: 'Grupos de Estudo',
    path: '/comunidade/grupos',
    visible: true,
    order: 10,
  },
  {
    id: 'ranking',
    originalLabel: 'Ranking & Recordes',
    label: 'Ranking',
    path: '/comunidade/ranking',
    visible: true,
    order: 11,
  },
  {
    id: 'recompensas',
    originalLabel: 'Recompensas',
    label: 'Recompensas',
    path: '/comunidade/recompensas',
    visible: true,
    order: 12,
  },
  {
    id: 'certificados',
    originalLabel: 'Certificados',
    label: 'Certificados',
    path: '/comunidade/certificados',
    visible: true,
    order: 13,
  },
  {
    id: 'materiais',
    originalLabel: 'Materiais',
    label: 'Materiais',
    path: '/comunidade/materiais',
    visible: true,
    order: 14,
  },
]

export const DEFAULT_PORTAL_SECTIONS: PortalSectionVisibilityConfig[] = [
  {
    id: 'forum',
    title: 'Fórum de Discussão',
    description: 'Tópicos, dúvidas de aulas e colaboração mútua',
    visible: true,
  },
  {
    id: 'webinars',
    title: 'Webinars & Transmissões',
    description: 'Encontros ao vivo e masterclasses com instrutores',
    visible: true,
  },
  {
    id: 'gamificacao',
    title: 'Gamificação & Conquistas',
    description: 'Níveis, ofensivas, crachás e extrato de XP',
    visible: true,
  },
  {
    id: 'feed',
    title: 'Feed da Comunidade',
    description: 'Publicações, postagens e interações',
    visible: true,
  },
  {
    id: 'eventos',
    title: 'Workshops e Lives',
    description: 'Programação de eventos e encontros ao vivo',
    visible: true,
  },
  {
    id: 'grupos',
    title: 'Grupos de Estudo',
    description: 'Canais temáticos e colaboração entre alunos',
    visible: true,
  },
  {
    id: 'ranking',
    title: 'Ranking de XP & Recordes',
    description: 'Quadro de líderes e ofensivas da semana',
    visible: true,
  },
  {
    id: 'recompensas',
    title: 'Loja de Recompensas',
    description: 'Resgate de prêmios por pontos de XP',
    visible: true,
  },
  {
    id: 'metas',
    title: 'Planner 360',
    description: 'Metas, desempenho e visão consolidada da comunidade',
    visible: true,
  },
  {
    id: 'materiais',
    title: 'Downloads de Apoio',
    description: 'Apostilas, PDFs e kits de aula',
    visible: true,
  },
  {
    id: 'simulados',
    title: 'Simulados & Desafios',
    description: 'Testes de fixação e quizzes com XP',
    visible: true,
  },
]

export const DEFAULT_PORTAL_FORUM_CONFIG: PortalForumThemeConfig = {
  accentColor: '#6B03ED',
  cardStyle: 'padrao',
  bannerTitle: 'Fórum da Comunidade',
  bannerSubtitle: 'Tire dúvidas das aulas, compartilhe insights e fortaleça sua rede de contatos.',
  showLikesCount: true,
  showViewsCount: true,
  showRepliesCount: true,
}

// Padrão global da cor de destaque do portal (#6B03ED)
export const DEFAULT_ACCENT_COLOR = '#6B03ED'

/** Estado derivado da paleta visual base escolhida (ou null quando nenhuma customização) */
export interface BasePaletteState {
  colorTheme: ColorThemeKey | null
  accentFrom: string | null
  accentTo: string | null
}

/**
 * Resolve o estado derivado da Paleta Visual Base a partir da config.
 * Regra (camadas independentes): appearance.basePalette é a fonte da verdade
 * quando presente; fallback heurístico só para configs antigas sem o campo,
 * comparando a cor de destaque com a accentFrom da paleta.
 */
export function getBasePaletteState(
  config: PortalGlobalConfig | null | undefined,
): BasePaletteState {
  const appearance: Partial<PortalGlobalConfig['appearance']> | undefined = config?.appearance
  const stored = appearance?.basePalette as ColorThemeKey | undefined

  if (stored && COLOR_THEME_KEYS.includes(stored)) {
    const def = COLOR_THEMES.find((t) => t.key === stored) || null
    return {
      colorTheme: def ? def.key : null,
      accentFrom: def?.accentFrom || null,
      accentTo: def?.accentTo || null,
    }
  }

  // Heurística de compatibilidade: config antiga onde a cor de destaque = accentFrom da paleta
  const accent = normalizeHexColor(appearance?.accentColor) || DEFAULT_ACCENT_COLOR
  const match = COLOR_THEMES.find((t) => normalizeHexColor(t.accentFrom) === accent)
  if (match && (stored === undefined || appearance?.colorTheme === match.key)) {
    return { colorTheme: match.key, accentFrom: match.accentFrom, accentTo: match.accentTo }
  }

  return { colorTheme: null, accentFrom: null, accentTo: null }
}

export const DEFAULT_PORTAL_CONFIG: PortalGlobalConfig = {
  appearance: {
    accentColor: DEFAULT_ACCENT_COLOR,
    colorTheme: 'padrao',
    defaultThemeMode: 'system',
    heroStyle: 'padrao',
    basePalette: 'padrao',
  },
  identity: {
    portalName: 'MudarCurso',
    tagline: 'Descubra maneiras criativas de gerar renda.',
    taglineUpper: 'DESCUBRA MANEIRAS CRIATIVAS DE GERAR RENDA.',
    footerText: 'Portal MudarCurso · Educação que transforma e gera resultados práticos.',
    contactEmail: 'oi@mudarcurso.com.br',
    contactPhone: '(11) 98765-4321',
  },
  forum: DEFAULT_PORTAL_FORUM_CONFIG,
  analytics: {
    ga_measurement_id: '',
    enabled: true,
    events: {
      page_view: true,
      career_interest: true,
      course_access: true,
      lesson_complete: true,
      quiz: true,
      share: true,
      checkout_begin: true,
      purchase: true,
    },
  },
  google_ads: {
    ads_conversion_id: '',
    enabled: false,
    labels: {
      purchase: '',
      lead_creative: '',
      company_partner: '',
      user_signup: '',
    },
  },
  navigation: DEFAULT_PORTAL_NAV_ITEMS,
  sections: DEFAULT_PORTAL_SECTIONS,
  mobileNavigation: { ...DEFAULT_MOBILE_NAV, paths: [...DEFAULT_MOBILE_NAV.paths] },
  modules: { ...DEFAULT_PORTAL_MODULES },
  logoStudio: {
    text: 'MUDARCURSO',
    subtitle: 'Comunidade Oficial',
    shape: 'circle',
    primaryColor: '#6B03ED',
    bgColor: '#0F0B1F',
    textColor: '#FFFFFF',
    fontFamily: 'Poppins',
    iconType: 'sparkles',
    mode: 'custom_image',
    customImageUrl: '/logo-mudarcurso.svg',
    syncFavicon: true,
  },
  external_lms_webhook: '',
  updated_at: new Date().toISOString(),
}

export const DEFAULT_PORTAL_PRINTED_MATERIALS: PortalPrintedMaterialData = {
  schoolName: 'Comunidade MudarCurso',
  instructorName: 'Prof. Ronaldo Conectinove',
  studentName: 'Lucas Oliveira Santos',
  courseTitle: 'Formação Completa em Informática & Práticas Digitais',
  date: '',
  cityState: 'Ji-Paraná - RO',
  contactPhone: '(69) 99268-6170',
  contactEmail: 'oi@mudarcurso.com.br',
  additionalText:
    'Turma de aceleração profissional com foco em renda rápida e ferramentas do mercado de trabalho.',
  workloadHours: 60,
}

/** Limite de logos na galeria (proteção contra value_text gigante em app_settings) */
export const MAX_LOGO_GALLERY_ITEMS = 20

const SETTING_KEY = 'portal_config'

/**
 * Normaliza a galeria de logos vinda do banco (tolerante a dados antigos/quebrados):
 * aceita array ou JSON embutido, descarta itens inválidos e limita o tamanho.
 */
function normalizeLogoGallery(raw: unknown): PortalLogoGalleryItem[] {
  let list: unknown = raw
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list)
    } catch {
      list = []
    }
  }
  if (!Array.isArray(list)) return []
  const seen = new Set<string>()
  const out: PortalLogoGalleryItem[] = []
  for (const item of list.slice(0, MAX_LOGO_GALLERY_ITEMS)) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const url = typeof rec.url === 'string' ? rec.url : ''
    if (!url) continue
    let id = typeof rec.id === 'string' ? rec.id : ''
    if (!id || seen.has(id)) id = (id || 'logo') + '_' + Math.random().toString(36).slice(2, 10)
    seen.add(id)
    out.push({
      id,
      url,
      name: typeof rec.name === 'string' ? rec.name.slice(0, 80) : '',
      createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : undefined,
    })
  }
  return out
}
const LOCAL_STORAGE_KEY = 'mc_portal_global_config'
let cachedPortalConfig: PortalGlobalConfig | null = null

/** Id do logo ativo da galeria (ou null quando o portal usa o fluxo legacy) */
export function getActiveGalleryLogo(
  config: PortalGlobalConfig | null | undefined,
): PortalLogoGalleryItem | null {
  const gallery = config?.logoStudio?.gallery || []
  const activeId = config?.logoStudio?.activeLogoId
  if (!activeId) return null
  return gallery.find((l) => l.id === activeId) || null
}

export function applyGoogleAnalytics(measurementId?: string, enabled = true) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return

  const SCRIPT_ID = 'google-analytics-gtag'
  const existingScript = document.getElementById(SCRIPT_ID)

  const cleanId = (measurementId || '').trim()

  // Se não houver ID válido ou desabilitado, remove o script se já existia e não faz nada
  if (!cleanId || !cleanId.startsWith('G-') || enabled === false) {
    if (existingScript) {
      existingScript.remove()
    }
    return
  }

  // Se já está com o mesmo ID, mantém
  if (existingScript && existingScript.getAttribute('data-ga-id') === cleanId) {
    return
  }

  if (existingScript) {
    existingScript.remove()
  }

  // Configura dataLayer
  const win = window as any
  win.dataLayer = win.dataLayer || []
  function gtag(...args: any[]) {
    win.dataLayer.push(args)
  }
  gtag('js', new Date())
  gtag('config', cleanId, { send_page_view: true })

  // Injeta script dinâmico no <head>
  const script = document.createElement('script')
  script.id = SCRIPT_ID
  script.async = true
  script.setAttribute('data-ga-id', cleanId)
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanId)}`
  document.head.appendChild(script)
}

// Converte um hex (#RRGGBB) em um triplet HSL "h s% l%" compatível com hsl(var(--primary)).
// Clamp de luminosidade (42–60%) garante contraste com texto branco no modo claro e no escuro.
export function hexToHslTriplet(hex: string): string | null {
  const clean = normalizeHexColor(hex)
  if (!clean) return null
  const m = /^#?([0-9a-f]{6})$/i.exec(clean)
  if (!m) return null
  const int = parseInt(m[1], 16)
  const r = ((int >> 16) & 255) / 255
  const g = ((int >> 8) & 255) / 255
  const b = (int & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  const l = (max + min) / 2
  let s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0)
        break
      case g:
        h = (b - r) / d + 2
        break
      default:
        h = (r - g) / d + 4
    }
    h /= 6
  }
  const hDeg = Math.round(h * 360)
  const sPct = Math.round(s * 100)
  const lClamped = Math.min(60, Math.max(42, Math.round(l * 100)))
  return `${hDeg} ${sPct}% ${lClamped}%`
}

export function applyPortalConfigToDom(config: PortalGlobalConfig) {
  if (typeof document === 'undefined') return
  const root = document.documentElement

  const accent = normalizeHexColor(config.appearance?.accentColor) || DEFAULT_ACCENT_COLOR
  // Cor de destaque global (fonte da verdade: appearance.accentColor)
  root.style.setProperty('--primary-portal-accent', accent)
  root.style.setProperty('--accent-from', accent)

  // Paleta Visual Base: aplica primária/anel/gradiente da paleta escolhida.
  // Nunca sobrescreve as preferências pessoais de acessibilidade do usuário
  // (applyColorTheme grava o tema no localStorage pessoal).
  const palette = getBasePaletteState(config)
  if (palette.colorTheme) {
    const def = COLOR_THEMES.find((t) => t.key === palette.colorTheme)
    if (def) {
      root.style.setProperty('--primary', def.primary)
      root.style.setProperty('--ring', def.ring)
      root.style.setProperty('--accent-from', palette.accentFrom || accent)
      root.style.setProperty('--accent-to', palette.accentTo || def.accentTo)
      root.setAttribute('data-color-theme', def.key)
    }
  } else {
    // Sem paleta base escolhida: a cor de destaque personalizada vira a primária
    // do portal inteiro (botões primários, anel de foco, links, pílula ativa, FAB).
    const accentHsl = hexToHslTriplet(accent)
    if (accentHsl) {
      root.style.setProperty('--primary', accentHsl)
      root.style.setProperty('--ring', accentHsl)
      root.style.setProperty('--sidebar-primary', accentHsl)
      root.style.setProperty('--sidebar-ring', accentHsl)
    }
  }

  // Favicon dinâmico
  const faviconUrl =
    config.identity?.faviconUrl ||
    (config.logoStudio?.syncFavicon
      ? config.logoStudio?.customImageUrl || config.logoStudio?.dataUrl
      : undefined)

  if (faviconUrl && typeof document !== 'undefined') {
    const existingFavicon = document.querySelector<HTMLLinkElement>("link[rel~='icon']")
    if (existingFavicon) {
      existingFavicon.href = faviconUrl
    } else {
      const link = document.createElement('link')
      link.rel = 'icon'
      link.href = faviconUrl
      document.head.appendChild(link)
    }
  }

  // Modo de tema global do portal (claro/escuro/sistema) — conecta ao ThemeContext existente
  import('@/lib/portalDarkMode')
    .then((m) => m.applyPortalThemeMode(config.appearance?.themeMode || 'light'))
    .catch(() => {})

  // Injeção dinâmica do Google Analytics 4 (GA4)
  const gaId = config.analytics?.ga_measurement_id
  const gaEnabled = config.analytics?.enabled ?? true
  applyGoogleAnalytics(gaId, gaEnabled)

  // Injeção dinâmica do Google Ads caso configurado
  if (typeof window !== 'undefined') {
    import('./googleAdsService').then((m) => m.googleAdsService.initFromConfig()).catch(() => {})
  }
}

export async function getPortalConfig(): Promise<PortalGlobalConfig> {
  if (cachedPortalConfig) {
    return cachedPortalConfig
  }

  // Tenta ler localmente para resposta rápida
  if (typeof window !== 'undefined') {
    try {
      const local = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (local) {
        cachedPortalConfig = { ...DEFAULT_PORTAL_CONFIG, ...JSON.parse(local) }
        applyPortalConfigToDom(cachedPortalConfig!)
      }
    } catch {
      /* intentionally ignored */
    }
  }

  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })

    if (record?.value_text) {
      let parsed: Partial<PortalGlobalConfig>
      try {
        parsed = JSON.parse(record.value_text) as Partial<PortalGlobalConfig>
      } catch {
        console.warn('[portalConfigService] value_text de portal_config é JSON inválido')
        parsed = {}
      }
      const merged: PortalGlobalConfig = {
        ...DEFAULT_PORTAL_CONFIG,
        ...parsed,
        appearance: {
          ...DEFAULT_PORTAL_CONFIG.appearance,
          ...(parsed.appearance || {}),
          basePalette:
            (parsed.appearance as PortalGlobalConfig['appearance'] | undefined)?.basePalette ??
            null, // config antiga sem o campo ⇒ nenhuma paleta aplicada (heurística cobre compat)
        },
        identity: {
          ...DEFAULT_PORTAL_CONFIG.identity,
          ...(parsed.identity || {}),
        },
        analytics: {
          ...DEFAULT_PORTAL_CONFIG.analytics!,
          ...(parsed.analytics || {}),
          events: {
            ...DEFAULT_PORTAL_CONFIG.analytics!.events,
            ...(parsed.analytics?.events || {}),
          },
        },
        navigation:
          Array.isArray(parsed.navigation) && parsed.navigation.length > 0
            ? parsed.navigation
            : DEFAULT_PORTAL_NAV_ITEMS,
        sections:
          Array.isArray(parsed.sections) && parsed.sections.length > 0
            ? parsed.sections
            : DEFAULT_PORTAL_SECTIONS,
        forum: {
          ...DEFAULT_PORTAL_FORUM_CONFIG,
          ...(parsed.forum || {}),
        },
        logoStudio: {
          ...DEFAULT_PORTAL_CONFIG.logoStudio,
          ...(parsed.logoStudio || {}),
          gallery: normalizeLogoGallery(parsed.logoStudio?.gallery),
          activeLogoId:
            typeof parsed.logoStudio?.activeLogoId === 'string'
              ? parsed.logoStudio.activeLogoId
              : null,
        },
        printed_materials: {
          ...DEFAULT_PORTAL_PRINTED_MATERIALS,
          ...(parsed.printed_materials || {}),
        },
        modules: {
          ...DEFAULT_PORTAL_MODULES,
          ...(parsed.modules || {}),
        },
        external_lms_webhook:
          typeof parsed.external_lms_webhook === 'string'
            ? parsed.external_lms_webhook
            : DEFAULT_PORTAL_CONFIG.external_lms_webhook,
        mobileNavigation: normalizeMobileNavigation(parsed.mobileNavigation),
      }

      cachedPortalConfig = merged
      applyPortalConfigToDom(merged)
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged))
      } catch {
        /* ignore */
      }
      return merged
    }
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn('[portalConfigService] Erro ao carregar portal_config:', err)
    }
  }

  if (!cachedPortalConfig) {
    cachedPortalConfig = DEFAULT_PORTAL_CONFIG
    applyPortalConfigToDom(cachedPortalConfig)
  }

  return cachedPortalConfig
}

export async function savePortalConfig(
  config: PortalGlobalConfig,
): Promise<{ success: boolean; persistedInCloud: boolean }> {
  const merged: PortalGlobalConfig = {
    ...config,
    updated_at: new Date().toISOString(),
  }

  cachedPortalConfig = merged
  applyPortalConfigToDom(merged)

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged))
      window.dispatchEvent(new CustomEvent('portalConfigUpdated', { detail: merged }))
    } catch {
      /* ignore */
    }
  }

  const payload = {
    key: SETTING_KEY,
    value_text: JSON.stringify(merged),
    description: 'Configuração Avançada de Personalização do Portal (Admin Master)',
  }

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })

    await pb.collection('app_settings').update(existing.id, payload, { requestKey: null })
    return { success: true, persistedInCloud: true }
  } catch (err: any) {
    if (err?.status === 404) {
      try {
        await pb.collection('app_settings').create(payload, { requestKey: null })
        return { success: true, persistedInCloud: true }
      } catch (createErr) {
        console.warn('Erro ao criar portal_config:', createErr)
        return { success: true, persistedInCloud: false }
      }
    }
    console.warn('Erro ao salvar portal_config:', err)
    return { success: true, persistedInCloud: false }
  }
}

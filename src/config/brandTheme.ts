/**
 * Configuração central da identidade visual e variações sazonais da marca MudarCurso.
 *
 * MODO LANÇAMENTO / SAZONALIDADE:
 * Permite ativar uma variação sazonal sutil do glow da logo (ex.: tom rosa no lançamento de turmas
 * ou campanhas comemorativas), sem perder o padrão violeta e o fundo 100% transparente.
 *
 * COMO ATIVAR/DESATIVAR O MODO LANÇAMENTO:
 * 1. Para ativar manualmente: defina `activeCampaign: 'lancamento-turmas'` (ou `glowTone: 'pink'`).
 * 2. Para desativar: defina `activeCampaign: null` ou `glowTone: 'violet'` (ou 'default').
 * 3. Para programar por período: configure `startDate` e `endDate` (ISO YYYY-MM-DD). Dentro do período,
 *    o glow rosa será ativado automaticamente; fora dele, retorna ao tom violeta padrão.
 * 4. Para forçar via ambiente ou runtime: use `localStorage.getItem('mc_brand_glow_tone')` ou URL `?glow=pink`.
 */

export type BrandGlowTone = 'violet' | 'pink' | 'rosa' | 'default'

export interface SeasonalCampaignConfig {
  /** Identificador da campanha atual, ex: 'lancamento-turmas', 'black-friday', null */
  id: string | null
  /** Nome amigável para exibição interna e operação */
  name: string
  /** Tom do glow aplicado à logo: 'violet' (padrão) ou 'pink'/'rosa' (lançamento) */
  glowTone: 'violet' | 'pink'
  /** Ativação direta (manual). Quando true, ignora o período ou sobrepõe */
  enabled: boolean
  /** Data inicial opcional (ISO 'YYYY-MM-DD' ou 'YYYY-MM-DDTHH:mm:ss') */
  startDate?: string | null
  /** Data final opcional (ISO 'YYYY-MM-DD' ou 'YYYY-MM-DDTHH:mm:ss') */
  endDate?: string | null
  /** Descrição ou observações para o time de marketing / suporte */
  note?: string
}

/**
 * Configuração mestre atual de sazonalidade.
 * -> Para LIGAR o modo lançamento agora: mude enabled para true.
 * -> Para DESLIGAR: mude enabled para false.
 */
export const BRAND_SEASONAL_CONFIG: SeasonalCampaignConfig = {
  id: 'lancamento-turmas',
  name: 'Lançamento de Turmas & Formação Especial',
  // Tom rosa para eventos de lançamento, refinado e sutil (rgba(219,39,119,0.35))
  glowTone: 'pink',
  // Mantenha `enabled: false` para o padrão ser violeta clássico.
  // Alterne para `true` para ativar globalmente o glow rosa sazonal de lançamento.
  enabled: false,
  startDate: null,
  endDate: null,
  note: 'Variação sutil rosa no glow da logo oficial em períodos de abertura de turmas e matrículas.',
}

/**
 * Paletas de cores e sombras dos tons de glow suportados.
 */
export const BRAND_GLOW_STYLES = {
  violet: {
    name: 'Violeta Elétrico #7C3AED (Oficial)',
    key: 'violet' as const,
    hoverDropShadow: 'rgba(124, 58, 237, 0.45)',
    hoverFilterClass: 'hover:drop-shadow-[0_4px_16px_rgba(124,58,237,0.45)]',
    whiteVariantHoverClass: 'hover:drop-shadow-[0_4px_18px_rgba(255,255,255,0.6)]',
    iconDropShadowClass: 'drop-shadow-[0_2px_10px_rgba(124,58,237,0.4)]',
    squareHoverClass: 'hover:shadow-[0_4px_18px_rgba(124,58,237,0.35)]',
    stackedHoverClass: 'hover:shadow-[0_8px_24px_rgba(124,58,237,0.4)]',
    badgeTextClass: 'text-[#7C3AED] dark:text-[#C4B5FD]',
    borderClass: 'border-violet-200/80 dark:border-[#38316c]',
    animateEntranceClass: 'animate-brand-logo-fade-in',
  },
  pink: {
    name: 'Rosa Highlight #F472B6 (Sazonal)',
    key: 'pink' as const,
    hoverDropShadow: 'rgba(244, 114, 182, 0.45)',
    hoverFilterClass: 'hover:drop-shadow-[0_4px_16px_rgba(244,114,182,0.45)]',
    whiteVariantHoverClass: 'hover:drop-shadow-[0_4px_18px_rgba(244,114,182,0.6)]',
    iconDropShadowClass: 'drop-shadow-[0_2px_10px_rgba(244,114,182,0.4)]',
    squareHoverClass: 'hover:shadow-[0_4px_18px_rgba(244,114,182,0.35)]',
    stackedHoverClass: 'hover:shadow-[0_8px_24px_rgba(244,114,182,0.4)]',
    badgeTextClass: 'text-[#F472B6] dark:text-[#F472B6]',
    borderClass: 'border-pink-200/80 dark:border-pink-900/60',
    animateEntranceClass: 'animate-brand-logo-fade-in-pink',
  },
} as const

/**
 * Normaliza o valor de BrandGlowTone para 'violet' ou 'pink'.
 */
export function normalizeGlowTone(tone?: BrandGlowTone | string | null): 'violet' | 'pink' {
  if (!tone) return 'violet'
  const clean = tone.toLowerCase().trim()
  if (clean === 'pink' || clean === 'rosa') return 'pink'
  return 'violet'
}

/**
 * Identidade visual por trilha de aprendizagem oficial da Comunidade MudarCurso (v0.0.112 / v0.0.266):
 * - Marketing: #ec4899 / Poppins
 * - Informática: #6366f1 / Inter
 * - Redação: #f59e0b / Lato
 * - Concursos: #0ea5e9 / Montserrat
 * - Demais / Geral: #8b5cf6 / Quicksand
 */
export interface TrackTheme {
  id: string
  name: string
  color: string
  font: string
  fontFamilyCss: string
}

export const TRACK_THEMES: Record<string, TrackTheme> = {
  informatica: {
    id: 'informatica',
    name: 'Informática & Tecnologia',
    color: '#6366f1',
    font: 'Inter',
    fontFamilyCss: "'Inter', sans-serif",
  },
  marketing: {
    id: 'marketing',
    name: 'Marketing Digital',
    color: '#ec4899',
    font: 'Poppins',
    fontFamilyCss: "'Poppins', sans-serif",
  },
  redacao: {
    id: 'redacao',
    name: 'Redação & Comunicação',
    color: '#f59e0b',
    font: 'Lato',
    fontFamilyCss: "'Lato', sans-serif",
  },
  concursos: {
    id: 'concursos',
    name: 'Concursos Públicos',
    color: '#0ea5e9',
    font: 'Montserrat',
    fontFamilyCss: "'Montserrat', sans-serif",
  },
  demais: {
    id: 'demais',
    name: 'Metodologia & Geral',
    color: '#8b5cf6',
    font: 'Quicksand',
    fontFamilyCss: "'Quicksand', sans-serif",
  },
}

export function getTrackTheme(trackNameOrSlug?: string): TrackTheme {
  if (!trackNameOrSlug) return TRACK_THEMES.demais
  const clean = trackNameOrSlug
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  if (
    clean.includes('info') ||
    clean.includes('computador') ||
    clean.includes('digital') ||
    clean.includes('excel')
  ) {
    return TRACK_THEMES.informatica
  }
  if (clean.includes('market') || clean.includes('venda') || clean.includes('copy')) {
    return TRACK_THEMES.marketing
  }
  if (
    clean.includes('redac') ||
    clean.includes('comunic') ||
    clean.includes('texto') ||
    clean.includes('escrita')
  ) {
    return TRACK_THEMES.redacao
  }
  if (
    clean.includes('concurso') ||
    clean.includes('serpro') ||
    clean.includes('edital') ||
    clean.includes('simulado')
  ) {
    return TRACK_THEMES.concursos
  }
  return TRACK_THEMES.demais
}

/**
 * Resolve se o modo sazonal está ativo com base em:
 * 1. Override explícito passado por prop (se houver)
 * 2. Parâmetro de URL (?glow=pink ou ?lancamento=1)
 * 3. LocalStorage operacional ('mc_brand_glow_tone')
 * 4. Configuração central BRAND_SEASONAL_CONFIG (enabled e/ou período de datas)
 */
export function resolveActiveBrandGlow(explicitTone?: BrandGlowTone | null): 'violet' | 'pink' {
  if (explicitTone && explicitTone !== 'default') {
    return normalizeGlowTone(explicitTone)
  }

  // Permite preview operacional rápido via querystring ou localStorage
  if (typeof window !== 'undefined') {
    try {
      const urlParams = new URLSearchParams(window.location.search)
      const glowParam = urlParams.get('glow') || urlParams.get('brand_glow')
      if (glowParam) {
        return normalizeGlowTone(glowParam)
      }
      if (urlParams.get('lancamento') === '1' || urlParams.get('launch') === 'true') {
        return 'pink'
      }

      const storedTone = window.localStorage.getItem('mc_brand_glow_tone')
      if (storedTone) {
        return normalizeGlowTone(storedTone)
      }
    } catch {
      // safe fallback em SSR ou contexto restrito
    }
  }

  // Verifica configuração central
  if (BRAND_SEASONAL_CONFIG.enabled) {
    return BRAND_SEASONAL_CONFIG.glowTone
  }

  // Se houver datas de início e fim programadas
  if (BRAND_SEASONAL_CONFIG.startDate || BRAND_SEASONAL_CONFIG.endDate) {
    const now = new Date()
    const start = BRAND_SEASONAL_CONFIG.startDate ? new Date(BRAND_SEASONAL_CONFIG.startDate) : null
    const end = BRAND_SEASONAL_CONFIG.endDate ? new Date(BRAND_SEASONAL_CONFIG.endDate) : null

    const afterStart = !start || now >= start
    const beforeEnd = !end || now <= end

    if (afterStart && beforeEnd) {
      return BRAND_SEASONAL_CONFIG.glowTone
    }
  }

  return 'violet'
}

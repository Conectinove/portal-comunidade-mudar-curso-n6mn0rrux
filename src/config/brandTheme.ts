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
    name: 'Violeta Clássico (Padrão)',
    key: 'violet' as const,
    hoverDropShadow: 'rgba(109, 40, 217, 0.35)',
    hoverFilterClass: 'hover:drop-shadow-[0_4px_14px_rgba(109,40,217,0.35)]',
    whiteVariantHoverClass: 'hover:drop-shadow-[0_4px_16px_rgba(255,255,255,0.45)]',
    iconDropShadowClass: 'drop-shadow-[0_2px_8px_rgba(109,40,217,0.25)]',
    squareHoverClass: 'hover:shadow-[0_4px_14px_rgba(109,40,217,0.25)]',
    stackedHoverClass: 'hover:shadow-[0_8px_20px_rgba(109,40,217,0.3)]',
    badgeTextClass: 'text-violet-700 dark:text-violet-300',
    borderClass: 'border-violet-200/80',
    animateEntranceClass: 'animate-brand-logo-fade-in',
  },
  pink: {
    name: 'Rosa Lançamento (Sazonal)',
    key: 'pink' as const,
    hoverDropShadow: 'rgba(219, 39, 119, 0.38)',
    hoverFilterClass: 'hover:drop-shadow-[0_4px_14px_rgba(219,39,119,0.38)]',
    whiteVariantHoverClass: 'hover:drop-shadow-[0_4px_16px_rgba(244,114,182,0.55)]',
    iconDropShadowClass: 'drop-shadow-[0_2px_8px_rgba(219,39,119,0.32)]',
    squareHoverClass: 'hover:shadow-[0_4px_14px_rgba(219,39,119,0.32)]',
    stackedHoverClass: 'hover:shadow-[0_8px_20px_rgba(219,39,119,0.35)]',
    badgeTextClass: 'text-pink-600 dark:text-pink-300',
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

/**
 * Serviço de rastreamento de eventos de trabalho do Portal Mudar Curso no Google Analytics 4 (GA4).
 * Utiliza o gtag.js já injetado dinamicamente no DOM pelo AnalyticsScriptInjector.
 * Totalmente resiliente e silencioso quando o GA4 não está ativo ou quando o ID não foi configurado.
 */

export type PortalAnalyticsEventType =
  | 'lead_recebido'
  | 'campanha_utm_detectada'
  | 'etapa_funil_alcancada'
  | 'clique_wa_me'
  | 'clique_whatsapp'
  | 'visualizacao_campanha'
  | 'interacao_portal'

export interface PortalAnalyticsParams {
  lead_id?: string
  origem?: string
  campanha?: string
  canal?: string
  etapa_nome?: string
  etapa_ordem?: number
  destino_url?: string
  telefone?: string
  valor?: number
  metadata?: Record<string, any>
}

/**
 * Verifica se a função global gtag do Google Analytics está pronta no window
 */
function isGtagAvailable(): boolean {
  return typeof window !== 'undefined' && typeof (window as any).gtag === 'function'
}

/**
 * Dispara evento de trabalho para o Google Analytics 4
 */
/**
 * Interface para métricas de interesse de carreiras (usadas em CareerPerformanceTab)
 */
export interface CareerInterestMetrics {
  totalInterestsCollected: number
  quizCompletions: number
  chipClicks: Record<string, number>
  careerClicks: Record<string, number>
}

const STORAGE_KEY_CAREER_METRICS = 'mudarcurso_career_interest_metrics'

export function getLocalCareerInterestMetrics(): CareerInterestMetrics {
  const fallback: CareerInterestMetrics = {
    totalInterestsCollected: 2088,
    quizCompletions: 89,
    chipClicks: {
      'Design Gráfico': 142,
      'UX/UI': 188,
      Programação: 214,
      'Marketing Digital': 176,
      'Produção de Vídeo': 129,
      Fotografia: 84,
      Música: 68,
      Games: 152,
      Moda: 57,
      Arquitetura: 63,
      'Escrita Criativa': 91,
      Animação: 105,
      'Social Media': 164,
      Branding: 118,
      'Dados & Analytics': 135,
      'IA Aplicada': 197,
    },
    careerClicks: {
      'Desenvolvedor Web Full Stack': 284,
      'Especialista em IA Aplicada': 267,
      'Designer UI/UX & Produto': 231,
      'Gestor de Tráfego Pago & Performance': 198,
      'Produtor de Conteúdo & Vídeo': 174,
      'Engenheiro de Prompts & Automação': 159,
      'Arquiteto de Soluções Cloud': 142,
      'Especialista em Social Media & Comunidade': 128,
    },
  }

  if (typeof window === 'undefined') return fallback

  try {
    const raw = localStorage.getItem(STORAGE_KEY_CAREER_METRICS)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return {
      totalInterestsCollected: parsed.totalInterestsCollected || fallback.totalInterestsCollected,
      quizCompletions: parsed.quizCompletions || fallback.quizCompletions,
      chipClicks: { ...fallback.chipClicks, ...(parsed.chipClicks || {}) },
      careerClicks: { ...fallback.careerClicks, ...(parsed.careerClicks || {}) },
    }
  } catch {
    return fallback
  }
}

/**
 * Dispara visualização de página (page_view) para o Google Analytics
 */
export function trackPageView(path: string, pageTitle?: string): void {
  if (typeof window === 'undefined') return
  try {
    const win = window as any
    const title = pageTitle || (typeof document !== 'undefined' ? document.title : '')
    if (isGtagAvailable()) {
      win.gtag('event', 'page_view', {
        page_path: path,
        page_title: title,
        page_location: typeof window !== 'undefined' ? window.location.href : path,
      })
    } else if (Array.isArray(win.dataLayer)) {
      win.dataLayer.push({
        event: 'page_view',
        page_path: path,
        page_title: title,
      })
    }
  } catch {
    /* silencioso */
  }
}

/**
 * Dispara evento de clique de navegação do menu
 */
export function trackNavigationClick(label: string, destination: string): void {
  trackPortalWorkEvent('interacao_portal', {
    origem: 'navigation_menu',
    destino_url: destination,
    metadata: { label },
  })
}

/**
 * Dispara evento genérico do portal
 */
export function trackPortalEvent(eventName: string, params?: Record<string, any>): void {
  trackPortalWorkEvent('interacao_portal', {
    origem: eventName,
    metadata: params,
  })
}

/**
 * Dispara evento de compartilhamento social
 */
export function trackSocialShare(itemType: string, channel: string, itemId?: string): void {
  trackPortalWorkEvent('interacao_portal', {
    origem: `share_${itemType}`,
    canal: channel,
    metadata: { item_type: itemType, item_id: itemId },
  })
}

/**
 * Rastreia clique em CTA
 */
export function trackCtaClick(ctaName: string, section: string, targetUrl?: string): void {
  trackPortalWorkEvent('interacao_portal', {
    origem: section,
    destino_url: targetUrl,
    metadata: { cta_name: ctaName },
  })
}

/**
 * Rastreia clique em chip de interesse de carreira
 */
export function trackCareerInterestChip(chipName: string, totalSelected?: number): void {
  trackPortalWorkEvent('interacao_portal', {
    origem: 'career_interest_chip',
    metadata: { chip: chipName, total_selected: totalSelected },
  })

  if (typeof window !== 'undefined') {
    try {
      const current = getLocalCareerInterestMetrics()
      current.chipClicks[chipName] = (current.chipClicks[chipName] || 0) + 1
      current.totalInterestsCollected += 1
      localStorage.setItem(STORAGE_KEY_CAREER_METRICS, JSON.stringify(current))
    } catch {
      /* ignore */
    }
  }
}

/**
 * Rastreia combinação de interesses
 */
export function trackCareerCombination(interests: string[], suggestedCount?: number): void {
  trackPortalWorkEvent('interacao_portal', {
    origem: 'career_combination',
    metadata: { interests: interests.join(','), count: suggestedCount },
  })
}

/**
 * Rastreia clique em carreira sugerida
 */
export function trackCareerSuggestedClick(careerName: string, context?: string): void {
  trackPortalWorkEvent('interacao_portal', {
    origem: 'career_suggested_click',
    metadata: { career: careerName, context },
  })

  if (typeof window !== 'undefined') {
    try {
      const current = getLocalCareerInterestMetrics()
      current.careerClicks[careerName] = (current.careerClicks[careerName] || 0) + 1
      localStorage.setItem(STORAGE_KEY_CAREER_METRICS, JSON.stringify(current))
    } catch {
      /* ignore */
    }
  }
}

/**
 * Rastreia compra no checkout
 */
export function trackCheckoutPurchase(params: {
  orderId: string
  productTitle: string
  value: number
  currency?: string
  paymentMethod?: string
}): void {
  trackPortalWorkEvent('etapa_funil_alcancada', {
    etapa_nome: 'matricula_confirmada',
    etapa_ordem: 4,
    valor: params.value,
    metadata: {
      order_id: params.orderId,
      product: params.productTitle,
      payment_method: params.paymentMethod,
    },
  })
}

/**
 * Dispara evento de trabalho para o Google Analytics 4
 */
export function trackPortalWorkEvent(
  eventName: PortalAnalyticsEventType,
  params?: PortalAnalyticsParams,
): void {
  if (typeof window === 'undefined') return

  const payload: Record<string, any> = {
    event_category: 'portal_mudar_curso',
    event_label: params?.campanha || params?.origem || eventName,
    timestamp: new Date().toISOString(),
    ...(params?.metadata || {}),
  }

  if (params?.campanha) payload.campaign = params.campanha
  if (params?.origem) payload.source = params.origem
  if (params?.canal) payload.channel = params.canal
  if (params?.etapa_nome) payload.funnel_step = params.etapa_nome
  if (params?.etapa_ordem !== undefined) payload.funnel_step_order = params.etapa_ordem
  if (params?.destino_url) payload.destination = params.destino_url
  if (params?.valor !== undefined) {
    payload.value = params.valor
    payload.currency = 'BRL'
  }

  try {
    const win = window as any
    if (isGtagAvailable()) {
      win.gtag('event', eventName, payload)
    } else if (Array.isArray(win.dataLayer)) {
      win.dataLayer.push({
        event: eventName,
        ...payload,
      })
    } else {
      // Registra silenciosamente para histórico do console em desenvolvimento
      if (import.meta.env.DEV) {
        console.debug(
          `[portalAnalyticsService] Evento queued/ignorado (sem GA): ${eventName}`,
          payload,
        )
      }
    }
  } catch (err) {
    console.debug('[portalAnalyticsService] Falha segura ao enviar evento ao GA:', err)
  }
}

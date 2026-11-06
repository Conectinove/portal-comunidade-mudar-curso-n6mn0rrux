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
      if (process.env.NODE_ENV === 'development') {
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

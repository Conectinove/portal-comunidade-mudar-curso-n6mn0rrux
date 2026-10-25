/**
 * Ponte entre os eventos da Central de Posts / Monetização e o Google Analytics 4 (GA4).
 * Lê o Measurement ID configurado na Edição Avançada do Portal (portal_config.analytics.ga_measurement_id),
 * garante injeção única e segura do script do gtag.js, e enfileira eventos caso o script ainda esteja carregando.
 */
import { getPortalConfig, applyGoogleAnalytics } from '@/services/portalConfigService'

export type CentralGaEventType =
  | 'view_post'
  | 'read_complete'
  | 'like'
  | 'comment'
  | 'share'
  | 'click_ad'
  | 'click_product'
  | 'checkout_open'
  | 'checkout_purchase'

export interface CentralGaEventParams {
  postId?: string
  postTitle?: string
  channel?: string // ex: whatsapp, whatsapp_business, reddit, pinterest, instagram, tiktok, email, facebook, threads, twitter, linkedin, telegram, copy_link
  source?: 'feed' | 'direct' | string
  productTitle?: string
  productPrice?: number
  currency?: string
  value?: number
  partnerName?: string
  targetUrl?: string
  scrollDepth?: number
  metadata?: Record<string, any>
}

let gaInitialized = false
let activeMeasurementId: string | null = null
const pendingQueue: Array<{ event: CentralGaEventType; params?: CentralGaEventParams }> = []

/**
 * Retorna se o gtag está disponível globalmente no window
 */
function isGtagReady(): boolean {
  return typeof window !== 'undefined' && typeof (window as any).gtag === 'function'
}

/**
 * Garante que o GA4 esteja inicializado com o Measurement ID da Edição Avançada
 */
export async function initCentralGaBridge(): Promise<string | null> {
  if (typeof window === 'undefined') return null

  try {
    const config = await getPortalConfig()
    const id = config.analytics?.ga_measurement_id?.trim() || ''
    const enabled = config.analytics?.enabled ?? true

    if (id && id.startsWith('G-') && enabled) {
      activeMeasurementId = id
      applyGoogleAnalytics(id, true)
      gaInitialized = true
      flushPendingQueue()
      return id
    }
  } catch (err) {
    console.warn('[centralGaBridge] Erro ao carregar portalConfig para GA:', err)
  }

  return null
}

/**
 * Processa a fila de eventos acumulados antes do carregamento do gtag
 */
function flushPendingQueue() {
  if (!isGtagReady()) return
  while (pendingQueue.length > 0) {
    const item = pendingQueue.shift()
    if (item) {
      sendGtagEvent(item.event, item.params)
    }
  }
}

/**
 * Dispara efetivamente o evento no gtag
 */
function sendGtagEvent(event: CentralGaEventType, params?: CentralGaEventParams) {
  if (typeof window === 'undefined') return

  const win = window as any
  const payload: Record<string, any> = {
    post_id: params?.postId,
    post_title: params?.postTitle,
    source: params?.source,
    ...(params?.metadata || {}),
  }

  // Parâmetros específicos por tipo
  if (event === 'share') {
    payload.method = params?.channel || 'direct'
    payload.content_type = 'central_post'
    payload.item_id = params?.postId
  } else if (event === 'read_complete') {
    payload.scroll_depth = params?.scrollDepth || 100
  } else if (event === 'click_ad') {
    payload.partner_name = params?.partnerName
    payload.target_url = params?.targetUrl
  } else if (event === 'click_product') {
    payload.item_name = params?.productTitle
    payload.price = params?.productPrice
    payload.currency = params?.currency || 'BRL'
    payload.value = params?.value || params?.productPrice
  } else if (event === 'checkout_open') {
    payload.item_name = params?.productTitle
    payload.price = params?.productPrice
    payload.currency = params?.currency || 'BRL'
    payload.value = params?.value || params?.productPrice
  } else if (event === 'checkout_purchase') {
    payload.item_name = params?.productTitle
    payload.price = params?.productPrice
    payload.currency = params?.currency || 'BRL'
    payload.value = params?.value || params?.productPrice
    payload.payment_method = params?.metadata?.payment_method
  }

  try {
    if (typeof win.gtag === 'function') {
      win.gtag('event', event, payload)
    } else if (Array.isArray(win.dataLayer)) {
      win.dataLayer.push({
        event,
        ...payload,
      })
    }
  } catch (err) {
    console.warn('[centralGaBridge] Erro ao disparar gtag:', err)
  }
}

/**
 * Função pública segura para rastrear eventos de post e monetização no GA4
 */
export async function trackCentralGaEvent(
  event: CentralGaEventType,
  params?: CentralGaEventParams,
): Promise<void> {
  if (typeof window === 'undefined') return

  if (!gaInitialized) {
    await initCentralGaBridge()
  }

  if (isGtagReady()) {
    sendGtagEvent(event, params)
  } else {
    // Enfileira de forma segura
    pendingQueue.push({ event, params })
    // Tenta descarregar nos próximos 2 segundos caso o script termine de carregar
    setTimeout(flushPendingQueue, 500)
    setTimeout(flushPendingQueue, 2000)
  }
}

/**
 * Serviço de rastreamento de cliques em links wa.me/556984129320
 * Grava registros na coleção wa_link_clicks do PocketBase
 * Falhas de gravação NUNCA impedem a navegação do usuário.
 */
import pb from '@/lib/pocketbase/client'

export const TARGET_WA_LINK = 'https://wa.me/556984129320'
export const TARGET_WA_NUMBER = '556984129320'

export interface WaLinkClickRecord {
  id: string
  user?: string
  target_url: string
  origin_path: string
  referrer?: string
  user_agent?: string
  metadata?: Record<string, unknown>
  created: string
}

export interface WaLinkClicksSummary {
  totalClicks: number
  uniqueUsers: number
  lastClickAt: string | null
  clicksByOrigin: Record<string, number>
}

/**
 * Verifica se a URL alvo é um link para o WhatsApp oficial 556984129320
 */
export function isTargetWaLink(url: string | null | undefined): boolean {
  if (!url) return false
  const clean = String(url).toLowerCase().trim()
  return (
    clean.includes('wa.me/556984129320') ||
    clean.includes('wa.me/55698412-9320') ||
    clean.includes('whatsapp.com/send?phone=556984129320') ||
    clean.includes('api.whatsapp.com/send/?phone=556984129320') ||
    clean.includes('phone=556984129320')
  )
}

/**
 * Registra o clique na coleção wa_link_clicks.
 * Totalmente seguro: em caso de erro no backend ou coleção não encontrada,
 * silencia a falha e registra aviso em console.
 */
export async function trackWaLinkClick(
  targetUrl: string = TARGET_WA_LINK,
  originPath?: string,
): Promise<boolean> {
  const currentPath =
    originPath ||
    (typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/')

  const userId = pb.authStore.record?.id || pb.authStore.model?.id || undefined

  try {
    // Disparar evento de clique WhatsApp para o Google Analytics
    import('@/services/portalAnalyticsService')
      .then(({ trackPortalWorkEvent }) => {
        trackPortalWorkEvent('clique_wa_me', {
          destino_url: targetUrl,
          origem: currentPath,
          telefone: TARGET_WA_NUMBER,
          canal: 'whatsapp',
        })
      })
      .catch(() => {})

    // 1. Tentar gravar na coleção dedicada wa_link_clicks
    await pb.collection('wa_link_clicks').create({
      user: userId || null,
      target_url: targetUrl,
      origin_path: currentPath,
      referrer: typeof document !== 'undefined' ? document.referrer || '' : '',
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 200) : '',
      metadata: {
        timestamp: new Date().toISOString(),
        client_time: Date.now(),
      },
    })
    return true
  } catch (err: unknown) {
    // Fallback: se wa_link_clicks não aceitar o registro, tentar registrar em engagement_events
    try {
      await pb.collection('engagement_events').create({
        user: userId || null,
        event_type: 'wa_link_click',
        source: currentPath,
        details: JSON.stringify({
          target_url: targetUrl,
          phone: TARGET_WA_NUMBER,
          clicked_at: new Date().toISOString(),
        }),
      })
      return true
    } catch (_) {
      // Falha totalmente tolerada para não bloquear o usuário
      console.warn('[WaLinkTracker] Falha ao registrar clique (navegação mantida):', err)
      return false
    }
  }
}

/**
 * Carrega o total de cliques gravados para o card de métricas administrativas
 */
export async function getWaLinkClicksSummary(): Promise<WaLinkClicksSummary> {
  let totalClicks = 0
  const uniqueUsersSet = new Set<string>()
  let lastClickAt: string | null = null
  const clicksByOrigin: Record<string, number> = {}

  // Tenta ler de wa_link_clicks primeiro
  try {
    const records = await pb.collection('wa_link_clicks').getFullList<WaLinkClickRecord>({
      sort: '-created',
      batch: 500,
    })

    totalClicks = records.length
    records.forEach((rec) => {
      if (rec.user) uniqueUsersSet.add(rec.user)
      if (!lastClickAt && rec.created) lastClickAt = rec.created
      const origin = rec.origin_path || '/'
      clicksByOrigin[origin] = (clicksByOrigin[origin] || 0) + 1
    })

    return {
      totalClicks,
      uniqueUsers: uniqueUsersSet.size,
      lastClickAt,
      clicksByOrigin,
    }
  } catch (_) {
    // Fallback: contar de engagement_events se wa_link_clicks falhar
    try {
      const fallbackList = await pb.collection('engagement_events').getFullList({
        filter: 'event_type = "wa_link_click"',
        sort: '-created',
        batch: 500,
      })
      totalClicks = fallbackList.length
      fallbackList.forEach((rec: any) => {
        if (rec.user) uniqueUsersSet.add(rec.user)
        if (!lastClickAt && rec.created) lastClickAt = rec.created
        const origin = rec.source || '/'
        clicksByOrigin[origin] = (clicksByOrigin[origin] || 0) + 1
      })
    } catch {
      /* intentionally ignored */
    }

    return {
      totalClicks,
      uniqueUsers: uniqueUsersSet.size,
      lastClickAt,
      clicksByOrigin,
    }
  }
}

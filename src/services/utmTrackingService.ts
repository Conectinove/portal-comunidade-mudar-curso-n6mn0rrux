import pb from '@/lib/pocketbase/client'

export interface UtmCampaignMetrics {
  campaign: string
  source: string
  medium: string
  visits: number
  leads: number
  conversions: number
  conversionRate: number
  lastActivity: string
}

const STORAGE_KEY_FIRST_UTM = 'mudarcurso_utm_first_touch'
const STORAGE_KEY_LAST_UTM = 'mudarcurso_utm_last_touch'
const SESSION_FLAG_VISIT_RECORDED = 'mudarcurso_utm_visit_recorded'

export interface CapturedUtmParams {
  utm_source: string
  utm_medium: string
  utm_campaign: string
  utm_content?: string
  utm_term?: string
  captured_at: string
}

/**
 * Lê parâmetros UTM da URL atual
 */
export function getUtmFromUrl(): CapturedUtmParams | null {
  if (typeof window === 'undefined') return null
  try {
    const params = new URLSearchParams(window.location.search)
    const source = params.get('utm_source') || ''
    const medium = params.get('utm_medium') || ''
    const campaign = params.get('utm_campaign') || ''
    const content = params.get('utm_content') || ''
    const term = params.get('utm_term') || ''

    if (!source && !campaign && !medium) {
      return null
    }

    return {
      utm_source: source,
      utm_medium: medium,
      utm_campaign: campaign,
      utm_content: content,
      utm_term: term,
      captured_at: new Date().toISOString(),
    }
  } catch {
    return null
  }
}

/**
 * Salva e propaga parâmetros UTM no localStorage e registra visita em utm_links
 */
export async function trackUtmEntry(): Promise<void> {
  if (typeof window === 'undefined') return

  const utm = getUtmFromUrl()
  if (!utm) return

  try {
    // 1. Armazenar First Touch se não existir
    const firstTouch = localStorage.getItem(STORAGE_KEY_FIRST_UTM)
    if (!firstTouch) {
      localStorage.setItem(STORAGE_KEY_FIRST_UTM, JSON.stringify(utm))
    }
    // Sempre atualizar Last Touch
    localStorage.setItem(STORAGE_KEY_LAST_UTM, JSON.stringify(utm))

    // Notificar Google Analytics sobre a detecção de campanha UTM ativa
    import('@/services/portalAnalyticsService')
      .then(({ trackPortalWorkEvent }) => {
        trackPortalWorkEvent('campanha_utm_detectada', {
          campanha: utm.utm_campaign,
          canal: utm.utm_source,
          origem: utm.utm_medium,
          metadata: {
            content: utm.utm_content,
            term: utm.utm_term,
          },
        })
      })
      .catch(() => {})

    // 2. Gravar visita na coleção utm_links (evitar múltiplos registros na mesma sessão para a mesma URL)
    const sessionKey = `${SESSION_FLAG_VISIT_RECORDED}_${utm.utm_campaign || utm.utm_source}`
    if (sessionStorage.getItem(sessionKey)) {
      return
    }

    const currentPath = window.location.pathname + window.location.search
    const destinationUrl = window.location.origin + window.location.pathname

    // Verifica se já existe um registro para esta campanha na coleção utm_links
    let utmLinkRecord: any = null
    try {
      const filter = `campaign = "${utm.utm_campaign.replace(/"/g, '\\"')}" && source = "${utm.utm_source.replace(/"/g, '\\"')}"`
      utmLinkRecord = await pb
        .collection('utm_links')
        .getFirstListItem(filter, { requestKey: null })
    } catch {
      utmLinkRecord = null
    }

    if (utmLinkRecord) {
      // Incrementa cliques/visitas
      const newClicks = (Number(utmLinkRecord.clicks) || 0) + 1
      await pb.collection('utm_links').update(
        utmLinkRecord.id,
        {
          clicks: newClicks,
          last_clicked_at: new Date().toISOString(),
        },
        { requestKey: null },
      )
    } else {
      // Cria novo registro de link UTM
      const code = `utm_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`
      await pb.collection('utm_links').create(
        {
          code,
          campaign: utm.utm_campaign || 'geral',
          source: utm.utm_source || 'direto',
          medium: utm.utm_medium || 'web',
          content: utm.utm_content || '',
          destination_url: destinationUrl,
          clicks: 1,
          conversions: 0,
          active: true,
          last_clicked_at: new Date().toISOString(),
        },
        { requestKey: null },
      )
    }

    // Registra evento em central_post_events para telemetria de tráfego
    try {
      await pb.collection('central_post_events').create(
        {
          post: '',
          event_type: 'view',
          channel: utm.utm_source || 'utm',
          source: utm.utm_campaign || 'campanha',
          metadata: {
            utm_source: utm.utm_source,
            utm_medium: utm.utm_medium,
            utm_campaign: utm.utm_campaign,
            utm_content: utm.utm_content,
            path: currentPath,
          },
        },
        { requestKey: null },
      )
    } catch {
      /* ignore */
    }

    sessionStorage.setItem(sessionKey, '1')
  } catch (err) {
    console.debug('[utmTrackingService] Falha ao registrar entrada UTM:', err)
  }
}

/**
 * Registra conversão (lead ou matrícula) associada à campanha UTM salva
 */
export async function trackUtmConversion(type: 'lead' | 'matricula' = 'lead'): Promise<void> {
  if (typeof window === 'undefined') return
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY_LAST_UTM) || localStorage.getItem(STORAGE_KEY_FIRST_UTM)
    if (!raw) return
    const utm: CapturedUtmParams = JSON.parse(raw)
    if (!utm.utm_campaign && !utm.utm_source) return

    const filter = `campaign = "${(utm.utm_campaign || '').replace(/"/g, '\\"')}" && source = "${(utm.utm_source || '').replace(/"/g, '\\"')}"`
    const rec = await pb.collection('utm_links').getFirstListItem(filter, { requestKey: null })
    if (rec) {
      const newConversions = (Number(rec.conversions) || 0) + 1
      await pb.collection('utm_links').update(
        rec.id,
        {
          conversions: newConversions,
        },
        { requestKey: null },
      )
    }
  } catch {
    /* ignore */
  }
}

/**
 * Obtém dados de campanhas nos últimos 30 dias com visitas, leads/cadastros e taxa de conversão real
 */
export async function getCampaignsReport(): Promise<UtmCampaignMetrics[]> {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

    // 1. Buscar links UTM existentes
    const utmRecords = await pb
      .collection('utm_links')
      .getFullList({
        sort: '-clicks',
        requestKey: null,
      })
      .catch(() => [])

    // 2. Buscar leads criados nos últimos 30 dias para correlacionar campanhas
    const leadsRecords = await pb
      .collection('crm_leads')
      .getFullList({
        filter: `created >= "${thirtyDaysAgo}"`,
        sort: '-created',
        requestKey: null,
      })
      .catch(() => [])

    const campaignMap: Record<string, UtmCampaignMetrics> = {}

    // Preenche com dados de utm_links
    for (const rec of utmRecords as any[]) {
      const camp = rec.campaign || 'geral'
      const key = `${camp}__${rec.source || ''}`
      const visits = Number(rec.clicks) || 0
      const conversions = Number(rec.conversions) || 0

      campaignMap[key] = {
        campaign: camp,
        source: rec.source || 'direto',
        medium: rec.medium || 'web',
        visits,
        leads: 0,
        conversions,
        conversionRate: visits > 0 ? Number(((conversions / visits) * 100).toFixed(1)) : 0,
        lastActivity: rec.last_clicked_at || rec.updated || rec.created,
      }
    }

    // Contabiliza leads de crm_leads associados à campanha
    for (const lead of leadsRecords as any[]) {
      const notas = String(lead.notas || '')
      let foundCamp = ''

      const match = notas.match(/Campanha:\s*([^|\n]+)/i)
      if (match && match[1]) {
        foundCamp = match[1].trim()
      }

      if (foundCamp) {
        let matchedKey = Object.keys(campaignMap).find((k) =>
          k.toLowerCase().startsWith(`${foundCamp.toLowerCase()}__`),
        )

        if (!matchedKey) {
          matchedKey = `${foundCamp}__crm`
          campaignMap[matchedKey] = {
            campaign: foundCamp,
            source: lead.origem_canal || 'CRM',
            medium: 'webhook',
            visits: 1,
            leads: 1,
            conversions: 1,
            conversionRate: 100,
            lastActivity: lead.created,
          }
        } else {
          campaignMap[matchedKey].leads += 1
          campaignMap[matchedKey].conversions += 1
          if (campaignMap[matchedKey].visits < campaignMap[matchedKey].leads) {
            campaignMap[matchedKey].visits = campaignMap[matchedKey].leads
          }
          const v = campaignMap[matchedKey].visits
          const c = campaignMap[matchedKey].conversions
          campaignMap[matchedKey].conversionRate = v > 0 ? Number(((c / v) * 100).toFixed(1)) : 0
        }
      }
    }

    const list = Object.values(campaignMap)
    // Ordena por visitas desc
    list.sort((a, b) => b.visits - a.visits)
    return list
  } catch (err) {
    console.error('[utmTrackingService] Erro ao carregar relatório de campanhas:', err)
    return []
  }
}

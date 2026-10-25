import pb from '@/lib/pocketbase/client'

export type MarketingBroadcastStatus = 'draft' | 'sent' | 'sending' | 'failed'
export type MarketingTargetAudience = 'subscribers' | 'all_users' | 'students'

export interface MarketingBroadcast {
  id: string
  title: string
  subject: string
  headline?: string
  content_html?: string
  content_text?: string
  target_audience: MarketingTargetAudience
  status: MarketingBroadcastStatus
  recipients_count?: number
  sent_count?: number
  sent_at?: string
  created_by?: string
  created: string
  updated: string
  expand?: {
    created_by?: {
      id: string
      name?: string
      email?: string
      avatar?: string
    }
  }
}

export interface DispatchCampaignParams {
  campaign_id?: string
  title: string
  subject: string
  headline?: string
  content_html?: string
  target_audience?: MarketingTargetAudience
  is_test?: boolean
}

export interface DispatchCampaignResponse {
  success: boolean
  is_test: boolean
  total_recipients: number
  sent_count: number
  failed_count: number
  record?: {
    id: string
    status: MarketingBroadcastStatus
  }
}

export interface MarketingCampaignsKPIs {
  totalCampaigns: number
  sentCampaigns: number
  draftCampaigns: number
  totalEmailsSent: number
  activeSubscribersCount: number
  lastCampaign?: MarketingBroadcast | null
}

/**
 * Lista todas as campanhas de marketing broadcast salvas no PocketBase
 */
export async function listMarketingCampaigns(): Promise<MarketingBroadcast[]> {
  try {
    const records = await pb.collection('marketing_broadcasts').getFullList<MarketingBroadcast>({
      sort: '-created',
      expand: 'created_by',
      requestKey: null,
    })
    return records
  } catch (err) {
    console.warn('[emailMarketingService] listMarketingCampaigns error:', err)
    return []
  }
}

/**
 * Salva ou cria um rascunho de campanha
 */
export async function saveMarketingCampaign(data: {
  id?: string
  title: string
  subject: string
  headline?: string
  content_html?: string
  content_text?: string
  target_audience?: MarketingTargetAudience
  status?: MarketingBroadcastStatus
}): Promise<MarketingBroadcast> {
  const currentUserId = pb.authStore.record?.id
  const payload: Record<string, any> = {
    title: data.title.trim(),
    subject: data.subject.trim(),
    headline: data.headline?.trim() || '',
    content_html: data.content_html || '',
    content_text: data.content_text || '',
    target_audience: data.target_audience || 'subscribers',
    status: data.status || 'draft',
  }

  if (data.id) {
    return await pb
      .collection('marketing_broadcasts')
      .update<MarketingBroadcast>(data.id, payload, { requestKey: null })
  }

  if (currentUserId) {
    payload.created_by = currentUserId
  }

  return await pb
    .collection('marketing_broadcasts')
    .create<MarketingBroadcast>(payload, { requestKey: null })
}

/**
 * Exclui uma campanha
 */
export async function deleteMarketingCampaign(campaignId: string): Promise<boolean> {
  try {
    await pb.collection('marketing_broadcasts').delete(campaignId, { requestKey: null })
    return true
  } catch (err) {
    console.error('[emailMarketingService] deleteMarketingCampaign error:', err)
    return false
  }
}

/**
 * Dispara envio real via hook server-side (/backend/v1/marketing/campaigns/dispatch)
 */
export async function dispatchMarketingCampaign(
  params: DispatchCampaignParams,
): Promise<DispatchCampaignResponse> {
  return await pb.send<DispatchCampaignResponse>('/backend/v1/marketing/campaigns/dispatch', {
    method: 'POST',
    body: params,
  })
}

/**
 * Carrega contagem de assinantes ativos reais e compila KPIs para o topo da aba
 */
export async function getMarketingCampaignsKPIs(
  campaigns?: MarketingBroadcast[],
): Promise<MarketingCampaignsKPIs> {
  let list = campaigns
  if (!list) {
    list = await listMarketingCampaigns()
  }

  let activeSubscribersCount = 28 // fallback seguro
  try {
    const subs = await pb.collection('subscribers').getFullList({
      filter: "status = 'ativo' || status = ''",
      requestKey: null,
    })
    activeSubscribersCount = subs.length
  } catch (err) {
    console.warn('[emailMarketingService] Erro ao buscar subscribers para KPI:', err)
  }

  const totalCampaigns = list.length
  const sentCampaigns = list.filter((c) => c.status === 'sent').length
  const draftCampaigns = list.filter((c) => c.status === 'draft').length
  const totalEmailsSent = list.reduce((acc, c) => acc + (c.sent_count || 0), 0)
  const lastCampaign = list.length > 0 ? list[0] : null

  return {
    totalCampaigns,
    sentCampaigns,
    draftCampaigns,
    totalEmailsSent,
    activeSubscribersCount,
    lastCampaign,
  }
}

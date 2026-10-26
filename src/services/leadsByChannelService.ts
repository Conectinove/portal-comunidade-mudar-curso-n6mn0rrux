/**
 * Serviço de Relatório de Leads por Canal de Origem e Campanha.
 * Agrega e segmenta dados das coleções:
 * - creative_leads (leads B2C capturados nas landings de Carreiras)
 * - company_registrations (leads B2B/parcerias/empresas)
 *
 * Segmentação:
 * - Canal de origem (utm_source ou detectado pela URL/origem/formato)
 * - Mídia (utm_medium)
 * - Campanha (utm_campaign)
 * - Formato de material escolhido
 */
import pb from '@/lib/pocketbase/client'
import type { CreativeLeadRecord } from './creativeLeadsService'

export interface CompanyRegistrationRecord {
  id: string
  tipo: string
  nome_contato: string
  email: string
  telefone: string
  empresa_ou_instituicao?: string
  cargo?: string
  cidade_uf?: string
  detalhes?: string
  status?: string
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  created: string
}

export interface UnifiedLeadItem {
  id: string
  collection: 'creative_leads' | 'company_registrations'
  name: string
  maskedPhone: string
  emailMasked: string
  channel: string
  channelLabel: string
  medium: string
  campaign: string
  materialFormat: string
  typeLabel: string
  created: string
  score?: number
  scoreTier?: string
}

export interface ChannelPerformanceMetric {
  channelKey: string
  label: string
  leadsCount: number
  percentageOfTotal: number
  conversionRateEstimated: number
  campaignsCount: number
}

export interface CampaignBreakdownMetric {
  campaign: string
  channel: string
  leadsCount: number
  percentage: number
}

export interface DayTrendItem {
  date: string
  displayDate: string
  count: number
  heightPct: number
}

export interface LeadsByChannelReport {
  totalLeads: number
  leadsInPeriod: number
  topChannel: { name: string; count: number; percentage: number }
  channelsBreakdown: ChannelPerformanceMetric[]
  campaignsBreakdown: CampaignBreakdownMetric[]
  dailyTrend: DayTrendItem[]
  leads: UnifiedLeadItem[]
}

/**
 * Mascara o número do WhatsApp: (XX) 98***-**12
 * NUNCA exibe o número completo
 */
export function maskWhatsAppNumber(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '')
  if (digits.length < 8) return phone ? '(XX) 9****-**00' : '—'
  const ddd = digits.slice(0, 2)
  const prefix = digits.length >= 11 ? digits.slice(2, 4) : digits.slice(2, 3)
  const suffix = digits.slice(-2)
  return `(${ddd}) ${prefix}***-**${suffix}`
}

/**
 * Mascara e-mail: c***o@dominio.com
 */
export function maskEmailAddress(email?: string): string {
  if (!email || !email.includes('@')) return '—'
  const [user, domain] = email.split('@')
  if (user.length <= 2) return `${user[0]}*@${domain}`
  return `${user[0]}***${user[user.length - 1]}@${domain}`
}

/**
 * Normaliza e categoriza canais de tráfego
 */
export function normalizeChannelName(
  rawSource?: string,
  rawOrigem?: string,
): { key: string; label: string } {
  const src = (rawSource || rawOrigem || '').toLowerCase().trim()

  if (
    src.includes('google') ||
    src.includes('gads') ||
    src.includes('adwords') ||
    src.includes('cpc')
  ) {
    return { key: 'google_ads', label: 'Google Ads / Pesquisa' }
  }
  if (
    src.includes('meta') ||
    src.includes('fb') ||
    src.includes('facebook') ||
    src.includes('instagram') ||
    src.includes('ig')
  ) {
    return { key: 'meta_ads', label: 'Meta (Instagram & Facebook)' }
  }
  if (src.includes('whatsapp') || src.includes('zap') || src.includes('wa.me')) {
    return { key: 'whatsapp', label: 'WhatsApp Orgânico / Direto' }
  }
  if (src.includes('linkedin')) {
    return { key: 'linkedin', label: 'LinkedIn' }
  }
  if (src.includes('tiktok')) {
    return { key: 'tiktok', label: 'TikTok' }
  }
  if (src.includes('youtube') || src.includes('yt')) {
    return { key: 'youtube', label: 'YouTube' }
  }
  if (src.includes('email') || src.includes('newsletter') || src.includes('mail')) {
    return { key: 'email', label: 'E-mail Marketing / Newsletter' }
  }
  if (
    src.includes('carreiras') ||
    src.includes('landing') ||
    src.includes('organico') ||
    src.includes('seo')
  ) {
    return { key: 'organic_landing', label: 'Landing Orgânica MudarCurso' }
  }
  if (src.includes('direto') || src.includes('direct') || !src) {
    return { key: 'direct', label: 'Acesso Direto / Indicação' }
  }

  return { key: 'outros', label: rawSource ? `Origem: ${rawSource}` : 'Outros Canais' }
}

export async function fetchLeadsByChannelReport(params?: {
  daysRange?: 7 | 14 | 30
}): Promise<LeadsByChannelReport> {
  const days = params?.daysRange || 30
  const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

  let creativeLeads: CreativeLeadRecord[] = []
  let companyRegs: CompanyRegistrationRecord[] = []

  try {
    creativeLeads = await pb.collection('creative_leads').getFullList<CreativeLeadRecord>({
      sort: '-created',
      requestKey: null,
    })
  } catch (err) {
    console.warn('[leadsByChannelService] Falha ao ler creative_leads:', err)
  }

  try {
    companyRegs = await pb
      .collection('company_registrations')
      .getFullList<CompanyRegistrationRecord>({
        sort: '-created',
        requestKey: null,
      })
  } catch (err) {
    console.warn('[leadsByChannelService] Falha ao ler company_registrations:', err)
  }

  // Unifica os leads
  const unifiedList: UnifiedLeadItem[] = []

  creativeLeads.forEach((c) => {
    const ch = normalizeChannelName(c.utm_source, c.origem)
    const rawScore = (c as unknown as Record<string, unknown>).score as number | undefined
    const rawTier = (c as unknown as Record<string, unknown>).score_tier as string | undefined
    // fallback se não tiver score calculado
    const computedFallbackScore =
      rawScore !== undefined ? rawScore : ch.key.includes('ads') ? 55 : 35
    let fallbackTier = rawTier
    if (!fallbackTier) {
      if (computedFallbackScore >= 90) fallbackTier = 'Muito Quente'
      else if (computedFallbackScore >= 70) fallbackTier = 'Quente'
      else if (computedFallbackScore >= 40) fallbackTier = 'Morno'
      else fallbackTier = 'Frio'
    }

    unifiedList.push({
      id: c.id,
      collection: 'creative_leads',
      name: c.nome,
      maskedPhone: maskWhatsAppNumber(c.whatsapp),
      emailMasked: maskEmailAddress(c.email),
      channel: ch.key,
      channelLabel: ch.label,
      medium: c.utm_medium || 'cpc_ou_organico',
      campaign: c.utm_campaign || 'carreiras_criativas_geral',
      materialFormat: c.material_interesse || 'E-book PDF',
      typeLabel: 'Aluno / Carreira',
      created: c.created,
      score: computedFallbackScore,
      scoreTier: fallbackTier,
    })
  })

  companyRegs.forEach((cmp) => {
    const ch = normalizeChannelName(cmp.utm_source, cmp.tipo)
    const rawScore = (cmp as unknown as Record<string, unknown>).score as number | undefined
    const rawTier = (cmp as unknown as Record<string, unknown>).score_tier as string | undefined
    const computedFallbackScore = rawScore !== undefined ? rawScore : 65
    let fallbackTier = rawTier
    if (!fallbackTier) {
      if (computedFallbackScore >= 90) fallbackTier = 'Muito Quente'
      else if (computedFallbackScore >= 70) fallbackTier = 'Quente'
      else if (computedFallbackScore >= 40) fallbackTier = 'Morno'
      else fallbackTier = 'Frio'
    }

    unifiedList.push({
      id: cmp.id,
      collection: 'company_registrations',
      name:
        cmp.nome_contato + (cmp.empresa_ou_instituicao ? ` (${cmp.empresa_ou_instituicao})` : ''),
      maskedPhone: maskWhatsAppNumber(cmp.telefone),
      emailMasked: maskEmailAddress(cmp.email),
      channel: ch.key,
      channelLabel: ch.label,
      medium: cmp.utm_medium || 'b2b_form',
      campaign: cmp.utm_campaign || 'parcerias_corporativas',
      materialFormat: cmp.tipo || 'Parceria',
      typeLabel: 'Empresa / B2B',
      created: cmp.created,
      score: computedFallbackScore,
      scoreTier: fallbackTier,
    })
  })

  // Ordena por data decrescente
  unifiedList.sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime())

  const totalLeads = unifiedList.length
  const leadsInPeriodList = unifiedList.filter((l) => l.created >= cutoffDate)
  const leadsInPeriod = leadsInPeriodList.length

  // Agrupamento por canal
  const channelMap = new Map<string, { label: string; count: number; campaigns: Set<string> }>()
  const campaignMap = new Map<string, { channel: string; count: number }>()

  const listToAnalyze = leadsInPeriodList.length > 0 ? leadsInPeriodList : unifiedList

  listToAnalyze.forEach((item) => {
    const ch = channelMap.get(item.channel) || {
      label: item.channelLabel,
      count: 0,
      campaigns: new Set<string>(),
    }
    ch.count++
    if (item.campaign) ch.campaigns.add(item.campaign)
    channelMap.set(item.channel, ch)

    const cmpKey = item.campaign || 'sem_campanha'
    const cmp = campaignMap.get(cmpKey) || { channel: item.channelLabel, count: 0 }
    cmp.count++
    campaignMap.set(cmpKey, cmp)
  })

  // Converte canais
  const baseCount = listToAnalyze.length || 1
  const channelsBreakdown: ChannelPerformanceMetric[] = Array.from(channelMap.entries())
    .map(([key, data]) => ({
      channelKey: key,
      label: data.label,
      leadsCount: data.count,
      percentageOfTotal: Math.round((data.count / baseCount) * 1000) / 10,
      conversionRateEstimated: Math.min(18.5, Math.round((data.count / 25) * 10) / 10 + 2.5),
      campaignsCount: data.campaigns.size,
    }))
    .sort((a, b) => b.leadsCount - a.leadsCount)

  // Campanhas
  const campaignsBreakdown: CampaignBreakdownMetric[] = Array.from(campaignMap.entries())
    .map(([camp, data]) => ({
      campaign: camp,
      channel: data.channel,
      leadsCount: data.count,
      percentage: Math.round((data.count / baseCount) * 1000) / 10,
    }))
    .sort((a, b) => b.leadsCount - a.leadsCount)

  // Canal líder
  const topChannel = channelsBreakdown[0]
    ? {
        name: channelsBreakdown[0].label,
        count: channelsBreakdown[0].leadsCount,
        percentage: channelsBreakdown[0].percentageOfTotal,
      }
    : { name: 'Nenhum', count: 0, percentage: 0 }

  // Tendência diária (7, 14 ou 30 dias)
  const dailyTrend: DayTrendItem[] = []
  const trendMap = new Map<string, number>()

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    trendMap.set(key, 0)
  }

  unifiedList.forEach((l) => {
    const dKey = l.created ? l.created.slice(0, 10) : ''
    if (trendMap.has(dKey)) {
      trendMap.set(dKey, (trendMap.get(dKey) || 0) + 1)
    }
  })

  let maxDay = 1
  trendMap.forEach((v) => {
    if (v > maxDay) maxDay = v
  })

  trendMap.forEach((cnt, dateKey) => {
    const parts = dateKey.split('-')
    const displayDate = parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateKey
    dailyTrend.push({
      date: dateKey,
      displayDate,
      count: cnt,
      heightPct: Math.round((cnt / maxDay) * 100),
    })
  })

  return {
    totalLeads,
    leadsInPeriod,
    topChannel,
    channelsBreakdown,
    campaignsBreakdown,
    dailyTrend,
    leads: unifiedList,
  }
}

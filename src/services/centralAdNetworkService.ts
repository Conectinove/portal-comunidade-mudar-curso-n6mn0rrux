import pb from '@/lib/pocketbase/client'

export interface CentralAdOffer {
  id: string
  partner_name: string
  partner_logo_text: string
  partner_category: string
  headline: string
  payout_text: string
  payout_cpc: number
  payout_type: 'cpc' | 'cpm' | 'fixo'
  earnings_cap_text: string
  cta_text: string
  target_url: string
  accent_color: string
  badge_text: string
  active: boolean
  order: number
  created?: string
  updated?: string
}

export const FALLBACK_AD_OFFERS: CentralAdOffer[] = [
  {
    id: 'fallback-1',
    partner_name: 'Partícula para Homens',
    partner_logo_text: 'PARTICLE',
    partner_category: 'Saúde & Bem-estar',
    headline: 'Cuidados pessoais masculinos de alta performance',
    payout_text: 'Ganhe R$ 1,87 por clique',
    payout_cpc: 1.87,
    payout_type: 'cpc',
    earnings_cap_text: 'Ganhos ilimitados',
    cta_text: 'Reivindicar anúncio',
    target_url: 'https://www.particleformen.com',
    accent_color: '#111827',
    badge_text: 'Em alta',
    active: true,
    order: 1,
  },
  {
    id: 'fallback-2',
    partner_name: 'Kalshi',
    partner_logo_text: 'Kalshi',
    partner_category: 'Mercados & Finanças',
    headline: 'Negocie eventos reais no primeiro mercado regulamentado dos EUA',
    payout_text: 'Ganhe R$ 2,25 por clique',
    payout_cpc: 2.25,
    payout_type: 'cpc',
    earnings_cap_text: 'Ganhos ilimitados',
    cta_text: 'Reivindicar anúncio',
    target_url: 'https://kalshi.com',
    accent_color: '#10b981',
    badge_text: 'Mais rentável',
    active: true,
    order: 2,
  },
  {
    id: 'fallback-3',
    partner_name: 'Frente (Front)',
    partner_logo_text: 'Front',
    partner_category: 'Comunicação & SaaS',
    headline: 'A plataforma de comunicação com o cliente que equipes amam',
    payout_text: 'Ganhe R$ 2,06 por clique',
    payout_cpc: 2.06,
    payout_type: 'cpc',
    earnings_cap_text: 'Ganhos ilimitados',
    cta_text: 'Reivindicar anúncio',
    target_url: 'https://front.com',
    accent_color: '#6366f1',
    badge_text: 'Parceiro Oficial',
    active: true,
    order: 3,
  },
  {
    id: 'fallback-4',
    partner_name: 'Wispr Flow',
    partner_logo_text: 'Wispr Flow',
    partner_category: 'Produtividade & IA',
    headline: 'Ditado por IA 3x mais rápido que digitação manual em qualquer app',
    payout_text: 'Ganhe R$ 2,15 por clique',
    payout_cpc: 2.15,
    payout_type: 'cpc',
    earnings_cap_text: 'Ganhos ilimitados',
    cta_text: 'Reivindicar anúncio',
    target_url: 'https://wisprflow.ai',
    accent_color: '#8b5cf6',
    badge_text: 'Novo',
    active: true,
    order: 4,
  },
]

export async function listCentralAdOffers(): Promise<CentralAdOffer[]> {
  try {
    const records = await pb.collection('central_ad_offers').getFullList({
      sort: 'order,created',
      requestKey: null,
    })
    if (records.length === 0) return FALLBACK_AD_OFFERS
    return records.map((r: any) => ({
      id: r.id,
      partner_name: r.partner_name || '',
      partner_logo_text: r.partner_logo_text || r.partner_name || '',
      partner_category: r.partner_category || 'Geral',
      headline: r.headline || '',
      payout_text: r.payout_text
        ? r.payout_text.replace(/US\$/g, 'R$')
        : 'Ganhe R$ 1,87 por clique',
      payout_cpc: r.payout_cpc ?? 1.87,
      payout_type: r.payout_type || 'cpc',
      earnings_cap_text: r.earnings_cap_text || 'Ganhos ilimitados',
      cta_text: r.cta_text || 'Reivindicar anúncio',
      target_url: r.target_url || '#',
      accent_color: r.accent_color || '#6B03ED',
      badge_text: r.badge_text || '',
      active: r.active ?? true,
      order: r.order ?? 1,
      created: r.created,
      updated: r.updated,
    }))
  } catch (err) {
    console.warn('[centralAdNetworkService] listCentralAdOffers fallback:', err)
    return FALLBACK_AD_OFFERS
  }
}

export async function saveCentralAdOffer(
  offer: Partial<CentralAdOffer> & { id?: string },
): Promise<CentralAdOffer> {
  const payload = {
    partner_name: offer.partner_name,
    partner_logo_text: offer.partner_logo_text || offer.partner_name,
    partner_category: offer.partner_category || 'Parceiro',
    headline: offer.headline || '',
    payout_text: offer.payout_text
      ? offer.payout_text.replace(/US\$/g, 'R$')
      : 'Ganhe R$ 1,87 por clique',
    payout_cpc: offer.payout_cpc ?? 1.87,
    payout_type: offer.payout_type || 'cpc',
    earnings_cap_text: offer.earnings_cap_text || 'Ganhos ilimitados',
    cta_text: offer.cta_text || 'Reivindicar anúncio',
    target_url: offer.target_url || '#',
    accent_color: offer.accent_color || '#6B03ED',
    badge_text: offer.badge_text || '',
    active: offer.active ?? true,
    order: offer.order ?? 1,
  }

  if (offer.id && !offer.id.startsWith('fallback-')) {
    const record = await pb
      .collection('central_ad_offers')
      .update(offer.id, payload, { requestKey: null })
    return {
      id: record.id,
      ...payload,
      created: record.created,
      updated: record.updated,
    } as CentralAdOffer
  } else {
    const record = await pb.collection('central_ad_offers').create(payload, { requestKey: null })
    return {
      id: record.id,
      ...payload,
      created: record.created,
      updated: record.updated,
    } as CentralAdOffer
  }
}

export async function deleteCentralAdOffer(id: string): Promise<boolean> {
  try {
    await pb.collection('central_ad_offers').delete(id, { requestKey: null })
    return true
  } catch (err) {
    console.error('[centralAdNetworkService] deleteCentralAdOffer error:', err)
    return false
  }
}

// src/services/marketingAi.ts
import pb from '@/lib/pocketbase/client'
import type { LandingPageRecord } from '@/types/landingPages'

export interface MarketingAiReportRecord {
  id: string
  periodo: string
  resumo_executivo?: string
  melhores_paginas?: Array<{
    id?: string
    nome: string
    slug: string
    views: number
    leads: number
    clicks: number
    taxa_conversao: string
  }>
  recomendacoes?: string[]
  metricas_resumo?: {
    total_views?: number
    total_leads?: number
    total_clicks?: number
    conversao_media?: string
    total_campanhas?: number
  }
  conteudo_completo?: string
  created_by?: string
  created: string
  updated: string
}

export interface MarketingCampaignRecord {
  id: string
  nome: string
  tipo: string // social_post, facebook_ads, etc.
  status: 'scheduled' | 'active' | 'completed' | 'paused'
  objetivo?: string
  plataforma?: string
  orcamento_diario?: number
  orcamento_total?: number
  duracao_dias?: number
  publico_alvo?: string
  headline?: string
  descricao?: string
  cta?: string
  segmentacao?: Record<string, unknown>
  landing_id?: string
  clicks_count?: number
  conversoes_count?: number
  created_by?: string
  created: string
  updated: string
}

export interface MarketingSocialPostRecord {
  id: string
  titulo: string
  texto: string
  arquetipo?: 'testemunhal' | 'educacional' | 'promocional' | 'dica' | string
  data_agendada: string
  data_formatada?: string
  hashtags?: string
  status?: 'scheduled' | 'published' | 'failed' | string
  landing_id?: string
  auto_generated?: boolean
  created_by?: string
  created: string
  updated: string
}

export interface OptimizationMetricsResult {
  active_count: number
  suggested_optimizations: number
  total_clicks: number
  total_conversoes: number
  empty: boolean
  message?: string
  all_optimized_message?: string
  sugestoes?: Array<{
    canal: string
    acao: string
    motivo: string
    impacto_estimado: string
  }>
}

export interface AbTestSuggestion {
  id: string
  landingName: string
  landingSlug: string
  views: number
  leads: number
  elemento: 'Título (Headline)' | 'Chamada para Ação (CTA)' | 'Cor & Destaque do Botão'
  hipotese: string
  varianteA: string
  varianteB: string
  ganhoEsperado: string
}

// 1. Relatórios
export async function listMarketingAiReports(limit = 10): Promise<MarketingAiReportRecord[]> {
  try {
    const list = await pb.collection('marketing_ai_reports').getList(1, limit, {
      sort: '-created',
      requestKey: null,
    })
    return list.items as unknown as MarketingAiReportRecord[]
  } catch (err) {
    console.error('Erro ao listar relatórios marketing IA:', err)
    return []
  }
}

export async function generateMarketingAiReport(
  periodo = '7 dias',
): Promise<MarketingAiReportRecord | null> {
  const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
  const token = pb.authStore.token
  const res = await fetch(`${baseUrl}/backend/v1/marketing/generate-report`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : '',
    },
    body: JSON.stringify({ periodo }),
  })
  if (!res.ok) {
    throw new Error('Falha ao gerar relatório de marketing com IA')
  }
  const data = await res.json()
  return data.report as MarketingAiReportRecord
}

// 2. Campanhas
export async function listMarketingCampaigns(limit = 50): Promise<MarketingCampaignRecord[]> {
  try {
    const list = await pb.collection('marketing_campaigns').getList(1, limit, {
      sort: '-created',
      requestKey: null,
    })
    return list.items as unknown as MarketingCampaignRecord[]
  } catch (err) {
    console.error('Erro ao listar campanhas de marketing:', err)
    return []
  }
}

export async function generateMarketingCampaign(params: {
  objetivo: string
  plataforma: string
  orcamento_diario: number
  orcamento_total: number
  duracao_dias: number
  landing_id?: string
}): Promise<MarketingCampaignRecord | null> {
  const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
  const token = pb.authStore.token
  const res = await fetch(`${baseUrl}/backend/v1/marketing/generate-campaign`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : '',
    },
    body: JSON.stringify(params),
  })
  if (!res.ok) {
    throw new Error('Falha ao gerar campanha com IA')
  }
  const data = await res.json()
  return data.campaign as MarketingCampaignRecord
}

// 3. Social Posts (Calendário e Posts Agendados)
export async function listSocialPosts(
  limit = 200,
): Promise<{ items: MarketingSocialPostRecord[]; total: number }> {
  try {
    const list = await pb.collection('marketing_social_posts').getList(1, limit, {
      sort: 'data_agendada',
      requestKey: null,
    })
    return {
      items: list.items as unknown as MarketingSocialPostRecord[],
      total: list.totalItems,
    }
  } catch (err) {
    console.error('Erro ao listar posts de redes sociais:', err)
    return { items: [], total: 0 }
  }
}

export async function generateSevenDaysCalendar(): Promise<{
  success: boolean
  message: string
  posts_created: MarketingSocialPostRecord[]
  total_scheduled: number
}> {
  const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
  const token = pb.authStore.token
  const res = await fetch(`${baseUrl}/backend/v1/marketing/generate-calendar`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : '',
    },
    body: JSON.stringify({}),
  })
  if (!res.ok) {
    throw new Error('Falha ao gerar calendário de 7 dias')
  }
  return await res.json()
}

// 4. Otimizador de Campanhas e Budget/Targeting
export async function analyzeCampaignOptimizations(): Promise<OptimizationMetricsResult> {
  const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
  const token = pb.authStore.token
  const res = await fetch(`${baseUrl}/backend/v1/marketing/optimize-campaigns`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : '',
    },
    body: JSON.stringify({}),
  })
  if (!res.ok) {
    throw new Error('Falha ao analisar otimizações de marketing')
  }
  return await res.json()
}

// 5. Configuração de Postagem Automática
export async function getAutoPostingSetting(): Promise<boolean> {
  try {
    const list = await pb.collection('app_settings').getList(1, 1, {
      filter: "key = 'marketing_auto_posting'",
      requestKey: null,
    })
    if (list.items.length > 0) {
      return Boolean(list.items[0].value_bool)
    }
    return true
  } catch (err) {
    console.warn('Erro ao ler configuração de auto post:', err)
    return true
  }
}

export async function setAutoPostingSetting(enabled: boolean): Promise<boolean> {
  try {
    const list = await pb.collection('app_settings').getList(1, 1, {
      filter: "key = 'marketing_auto_posting'",
      requestKey: null,
    })
    if (list.items.length > 0) {
      await pb.collection('app_settings').update(list.items[0].id, {
        value_bool: enabled,
        value_text: enabled ? 'true' : 'false',
      })
    } else {
      await pb.collection('app_settings').create({
        key: 'marketing_auto_posting',
        value_bool: enabled,
        value_text: enabled ? 'true' : 'false',
        description:
          'Gera e agenda posts automaticamente quando novas landing pages são publicadas',
      })
    }
    return true
  } catch (err) {
    console.error('Erro ao salvar configuração de auto post:', err)
    return false
  }
}

// 6. Gerador de Recomendações de Testes A/B Concretos a partir de Landing Pages Reais
export function evaluateAbTestRecommendations(
  landingPages: LandingPageRecord[],
): AbTestSuggestion[] {
  const suggestions: AbTestSuggestion[] = []

  for (const lp of landingPages) {
    const views = lp.views_count || 0
    const leads = lp.leads_count || 0
    const clicks = lp.clicks_count || 0

    // Se houver tráfego suficiente (ex: views > 50 ou clicks > 20) sugerir testes concretos
    if (views >= 50 || clicks >= 20) {
      const convRate = views > 0 ? (leads / views) * 100 : 0
      const heroHeadline = lp.config?.hero?.headline || lp.nome

      // Sugestão 1: Headline principal
      suggestions.push({
        id: `ab-headline-${lp.id}`,
        landingName: lp.nome,
        landingSlug: lp.slug,
        views,
        leads,
        elemento: 'Título (Headline)',
        hipotese: `Trocar a chamada atual por uma promessa mais direta pode aumentar a conversão atual de ${convRate.toFixed(1)}%.`,
        varianteA: heroHeadline,
        varianteB: `Conquiste seu Certificado Reconhecido e Aumente sua Renda em até 30 Dias`,
        ganhoEsperado: '+18% a +25% em taxa de inscrição',
      })

      // Sugestão 2: CTA e Botão
      const ctaText = lp.config?.hero?.cta_text || 'Quero Me Inscrever Agora'
      suggestions.push({
        id: `ab-cta-${lp.id}`,
        landingName: lp.nome,
        landingSlug: lp.slug,
        views,
        leads,
        elemento: 'Chamada para Ação (CTA)',
        hipotese: 'Testar texto de CTA focado em baixo atrito e garantia imediata.',
        varianteA: ctaText,
        varianteB: 'Garantir Minha Vaga com Condição Especial',
        ganhoEsperado: '+12% em cliques no formulário',
      })

      // Sugestão 3: Cor do Botão
      suggestions.push({
        id: `ab-color-${lp.id}`,
        landingName: lp.nome,
        landingSlug: lp.slug,
        views,
        leads,
        elemento: 'Cor & Destaque do Botão',
        hipotese:
          'Testar botão com gradiente roxo (#8b5cf6) de alto contraste contra o fundo claro.',
        varianteA: 'Estilo Padrão da Página',
        varianteB: 'Gradiente Violeta #8b5cf6 com Sombra Glow e Ícone de Cadeado de Segurança',
        ganhoEsperado: '+8% em taxa de cliques qualificados',
      })
    }
  }

  return suggestions
}

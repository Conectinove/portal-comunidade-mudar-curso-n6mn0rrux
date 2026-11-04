// src/services/feedAiSearchService.ts
// Serviço para busca semântica com IA no feed, restrito estritamente para admin_master.
import { pb } from '@/lib/pocketbase/client'
import type { PostSearchFilters } from '@/types/community'

export interface FeedAiInterpretation {
  keywords: string[]
  category?: 'marketing' | 'redacao' | 'concursos' | 'informatica' | 'geral' | null
  sortBy?: 'trending' | 'top' | 'newest' | 'relevant'
  minLikes?: number
  timeframe?: 'all' | 'today' | 'week' | 'month' | 'year'
  explanation: string
  chips: string[]
}

export interface FeedAiSearchResponse {
  success: boolean
  query: string
  interpretation: FeedAiInterpretation
  error?: string
}

export async function interpretNaturalLanguageQuery(query: string): Promise<FeedAiInterpretation> {
  const cleanQuery = query.trim()
  if (!cleanQuery) {
    throw new Error('Consulta vazia.')
  }

  try {
    const res = await pb.send<FeedAiSearchResponse>('/backend/v1/feed/ai-search', {
      method: 'POST',
      body: { query: cleanQuery },
    })

    if (res?.success && res.interpretation) {
      return res.interpretation
    }
  } catch (err: unknown) {
    console.warn(
      '[feedAiSearchService] Backend indisponível ou erro, usando fallback determinístico local:',
      err,
    )
  }

  // Fallback semântico determinístico no frontend caso o endpoint do backend retorne erro ou offline
  const qLower = cleanQuery.toLowerCase()
  const chips: string[] = []
  let sortBy: 'trending' | 'top' | 'newest' | 'relevant' = 'relevant'
  let category: 'marketing' | 'redacao' | 'concursos' | 'informatica' | 'geral' | null = null
  let minLikes = 0
  let timeframe: 'all' | 'today' | 'week' | 'month' | 'year' = 'all'
  const keywords: string[] = []

  if (
    qLower.includes('engaj') ||
    qLower.includes('curtid') ||
    qLower.includes('top') ||
    qLower.includes('bomb') ||
    qLower.includes('melhor')
  ) {
    sortBy = 'top'
    minLikes = 3
    chips.push('Alto Engajamento')
  } else if (
    qLower.includes('recent') ||
    qLower.includes('novo') ||
    qLower.includes('hoje') ||
    qLower.includes('ultim')
  ) {
    sortBy = 'newest'
    chips.push('Recentes')
  } else if (qLower.includes('popular') || qLower.includes('alta') || qLower.includes('trend')) {
    sortBy = 'trending'
    chips.push('Em Alta')
  }

  if (
    qLower.includes('trafego') ||
    qLower.includes('marketing') ||
    qLower.includes('anuncio') ||
    qLower.includes('ads')
  ) {
    category = 'marketing'
    chips.push('Marketing & Tráfego')
    keywords.push('tráfego', 'marketing')
  } else if (qLower.includes('redacao') || qLower.includes('enem') || qLower.includes('texto')) {
    category = 'redacao'
    chips.push('Redação')
    keywords.push('redação')
  } else if (qLower.includes('concurso') || qLower.includes('edital') || qLower.includes('posse')) {
    category = 'concursos'
    chips.push('Concursos')
    keywords.push('concurso')
  } else if (
    qLower.includes('informatica') ||
    qLower.includes('computador') ||
    qLower.includes('excel') ||
    qLower.includes('digitacao')
  ) {
    category = 'informatica'
    chips.push('Informática')
    keywords.push('informática')
  }

  if (qLower.includes('hoje')) {
    timeframe = 'today'
    chips.push('Hoje')
  } else if (qLower.includes('semana')) {
    timeframe = 'week'
    chips.push('Esta Semana')
  } else if (qLower.includes('mes') || qLower.includes('mês')) {
    timeframe = 'month'
    chips.push('Este Mês')
  }

  const words = cleanQuery
    .split(/\s+/)
    .map((w) => w.replace(/[^\wÀ-ú]/g, ''))
    .filter(
      (w) =>
        w.length > 3 &&
        !['sobre', 'para', 'com', 'mais', 'como', 'onde', 'posts', 'publicacoes'].includes(
          w.toLowerCase(),
        ),
    )

  words.forEach((w) => {
    if (!keywords.includes(w.toLowerCase())) keywords.push(w.toLowerCase())
  })

  if (chips.length === 0) {
    chips.push(`Termo: "${cleanQuery.slice(0, 24)}"`)
  }

  return {
    keywords,
    category,
    sortBy,
    minLikes,
    timeframe,
    explanation: `Busca inteligente traduzida: "${cleanQuery}"`,
    chips,
  }
}

export function translateInterpretationToFilters(
  interpretation: FeedAiInterpretation,
  baseFilters: PostSearchFilters,
): PostSearchFilters {
  const periodMap: Record<string, 'all' | 'today' | 'week' | 'month' | 'year'> = {
    today: 'today',
    week: 'week',
    month: 'month',
    year: 'year',
    all: 'all',
  }

  const sortMap: Record<string, 'recent' | 'popular' | 'relevance' | 'views'> = {
    trending: 'popular',
    top: 'popular',
    newest: 'recent',
    relevant: 'relevance',
  }

  const queryTerm =
    interpretation.keywords.length > 0 ? interpretation.keywords.join(' ') : baseFilters.query

  return {
    ...baseFilters,
    query: queryTerm,
    period: interpretation.timeframe
      ? periodMap[interpretation.timeframe] || 'all'
      : baseFilters.period,
    sort: interpretation.sortBy ? sortMap[interpretation.sortBy] || 'recent' : baseFilters.sort,
  }
}

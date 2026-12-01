import pb from '@/lib/pocketbase/client'
import type { ThematicSeriesRecord } from '@/types/thematicSeries'

/**
 * Eventos da comunidade — coleção real `events`.
 * Os cards do Feed leem desta listagem; detalhe navega para /comunidade/eventos.
 */
export interface FeedEventItem {
  id: string
  title: string
  description?: string
  date?: string
  start_date?: string
  end_date?: string
  location?: string
  type?: string
  cover?: string
  created?: string
  expand?: { [key: string]: unknown }
}

/**
 * Posts de redes sociais (feed unificado) — coleção `social_posts`.
 * Populada manualmente pelo Admin Master ou via automação (Zapier/Make).
 * NUNCA OAuth improvisado: a coleção é a integração.
 */
export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'x'
  | 'tiktok'
  | 'linkedin'
  | 'youtube'
  | 'whatsapp'
  | 'outro'

export interface SocialPostItem {
  id: string
  platform: SocialPlatform
  author: string
  content?: string
  media_url?: string
  permalink: string
  published_at?: string
  likes_count?: number
  comments_count?: number
  engagement?: number
  created?: string
}

const FULL_LIST_CAP = 250

/**
 * Eventos ordenados por data (mais próximos primeiro; passados por último).
 * Fallback honesto: erro ou coleção vazia devolve [].
 */
export async function listFeedEvents(): Promise<FeedEventItem[]> {
  try {
    const list = await pb.collection('events').getFullList<FeedEventItem>({
      // `events` não tem campo start_date — ordenar só por campos reais
      sort: '-date,-created',
      requestKey: null,
    })
    return list
  } catch (err) {
    console.warn('Erro ao listar events para o Feed:', err)
    return []
  }
}

/**
 * Feed unificado de redes sociais (mais recentes primeiro).
 */
export async function listSocialPosts(limit = 30): Promise<SocialPostItem[]> {
  try {
    const res = await pb.collection('social_posts').getList<SocialPostItem>(1, limit, {
      sort: '-published_at,-created',
      requestKey: null,
    })
    return res.items
  } catch (err) {
    console.warn('Erro ao listar social_posts:', err)
    return []
  }
}

export async function createSocialPost(
  payload: Omit<SocialPostItem, 'id' | 'created'>,
): Promise<SocialPostItem> {
  return pb.collection('social_posts').create<SocialPostItem>(payload)
}

/**
 * Filtros de busca avançada das Séries Geradas — aplicados no cliente sobre a
 * lista já carregada (reativos enquanto digita, combináveis).
 */
export interface SeriesFilters {
  query: string
  category: string // 'todas' | id real
  status: 'todas' | 'publicada' | 'rascunho'
}

export const DEFAULT_SERIES_FILTERS: SeriesFilters = {
  query: '',
  category: 'todas',
  status: 'todas',
}

export function applySeriesFilters(
  list: ThematicSeriesRecord[],
  filters: SeriesFilters,
): ThematicSeriesRecord[] {
  const q = filters.query.trim().toLowerCase()
  return list.filter((s) => {
    if (filters.category !== 'todas' && (s.category || '') !== filters.category) return false
    if (filters.status !== 'todas') {
      const isPublished = Boolean(s.published)
      if (filters.status === 'publicada' && !isPublished) return false
      if (filters.status === 'rascunho' && isPublished) return false
    }
    if (q) {
      const haystack = `${s.title || ''} ${s.subtitle || ''} ${s.badge || ''} ${
        s.category || ''
      }`.toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
}

export function countActiveSeriesFilters(filters: SeriesFilters): number {
  let n = 0
  if (filters.query.trim()) n += 1
  if (filters.category !== 'todas') n += 1
  if (filters.status !== 'todas') n += 1
  return n
}

export const SERIES_FILTER_CAP = FULL_LIST_CAP

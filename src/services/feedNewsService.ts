import pb from '@/lib/pocketbase/client'

export type FeedNewsCategory =
  | 'Carreiras'
  | 'Mercado de Trabalho'
  | 'Concursos'
  | 'Emprego & Vagas'
  | 'Tecnologia & IA'
  | 'Educação Profissional'

export interface FeedNewsRecord {
  id: string
  title: string
  summary: string
  content?: string
  category: FeedNewsCategory | string
  source_label?: string
  tags?: string[]
  reading_time_minutes?: number
  upvotes_count?: number
  pinned?: boolean
  hidden?: boolean
  approved?: boolean
  published_at?: string
  created: string
  updated: string
}

export interface ListFeedNewsOptions {
  page?: number
  perPage?: number
  category?: string
  search?: string
}

export async function listFeedNews(
  options: ListFeedNewsOptions = {},
): Promise<{ items: FeedNewsRecord[]; totalItems: number; totalPages: number }> {
  const { page = 1, perPage = 20, category, search } = options

  const filters: string[] = []
  if (category && category !== 'Todas') {
    filters.push(`category = '${category.replace(/'/g, "\\'")}'`)
  }
  if (search && search.trim()) {
    const term = search.trim().replace(/'/g, "\\'")
    filters.push(`(title ~ '${term}' || summary ~ '${term}')`)
  }

  const filter = filters.length > 0 ? filters.join(' && ') : ''

  const res = await pb.collection('feed_news').getList<FeedNewsRecord>(page, perPage, {
    filter,
    sort: '-pinned,-published_at,-created',
  })

  return {
    items: res.items,
    totalItems: res.totalItems,
    totalPages: res.totalPages,
  }
}

export async function getFeedNewsById(id: string): Promise<FeedNewsRecord> {
  return pb.collection('feed_news').getOne<FeedNewsRecord>(id)
}

export async function upvoteFeedNews(id: string): Promise<number> {
  try {
    const res = await pb.send<{ success: boolean; upvotes_count: number }>(
      `/backend/v1/feed-news/${id}/upvote`,
      {
        method: 'POST',
      },
    )
    return res.upvotes_count
  } catch (err) {
    // Fallback: busca registro e incrementa diretamente
    try {
      const rec = await pb.collection('feed_news').getOne<FeedNewsRecord>(id)
      const next = (rec.upvotes_count || 0) + 1
      await pb.collection('feed_news').update(id, { upvotes_count: next })
      return next
    } catch {
      return 1
    }
  }
}

export async function triggerAiNewsRefresh(count = 3): Promise<{
  success: boolean
  generated_count: number
  message: string
  used_ai?: boolean
}> {
  try {
    return await pb.send<{
      success: boolean
      generated_count: number
      message: string
      used_ai?: boolean
    }>('/backend/v1/feed-news/generate', {
      method: 'POST',
      body: JSON.stringify({ count }),
    })
  } catch (err: any) {
    const errorDetail =
      err?.data?.message ||
      err?.data?.error ||
      err?.message ||
      'Erro ao conectar ao serviço de inteligência artificial'
    console.warn('[feedNewsService] triggerAiNewsRefresh failed:', errorDetail)
    throw new Error(errorDetail)
  }
}

/** Curadoria Admin Master: aprovar ou desaprovar notícia */
export async function setFeedNewsApproval(id: string, approved: boolean): Promise<FeedNewsRecord> {
  return pb.collection('feed_news').update<FeedNewsRecord>(id, { approved })
}

/** Curadoria Admin Master: ocultar ou exibir notícia */
export async function setFeedNewsVisibility(id: string, hidden: boolean): Promise<FeedNewsRecord> {
  return pb.collection('feed_news').update<FeedNewsRecord>(id, { hidden })
}

/** Curadoria Admin Master: fixar ou desafixar no topo */
export async function setFeedNewsPinned(id: string, pinned: boolean): Promise<FeedNewsRecord> {
  return pb.collection('feed_news').update<FeedNewsRecord>(id, { pinned })
}

/** Curadoria Admin Master: excluir notícia definitivamente */
export async function deleteFeedNews(id: string): Promise<boolean> {
  return pb.collection('feed_news').delete(id)
}

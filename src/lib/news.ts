import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'

/**
 * Notícias do portal — coleção `news_items` (criada por migração idempotente).
 * Publicadas em /gestao (aba "Notícias") e exibidas ao vivo no /comunidade.
 * Campos em inglês (title/content/published) — nomes reais gravados pelo
 * useNewsPublisher e lidos por GestaoNewsPublisherTab/NewsLiveSection.
 */

export interface NewsItemRecord extends RecordModel {
  title: string
  content: string
  published: boolean
  destaque?: boolean
  notified?: boolean
  notified_at?: string
  notified_count?: number
  criado_por: string
  criado_por_nome?: string
  expand?: {
    criado_por?: { name?: string; email?: string }
  }
}

export const NEWS_COLLECTION = 'news_items'

/** Lista notícias; `onlyPublished` filtra published=true (feed público). */
export async function listNews(onlyPublished = false, limit = 50): Promise<NewsItemRecord[]> {
  const filter = onlyPublished ? 'published = true' : ''
  const list = await pb.collection(NEWS_COLLECTION).getList(1, limit, {
    sort: '-created',
    filter,
  })
  return list.items as unknown as NewsItemRecord[]
}

export async function createNews(data: {
  title: string
  content: string
  published?: boolean
  destaque?: boolean
  criado_por: string
  criado_por_nome?: string
}): Promise<NewsItemRecord> {
  return (await pb.collection(NEWS_COLLECTION).create(data)) as unknown as NewsItemRecord
}

export async function updateNews(
  id: string,
  data: Partial<
    Pick<NewsItemRecord, 'title' | 'content' | 'published' | 'destaque' | 'criado_por_nome'>
  >,
): Promise<NewsItemRecord> {
  return (await pb.collection(NEWS_COLLECTION).update(id, data)) as unknown as NewsItemRecord
}

export async function deleteNews(id: string): Promise<void> {
  await pb.collection(NEWS_COLLECTION).delete(id)
}

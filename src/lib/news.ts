import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'

/**
 * Notícias do portal — coleção `news_items` (criada por migração idempotente).
 * Publicadas em /gestao (aba "Notícias") e exibidas ao vivo no /comunidade.
 */

export interface NewsItemRecord extends RecordModel {
  titulo: string
  conteudo: string
  resumo?: string
  publicado: boolean
  destaque?: boolean
  criado_por: string
  criado_por_nome?: string
  publicado_em?: string
  updated: string
  created: string
  id: string
  collectionId?: string
  collectionName?: string
  expand?: {
    criado_por?: { name?: string; email?: string }
  }
}

export const NEWS_COLLECTION = 'news_items'

/** Lista notícias; `onlyPublished` filtra publicado=true (feed público). */
export async function listNews(onlyPublished = false, limit = 50): Promise<NewsItemRecord[]> {
  const filter = onlyPublished ? 'publicado = true' : ''
  const list = await pb.collection(NEWS_COLLECTION).getList(1, limit, {
    sort: '-created',
    filter,
  })
  return list.items as unknown as NewsItemRecord[]
}

export async function createNews(data: {
  titulo: string
  conteudo: string
  resumo?: string
  publicado?: boolean
  destaque?: boolean
  criado_por: string
  criado_por_nome?: string
}): Promise<NewsItemRecord> {
  return (await pb.collection(NEWS_COLLECTION).create(data)) as unknown as NewsItemRecord
}

export async function updateNews(
  id: string,
  data: Partial<
    Pick<
      NewsItemRecord,
      'titulo' | 'conteudo' | 'resumo' | 'publicado' | 'destaque' | 'publicado_em'
    >
  >,
): Promise<NewsItemRecord> {
  return (await pb.collection(NEWS_COLLECTION).update(id, data)) as unknown as NewsItemRecord
}

export async function deleteNews(id: string): Promise<void> {
  await pb.collection(NEWS_COLLECTION).delete(id)
}

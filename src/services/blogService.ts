/**
 * Serviço de dados do Blog (fundação).
 * Consome a coleção `blog_articles` (criada na migração 0252) e as Séries
 * Temáticas existentes (`thematic_series`), que foram removidas do Feed e
 * preservadas como base do Blog.
 *
 * Todas as listagens usam getFullList sem limite para a página do Blog consumir.
 */
import pb from '@/lib/pocketbase/client'
import { ThematicSeriesRecord, SeriesArticleItem } from '@/types/thematicSeries'
import { listThematicSeries } from '@/services/thematicSeries'

export type BlogArticleStatus = 'rascunho' | 'publicado'

export interface BlogArticleRecord {
  id: string
  title: string
  slug?: string
  theme?: string
  level?: string
  summary?: string
  content?: string
  status: BlogArticleStatus
  author?: string
  featured?: boolean
  published_at?: string
  cover_image?: string
  cover_url?: string
  series_id?: string
  series_article_id?: string
  order?: number
  reading_minutes?: number
  tags?: string[]
  seo_title?: string
  seo_description?: string
  created: string
  updated: string
  expand?: { author?: any }
}

export interface BlogArticleFilters {
  theme?: string
  level?: string
  status?: BlogArticleStatus | 'todos'
  onlyFeatured?: boolean
  search?: string
}

/**
 * Lista completa de artigos do Blog, com filtros por tema, nível, status e destaque.
 * Usa getFullList sem limite (fundação pronta para a página do Blog).
 */
export async function listBlogArticles(params?: BlogArticleFilters): Promise<BlogArticleRecord[]> {
  const filters: string[] = []

  const status = params?.status || 'publicado'
  if (status !== 'todos') {
    filters.push(`status = "${status}"`)
  }
  if (params?.theme && params.theme !== 'todos') {
    filters.push(`theme = "${params.theme}"`)
  }
  if (params?.level && params.level !== 'todos') {
    filters.push(`(level = "${params.level}" || level = "todos")`)
  }
  if (params?.onlyFeatured) {
    filters.push('featured = true')
  }
  if (params?.search && params.search.trim()) {
    const s = params.search.trim().replace(/"/g, '\\"')
    filters.push(`(title ~ "${s}" || summary ~ "${s}")`)
  }

  try {
    return await pb.collection('blog_articles').getFullList<BlogArticleRecord>({
      filter: filters.join(' && ') || undefined,
      sort: '-featured,-published_at,-created',
      requestKey: null,
    })
  } catch (err) {
    console.warn('[blogService] Erro ao listar blog_articles:', err)
    return []
  }
}

/**
 * Busca um artigo do Blog por slug (ou ID como fallback).
 */
export async function getBlogArticleBySlug(slug: string): Promise<BlogArticleRecord | null> {
  try {
    const list = await pb.collection('blog_articles').getList<BlogArticleRecord>(1, 1, {
      filter: `slug = "${slug.replace(/"/g, '\\"')}"`,
      requestKey: null,
    })
    if (list.items.length > 0) return list.items[0]
  } catch (err) {
    console.warn('[blogService] Erro ao buscar artigo por slug:', err)
  }
  try {
    return await pb.collection('blog_articles').getOne<BlogArticleRecord>(slug)
  } catch {
    return null
  }
}

/**
 * Fundação do Blog sobre Séries Temáticas: retorna todas as séries publicadas
 * (getFullList sem limite) com os artigos embutidos (articles[]), preservando os
 * filtros por tema e nível existentes.
 */
export async function listBlogSeries(params?: {
  category?: string
  level?: string
}): Promise<ThematicSeriesRecord[]> {
  return listThematicSeries({
    category: params?.category,
    level: params?.level,
    onlyPublished: true,
  })
}

/**
 * Flatten: transforma os artigos embutidos das séries em uma lista de "posts de blog"
 * derivados, prontos para listagens mistas (séries + artigos nativos).
 */
export function flattenSeriesArticles(
  series: ThematicSeriesRecord[],
): Array<
  SeriesArticleItem & { seriesId: string; seriesTitle: string; theme: string; level: string }
> {
  const out: Array<
    SeriesArticleItem & { seriesId: string; seriesTitle: string; theme: string; level: string }
  > = []
  for (const s of series) {
    for (const a of s.articles || []) {
      out.push({
        ...a,
        seriesId: s.id,
        seriesTitle: s.title,
        theme: s.category || 'todos',
        level: s.level || 'todos',
      })
    }
  }
  return out
}

/** URL da capa do artigo (arquivo do PocketBase ou URL externa/procedural). */
export function getBlogArticleCoverUrl(article: BlogArticleRecord): string | null {
  if (article.cover_image) {
    try {
      return pb.files.getURL(article, article.cover_image)
    } catch {
      return null
    }
  }
  return article.cover_url || null
}

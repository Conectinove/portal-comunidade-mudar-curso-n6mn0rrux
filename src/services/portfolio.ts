import pb from '@/lib/pocketbase/client'
import type { CourseRecord, UserRecord } from '@/types/community'

export type MenuLayoutPreference = 'lateral' | 'topo'

export interface PortfolioRecord {
  id: string
  user: string
  username: string
  display_name: string
  bio?: string
  profession?: string
  company?: string
  instagram?: string
  website?: string
  photo?: string
  share_to_community?: boolean
  theme_color?: string
  menu_layout?: MenuLayoutPreference
  created: string
  updated: string
  expand?: {
    user?: UserRecord
  }
}

export type PortfolioContentType = 'embed' | 'pdf' | 'anexos' | 'post' | 'projeto'

export interface PortfolioItemRecord {
  id: string
  portfolio: string
  course?: string
  course_title?: string
  title: string
  description?: string
  image?: string
  link?: string
  position?: number
  // Novos campos avançados:
  content_type?: PortfolioContentType
  embed_url?: string
  pdf_file?: string
  attachments?: string[]
  price?: number | null
  tags?: string[]
  is_published?: boolean
  is_featured?: boolean
  post_id?: string
  created: string
  updated: string
  expand?: {
    course?: CourseRecord
    portfolio?: PortfolioRecord
  }
}

export interface TrackVisualIdentity {
  id: string
  name: string
  accentColor: string
  fontFamily: string
  badgeBg: string
  badgeText: string
  ringColor: string
}

export const TRACK_IDENTITIES: Record<string, TrackVisualIdentity> = {
  marketing: {
    id: 'marketing',
    name: 'Marketing & Vendas',
    accentColor: '#ec4899',
    fontFamily: 'Poppins',
    badgeBg:
      'bg-pink-500/10 text-pink-600 dark:bg-pink-950/40 dark:text-pink-300 border-pink-200 dark:border-pink-800',
    badgeText: 'text-pink-600 dark:text-pink-400',
    ringColor: 'ring-pink-500/30',
  },
  informatica: {
    id: 'informatica',
    name: 'Informática & Tecnologia',
    accentColor: '#6366f1',
    fontFamily: 'Inter',
    badgeBg:
      'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    badgeText: 'text-indigo-600 dark:text-indigo-400',
    ringColor: 'ring-indigo-500/30',
  },
  redacao: {
    id: 'redacao',
    name: 'Redação & Comunicação',
    accentColor: '#f59e0b',
    fontFamily: 'Lato',
    badgeBg:
      'bg-amber-500/10 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    badgeText: 'text-amber-600 dark:text-amber-400',
    ringColor: 'ring-amber-500/30',
  },
  concursos: {
    id: 'concursos',
    name: 'Concursos & Carreira Pública',
    accentColor: '#0ea5e9',
    fontFamily: 'Montserrat',
    badgeBg:
      'bg-sky-500/10 text-sky-600 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    badgeText: 'text-sky-600 dark:text-sky-400',
    ringColor: 'ring-sky-500/30',
  },
  demais: {
    id: 'demais',
    name: 'Metodologia & Outros',
    accentColor: '#8b5cf6',
    fontFamily: 'Quicksand',
    badgeBg:
      'bg-violet-500/10 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300 border-violet-200 dark:border-violet-800',
    badgeText: 'text-violet-600 dark:text-violet-400',
    ringColor: 'ring-violet-500/30',
  },
}

/**
 * Resolve a identidade visual da trilha a partir do título do curso, slug ou cor
 */
export function resolveCourseTrackIdentity(
  title?: string,
  slug?: string,
  accentColor?: string,
): TrackVisualIdentity {
  const fullText = `${title || ''} ${slug || ''}`.toLowerCase()

  if (
    accentColor?.toLowerCase() === '#ec4899' ||
    fullText.includes('marketing') ||
    fullText.includes('vendas') ||
    fullText.includes('tráfego') ||
    fullText.includes('social media') ||
    fullText.includes('anúncio') ||
    fullText.includes('funil')
  ) {
    return TRACK_IDENTITIES.marketing
  }

  if (
    accentColor?.toLowerCase() === '#6366f1' ||
    fullText.includes('informática') ||
    fullText.includes('informatica') ||
    fullText.includes('tecnologia') ||
    fullText.includes('programação') ||
    fullText.includes('computador') ||
    fullText.includes('windows') ||
    fullText.includes('word') ||
    fullText.includes('excel') ||
    fullText.includes('dados') ||
    fullText.includes('software')
  ) {
    return TRACK_IDENTITIES.informatica
  }

  if (
    accentColor?.toLowerCase() === '#f59e0b' ||
    fullText.includes('redação') ||
    fullText.includes('redacao') ||
    fullText.includes('copywriting') ||
    fullText.includes('comunicação') ||
    fullText.includes('escrita') ||
    fullText.includes('português') ||
    fullText.includes('portugues')
  ) {
    return TRACK_IDENTITIES.redacao
  }

  if (
    accentColor?.toLowerCase() === '#0ea5e9' ||
    fullText.includes('concurso') ||
    fullText.includes('enem') ||
    fullText.includes('serpró') ||
    fullText.includes('serpro') ||
    fullText.includes('tribunal') ||
    fullText.includes('carreira pública')
  ) {
    return TRACK_IDENTITIES.concursos
  }

  return TRACK_IDENTITIES.demais
}

export interface PortfolioGroupedCourse {
  courseId: string | null
  courseTitle: string
  courseSlug?: string
  courseCover?: string
  accentColor?: string
  track: TrackVisualIdentity
  items: PortfolioItemRecord[]
}

const MENU_LAYOUT_STORAGE_KEY = 'mc_menu_layout'

export function getStoredMenuLayout(): MenuLayoutPreference {
  if (typeof window === 'undefined') return 'lateral'
  const val = localStorage.getItem(MENU_LAYOUT_STORAGE_KEY)
  if (val === 'topo' || val === 'lateral') return val
  return 'lateral'
}

export function applyMenuLayout(layout: MenuLayoutPreference) {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-menu-layout', layout)
  try {
    localStorage.setItem(MENU_LAYOUT_STORAGE_KEY, layout)
  } catch {
    // ignore
  }
}

// Inicializa layout no carregamento da aplicação
export function initMenuLayout() {
  const current = getStoredMenuLayout()
  applyMenuLayout(current)
}

/**
 * Busca o portfólio de um usuário pelo ID de usuário
 */
export async function getPortfolioByUserId(userId: string): Promise<PortfolioRecord | null> {
  if (!userId) return null
  try {
    const record = await pb
      .collection('portfolios')
      .getFirstListItem<PortfolioRecord>(`user = "${userId}"`, {
        expand: 'user',
      })
    return record
  } catch (err: any) {
    if (err?.status === 404) return null
    console.warn('Erro ao buscar portfólio por user:', err)
    return null
  }
}

/**
 * Busca o portfólio público pelo slug/username
 */
export async function getPortfolioByUsername(username: string): Promise<PortfolioRecord | null> {
  const clean = username.trim().toLowerCase()
  if (!clean) return null
  try {
    const record = await pb
      .collection('portfolios')
      .getFirstListItem<PortfolioRecord>(`username = "${clean}"`, {
        expand: 'user',
      })
    return record
  } catch (err: any) {
    if (err?.status === 404) return null
    console.warn('Erro ao buscar portfólio por username:', err)
    return null
  }
}

/**
 * Lista itens de um portfólio ordenados por posição/criação
 */
export async function listPortfolioItems(portfolioId: string): Promise<PortfolioItemRecord[]> {
  if (!portfolioId) return []
  try {
    const records = await pb.collection('portfolio_items').getFullList<PortfolioItemRecord>({
      filter: `portfolio = "${portfolioId}"`,
      sort: 'position,created',
      expand: 'course',
    })
    return records
  } catch (err) {
    console.warn('Erro ao listar portfolio_items:', err)
    return []
  }
}

/**
 * Salva ou cria o portfólio do usuário
 */
export async function savePortfolio(
  data: {
    username: string
    display_name: string
    bio?: string
    profession?: string
    company?: string
    instagram?: string
    website?: string
    share_to_community?: boolean
    theme_color?: string
    menu_layout?: MenuLayoutPreference
    photo?: File | null
    removePhoto?: boolean
  },
  existingId?: string,
): Promise<PortfolioRecord> {
  const currentUserId = pb.authStore.record?.id
  if (!currentUserId) throw new Error('Usuário não autenticado.')

  const formData = new FormData()
  formData.append('user', currentUserId)
  formData.append('username', data.username.trim().toLowerCase())
  formData.append('display_name', data.display_name.trim())
  formData.append('bio', (data.bio || '').trim())
  formData.append('profession', (data.profession || '').trim())
  formData.append('company', (data.company || '').trim())
  formData.append('instagram', (data.instagram || '').replace(/^@/, '').trim())
  formData.append('website', (data.website || '').trim())
  formData.append('share_to_community', data.share_to_community ? 'true' : 'false')
  if (data.theme_color) formData.append('theme_color', data.theme_color)
  if (data.menu_layout) formData.append('menu_layout', data.menu_layout)

  if (data.photo) {
    formData.append('photo', data.photo)
  } else if (data.removePhoto) {
    formData.append('photo', '')
  }

  if (existingId) {
    return await pb.collection('portfolios').update<PortfolioRecord>(existingId, formData)
  }

  // Tenta encontrar existente primeiro para não duplicar
  const existing = await getPortfolioByUserId(currentUserId)
  if (existing) {
    return await pb.collection('portfolios').update<PortfolioRecord>(existing.id, formData)
  }

  return await pb.collection('portfolios').create<PortfolioRecord>(formData)
}

/**
 * Adiciona um novo item de trabalho a um portfólio
 */
export interface CreatePortfolioItemParams {
  portfolioId: string
  courseId?: string | null
  courseTitle?: string
  title: string
  description?: string
  link?: string
  position?: number
  image?: File | null
  contentType?: PortfolioContentType
  embedUrl?: string
  pdfFile?: File | null
  attachments?: File[]
  price?: number | null
  tags?: string[]
  isPublished?: boolean
  isFeatured?: boolean
  postToFeed?: boolean
  feedPostContent?: string
}

export interface UpdatePortfolioItemParams {
  courseId?: string | null
  courseTitle?: string
  title?: string
  description?: string
  link?: string
  position?: number
  image?: File | null
  removeImage?: boolean
  contentType?: PortfolioContentType
  embedUrl?: string
  pdfFile?: File | null
  removePdf?: boolean
  attachments?: File[]
  removeAttachments?: boolean
  price?: number | null
  tags?: string[]
  isPublished?: boolean
  isFeatured?: boolean
  postToFeed?: boolean
  feedPostContent?: string
}

/**
 * Adiciona um novo item de trabalho a um portfólio
 */
export async function createPortfolioItem(
  data: CreatePortfolioItemParams,
): Promise<PortfolioItemRecord> {
  const formData = new FormData()
  formData.append('portfolio', data.portfolioId)
  if (data.courseId) formData.append('course', data.courseId)
  if (data.courseTitle) formData.append('course_title', data.courseTitle)
  formData.append('title', data.title.trim())
  formData.append('description', (data.description || '').trim())
  if (data.link) formData.append('link', data.link.trim())
  formData.append('position', String(data.position ?? 0))
  if (data.image) formData.append('image', data.image)

  if (data.contentType) formData.append('content_type', data.contentType)
  if (data.embedUrl !== undefined) formData.append('embed_url', data.embedUrl.trim())
  if (data.pdfFile) formData.append('pdf_file', data.pdfFile)
  if (data.attachments && data.attachments.length > 0) {
    for (const file of data.attachments) {
      formData.append('attachments', file)
    }
  }
  if (data.price !== undefined && data.price !== null) {
    formData.append('price', String(data.price))
  }
  if (data.tags) {
    formData.append('tags', JSON.stringify(data.tags))
  }
  formData.append('is_published', data.isPublished !== false ? 'true' : 'false')
  formData.append('is_featured', data.isFeatured ? 'true' : 'false')

  const created = await pb.collection('portfolio_items').create<PortfolioItemRecord>(formData, {
    expand: 'course',
  })

  // Se o usuário optou por postar também no Feed da Comunidade
  if (data.postToFeed) {
    try {
      const { createPost } = await import('@/services/community')
      const content =
        data.feedPostContent?.trim() ||
        `Acabei de publicar um novo item no meu portfólio profissional: "${data.title}"${
          data.courseTitle ? ` no curso de ${data.courseTitle}` : ''
        }! Venha conferir na minha vitrine.`

      const post = await createPost(content, data.image || undefined, false, {
        title: data.title,
        summary: data.description ? data.description.slice(0, 160) : undefined,
      })

      if (post?.id) {
        await pb.collection('portfolio_items').update(created.id, {
          post_id: post.id,
        })
        created.post_id = post.id
      }
    } catch (postErr) {
      console.warn('Erro ao criar post vinculado no Feed:', postErr)
    }
  }

  return created
}

/**
 * Atualiza um item de trabalho do portfólio
 */
export async function updatePortfolioItem(
  itemId: string,
  data: UpdatePortfolioItemParams,
): Promise<PortfolioItemRecord> {
  const formData = new FormData()
  if (data.courseId !== undefined) {
    formData.append('course', data.courseId || '')
  }
  if (data.courseTitle !== undefined) {
    formData.append('course_title', data.courseTitle || '')
  }
  if (data.title !== undefined) formData.append('title', data.title.trim())
  if (data.description !== undefined) formData.append('description', data.description.trim())
  if (data.link !== undefined) formData.append('link', data.link.trim())
  if (data.position !== undefined) formData.append('position', String(data.position))

  if (data.image) {
    formData.append('image', data.image)
  } else if (data.removeImage) {
    formData.append('image', '')
  }

  if (data.contentType !== undefined) formData.append('content_type', data.contentType)
  if (data.embedUrl !== undefined) formData.append('embed_url', data.embedUrl.trim())

  if (data.pdfFile) {
    formData.append('pdf_file', data.pdfFile)
  } else if (data.removePdf) {
    formData.append('pdf_file', '')
  }

  if (data.attachments && data.attachments.length > 0) {
    for (const file of data.attachments) {
      formData.append('attachments', file)
    }
  } else if (data.removeAttachments) {
    formData.append('attachments', '')
  }

  if (data.price !== undefined) {
    if (data.price === null || data.price === 0) {
      formData.append('price', '0')
    } else {
      formData.append('price', String(data.price))
    }
  }

  if (data.tags !== undefined) {
    formData.append('tags', JSON.stringify(data.tags))
  }

  if (data.isPublished !== undefined) {
    formData.append('is_published', data.isPublished ? 'true' : 'false')
  }

  if (data.isFeatured !== undefined) {
    formData.append('is_featured', data.isFeatured ? 'true' : 'false')
  }

  const updated = await pb
    .collection('portfolio_items')
    .update<PortfolioItemRecord>(itemId, formData, {
      expand: 'course',
    })

  // Se solicitou postar no feed e ainda não tem post_id ou deseja publicar agora
  if (data.postToFeed && !updated.post_id) {
    try {
      const { createPost } = await import('@/services/community')
      const content =
        data.feedPostContent?.trim() ||
        `Acabei de publicar um novo item no meu portfólio profissional: "${updated.title}"${
          updated.course_title ? ` no curso de ${updated.course_title}` : ''
        }! Venha conferir na minha vitrine.`

      const post = await createPost(content, data.image || undefined, false, {
        title: updated.title,
        summary: updated.description ? updated.description.slice(0, 160) : undefined,
      })

      if (post?.id) {
        await pb.collection('portfolio_items').update(updated.id, {
          post_id: post.id,
        })
        updated.post_id = post.id
      }
    } catch (postErr) {
      console.warn('Erro ao criar post vinculado no Feed ao atualizar item:', postErr)
    }
  }

  return updated
}

/**
 * Remove um item do portfólio
 */
export async function deletePortfolioItem(itemId: string): Promise<boolean> {
  try {
    await pb.collection('portfolio_items').delete(itemId)
    return true
  } catch (err) {
    console.error('Erro ao deletar portfolio_item:', err)
    return false
  }
}

/**
 * Lista cursos em que o estudante tem matrícula ativa, progresso em aulas ou catálogo geral
 */
export async function listUserAvailableCourses(userId: string): Promise<
  Array<{
    id: string
    title: string
    slug: string
    course_cover?: string
    accent_color?: string
  }>
> {
  try {
    // 1. Busca catálogo de cursos disponíveis
    const catalog = await pb.collection('courses').getFullList<CourseRecord>({
      filter: 'active = true',
      sort: 'title',
    })

    return catalog.map((c) => ({
      id: c.id,
      title: c.title,
      slug: c.slug,
      course_cover: c.course_cover,
      accent_color: c.accent_color,
    }))
  } catch (err) {
    console.warn('Erro ao carregar cursos para portfólio:', err)
    return []
  }
}

/**
 * Retorna a URL completa da foto do portfólio
 */
export function getPortfolioPhotoUrl(portfolio: PortfolioRecord | null | undefined): string | null {
  if (!portfolio || !portfolio.photo) return null
  return pb.files.getURL(portfolio, portfolio.photo)
}

/**
 * Retorna a URL da imagem de um item de portfólio
 */
export function getPortfolioItemImageUrl(
  item: PortfolioItemRecord | null | undefined,
): string | null {
  if (!item || !item.image) return null
  return pb.files.getURL(item, item.image)
}

/**
 * Retorna a URL do arquivo PDF anexado ao item
 */
export function getPortfolioItemPdfUrl(
  item: PortfolioItemRecord | null | undefined,
): string | null {
  if (!item || !item.pdf_file) return null
  return pb.files.getURL(item, item.pdf_file)
}

/**
 * Retorna as URLs de todos os anexos do item
 */
export function getPortfolioItemAttachmentUrls(
  item: PortfolioItemRecord | null | undefined,
): string[] {
  if (!item || !item.attachments || !Array.isArray(item.attachments)) return []
  return item.attachments.map((filename) => pb.files.getURL(item, filename))
}

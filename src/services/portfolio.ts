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
  created: string
  updated: string
  expand?: {
    course?: CourseRecord
  }
}

export interface PortfolioGroupedCourse {
  courseId: string | null
  courseTitle: string
  courseSlug?: string
  courseCover?: string
  accentColor?: string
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
export async function createPortfolioItem(data: {
  portfolioId: string
  courseId?: string | null
  courseTitle?: string
  title: string
  description?: string
  link?: string
  position?: number
  image?: File | null
}): Promise<PortfolioItemRecord> {
  const formData = new FormData()
  formData.append('portfolio', data.portfolioId)
  if (data.courseId) formData.append('course', data.courseId)
  if (data.courseTitle) formData.append('course_title', data.courseTitle)
  formData.append('title', data.title.trim())
  formData.append('description', (data.description || '').trim())
  if (data.link) formData.append('link', data.link.trim())
  formData.append('position', String(data.position ?? 0))
  if (data.image) formData.append('image', data.image)

  return await pb.collection('portfolio_items').create<PortfolioItemRecord>(formData, {
    expand: 'course',
  })
}

/**
 * Atualiza um item de trabalho do portfólio
 */
export async function updatePortfolioItem(
  itemId: string,
  data: {
    courseId?: string | null
    courseTitle?: string
    title?: string
    description?: string
    link?: string
    position?: number
    image?: File | null
    removeImage?: boolean
  },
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

  return await pb.collection('portfolio_items').update<PortfolioItemRecord>(itemId, formData, {
    expand: 'course',
  })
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

import type { RecordModel } from 'pocketbase'
import pb from '@/lib/pocketbase/client'

export interface CareerDetailData {
  summary?: string
  what_they_do?: string
  why_it_matters?: string
  salary_context?: string
  salary_range?: { min: number; max: number; average?: number }
  key_responsibilities?: string[]
  essential_skills?: string[]
  soft_skills?: string[]
  tools_and_technologies?: string[]
  learning_tracks?: {
    title: string
    description?: string
    level?: string
    duration?: string
    course_slug?: string
  }[]
  suggested_courses?: { title: string; slug: string; tag?: string }[]
  market_trends?: string
  career_paths?: string[]
  related_slugs?: string[]
  entry_level_advice?: string
}

export interface CareerRecord extends RecordModel {
  name: string
  slug: string
  area: string
  emoji: string
  description: string
  salary_min: number
  salary_max: number
  salary_display: string
  level: 'Iniciante' | 'Intermediário' | 'Sênior'
  skills: string[]
  featured: boolean
  related_count: number
  details?: CareerDetailData
  about_text?: string
  day_in_the_life?: string
  pros?: string[]
  cons?: string[]
  entry_tips?: string[]
  tools?: string[]
  career_timeline?: string[]
  growth_potential?: string
}

export interface CareerFilterOptions {
  area?: string
  level?: string
  minSalary?: number
  maxSalary?: number
  salaryRange?: string
  search?: string
  featuredOnly?: boolean
  page?: number
  perPage?: number
}

export const CAREER_AREAS = [
  { name: 'Todas', emoji: '✨' },
  { name: 'Arquitetura', emoji: '🏛️' },
  { name: 'Audiovisual', emoji: '🎬' },
  { name: 'Design', emoji: '🎨' },
  { name: 'Escrita Criativa', emoji: '✍️' },
  { name: 'Games', emoji: '🎮' },
  { name: 'Marketing Digital', emoji: '📱' },
  { name: 'Moda', emoji: '👗' },
  { name: 'Música', emoji: '🎵' },
  { name: 'Produção', emoji: '🏭' },
  { name: 'Tecnologia', emoji: '💻' },
] as const

export const CAREER_LEVELS = [
  { label: 'Todos os níveis', value: 'todos' },
  { label: 'Iniciante', value: 'Iniciante' },
  { label: 'Intermediário', value: 'Intermediário' },
  { label: 'Sênior', value: 'Sênior' },
] as const

export const CAREER_SALARIES = [
  { label: 'Todos os salários', value: 'todos' },
  { label: 'Até R$ 5.000', value: 'ate_5k', max: 5000 },
  { label: 'R$ 5.000 a R$ 10.000', value: '5k_10k', min: 5000, max: 10000 },
  { label: 'R$ 10.000 a R$ 15.000', value: '10k_15k', min: 10000, max: 15000 },
  { label: 'Acima de R$ 15.000', value: 'acima_15k', min: 15000 },
] as const

/**
 * Lista todas as carreiras com filtros e paginação
 */
export async function listCareers(options: CareerFilterOptions = {}) {
  const { area, level, salaryRange, search, featuredOnly, page = 1, perPage = 150 } = options

  const filterParts: string[] = []

  if (area && area !== 'Todas') {
    filterParts.push(`area = '${area.replace(/'/g, "\\'")}'`)
  }

  if (level && level !== 'todos') {
    filterParts.push(`level = '${level.replace(/'/g, "\\'")}'`)
  }

  if (salaryRange && salaryRange !== 'todos') {
    const preset = CAREER_SALARIES.find((s) => s.value === salaryRange)
    if (preset && 'min' in preset && 'max' in preset) {
      filterParts.push(`salary_max >= ${preset.min} && salary_min <= ${preset.max}`)
    } else if (preset && 'max' in preset) {
      filterParts.push(`salary_min <= ${preset.max}`)
    } else if (preset && 'min' in preset) {
      filterParts.push(`salary_max >= ${preset.min}`)
    }
  }

  if (search && search.trim()) {
    const s = search.trim().replace(/'/g, "\\'")
    filterParts.push(`(name ~ '${s}' || description ~ '${s}' || area ~ '${s}')`)
  }

  if (featuredOnly) {
    filterParts.push('featured = true')
  }

  const filter = filterParts.join(' && ')

  try {
    const result = await pb.collection<CareerRecord>('careers').getList(page, perPage, {
      filter,
      sort: '-featured,name',
      requestKey: null,
    })
    return result
  } catch (err) {
    console.warn('Erro ao listar carreiras da coleção careers:', err)
    return {
      items: [] as CareerRecord[],
      page: 1,
      perPage,
      totalItems: 0,
      totalPages: 0,
    }
  }
}

/**
 * Obtém uma carreira pelo seu slug exclusivo
 */
export async function getCareerBySlug(slug: string): Promise<CareerRecord | null> {
  if (!slug) return null
  try {
    const cleanSlug = slug.trim().toLowerCase().replace(/'/g, "\\'")
    const record = await pb
      .collection<CareerRecord>('careers')
      .getFirstListItem(`slug = '${cleanSlug}'`, {
        requestKey: null,
      })
    return record
  } catch (err) {
    console.warn(`Carreira com slug "${slug}" não encontrada:`, err)
    return null
  }
}

/**
 * Obtém profissões relacionadas da mesma área ou com slugs semelhantes
 */
export async function getRelatedCareers(
  area: string,
  currentSlug: string,
  limit = 6,
): Promise<CareerRecord[]> {
  try {
    const cleanArea = area.replace(/'/g, "\\'")
    const cleanSlug = currentSlug.replace(/'/g, "\\'")
    const filter = `area = '${cleanArea}' && slug != '${cleanSlug}'`
    const result = await pb.collection<CareerRecord>('careers').getList(1, limit, {
      filter,
      sort: '-featured,name',
      requestKey: null,
    })
    return result.items
  } catch (err) {
    console.warn('Erro ao obter carreiras relacionadas:', err)
    return []
  }
}

/**
 * Registra XP de exploração de carreira (máximo 1 vez por carreira por usuário)
 */
export async function awardCareerExplorationXp(
  userId: string,
  careerSlug: string,
): Promise<{ awarded: boolean; xp: number }> {
  if (!userId || !careerSlug) return { awarded: false, xp: 0 }

  const XP_AMOUNT = 15
  const key = `career_explored_${careerSlug}`

  try {
    // Verifica se já recebeu achievement/conquista para esta carreira
    const existing = await pb.collection('achievements').getList(1, 1, {
      filter: `user = '${userId}' && key = '${key}'`,
      requestKey: null,
    })

    if (existing.totalItems > 0) {
      return { awarded: false, xp: 0 }
    }

    // Registra a conquista
    await pb.collection('achievements').create({
      user: userId,
      key,
      label: `Explorou Carreira: ${careerSlug}`,
      xp_reward: XP_AMOUNT,
      unlocked_at: new Date().toISOString(),
    })

    // Adiciona XP ao usuário
    try {
      const user = await pb.collection('users').getOne(userId, { requestKey: null })
      const currentMonth = Number(user.xp_month || 0)
      const currentTotal = Number(user.xp_total || 0)
      await pb.collection('users').update(userId, {
        xp_month: currentMonth + XP_AMOUNT,
        xp_total: currentTotal + XP_AMOUNT,
      })
    } catch (uErr) {
      console.warn('Erro ao atualizar saldo de XP do usuário:', uErr)
    }

    return { awarded: true, xp: XP_AMOUNT }
  } catch (err) {
    console.warn('Erro ao conceder XP de carreira:', err)
    return { awarded: false, xp: 0 }
  }
}

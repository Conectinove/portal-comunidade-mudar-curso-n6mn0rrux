/**
 * Serviço PÚBLICO de avaliações de cursos (página /avaliacoes, sem login).
 * Lê as coleções reais `courses` e `course_reviews` (list/view já são públicas
 * — regras vazias = público no PocketBase). A moderação em vigor é exclusão:
 * toda avaliação que existe na coleção foi aprovada; pendentes não existem.
 */
import pb from '@/lib/pocketbase/client'

export interface PublicCourseReview {
  id: string
  user_name: string
  rating: number
  comment: string
  created: string
}

export interface PublicCourseWithReviews {
  id: string
  title: string
  cover: string
  category: string
  average: number
  total: number
  reviews: PublicCourseReview[]
}

interface RawReview {
  id: string
  course: string
  user_name?: string
  rating: number
  comment?: string
  created: string
}

interface RawCourse {
  id: string
  title: string
  course_cover?: string
  category?: string
}

const MAX_RECORDS = 500

async function fetchAll<T>(collection: string, filter: string, sort: string): Promise<T[]> {
  const out: T[] = []
  let page = 1
  for (;;) {
    const res = await pb.collection(collection).getList<T>(page, 200, {
      filter,
      sort,
      requestKey: null,
    })
    out.push(...(res.items || []))
    if (out.length >= MAX_RECORDS || res.items.length < 200) break
    page += 1
  }
  return out
}

export type CourseReviewsSort = 'nota' | 'avaliacoes'

/**
 * Carrega cursos publicados com suas avaliações agregadas.
 * Cursos SEM avaliações vêm com total = 0 (a página decide como exibi-los).
 */
export async function getPublicCourseReviews(): Promise<{
  courses: PublicCourseWithReviews[]
  totalReviews: number
}> {
  const [rawCourses, rawReviews] = await Promise.all([
    fetchAll<RawCourse>('courses', 'is_published = true', '-created'),
    fetchAll<RawReview>('course_reviews', '', '-created'),
  ])

  const byCourse = new Map<string, PublicCourseReview[]>()
  for (const r of rawReviews) {
    if (!r.course) continue
    const arr = byCourse.get(r.course) || []
    arr.push({
      id: r.id,
      user_name: r.user_name || 'Aluno',
      rating: Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0))),
      comment: r.comment || '',
      created: r.created,
    })
    byCourse.set(r.course, arr)
  }

  const courses: PublicCourseWithReviews[] = rawCourses.map((c) => {
    const reviews = byCourse.get(c.id) || []
    const total = reviews.length
    const average =
      total > 0 ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / total) * 10) / 10 : 0
    return {
      id: c.id,
      title: c.title,
      cover: c.course_cover || '',
      category: c.category || '',
      average,
      total,
      reviews,
    }
  })

  return { courses, totalReviews: rawReviews.length }
}

/** Normaliza texto para busca (acentos/caixa). */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

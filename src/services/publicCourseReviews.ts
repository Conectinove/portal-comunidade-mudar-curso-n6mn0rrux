// Serviço público de avaliações de cursos (coleção course_reviews, leitura pública).
// Fonte única de agregação usada por /avaliacoes, home pública e cards de curso
// (frentes 1-3): média/nota por curso vêm SEMPRE daqui.

import pb from '@/lib/pocketbase/client'
import { useEffect, useState } from 'react'

export interface PublicCourseReview {
  id: string
  course: string
  rating: number
  comment: string
  user_name: string
  created: string
  instructor_reply?: string
  instructor_reply_at?: string
}

export interface CourseRatingInfo {
  courseId: string
  average: number // 0 quando não há avaliações
  count: number
}

export interface PublicCourseWithReviews {
  id: string
  title: string
  cover: string
  instructor_name: string
  average: number
  total: number
  reviews: PublicCourseReview[]
}

const LIST_LIMIT = 500

/** Normaliza texto para busca (minúsculas, sem acentos). */
export function normalizeText(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function mapReview(item: any): PublicCourseReview {
  return {
    id: item.id,
    course: item.course || '',
    rating: Number(item.rating) || 0,
    comment: item.comment || '',
    user_name: item.user_name || 'Aluno',
    created: item.created || '',
    instructor_reply: item.instructor_reply || '',
    instructor_reply_at: item.instructor_reply_at || '',
  }
}

/** Agrega avaliações por curso: média e contagem. */
export function aggregateRatingsByCourse(
  reviews: PublicCourseReview[],
): Map<string, CourseRatingInfo> {
  const map = new Map<string, CourseRatingInfo>()
  for (const r of reviews) {
    if (!r.course) continue
    const cur = map.get(r.course) || { courseId: r.course, average: 0, count: 0 }
    const total = cur.average * cur.count + r.rating
    cur.count += 1
    cur.average = Math.round((total / cur.count) * 10) / 10
    map.set(r.course, cur)
  }
  return map
}

async function fetchAllReviews(): Promise<PublicCourseReview[]> {
  try {
    const res = await pb.collection('course_reviews').getList(1, LIST_LIMIT, {
      sort: '-created',
      requestKey: 'public-course-reviews',
    })
    return (res.items || []).map(mapReview)
  } catch {
    return []
  }
}

/**
 * Lista pública de cursos avaliados: cursos publicados com suas avaliações
 * agregadas (média + contagem), ordenados por nota.
 */
export async function getPublicCourseReviews(): Promise<{ courses: PublicCourseWithReviews[] }> {
  const reviews = await fetchAllReviews()
  let courseRecords: any[] = []
  try {
    const res = await pb.collection('courses').getList(1, 500, {
      filter: 'is_published = true',
      requestKey: 'public-rated-courses',
    })
    courseRecords = res.items || []
  } catch {
    courseRecords = []
  }

  const byCourse = new Map<string, PublicCourseReview[]>()
  for (const r of reviews) {
    const list = byCourse.get(r.course) || []
    list.push(r)
    byCourse.set(r.course, list)
  }

  const courses: PublicCourseWithReviews[] = []
  for (const c of courseRecords) {
    const list = byCourse.get(c.id) || []
    if (list.length === 0) continue
    const sum = list.reduce((acc, r) => acc + (r.rating || 0), 0)
    courses.push({
      id: c.id,
      title: c.title || c.name || 'Curso',
      cover: c.course_cover || '',
      instructor_name: c.instructor_name || '',
      average: list.length > 0 ? Math.round((sum / list.length) * 10) / 10 : 0,
      total: list.length,
      reviews: list,
    })
  }
  courses.sort((a, b) => b.average - a.average || b.total - a.total)
  return { courses }
}

/** Hook: todas as avaliações + agregação por curso (home pública, cards). */
export function usePublicCourseReviews() {
  const [reviews, setReviews] = useState<PublicCourseReview[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    fetchAllReviews().then((list) => {
      if (alive) {
        setReviews(list)
        setLoading(false)
      }
    })
    return () => {
      alive = false
    }
  }, [])

  const ratingsByCourse = aggregateRatingsByCourse(reviews)
  return { reviews, ratingsByCourse, loading }
}

/** Hook: avaliações de um curso (seção de avaliações da página do curso). */
export function useCourseReviews(courseId?: string) {
  const [reviews, setReviews] = useState<PublicCourseReview[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!courseId) {
      setReviews([])
      setLoading(false)
      return
    }
    let alive = true
    setLoading(true)
    pb.collection('course_reviews')
      .getList(1, 50, {
        filter: `course = "${courseId}"`,
        sort: '-created',
        requestKey: `course-reviews-${courseId}`,
      })
      .then((res: any) => {
        if (!alive) return
        setReviews((res.items || []).map(mapReview))
        setLoading(false)
      })
      .catch(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [courseId])

  const refresh = async () => {
    if (!courseId) return
    try {
      const res = await pb.collection('course_reviews').getList(1, 50, {
        filter: `course = "${courseId}"`,
        sort: '-created',
        requestKey: `course-reviews-${courseId}-${Date.now()}`,
      })
      setReviews((res.items || []).map(mapReview))
    } catch {
      /* mantém lista atual */
    }
  }

  return { reviews, loading, refresh }
}

/**
 * Média exibida em cards de curso: usa SEMPRE o agregado de course_reviews
 * (mesma fonte da página /avaliacoes). Fallback: campo rating do curso,
 * sem contagem.
 */
export function getCourseRatingDisplay(
  courseId: string,
  ratingsByCourse: Map<string, CourseRatingInfo>,
  courseRating?: number | null,
): { average: number; count: number; fromReviews: boolean } {
  const agg = ratingsByCourse.get(courseId)
  if (agg && agg.count > 0) {
    return { average: agg.average, count: agg.count, fromReviews: true }
  }
  const fallback = Number(courseRating) || 0
  if (fallback > 0) {
    return { average: fallback, count: 0, fromReviews: false }
  }
  return { average: 0, count: 0, fromReviews: false }
}

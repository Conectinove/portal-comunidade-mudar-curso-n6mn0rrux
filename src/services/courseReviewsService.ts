import pb from '@/lib/pocketbase/client'
import type { CourseReviewRecord } from '@/types/community'

export interface CourseReviewsSummary {
  average: number
  total: number
  distribution: {
    stars: number
    count: number
    percent: number
  }[]
  reviews: CourseReviewRecord[]
  userReview?: CourseReviewRecord | null
}

// course_reviews ganhou instructor_reply / instructor_reply_at (mig 1775000400),
// mas o CourseReviewRecord ainda não os tipa — mantemos opcional via interseção.
export type CourseReviewWithReply = CourseReviewRecord & {
  instructor_reply?: string
  instructor_reply_at?: string
}

/**
 * Recalcula e atualiza o campo rating agregado do curso na coleção 'courses'.
 */
export async function syncCourseAverageRating(courseId: string): Promise<number> {
  try {
    const allReviews = await pb.collection('course_reviews').getFullList<CourseReviewRecord>({
      filter: `course = "${courseId}"`,
      fields: 'id,rating',
      requestKey: null,
    })

    const total = allReviews.length
    const average = total > 0 ? allReviews.reduce((sum, r) => sum + r.rating, 0) / total : 0
    const roundedAvg = Math.round(average * 10) / 10

    // Atualiza silenciosamente no curso
    await pb.collection('courses').update(
      courseId,
      {
        rating: roundedAvg > 0 ? roundedAvg : null,
      },
      { requestKey: null },
    )

    return roundedAvg
  } catch (err) {
    console.warn('[courseReviewsService] Falha ao sincronizar média do curso:', err)
    return 0
  }
}

/**
 * Notifica administradores ou instrutor do curso sobre nova avaliação.
 */
async function notifyAdminsAboutReview(params: {
  courseTitle: string
  studentName: string
  rating: number
  comment?: string
}) {
  try {
    // Busca administradores mestres
    const admins = await pb.collection('users').getFullList({
      filter: 'role = "admin" || role = "admin_master"',
      fields: 'id',
      requestKey: null,
    })

    const title = `⭐ Nova avaliação em ${params.courseTitle}`
    const stars = '★'.repeat(params.rating) + '☆'.repeat(5 - params.rating)
    const commentSnippet = params.comment ? `\n"${params.comment.slice(0, 100)}..."` : ''
    const body = `${params.studentName} avaliou com nota ${params.rating}/5 (${stars})${commentSnippet}`

    for (const admin of admins) {
      // Ignora se for o próprio usuário
      if (admin.id === pb.authStore.record?.id) continue

      await pb
        .collection('notifications')
        .create(
          {
            user: admin.id,
            title,
            body,
            read: false,
          },
          { requestKey: null },
        )
        .catch(() => null)
    }
  } catch (err) {
    console.warn('[courseReviewsService] Falha ao disparar notificação aos admins:', err)
  }
}

/**
 * Carrega todas as avaliações de um curso e calcula resumo estatístico e avaliação do usuário logado.
 */
export async function getCourseReviewsSummary(
  courseId: string,
  currentUserId?: string,
): Promise<CourseReviewsSummary> {
  try {
    const reviews = await pb.collection('course_reviews').getFullList<CourseReviewRecord>({
      filter: `course = "${courseId}"`,
      sort: '-created',
      expand: 'user',
      requestKey: null,
    })

    const total = reviews.length
    const average = total > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 0

    // Contadores por estrela (5 a 1)
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    reviews.forEach((r) => {
      const star = Math.min(5, Math.max(1, Math.round(r.rating || 5)))
      counts[star] = (counts[star] || 0) + 1
    })

    const distribution = [5, 4, 3, 2, 1].map((stars) => {
      const count = counts[stars] || 0
      const percent = total > 0 ? Math.round((count / total) * 100) : 0
      return { stars, count, percent }
    })

    const userReview = currentUserId ? reviews.find((r) => r.user === currentUserId) || null : null

    return {
      average: Math.round(average * 10) / 10,
      total,
      distribution,
      reviews,
      userReview,
    }
  } catch (err) {
    console.warn('[courseReviewsService] Erro ao carregar avaliações do curso:', err)
    return {
      average: 0,
      total: 0,
      distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0, percent: 0 })),
      reviews: [],
      userReview: null,
    }
  }
}

/**
 * Salva ou atualiza uma avaliação (upsert baseado em curso + usuário).
 */
export async function submitCourseReview(params: {
  courseId: string
  courseTitle?: string
  userId: string
  userName: string
  rating: number
  comment?: string
}): Promise<CourseReviewRecord> {
  // Verifica se já existe avaliação para este par curso + usuário
  let existingId: string | null = null
  try {
    const existing = await pb
      .collection('course_reviews')
      .getFirstListItem<CourseReviewRecord>(
        `course = "${params.courseId}" && user = "${params.userId}"`,
        { requestKey: null },
      )
    if (existing?.id) {
      existingId = existing.id
    }
  } catch {
    existingId = null
  }

  let result: CourseReviewRecord
  const cleanRating = Math.min(5, Math.max(1, Math.round(params.rating)))

  if (existingId) {
    result = await pb.collection('course_reviews').update<CourseReviewRecord>(
      existingId,
      {
        rating: cleanRating,
        comment: params.comment?.trim() || '',
        user_name: params.userName,
      },
      { requestKey: null },
    )
  } else {
    result = await pb.collection('course_reviews').create<CourseReviewRecord>(
      {
        course: params.courseId,
        user: params.userId,
        user_name: params.userName,
        rating: cleanRating,
        comment: params.comment?.trim() || '',
      },
      { requestKey: null },
    )

    // Notifica admins apenas em novas avaliações
    void notifyAdminsAboutReview({
      courseTitle: params.courseTitle || 'Curso MudarCurso',
      studentName: params.userName,
      rating: cleanRating,
      comment: params.comment,
    })
  }

  // Recalcula média no registro do curso
  void syncCourseAverageRating(params.courseId)

  return result
}

/**
 * Atualiza nota e/ou comentário da avaliação do próprio autor (as regras da
 * coleção course_reviews permitem update pelo record owner — user = auth.id).
 * Recalcula a média agregada do curso depois de salvar.
 */
export async function updateCourseReview(params: {
  reviewId: string
  rating: number
  comment?: string
  userName?: string
}): Promise<CourseReviewRecord> {
  const cleanRating = Math.min(5, Math.max(1, Math.round(params.rating)))
  const data: Record<string, unknown> = {
    rating: cleanRating,
    comment: params.comment?.trim() || '',
  }
  if (params.userName) data.user_name = params.userName

  const result = await pb
    .collection('course_reviews')
    .update<CourseReviewRecord>(params.reviewId, data, { requestKey: null })
  void syncCourseAverageRating(result.course)
  return result
}

/**
 * Exclui uma avaliação e sincroniza a média agregada do curso.
 */
export async function deleteCourseReview(reviewId: string, courseId: string): Promise<boolean> {
  try {
    await pb.collection('course_reviews').delete(reviewId, { requestKey: null })
    void syncCourseAverageRating(courseId)
    return true
  } catch (err) {
    console.error('[courseReviewsService] Erro ao excluir avaliação:', err)
    throw err
  }
}

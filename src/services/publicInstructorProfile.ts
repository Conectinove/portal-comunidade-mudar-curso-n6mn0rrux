import { pb } from '@/lib/pocketbase/client'
import { getPublicCourseReviews, normalizeText } from '@/services/publicCourseReviews'

export interface PublicInstructorData {
  slug: string
  name: string
  bio: string
  avatarUrl: string
  courseCount: number
  courses: Array<{ id: string; title: string; cover: string; average: number; total: number }>
  reviews: Array<{
    id: string
    courseId: string
    courseTitle: string
    user_name: string
    rating: number
    comment: string
    created: string
    instructor_reply: string
  }>
}

/** Gera o mesmo slug usado nos links /comunidade/instrutor/:slug. */
export function instructorSlug(name: string): string {
  return normalizeText(name || '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

/**
 * Agrega dados públicos de um instrutor a partir do nome dele nos cursos publicados:
 * bio/avatar quando existirem em users.name, cursos e avaliações reais (média + contagem).
 * Nada de dados inventados: instrutor inexistente devolve null e a página mostra estado vazio.
 */
export async function getPublicInstructorProfile(
  slug: string,
): Promise<PublicInstructorData | null> {
  const wanted = normalizeText(slug.replace(/-/g, ' '))
  if (!wanted) return null
  const { courses } = await getPublicCourseReviews()
  const matching = courses.filter((c) => instructorSlug(c.instructor_name) === slug)
  if (matching.length === 0) return null

  // Nome canônico: o mais longo entre os cursos (variações do mesmo nome podem existir)
  const name = matching.map((c) => c.instructor_name.trim()).sort((a, b) => b.length - a.length)[0]

  // Bio/avatar: procura em users pelo mesmo nome (campo público do perfil de instrutor)
  let bio = ''
  let avatarUrl = ''
  try {
    const users = await pb.collection('users').getList(1, 100, {
      filter: `name ~ "${name.replace(/"/g, '\\"')}"`,
      requestKey: 'public-instructor-user-' + slug,
    })
    const user = users.items?.[0]
    if (user) {
      bio = user.bio || user.about || ''
      if (user.avatar) avatarUrl = pb.files.getURL(user, user.avatar, { thumb: '200x200' })
    }
  } catch {
    bio = ''
    avatarUrl = ''
  }

  const reviews: PublicInstructorData['reviews'] = []
  for (const c of matching) {
    for (const r of c.reviews) {
      reviews.push({
        id: r.id,
        courseId: c.id,
        courseTitle: c.title,
        user_name: r.user_name,
        rating: r.rating,
        comment: r.comment,
        created: r.created,
        instructor_reply: r.instructor_reply || '',
      })
    }
  }
  reviews.sort((a, b) => (a.created < b.created ? 1 : -1))

  return {
    slug,
    name,
    bio,
    avatarUrl,
    courseCount: matching.length,
    courses: matching.map((c) => ({
      id: c.id,
      title: c.title,
      cover: c.cover,
      average: c.average,
      total: c.total,
    })),
    reviews: reviews.slice(0, 30),
  }
}

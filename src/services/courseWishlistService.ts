/// <reference path="../../node_modules/typescript/lib/lib.dom.d.ts" />
import pb from '@/lib/pocketbase/client'
import { ClientResponseError } from 'pocketbase'

export interface WishlistItem {
  id: string
  user: string
  course: string
  created: string
  expand?: {
    course?: {
      id: string
      title: string
      slug?: string
      price?: number
      course_cover?: string
      instructor_name?: string
      description?: string
    }
  }
}

function isNotFound(err: unknown): boolean {
  return err instanceof ClientResponseError && err.status === 404
}

/** O usuário logado já salvou este curso na lista de desejos? */
export async function isCourseWishlisted(courseId: string, userId?: string): Promise<boolean> {
  const uid = userId || pb.authStore?.record?.id
  if (!uid || !courseId) return false
  try {
    const rec = await pb
      .collection('course_wishlist')
      .getFirstListItem(`user = "${uid}" && course = "${courseId}"`, {
        fields: 'id',
        requestKey: null,
      })
    return Boolean(rec?.id)
  } catch (err) {
    if (isNotFound(err)) return false
    return false
  }
}

/** Salva o curso na lista de desejos (idempotente). */
export async function addCourseToWishlist(
  courseId: string,
  userId?: string,
): Promise<{ ok: boolean; alreadyThere?: boolean }> {
  const uid = userId || pb.authStore?.record?.id
  if (!uid || !courseId) return { ok: false }
  try {
    await pb
      .collection('course_wishlist')
      .create({ user: uid, course: courseId }, { requestKey: null })
    return { ok: true }
  } catch (err) {
    // unique user+course: se já existe, trata como sucesso
    if (err instanceof ClientResponseError && err.status === 400)
      return { ok: true, alreadyThere: true }
    return { ok: false }
  }
}

/** Remove o curso da lista de desejos (se estiver lá). */
export async function removeCourseFromWishlist(
  courseId: string,
  userId?: string,
): Promise<{ ok: boolean }> {
  const uid = userId || pb.authStore?.record?.id
  if (!uid || !courseId) return { ok: false }
  try {
    const rec = await pb
      .collection('course_wishlist')
      .getFirstListItem(`user = "${uid}" && course = "${courseId}"`, { requestKey: null })
    await pb.collection('course_wishlist').delete(rec.id, { requestKey: null })
    return { ok: true }
  } catch (err) {
    if (isNotFound(err)) return { ok: true }
    return { ok: false }
  }
}

/** Lista de desejos do usuário com dados do curso expandidos (mais novo primeiro). */
export async function listCourseWishlist(userId?: string): Promise<WishlistItem[]> {
  const uid = userId || pb.authStore?.record?.id
  if (!uid) return []
  try {
    const list = await pb.collection('course_wishlist').getFullList({
      filter: `user = "${uid}"`,
      sort: '-created',
      expand: 'course',
      requestKey: null,
    })
    return list as unknown as WishlistItem[]
  } catch {
    return []
  }
}

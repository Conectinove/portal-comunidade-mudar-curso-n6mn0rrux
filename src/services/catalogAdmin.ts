import pb from '@/lib/pocketbase/client'
import { isMasterAdmin } from '@/lib/roles'
import type { UserRecord } from '@/lib/roles'

/**
 * Serviço admin do Catálogo de Cursos (hub /catalogo — portal CtLabs).
 * Todos os writes são gated no cliente por Admin Master (isMasterAdmin) e
 * reutilizam as regras existentes da coleção `courses` (nenhuma policy nova).
 */

export interface CatalogCourseRecord {
  id: string
  title: string
  slug: string
  description?: string
  category?: string
  course_cover?: string
  active?: boolean
  is_published?: boolean
  is_destaque_home?: boolean
  included_in_plan?: boolean
  sort_order?: number
  created?: string
  updated?: string
  [key: string]: unknown
}

export interface CatalogCourseInput {
  title: string
  slug?: string
  description?: string
  category?: string
  course_cover?: string
  active?: boolean
  is_published?: boolean
  is_destaque_home?: boolean
  included_in_plan?: boolean
}

export class SlugConflictError extends Error {
  candidateSlug: string
  constructor(candidateSlug: string) {
    super('Já existe um curso com o slug gerado. Confirme para usar o slug alternativo.')
    this.name = 'SlugConflictError'
    this.candidateSlug = candidateSlug
  }
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

async function assertAdmin(): Promise<void> {
  const user = pb.authStore.record as unknown as UserRecord | null
  if (!isMasterAdmin(user)) {
    throw new Error('Apenas Admin Master pode gerenciar o catálogo de cursos.')
  }
}

async function slugExists(slug: string, ignoreId?: string): Promise<boolean> {
  try {
    const found = await pb.collection('courses').getList(1, 1, {
      filter: `slug = "${slug}"${ignoreId ? ` && id != "${ignoreId}"` : ''}`,
      requestKey: null,
    })
    return found.items.length > 0
  } catch {
    return false
  }
}

async function uniqueSlug(base: string, ignoreId?: string): Promise<string> {
  if (!(await slugExists(base, ignoreId))) return base
  for (let i = 2; i < 50; i++) {
    const candidate = `${base}-${i}`
    if (!(await slugExists(candidate, ignoreId))) return candidate
  }
  return `${base}-${Date.now()}`
}

export async function listCatalogCourses(): Promise<CatalogCourseRecord[]> {
  await assertAdmin()
  try {
    return await pb.collection('courses').getFullList<CatalogCourseRecord>({
      sort: 'sort_order,title',
      requestKey: null,
    })
  } catch {
    return await pb.collection('courses').getFullList<CatalogCourseRecord>({
      sort: 'title',
      requestKey: null,
    })
  }
}

export async function createCatalogCourse(input: CatalogCourseInput): Promise<CatalogCourseRecord> {
  await assertAdmin()
  const slug = await uniqueSlug(
    input.slug && input.slug.trim() ? slugify(input.slug) : slugify(input.title),
  )
  return await pb.collection('courses').create<CatalogCourseRecord>(
    {
      title: input.title.trim(),
      slug,
      description: input.description || '',
      category: input.category || '',
      course_cover: input.course_cover || '',
      active: input.active ?? true,
      is_published: input.is_published ?? true,
      is_destaque_home: input.is_destaque_home ?? false,
      included_in_plan: input.included_in_plan ?? false,
    },
    { requestKey: null },
  )
}

export async function updateCatalogCourse(
  id: string,
  input: Partial<CatalogCourseInput>,
): Promise<CatalogCourseRecord> {
  await assertAdmin()
  const payload: Record<string, unknown> = {}
  if (input.title !== undefined) payload.title = input.title.trim()
  if (input.description !== undefined) payload.description = input.description
  if (input.category !== undefined) payload.category = input.category
  if (input.course_cover !== undefined) payload.course_cover = input.course_cover
  if (input.active !== undefined) payload.active = input.active
  if (input.is_published !== undefined) payload.is_published = input.is_published
  if (input.is_destaque_home !== undefined) payload.is_destaque_home = input.is_destaque_home
  if (input.included_in_plan !== undefined) payload.included_in_plan = input.included_in_plan
  if (input.slug !== undefined && input.slug.trim()) {
    const desired = slugify(input.slug)
    if (await slugExists(desired, id)) {
      throw new SlugConflictError(await uniqueSlug(desired, id))
    }
    payload.slug = desired
  }
  return await pb.collection('courses').update<CatalogCourseRecord>(id, payload, {
    requestKey: null,
  })
}

export async function duplicateCatalogCourse(
  course: CatalogCourseRecord,
  opts: { force?: boolean; candidateSlug?: string } = {},
): Promise<CatalogCourseRecord> {
  await assertAdmin()
  const baseSlug = `${course.slug}-copia`
  if (!opts.force && (await slugExists(baseSlug))) {
    throw new SlugConflictError(await uniqueSlug(baseSlug))
  }
  const slug = opts.force ? await uniqueSlug(opts.candidateSlug || baseSlug) : baseSlug
  return await pb.collection('courses').create<CatalogCourseRecord>(
    {
      title: `${course.title} (cópia)`,
      slug,
      description: course.description || '',
      category: course.category || '',
      course_cover: course.course_cover || '',
      active: course.active ?? true,
      is_published: course.is_published ?? true,
      is_destaque_home: course.is_destaque_home ?? false,
      included_in_plan: course.included_in_plan === true,
      price: typeof course.price === 'number' ? course.price : undefined,
      instructor_name: (course.instructor_name as string) || '',
      course_level: (course.course_level as string) || '',
    },
    { requestKey: null },
  )
}

/**
 * Exclusão com soft-delete quando a base suporta `deleted_at` (tenta primeiro);
 * caso contrário faz delete real do registro.
 */
export async function deleteCatalogCourse(course: CatalogCourseRecord): Promise<{ soft: boolean }> {
  await assertAdmin()
  try {
    await pb
      .collection('courses')
      .update(course.id, { deleted_at: new Date().toISOString() }, { requestKey: null })
    return { soft: true }
  } catch {
    await pb.collection('courses').delete(course.id, { requestKey: null })
    return { soft: false }
  }
}

export async function reorderCatalogCourses(orderedIds: string[]): Promise<void> {
  await assertAdmin()
  for (let i = 0; i < orderedIds.length; i++) {
    try {
      await pb
        .collection('courses')
        .update(orderedIds[i], { sort_order: i + 1 }, { requestKey: null })
    } catch {
      /* base antiga sem sort_order — ignora silenciosamente */
    }
  }
}

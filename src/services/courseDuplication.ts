/**
 * Duplicação de curso (curso + módulos + aulas) para a Sala de Aula.
 * Criação sequencial no padrão das gravações do portal (PocketBase), com
 * slug único garantido por sondagem (getFirstListItem → 404 = livre).
 */
import pb from '@/lib/pocketbase/client'
import type { CourseRecord, CourseModuleRecord, ClassroomLessonRecord } from '@/types/community'

export interface DuplicateCourseResult {
  course: CourseRecord
  modulesCopied: number
  lessonsCopied: number
  lessonsFailed: number
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

async function ensureUniqueSlug(base: string): Promise<string> {
  const candidateBase = base || 'curso-copia'
  let candidate = candidateBase
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const taken = await pb
      .collection('courses')
      .getFirstListItem(`slug = "${candidate}"`, { requestKey: null })
      .then(() => true)
      .catch(() => false)
    if (!taken) return candidate
    candidate = `${candidateBase}-${Date.now().toString(36).slice(-5)}${attempt || ''}`
  }
  return `${candidateBase}-${Date.now().toString(36)}`
}

export async function duplicateCourse(courseId: string): Promise<DuplicateCourseResult> {
  const source = await pb.collection('courses').getOne<CourseRecord>(courseId, { requestKey: null })

  const baseSlug = slugify(`${source.title || 'curso'} copia`)
  const uniqueSlug = await ensureUniqueSlug(baseSlug)

  const {
    id: _id,
    created: _c,
    updated: _u,
    collectionId: _ci,
    collectionName: _cn,
    ...courseRest
  } = source as unknown as Record<string, unknown>

  const newCourse = await pb.collection('courses').create<CourseRecord>({
    ...courseRest,
    title: `${source.title || 'Curso'} (Cópia)`,
    slug: uniqueSlug,
  })

  // Módulos do curso original (campo `course`; alguns registros legados usam course_id)
  const modules = await pb
    .collection('course_modules')
    .getFullList<CourseModuleRecord>({
      filter: `course = "${courseId}"`,
      sort: 'order',
      requestKey: null,
    })
    .catch(async () =>
      pb
        .collection('course_modules')
        .getFullList<CourseModuleRecord>({
          filter: `course_id = "${courseId}"`,
          sort: 'order',
          requestKey: null,
        })
        .catch(() => [] as CourseModuleRecord[]),
    )

  const moduleIdMap = new Map<string, string>()
  for (const mod of modules) {
    try {
      const {
        id: _mid,
        created: _mc,
        updated: _mu,
        collectionId: _mci,
        collectionName: _mcn,
        ...modRest
      } = mod as unknown as Record<string, unknown>
      if ('course' in modRest || modRest.course !== undefined) modRest.course = newCourse.id
      if ('course_id' in modRest) modRest.course_id = newCourse.id
      const copy = await pb.collection('course_modules').create(modRest)
      moduleIdMap.set(mod.id, copy.id)
    } catch {
      /* módulo individual falhou: segue a duplicação */
    }
  }

  // Aulas do curso original (coleção classroom_lessons; course_id é o campo canônico)
  let lessons = await pb
    .collection('classroom_lessons')
    .getFullList<ClassroomLessonRecord>({
      filter: `course_id = "${courseId}"`,
      sort: 'order',
      requestKey: null,
    })
    .catch(() => [] as ClassroomLessonRecord[])
  if (lessons.length === 0) {
    lessons = await pb
      .collection('classroom_lessons')
      .getFullList<ClassroomLessonRecord>({
        filter: `course = "${courseId}"`,
        sort: 'order',
        requestKey: null,
      })
      .catch(() => [] as ClassroomLessonRecord[])
  }

  let lessonsCopied = 0
  let lessonsFailed = 0
  for (const lesson of lessons) {
    try {
      const {
        id: _lid,
        created: _lc,
        updated: _lu,
        collectionId: _lci,
        collectionName: _lcn,
        ...lessonRest
      } = lesson as unknown as Record<string, unknown>
      if ('course_id' in lessonRest) lessonRest.course_id = newCourse.id
      if ('course' in lessonRest && lessonRest.course !== undefined)
        lessonRest.course = newCourse.id
      const originalModuleId =
        (lessonRest.module_id as string) || (lessonRest.module as string) || ''
      if (originalModuleId && moduleIdMap.has(originalModuleId)) {
        if ('module_id' in lessonRest) lessonRest.module_id = moduleIdMap.get(originalModuleId)
        if ('module' in lessonRest && lessonRest.module !== undefined) {
          lessonRest.module = moduleIdMap.get(originalModuleId)
        }
      } else if (originalModuleId) {
        // Módulo original não foi duplicado: aula fica sem módulo em vez de apontar para o curso errado
        if ('module_id' in lessonRest) lessonRest.module_id = ''
        if ('module' in lessonRest && lessonRest.module !== undefined) lessonRest.module = ''
      }
      await pb.collection('classroom_lessons').create(lessonRest)
      lessonsCopied += 1
    } catch {
      lessonsFailed += 1
    }
  }

  return { course: newCourse, modulesCopied: moduleIdMap.size, lessonsCopied, lessonsFailed }
}

import pb from '@/lib/pocketbase/client'
import type { CourseForumThreadRecord, CourseLabTaskRecord } from '@/types/community'

export async function listCourseForumThreads(
  courseId: string,
  category?: string,
): Promise<CourseForumThreadRecord[]> {
  try {
    let filter = `course = "${courseId}"`
    if (category && category !== 'Todas') {
      filter += ` && category = "${category}"`
    }
    const records = await pb
      .collection('course_forum_threads')
      .getFullList<CourseForumThreadRecord>({
        filter,
        sort: '-is_pinned,-created',
        expand: 'user,course',
        requestKey: null,
      })
    return records
  } catch (err) {
    console.warn('[courseForum] Erro ao listar tópicos do fórum:', err)
    return []
  }
}

export async function createCourseForumThread(data: {
  course: string
  user: string
  title: string
  content: string
  category: string
}): Promise<CourseForumThreadRecord> {
  const record = await pb.collection('course_forum_threads').create<CourseForumThreadRecord>(
    {
      course: data.course,
      user: data.user,
      title: data.title,
      content: data.content,
      category: data.category,
      answers_count: 0,
      is_pinned: false,
      is_resolved: false,
    },
    { expand: 'user,course', requestKey: null },
  )
  return record
}

export async function deleteCourseForumThread(threadId: string): Promise<boolean> {
  try {
    await pb.collection('course_forum_threads').delete(threadId, { requestKey: null })
    return true
  } catch (err) {
    console.warn('[courseForum] Erro ao deletar tópico:', err)
    return false
  }
}

export async function listCourseLabTasks(
  courseId: string,
  userId: string,
): Promise<CourseLabTaskRecord[]> {
  if (!courseId || !userId) return []
  try {
    const records = await pb.collection('course_lab_tasks').getFullList<CourseLabTaskRecord>({
      filter: `course = "${courseId}" && user = "${userId}"`,
      requestKey: null,
    })
    return records
  } catch (err) {
    console.warn('[courseLabTasks] Erro ao listar tarefas de laboratório:', err)
    return []
  }
}

export async function toggleCourseLabTask(params: {
  course: string
  user: string
  lesson_id?: string
  task_key: string
  completed: boolean
}): Promise<CourseLabTaskRecord> {
  // Tenta encontrar registro existente
  try {
    let existing: CourseLabTaskRecord | null = null
    try {
      existing = await pb
        .collection('course_lab_tasks')
        .getFirstListItem<CourseLabTaskRecord>(
          `course = "${params.course}" && user = "${params.user}" && task_key = "${params.task_key}"`,
          { requestKey: null },
        )
    } catch {
      existing = null
    }

    if (existing) {
      return await pb
        .collection('course_lab_tasks')
        .update<CourseLabTaskRecord>(
          existing.id,
          { completed: params.completed },
          { requestKey: null },
        )
    } else {
      return await pb.collection('course_lab_tasks').create<CourseLabTaskRecord>(
        {
          course: params.course,
          user: params.user,
          lesson_id: params.lesson_id || '',
          task_key: params.task_key,
          completed: params.completed,
        },
        { requestKey: null },
      )
    }
  } catch (err) {
    console.error('[courseLabTasks] Erro ao alternar tarefa:', err)
    throw err
  }
}

export async function checkUserCourseEnrollment(
  courseId: string,
  userId: string,
): Promise<boolean> {
  if (!courseId || !userId) return false
  try {
    const list = await pb.collection('enrollments').getList(1, 1, {
      filter: `student = "${userId}" && (course = "${courseId}" || class.course = "${courseId}")`,
      requestKey: null,
    })
    return list.totalItems > 0
  } catch (err) {
    console.warn('[checkUserCourseEnrollment] Erro ao checar matrícula:', err)
    return false
  }
}

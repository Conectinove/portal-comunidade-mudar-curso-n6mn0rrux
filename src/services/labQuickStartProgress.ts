// src/services/labQuickStartProgress.ts
// Persistência do progresso do bloco "Início Rápido" do Typing Lab
// por usuário e por curso (coleção lab_quick_start_progress + fallback local).

import pb from '@/lib/pocketbase/client'

export interface LabQuickStartProgressRecord {
  id: string
  user: string
  course_id: string
  lesson_id: string
  completed: boolean
  score: number
  attempts: number
  answers: Record<string, number> | null
  created: string
  updated: string
  _sync_status?: 'saved' | 'unsynced'
}

export const QUICK_START_COURSE_ID = 'typing-lab-inicio-rapido'
const LOCAL_KEY = 'mudarcurso_lab_quick_start_progress'

function readLocal(): LabQuickStartProgressRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (raw) return JSON.parse(raw) as LabQuickStartProgressRecord[]
  } catch {
    /* ignore */
  }
  return []
}

function writeLocal(list: LabQuickStartProgressRecord[]) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(0, 60)))
  } catch {
    /* ignore */
  }
}

/** Lista o progresso do Início Rápido do usuário (backend, com fallback local). */
export async function listQuickStartProgress(
  userId?: string,
): Promise<LabQuickStartProgressRecord[]> {
  const uid = userId || pb.authStore.record?.id
  if (uid) {
    try {
      const res = await pb
        .collection('lab_quick_start_progress')
        .getList<LabQuickStartProgressRecord>(1, 50, {
          filter: `user = "${uid}" && course_id = "${QUICK_START_COURSE_ID}"`,
          sort: '-updated',
          requestKey: null,
        })
      if (res.items && res.items.length >= 0) return res.items
    } catch (err) {
      console.warn(
        '[lab_quick_start_progress] Falha ao consultar backend, usando cache local:',
        err,
      )
    }
  }
  return readLocal()
}

export interface MarkLessonInput {
  userId?: string
  lessonId: string
  completed: boolean
  score?: number
  attempts?: number
  answers?: Record<string, number> | null
}

export interface MarkLessonResult {
  record: LabQuickStartProgressRecord
  savedToBackend: boolean
  error?: string
}

/** Cria ou atualiza o registro de progresso de uma lição (1 registro por usuário+curso+lição). */
export async function markLessonProgress(input: MarkLessonInput): Promise<MarkLessonResult> {
  const uid = input.userId || pb.authStore.record?.id || ''
  const basePayload = {
    user: uid,
    course_id: QUICK_START_COURSE_ID,
    lesson_id: input.lessonId,
    completed: Boolean(input.completed),
    score: Math.max(0, Math.round(input.score ?? 0)),
    attempts: Math.max(0, Math.round(input.attempts ?? 0)),
    answers: input.answers ?? null,
  }

  if (uid) {
    try {
      const existing = await pb
        .collection('lab_quick_start_progress')
        .getList<LabQuickStartProgressRecord>(1, 1, {
          filter: `user = "${uid}" && course_id = "${QUICK_START_COURSE_ID}" && lesson_id = "${input.lessonId}"`,
          requestKey: null,
        })

      let saved: LabQuickStartProgressRecord | null = null
      if (existing.items && existing.items.length > 0) {
        saved = await pb
          .collection('lab_quick_start_progress')
          .update<LabQuickStartProgressRecord>(existing.items[0].id, basePayload)
      } else {
        saved = await pb
          .collection('lab_quick_start_progress')
          .create<LabQuickStartProgressRecord>(basePayload)
      }
      if (saved?.id) {
        return { record: saved, savedToBackend: true }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido'
      console.warn('[lab_quick_start_progress] Falha ao gravar no backend:', message)
      const fallback: LabQuickStartProgressRecord = {
        id: 'local_' + Date.now(),
        ...basePayload,
        created: new Date().toISOString(),
        updated: new Date().toISOString(),
        _sync_status: 'unsynced',
      }
      writeLocal([...readLocal().filter((r) => r.lesson_id !== input.lessonId), fallback])
      return { record: fallback, savedToBackend: false, error: message }
    }
  }

  const localRecord: LabQuickStartProgressRecord = {
    id: 'local_' + Date.now(),
    ...basePayload,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
    _sync_status: 'unsynced',
  }
  writeLocal([...readLocal().filter((r) => r.lesson_id !== input.lessonId), localRecord])
  return {
    record: localRecord,
    savedToBackend: false,
    error: uid
      ? undefined
      : 'Usuário não autenticado — progresso mantido apenas neste dispositivo.',
  }
}

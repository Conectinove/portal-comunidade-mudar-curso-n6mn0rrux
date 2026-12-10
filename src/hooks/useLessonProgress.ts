import { useState } from 'react'
import pb from '@/lib/pocketbase/client'
import type { LessonItem, ModuleItem } from '@/types/courseDetail'

/**
 * Estado de progresso do aluno na página pública do curso (/curso/:id).
 * Usa a coleção lesson_progress (user, lesson, status, completed_at), que já
 * existe no live com regras restritas ao próprio usuário — nenhuma migração nova.
 */
export function useLessonProgress(options: {
  hasAccess: boolean
  lessons: LessonItem[]
  modules: ModuleItem[]
}) {
  const { hasAccess, lessons, modules } = options
  const [completedLessonIds, setCompletedLessonIds] = useState<Set<string>>(new Set())
  const [savingLessonId, setSavingLessonId] = useState<string | null>(null)

  const loadProgress = async (userId: string) => {
    if (!hasAccess || lessons.length === 0) return
    try {
      const rows = await pb.collection('lesson_progress').getFullList({
        filter: `user = "${userId}" && status = "concluida"`,
        fields: 'id,lesson',
        requestKey: null,
      })
      const lessonIds = new Set(rows.map((r: any) => r.lesson as string))
      const valid = new Set(lessons.filter((l) => lessonIds.has(l.id)).map((l) => l.id))
      setCompletedLessonIds(valid)
    } catch (err) {
      console.warn('[useLessonProgress] Falha ao carregar progresso salvo:', err)
    }
  }

  const toggleLessonCompleted = async (lessonId: string, userId: string): Promise<boolean> => {
    if (!hasAccess || savingLessonId) return false
    setSavingLessonId(lessonId)
    const wasCompleted = completedLessonIds.has(lessonId)
    const next = new Set(completedLessonIds)
    if (wasCompleted) next.delete(lessonId)
    else next.add(lessonId)
    setCompletedLessonIds(next)

    try {
      const existing = await pb
        .collection('lesson_progress')
        .getFirstListItem(`user = "${userId}" && lesson = "${lessonId}"`, { requestKey: null })
      if (wasCompleted) {
        await pb.collection('lesson_progress').update(existing.id, {
          status: 'nao_iniciada',
          completed_at: null,
        })
      } else {
        await pb.collection('lesson_progress').update(existing.id, {
          status: 'concluida',
          completed_at: new Date().toISOString(),
        })
      }
      return true
    } catch (err: any) {
      // Sem registro prévio e marcando como concluída → cria
      if (!wasCompleted) {
        try {
          await pb.collection('lesson_progress').create({
            user: userId,
            lesson: lessonId,
            status: 'concluida',
            completed_at: new Date().toISOString(),
          })
          return true
        } catch (createErr) {
          console.warn('[useLessonProgress] Falha ao criar progresso:', createErr)
        }
      } else {
        console.warn('[useLessonProgress] Falha ao atualizar progresso:', err)
      }
      // Reverte otimismo em caso de falha
      const revert = new Set(completedLessonIds)
      setCompletedLessonIds(revert)
      return false
    } finally {
      setSavingLessonId(null)
    }
  }

  const completedCount = completedLessonIds.size
  const totalCount = lessons.length
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

  // Concluídas por módulo (para o rótulo "x/y aulas" no cabeçalho do módulo)
  const completedByModule = new Map<string, number>()
  for (const m of modules) {
    const mLessons = lessons.filter((l) => l.module_id === m.id)
    const done = mLessons.filter((l) => completedLessonIds.has(l.id)).length
    completedByModule.set(m.id, done)
  }

  return {
    completedLessonIds,
    completedCount,
    totalCount,
    progressPercent,
    completedByModule,
    savingLessonId,
    loadProgress,
    toggleLessonCompleted,
  }
}

// src/hooks/useLabQuickStart.ts
// Hook reutilizável que carrega e persiste o progresso do bloco Início Rápido
// na coleção lab_quick_start_progress (com fallback local transparente).

import { useCallback, useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { listQuickStartProgress, markLessonProgress } from '@/services/labQuickStartProgress'
import {
  QUICK_START_LESSONS,
  QUICK_START_QUESTIONS,
  QUICK_START_PASS_PCT,
} from '@/components/typing/labQuickStartContent'

export function useLabQuickStart() {
  const [completedLessons, setCompletedLessons] = useState<string[]>([])
  const [assessmentPassed, setAssessmentPassed] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [attemptNumber, setAttemptNumber] = useState<number>(0)
  const [lastScore, setLastScore] = useState<{
    correct: number
    total: number
    pct: number
  } | null>(null)

  const reload = useCallback(async () => {
    try {
      setLoading(true)
      const records = await listQuickStartProgress(pb.authStore.record?.id)
      const doneIds = records.filter((r) => r.completed).map((r) => r.lesson_id)
      setCompletedLessons(Array.from(new Set(doneIds)))

      // Verifica se a avaliação ("avaliacao") foi completada com nota >= 70%
      const examRecord = records.find((r) => r.lesson_id === 'avaliacao')
      if (examRecord) {
        setAttemptNumber(examRecord.attempts || 1)
        if (examRecord.score !== undefined && examRecord.score !== null) {
          const total = QUICK_START_QUESTIONS.length
          const pct = Math.round((examRecord.score / total) * 100)
          setLastScore({ correct: examRecord.score, total, pct })
          if (pct >= QUICK_START_PASS_PCT || examRecord.completed) {
            setAssessmentPassed(true)
          }
        }
      }
    } catch (err) {
      console.warn('[useLabQuickStart] Erro ao carregar progresso:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const toggleLesson = useCallback(
    async (lessonId: string) => {
      const isCurrentlyDone = completedLessons.includes(lessonId)
      const nextDone = !isCurrentlyDone

      // Atualiza estado otimista
      setCompletedLessons((prev) =>
        nextDone
          ? [...prev.filter((id) => id !== lessonId), lessonId]
          : prev.filter((id) => id !== lessonId),
      )
      setSyncState('saving')

      try {
        await markLessonProgress({
          userId: pb.authStore.record?.id,
          lessonId,
          completed: nextDone,
        })
        setSyncState('saved')
      } catch (err) {
        console.warn('[useLabQuickStart] Falha ao persistir lição:', err)
        setSyncState('error')
      }
    },
    [completedLessons],
  )

  const submitAssessment = useCallback(
    async (answers: number[]) => {
      let correct = 0
      QUICK_START_QUESTIONS.forEach((q, i) => {
        if (answers[i] === q.correct) correct += 1
      })
      const total = QUICK_START_QUESTIONS.length
      const pct = Math.round((correct / total) * 100)
      const passed = pct >= QUICK_START_PASS_PCT

      setLastScore({ correct, total, pct })
      setAttemptNumber((prev) => prev + 1)
      if (passed) {
        setAssessmentPassed(true)
      }

      setSyncState('saving')
      try {
        const answersMap: Record<string, number> = {}
        answers.forEach((ans, i) => {
          answersMap[`q_${i}`] = ans
        })

        await markLessonProgress({
          userId: pb.authStore.record?.id,
          lessonId: 'avaliacao',
          completed: passed,
          score: correct,
          attempts: attemptNumber + 1,
          answers: answersMap,
        })
        setSyncState('saved')
      } catch (err) {
        console.warn('[useLabQuickStart] Falha ao persistir avaliação:', err)
        setSyncState('error')
      }
    },
    [attemptNumber],
  )

  const resetAssessment = useCallback(() => {
    setLastScore(null)
  }, [])

  return {
    completedLessons,
    assessmentPassed,
    loading,
    syncState,
    attemptNumber,
    lastScore,
    toggleLesson,
    submitAssessment,
    resetAssessment,
    reload,
    totalLessons: QUICK_START_LESSONS.length,
  }
}

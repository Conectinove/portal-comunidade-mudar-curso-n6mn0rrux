import React, { useState, useEffect } from 'react'
import {
  Compass,
  CheckCircle2,
  Lock,
  Play,
  Trophy,
  Sparkles,
  ArrowRight,
  Flame,
  Zap,
  Target,
  Award,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  LEVELING_TRACKS,
  fetchLevelingProgress,
  type LevelingTrack,
  type LevelingStep,
} from '@/services/levelingService'
import { toast } from 'sonner'

export interface TypingLevelingTracksViewProps {
  userId?: string
  onStartLevelingExercise?: (exercise: {
    trackId: string
    stepId: string
    title: string
    targetWpm: number
    targetAccuracy: number
    text: string
  }) => void
  onStartExercise?: (exercise: any) => void
  className?: string
}

export function TypingLevelingTracksView({
  userId,
  onStartLevelingExercise,
  onStartExercise,
  className = '',
}: TypingLevelingTracksViewProps) {
  const [selectedTrackId, setSelectedTrackId] = useState<string>(LEVELING_TRACKS[0].id)
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([])
  const [loading, setLoading] = useState<boolean>(true)

  const loadProgress = async () => {
    setLoading(true)
    try {
      const data = await fetchLevelingProgress(userId)
      // Extrair IDs de todos os steps com status completed
      const completed: string[] = []
      data.tracks.forEach((t) => {
        t.steps.forEach((s) => {
          if (s.status === 'completed') {
            completed.push(s.id)
          }
        })
      })
      setCompletedStepIds(completed)
    } catch (err) {
      console.warn('Erro ao carregar progresso de nivelamento:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProgress()
  }, [userId])

  const currentTrack = LEVELING_TRACKS.find((t) => t.id === selectedTrackId) || LEVELING_TRACKS[0]

  // Calcula status de cada etapa da trilha atual: 'completed' | 'current' | 'locked'
  const stepsWithStatus = currentTrack.steps.map((step, index) => {
    const isCompleted = completedStepIds.includes(step.id)

    // Se é a primeira etapa, ou a anterior foi concluída
    const prevCompleted = index === 0 || completedStepIds.includes(currentTrack.steps[index - 1].id)

    let status: 'completed' | 'current' | 'locked' = 'locked'
    if (isCompleted) {
      status = 'completed'
    } else if (prevCompleted) {
      status = 'current'
    } else {
      status = 'locked'
    }

    return {
      ...step,
      status,
      stepNumber: index + 1,
    }
  })

  const completedInTrack = stepsWithStatus.filter((s) => s.status === 'completed').length
  const totalInTrack = stepsWithStatus.length
  const pctTrack = Math.round((completedInTrack / totalInTrack) * 100)

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header com Seletor das 3 Trilhas */}
      <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-xs">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-neutral-900 dark:text-white uppercase tracking-wider">
                  Módulos de Nivelamento
                </h2>
                <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border-none text-[10px] font-bold">
                  3 Trilhas Graduadas
                </Badge>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Evolua passo a passo: complete cada etapa para desbloquear a próxima.
              </p>
            </div>
          </div>

          {/* Progresso Geral da Trilha Selecionada */}
          <div className="flex items-center gap-2 bg-neutral-50 dark:bg-neutral-800/60 px-3.5 py-2 rounded-xl border border-neutral-200/60 dark:border-neutral-700/60">
            <Trophy className="w-4 h-4 text-amber-500" />
            <div className="text-xs">
              <span className="font-bold text-neutral-700 dark:text-neutral-300">
                Progresso da Trilha:{' '}
              </span>
              <span className="font-black text-violet-700 dark:text-violet-400">
                {completedInTrack}/{totalInTrack} ({pctTrack}%)
              </span>
            </div>
          </div>
        </div>

        {/* Abas das 3 Trilhas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
          {LEVELING_TRACKS.map((track) => {
            const isSelected = track.id === selectedTrackId
            const trackCompletedCount = track.steps.filter((s) =>
              completedStepIds.includes(s.id),
            ).length

            return (
              <button
                key={track.id}
                type="button"
                onClick={() => setSelectedTrackId(track.id)}
                className={`p-3.5 rounded-xl border text-left transition-all relative overflow-hidden ${
                  isSelected
                    ? 'bg-violet-50/80 dark:bg-violet-950/30 border-violet-400 dark:border-violet-700 ring-2 ring-violet-500/20 shadow-xs'
                    : 'bg-neutral-50/60 dark:bg-neutral-800/40 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-xs font-black text-neutral-900 dark:text-white line-clamp-1">
                    {track.title}
                  </span>
                  <Badge
                    variant="outline"
                    className="text-[10px] px-1.5 py-0 h-4 border-neutral-300 dark:border-neutral-700 shrink-0 font-bold"
                  >
                    {track.level}
                  </Badge>
                </div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-2 mb-2 leading-snug">
                  {track.description}
                </p>
                <div className="flex items-center justify-between text-[10px] font-bold text-neutral-400">
                  <span>
                    Meta: {track.recommendedWpm} WPM · {track.recommendedAccuracy}%
                  </span>
                  <span
                    className={
                      trackCompletedCount === track.steps.length
                        ? 'text-emerald-600 font-black'
                        : 'text-neutral-600 dark:text-neutral-300'
                    }
                  >
                    {trackCompletedCount}/{track.steps.length} etapas
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Linha do Tempo das Etapas da Trilha Ativa */}
      <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase text-neutral-900 dark:text-white tracking-wider">
              Etapas da Trilha: {currentTrack.title}
            </span>
            <Badge className="bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-[10px]">
              {totalInTrack} Etapas
            </Badge>
          </div>
          <span className="text-[11px] text-neutral-400">
            Atingir alvos mínimos libera a próxima etapa automaticamente.
          </span>
        </div>

        {/* Lista de Etapas */}
        <div className="space-y-3">
          {stepsWithStatus.map((step) => {
            const isCompleted = step.status === 'completed'
            const isCurrent = step.status === 'current'
            const isLocked = step.status === 'locked'

            return (
              <div
                key={step.id}
                className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isCompleted
                    ? 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-800/60'
                    : isCurrent
                      ? 'bg-violet-50/80 dark:bg-violet-950/20 border-violet-400 dark:border-violet-700 shadow-xs ring-1 ring-violet-500/20'
                      : 'bg-neutral-50/40 dark:bg-neutral-800/30 border-neutral-200/80 dark:border-neutral-800 opacity-70'
                }`}
              >
                {/* Lado Esquerdo: Ícone + Título + Descrição */}
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-black text-xs ${
                      isCompleted
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                          ? 'bg-violet-600 text-white animate-pulse'
                          : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : isLocked ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      step.stepNumber
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black text-neutral-900 dark:text-white">
                        Etapa {step.stepNumber}: {step.title}
                      </span>
                      {isCompleted && (
                        <Badge className="bg-emerald-600 text-white text-[10px] py-0 h-4">
                          Completa
                        </Badge>
                      )}
                      {isCurrent && (
                        <Badge className="bg-violet-600 text-white text-[10px] py-0 h-4 animate-bounce">
                          Etapa Atual
                        </Badge>
                      )}
                      {isLocked && (
                        <Badge
                          variant="outline"
                          className="text-[10px] py-0 h-4 text-neutral-400 border-neutral-300 dark:border-neutral-700"
                        >
                          Bloqueada
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 max-w-xl">
                      {step.description}
                    </p>

                    {/* Preview de Texto do Exercício */}
                    <div className="p-2 rounded-lg bg-white/70 dark:bg-neutral-900/60 border border-neutral-200/60 dark:border-neutral-800 font-mono text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1 select-none">
                      "{step.exerciseText || step.sampleText}"
                    </div>
                  </div>
                </div>

                {/* Lado Direito: Metas & Ação */}
                <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-neutral-200/60 dark:border-neutral-800">
                  <div className="text-left md:text-right space-y-0.5">
                    <div className="text-[11px] font-bold text-neutral-400">Meta Mínima</div>
                    <div className="text-xs font-black text-neutral-800 dark:text-neutral-200 flex items-center gap-2">
                      <span className="text-violet-700 dark:text-violet-300">
                        {step.targetWpm} WPM
                      </span>
                      <span className="text-neutral-300">·</span>
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {step.targetAccuracy}%
                      </span>
                    </div>
                  </div>

                  {isLocked ? (
                    <Button
                      type="button"
                      disabled
                      size="sm"
                      className="rounded-xl text-xs font-bold gap-1 bg-neutral-200 dark:bg-neutral-800 text-neutral-400 cursor-not-allowed"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Bloqueada</span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        const exercisePayload = {
                          trackId: currentTrack.id,
                          trackTitle: currentTrack.title,
                          stepId: step.id,
                          stageTitle: step.title,
                          title: `[${currentTrack.title}] ${step.title}`,
                          targetWpm: step.targetWpm,
                          minWpm: step.targetWpm,
                          targetAccuracy: step.targetAccuracy,
                          minAccuracy: step.targetAccuracy,
                          text: step.exerciseText || step.sampleText,
                        }
                        if (onStartLevelingExercise) {
                          onStartLevelingExercise(exercisePayload)
                        } else if (onStartExercise) {
                          onStartExercise(exercisePayload)
                        }
                      }}
                      className={`rounded-xl text-xs font-black gap-1.5 shadow-sm ${
                        isCurrent
                          ? 'bg-violet-600 hover:bg-violet-700 text-white'
                          : 'bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isCompleted ? 'Repetir Etapa' : 'Praticar Etapa'}</span>
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

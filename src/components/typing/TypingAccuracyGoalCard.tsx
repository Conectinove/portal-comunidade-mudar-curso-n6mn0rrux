import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Crosshair, Loader2, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { listUserTypingSessions } from '@/services/labTypingSessions'
import {
  ACCURACY_GOAL_PERIOD_OPTIONS,
  ACCURACY_GOAL_PRESETS,
  getUserTypingGoal,
  markAccuracyGoalReachedIfNeeded,
  saveUserTypingGoal,
  type TypingAccuracyGoalPeriod,
  type UserTypingGoal,
} from '@/services/typingGoalsService'

interface TypingAccuracyGoalCardProps {
  userId?: string
  /** Incrementa quando um teste termina — recarrega a meta junto com os outros cards. */
  refreshKey?: number
  /** Precisão da última sessão concluída (%) — usada para marcar a meta como atingida. */
  lastSessionAccuracy?: number
}

/** Rótulo do período da meta de precisão. */
function periodLabel(period: TypingAccuracyGoalPeriod): string {
  return ACCURACY_GOAL_PERIOD_OPTIONS.find((o) => o.value === period)?.label || 'Geral'
}

/**
 * Metas de precisão PERSONALIZADAS: alvo % (reuso de target_accuracy de user_typing_goals),
 * período de avaliação e data-alvo opcional. Irmão do TypingWpmGoalCard — mesmo padrão visual,
 * mesmo fluxo de comemoração pós-teste (markAccuracyGoalReachedIfNeeded).
 */
export function TypingAccuracyGoalCard({
  userId,
  refreshKey = 0,
  lastSessionAccuracy,
}: TypingAccuracyGoalCardProps) {
  const [goal, setGoal] = useState<UserTypingGoal | null>(null)
  const [avgAccuracy, setAvgAccuracy] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [justReached, setJustReached] = useState(false)

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [savedGoal, sessions] = await Promise.all([
        getUserTypingGoal(userId),
        listUserTypingSessions(userId, 10),
      ])
      setGoal(savedGoal)
      // Critério de sessão confiável do lab: duration>=5 && correct_chars>0 (completed sempre false)
      const reliable = sessions.filter((s) => s.duration_seconds >= 5 && s.correct_chars > 0)
      const avg =
        reliable.length > 0
          ? Math.round(reliable.reduce((acc, s) => acc + (s.accuracy || 0), 0) / reliable.length)
          : 0
      setAvgAccuracy(avg)
    } catch {
      setGoal(null)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  // Ao concluir um teste: avalia a meta com a precisão da sessão recém-salva e comemora.
  useEffect(() => {
    if (!userId || !lastSessionAccuracy || lastSessionAccuracy <= 0) return
    let cancelled = false
    void (async () => {
      try {
        const reached = await markAccuracyGoalReachedIfNeeded(userId, lastSessionAccuracy)
        if (reached && !cancelled) {
          setJustReached(true)
          setGoal(await getUserTypingGoal(userId))
        }
      } catch {
        /* falha silenciosa: não bloqueia o fluxo do teste */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [userId, refreshKey, lastSessionAccuracy])

  const target = goal?.targetAccuracy || 0
  const current = lastSessionAccuracy || avgAccuracy || 0
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0
  const reached = !!goal?.accuracyAchievedAt || (target > 0 && current >= target)
  const period = goal?.accuracyPeriod || 'geral'
  const targetDate = goal?.accuracyTargetDate ? goal.accuracyTargetDate.slice(0, 10) : ''

  const pick = async (value: number) => {
    if (!userId || saving) return
    setSaving(true)
    try {
      await saveUserTypingGoal(userId, { targetAccuracy: value })
      setJustReached(false)
      setGoal(await getUserTypingGoal(userId))
    } catch {
      /* mantém estado anterior */
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-[20px] border border-emerald-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center justify-center shadow-2xs">
            <Crosshair className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-black text-neutral-900 dark:text-white">
              Meta de Precisão
            </h4>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {loading
                ? 'Carregando meta…'
                : target > 0
                  ? `Objetivo: ${target}% de precisão · ${periodLabel(period)}${
                      targetDate ? ` · até ${targetDate}` : ''
                    }`
                  : 'Defina sua meta pessoal de precisão'}
            </p>
          </div>
        </div>
        {reached && (
          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 text-[10px] font-black px-2 py-0.5 rounded-full shrink-0">
            <Trophy className="w-3 h-3 mr-1" />
            Meta batida!
          </Badge>
        )}
      </div>

      {justReached && (
        <div className="rounded-xl bg-gradient-to-r from-amber-50 to-emerald-50 dark:from-amber-950/40 dark:to-emerald-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs font-black text-amber-800 dark:text-amber-300">
          🎉 Parabéns! Você atingiu sua meta de {target}% de precisão.
        </div>
      )}

      {target > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-neutral-500 dark:text-neutral-400">
              {lastSessionAccuracy
                ? `Último teste: ${lastSessionAccuracy}%`
                : `Média (últimas sessões): ${avgAccuracy}%`}
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">{pct}% da meta</span>
          </div>
          <Progress value={pct} className="h-2.5" />
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        {ACCURACY_GOAL_PRESETS.map((preset) => (
          <Button
            key={preset}
            type="button"
            size="sm"
            variant={target === preset ? 'default' : 'outline'}
            disabled={saving || !userId}
            onClick={() => void pick(preset)}
            className={`min-h-[44px] sm:min-h-[36px] h-9 rounded-xl text-xs font-black px-3.5 transition ${
              target === preset
                ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white border-transparent'
                : 'border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
            }`}
          >
            {saving && target !== preset ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              `${preset}%`
            )}
          </Button>
        ))}
      </div>
      <p className="text-[10px] text-neutral-400 dark:text-neutral-500 flex items-center gap-1">
        <CheckCircle2 className="w-3 h-3" />
        Período e data-alvo detalhados em “Metas” (modal de metas do lab).
      </p>
    </div>
  )
}

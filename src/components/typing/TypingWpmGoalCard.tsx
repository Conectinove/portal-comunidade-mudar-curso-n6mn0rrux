import { useCallback, useEffect, useState } from 'react'
import { Loader2, Target, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  getUserTypingGoal,
  markGoalReachedIfNeeded,
  saveUserTypingGoal,
  WPM_GOAL_PRESETS,
  type UserTypingGoal,
} from '@/services/typingGoalsService'

interface TypingWpmGoalCardProps {
  userId?: string
  /** Incrementa quando um teste termina — recarrega a meta e a comemoração junto com os outros cards. */
  refreshKey?: number
  /** WPM da última sessão concluída (para marcar a meta como atingida). */
  lastSessionWpm?: number
}

/**
 * Frente 2: metas de WPM. Card compacto: meta atual, WPM atual vs meta,
 * barra de progresso e comemoração quando atinge. Presistido por usuário (user_typing_goals).
 */
export function TypingWpmGoalCard({
  userId,
  refreshKey = 0,
  lastSessionWpm,
}: TypingWpmGoalCardProps) {
  const [goal, setGoal] = useState<UserTypingGoal | null>(null)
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
      setGoal(await getUserTypingGoal(userId))
    } catch {
      setGoal(null)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  // Ao concluir um teste: marca a meta como atingida (se for o caso) e comemora.
  useEffect(() => {
    if (!userId || !lastSessionWpm || lastSessionWpm <= 0) return
    let cancelled = false
    void (async () => {
      try {
        const reached = await markGoalReachedIfNeeded(userId, lastSessionWpm)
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
  }, [userId, refreshKey, lastSessionWpm])

  const target = goal?.targetWpm || 0
  const current = lastSessionWpm || 0
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0
  const reached = !!goal?.reachedAt || (target > 0 && current >= target)

  const pick = async (value: number) => {
    if (!userId || saving) return
    setSaving(true)
    try {
      await saveUserTypingGoal(userId, value)
      setJustReached(false)
      setGoal(await getUserTypingGoal(userId))
    } catch {
      /* mantém estado anterior */
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-[20px] border border-violet-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 flex items-center justify-center shadow-2xs">
            <Target className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-black text-neutral-900 dark:text-white">Meta de WPM</h4>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {loading
                ? 'Carregando meta…'
                : target > 0
                  ? `Objetivo atual: ${target} WPM`
                  : 'Defina sua meta pessoal de velocidade'}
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
          🎉 Parabéns! Você atingiu sua meta de {target} WPM.
        </div>
      )}

      {target > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-neutral-500 dark:text-neutral-400">
              Último teste: {current} WPM
            </span>
            <span className="text-violet-600 dark:text-violet-400">{pct}% da meta</span>
          </div>
          <Progress value={pct} className="h-2.5" />
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        {WPM_GOAL_PRESETS.map((preset) => (
          <Button
            key={preset}
            type="button"
            size="sm"
            variant={target === preset ? 'default' : 'outline'}
            disabled={saving || !userId}
            onClick={() => void pick(preset)}
            className={`min-h-[44px] sm:min-h-[36px] h-9 rounded-xl text-xs font-black px-3.5 transition ${
              target === preset
                ? 'bg-gradient-to-r from-violet-600 to-pink-500 text-white border-transparent'
                : 'border-violet-200 dark:border-violet-900 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40'
            }`}
          >
            {saving && target !== preset ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              `${preset} WPM`
            )}
          </Button>
        ))}
      </div>
    </div>
  )
}

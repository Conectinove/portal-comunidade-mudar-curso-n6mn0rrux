// src/components/typing/TypingWeeklyChallengeCard.tsx
// Card "Desafio Semanal de Precisão" da /typing-lab: alvo determinístico da semana,
// placar da semana (top 3 + linhas) e status do próprio aluno. FRENTE 2.

import { useEffect, useState } from 'react'
import { Target, Trophy } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import {
  getTypingWeeklyChallenge,
  type SpeedRankingItem,
} from '@/services/typingSpeedRankingService'

interface TypingWeeklyChallengeCardProps {
  currentUserId?: string
  refreshKey?: number
  className?: string
}

type LoadState = 'loading' | 'ready' | 'error'

const MEDAL_STYLES: Record<number, string> = {
  1: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  2: 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200',
  3: 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
}

function rankStyle(rank: number) {
  return (
    MEDAL_STYLES[rank] ||
    'bg-neutral-100 text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400'
  )
}

interface WeeklyData {
  weekNumber: number
  targetAccuracy: number
  minDurationSeconds: number
  achieversCount: number
  ranking: SpeedRankingItem[]
  userPosition: number | null
  userBestAccuracy: number | null
  userAchieved: boolean
  userSessionsThisWeek: number
}

export function TypingWeeklyChallengeCard({
  currentUserId,
  refreshKey = 0,
  className,
}: TypingWeeklyChallengeCardProps) {
  const [state, setState] = useState<LoadState>('loading')
  const [data, setData] = useState<WeeklyData | null>(null)

  useEffect(() => {
    let cancelled = false
    setState('loading')
    getTypingWeeklyChallenge(currentUserId)
      .then((d) => {
        if (cancelled) return
        setData(d)
        setState('ready')
      })
      .catch((err) => {
        console.warn('[TypingWeeklyChallengeCard] Erro ao carregar desafio da semana:', err)
        if (!cancelled) setState('error')
      })
    return () => {
      cancelled = true
    }
  }, [currentUserId, refreshKey])

  const top3 = data?.ranking.filter((i) => i.rank <= 3) ?? []
  const rest = data?.ranking.filter((i) => i.rank > 3).slice(0, 5) ?? []
  const isEmpty = state === 'ready' && (!data || data.ranking.length === 0)

  return (
    <div
      className={cn(
        'rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900',
        className,
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-xs font-bold text-neutral-900 dark:text-white">
          <Target className="h-4 w-4 text-emerald-600" />
          Desafio da Semana
        </h4>
        {data && (
          <Badge
            variant="outline"
            className="border-emerald-200 bg-emerald-50 text-[10px] font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            Semana {data.weekNumber}
          </Badge>
        )}
      </div>

      {state === 'loading' && <SkeletonCardRows rows={3} className="rounded-2xl border-0 p-0" />}

      {state === 'error' && (
        <p className="rounded-xl bg-neutral-50 px-3 py-4 text-center text-xs text-neutral-500 dark:bg-neutral-800/60">
          Não foi possível carregar o desafio da semana.
        </p>
      )}

      {state === 'ready' && data && (
        <div className="space-y-3">
          {/* Alvo da semana (determinístico — todos veem o mesmo) */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-800/60 dark:bg-emerald-950/30">
            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              🎯 Alvo: {data.targetAccuracy}% de precisão
            </p>
            <p className="mt-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">
              Em um teste de pelo menos {data.minDurationSeconds}s · {data.achieversCount} aluno
              {data.achieversCount === 1 ? '' : 's'} atingiram
            </p>
          </div>

          {/* Status do próprio aluno */}
          <div
            className={cn(
              'rounded-xl border p-3',
              data.userAchieved
                ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40'
                : 'border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/60',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  'text-xs font-bold',
                  data.userAchieved
                    ? 'text-emerald-800 dark:text-emerald-300'
                    : 'text-neutral-600 dark:text-neutral-300',
                )}
              >
                {data.userAchieved ? '✅ Você atingiu o alvo!' : '⏳ Você ainda não atingiu'}
              </span>
              {data.userPosition && (
                <span className="shrink-0 text-[10px] font-bold text-neutral-500">
                  {data.userPosition}º na semana
                </span>
              )}
            </div>
            <p className="mt-1 text-[10px] text-neutral-500 dark:text-neutral-400">
              {data.userBestAccuracy !== null
                ? `Sua melhor precisão na semana: ${data.userBestAccuracy}% · ${data.userSessionsThisWeek} sessão${data.userSessionsThisWeek === 1 ? '' : 'ões'}`
                : 'Faça um teste esta semana para participar.'}
            </p>
          </div>

          {/* Placar da semana */}
          {isEmpty ? (
            <EmptyState
              icon={<Trophy className="h-5 w-5" />}
              title="Placar da semana vazio"
              description="Seja o primeiro a concluir um teste nesta semana."
              className="border-dashed py-6"
            />
          ) : (
            <>
              {top3.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {top3.map((item) => (
                    <div
                      key={item.userId}
                      className={cn(
                        'rounded-xl border p-2 text-center',
                        item.rank === 1
                          ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30'
                          : item.rank === 2
                            ? 'border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/60'
                            : 'border-orange-200 bg-orange-50/60 dark:border-orange-900/50 dark:bg-orange-950/20',
                        item.isCurrentUser &&
                          'ring-2 ring-emerald-500 ring-offset-1 ring-offset-background',
                      )}
                    >
                      <div className="text-sm leading-none">
                        {item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : '🥉'}
                      </div>
                      <p
                        className={cn(
                          'mt-0.5 truncate text-[10px] font-bold',
                          item.isCurrentUser
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-neutral-700 dark:text-neutral-200',
                        )}
                        title={item.userName}
                      >
                        {item.userName}
                      </p>
                      <p className="font-mono text-xs font-black text-emerald-600 dark:text-emerald-400">
                        {item.avgAccuracy}%
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {rest.length > 0 && (
                <div className="max-h-36 space-y-1 overflow-y-auto">
                  {rest.map((item) => (
                    <div
                      key={item.userId}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs',
                        item.isCurrentUser
                          ? 'border border-emerald-300 bg-emerald-100/70 font-bold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                          : 'text-neutral-600 hover:bg-neutral-50 dark:text-neutral-400 dark:hover:bg-neutral-800/50',
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={cn(
                            'grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-bold',
                            rankStyle(item.rank),
                          )}
                        >
                          {item.rank}
                        </span>
                        <span className="truncate">{item.userName}</span>
                      </div>
                      <span className="shrink-0 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {item.avgAccuracy}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

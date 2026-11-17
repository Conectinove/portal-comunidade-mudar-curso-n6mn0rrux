// src/components/typing/TypingCommunityLeaderboardCard.tsx
// Card "Ranking de Digitação" para a comunidade (/comunidade e /comunidade/ranking):
// top alunos por melhor WPM com precisão, reusando getTypingSpeedRanking (typing_sessions,
// apenas sessões confiáveis: duration_seconds>=5 && correct_chars>0). Clicar leva à /typing-lab.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Gauge, Keyboard, Medal } from 'lucide-react'

import { cn } from '@/lib/utils'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { getTypingSpeedRanking, type SpeedRankingItem } from '@/services/typingSpeedRankingService'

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

interface TypingCommunityLeaderboardCardProps {
  /** Quantidade de posições exibidas (padrão 5) */
  limit?: number
  currentUserId?: string
  /** Variante compacta para a sidebar do dashboard da comunidade */
  compact?: boolean
  className?: string
}

export function TypingCommunityLeaderboardCard({
  limit = 5,
  currentUserId,
  compact = false,
  className,
}: TypingCommunityLeaderboardCardProps) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [items, setItems] = useState<SpeedRankingItem[]>([])
  const [totalSessions, setTotalSessions] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState('loading')
    getTypingSpeedRanking('all', currentUserId, limit)
      .then((data) => {
        if (cancelled) return
        setItems(data.items)
        setTotalSessions(data.totalSessions)
        setState('ready')
      })
      .catch(() => {
        if (!cancelled) setState('error')
      })
    return () => {
      cancelled = true
    }
  }, [currentUserId, limit])

  const isEmpty = state === 'ready' && items.length === 0

  return (
    <div
      className={cn(
        'rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900',
        className,
      )}
    >
      {/* Cabeçalho — link integral para a /typing-lab (alvo >= 44px no mobile) */}
      <Link
        to="/typing-lab"
        className="group flex min-h-[44px] items-center justify-between gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-violet-600"
        aria-label="Abrir o Laboratório de Digitação com os rankings detalhados"
      >
        <span className="flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          <h4 className="text-sm font-bold text-neutral-900 dark:text-white">
            Ranking de Digitação
          </h4>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-violet-600 transition-transform group-hover:translate-x-0.5 dark:text-violet-400" />
      </Link>

      {state === 'loading' && <SkeletonCardRows rows={3} className="rounded-2xl border-0 p-0" />}

      {state === 'error' && (
        <p className="rounded-xl bg-neutral-50 px-3 py-4 text-center text-xs text-neutral-500 dark:bg-neutral-800/60">
          Não foi possível carregar o ranking agora.
        </p>
      )}

      {isEmpty && (
        <EmptyState
          icon={<Medal className="h-5 w-5" />}
          title="Ainda sem resultados"
          description="Faça um teste de digitação na /typing-lab para entrar no ranking."
          className="border-dashed py-6"
        />
      )}

      {state === 'ready' && items.length > 0 && (
        <div className="space-y-1">
          {items.map((item) => (
            <div
              key={item.userId}
              className={cn(
                'flex min-h-[44px] items-center justify-between gap-2 rounded-xl px-2.5 text-xs transition-colors sm:min-h-0 sm:py-2',
                item.isCurrentUser
                  ? 'border border-violet-300 bg-violet-100/70 font-bold text-violet-900 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-200'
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
              <div className="flex shrink-0 items-center gap-1.5 font-mono">
                <span
                  className={cn(
                    'flex items-center gap-0.5 text-[11px]',
                    item.isCurrentUser
                      ? 'text-violet-700 dark:text-violet-300'
                      : 'text-neutral-400',
                  )}
                  title={`Precisão média: ${item.avgAccuracy}%`}
                >
                  <Gauge className="h-3 w-3" />
                  {item.avgAccuracy}%
                </span>
                <span className="font-bold text-violet-600 dark:text-violet-400">
                  {item.bestWpm} WPM
                </span>
              </div>
            </div>
          ))}

          <p className="pt-1.5 text-center text-[10px] text-neutral-400">
            {totalSessions} {totalSessions === 1 ? 'sessão válida' : 'sessões válidas'} · melhor WPM
            de cada aluno
          </p>
        </div>
      )}

      {/* Rodapé "Ver completo" — aparece apenas na variante compacta da sidebar */}
      {compact && (
        <Link
          to="/typing-lab"
          className="mt-2 flex min-h-[44px] items-center justify-center gap-1 rounded-xl text-xs font-black text-violet-600 hover:underline dark:text-violet-400"
        >
          <span>Ver completo</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  )
}

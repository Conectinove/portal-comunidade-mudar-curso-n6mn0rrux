// src/components/typing/TypingAccuracyRankingCard.tsx
// Card "Ranking de Precisão" da /typing-lab: média de precisão real de cada aluno
// nas typing_sessions (somente sessões confiáveis — ≥5s e com texto digitado).
// Pódio top-3, demais posições, selo "Você está em Xº" e filtro de período.
// Visual idêntico ao Ranking de Velocidade (irmão do card de WPM).

import { useEffect, useState } from 'react'
import { Crosshair, Medal } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { RankingExportButton } from './RankingExportButton'
import {
  getTypingAccuracyRanking,
  type SpeedRankingItem,
  type SpeedRankingPeriod,
} from '@/services/typingSpeedRankingService'

interface TypingAccuracyRankingCardProps {
  currentUserId?: string
  /** Versão incrementada para recarregar o ranking após salvar uma sessão */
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

function RankRow({ item, isCurrentUser }: { item: SpeedRankingItem; isCurrentUser: boolean }) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors',
        isCurrentUser
          ? 'bg-violet-100/70 font-bold text-violet-900 dark:bg-violet-950/60 dark:text-violet-200 border border-violet-300 dark:border-violet-700'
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
            'text-[11px]',
            isCurrentUser ? 'text-violet-700 dark:text-violet-300' : 'text-neutral-400',
          )}
          title={`Melhor WPM: ${item.bestWpm}`}
        >
          {item.bestWpm} WPM
        </span>
        <span
          className={cn(
            'font-bold text-emerald-600 dark:text-emerald-400',
            isCurrentUser && 'text-emerald-700 dark:text-emerald-300',
          )}
        >
          {item.avgAccuracy}%
        </span>
      </div>
    </div>
  )
}

function PodiumCard({ item, highlight }: { item: SpeedRankingItem; highlight: boolean }) {
  const medal = item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : '🥉'
  return (
    <div
      className={cn(
        'flex-1 rounded-2xl border p-3 text-center transition-colors',
        item.rank === 1
          ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30'
          : item.rank === 2
            ? 'border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/60'
            : 'border-orange-200 bg-orange-50/60 dark:border-orange-900/50 dark:bg-orange-950/20',
        highlight && 'ring-2 ring-violet-500 ring-offset-1 ring-offset-background',
      )}
    >
      <div className="text-lg leading-none">{medal}</div>
      <p
        className={cn(
          'mt-1 truncate text-xs font-bold',
          highlight
            ? 'text-violet-700 dark:text-violet-300'
            : 'text-neutral-700 dark:text-neutral-200',
        )}
        title={item.userName}
      >
        {item.userName}
      </p>
      <p className="font-mono text-sm font-black text-emerald-600 dark:text-emerald-400">
        {item.avgAccuracy}
        <span className="text-[10px] font-bold">%</span>
      </p>
      <p className="text-[10px] text-neutral-400">
        {item.bestWpm} WPM · {item.sessionsCount} sess{item.sessionsCount === 1 ? 'ão' : 'ões'}
      </p>
    </div>
  )
}

export function TypingAccuracyRankingCard({
  currentUserId,
  refreshKey = 0,
  className,
}: TypingAccuracyRankingCardProps) {
  const [state, setState] = useState<LoadState>('loading')
  const [period, setPeriod] = useState<SpeedRankingPeriod>('all')
  const [items, setItems] = useState<SpeedRankingItem[]>([])
  const [userPosition, setUserPosition] = useState<number | null>(null)
  const [totalSessions, setTotalSessions] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState('loading')
    getTypingAccuracyRanking(period, currentUserId)
      .then((data) => {
        if (cancelled) return
        setItems(data.items)
        setUserPosition(data.userPosition)
        setTotalSessions(data.totalSessions)
        setState('ready')
      })
      .catch((err) => {
        console.warn('[TypingAccuracyRankingCard] Erro ao carregar ranking de precisão:', err)
        if (!cancelled) setState('error')
      })
    return () => {
      cancelled = true
    }
  }, [period, currentUserId, refreshKey])

  const top3 = items.filter((i) => i.rank <= 3)
  const rest = items.filter((i) => i.rank > 3).slice(0, 7)
  const isEmpty = state === 'ready' && items.length === 0

  return (
    <div
      className={cn(
        'rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900',
        className,
      )}
    >
      {/* Cabeçalho + alternância de período (alvo ≥44px no mobile) */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-xs font-bold text-neutral-900 dark:text-white">
          <Crosshair className="h-4 w-4 text-emerald-600" />
          Ranking de Precisão
        </h4>
        <div
          className="flex items-center gap-1"
          role="group"
          aria-label="Período do ranking de precisão"
        >
          {(
            [
              { key: '30d', label: '30 dias' },
              { key: 'all', label: 'Todos' },
            ] as Array<{ key: SpeedRankingPeriod; label: string }>
          ).map((opt) => (
            <Button
              key={opt.key}
              type="button"
              variant={period === opt.key ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setPeriod(opt.key)}
              aria-pressed={period === opt.key}
              className="min-h-[44px] px-3 text-[11px] font-bold sm:min-h-[36px]"
            >
              {opt.label}
            </Button>
          ))}
          <RankingExportButton
            items={items}
            columns={[
              { header: 'Posição', value: (i) => i.rank },
              { header: 'Aluno', value: (i) => i.userName },
              { header: 'Email', value: (i) => i.userEmail },
              { header: 'Melhor WPM', value: (i) => i.bestWpm },
              { header: 'Precisão média (%)', value: (i) => i.avgAccuracy },
              { header: 'Sessões', value: (i) => i.sessionsCount },
            ]}
            fileBase="ranking_precisao"
            ariaLabel="Exportar ranking de precisão em CSV"
            className="min-h-[44px] px-2 text-[11px] font-bold sm:min-h-[36px]"
          />
        </div>
      </div>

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
          description="Conclua um teste com pelo menos 5 segundos para entrar no ranking."
          className="border-dashed py-8"
        />
      )}

      {state === 'ready' && items.length > 0 && (
        <div className="space-y-3">
          {userPosition && (
            <div className="flex justify-center">
              <Badge className="bg-violet-100 font-bold text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                Você está em {userPosition}º
              </Badge>
            </div>
          )}

          {/* Pódio (top 3) */}
          {top3.length > 0 && (
            <div className="flex gap-2">
              {top3.map((item) => (
                <PodiumCard key={item.userId} item={item} highlight={item.isCurrentUser} />
              ))}
            </div>
          )}

          {/* Demais posições */}
          {rest.length > 0 && (
            <div className="max-h-44 space-y-1 overflow-y-auto">
              {rest.map((item) => (
                <RankRow key={item.userId} item={item} isCurrentUser={item.isCurrentUser} />
              ))}
            </div>
          )}

          <p className="text-center text-[10px] text-neutral-400">
            {totalSessions} sess{totalSessions === 1 ? 'ão' : 'ões'} considerada
            {totalSessions === 1 ? '' : 's'} · média de precisão de cada aluno
          </p>
        </div>
      )}
    </div>
  )
}

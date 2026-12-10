// src/components/typing/TypingClassRankingCard.tsx
// Card "Ranking da Turma" da /typing-lab: ranking entre colegas da mesma turma,
// no mesmo formato dos rankings de Velocidade e Precisão (pódio + linhas).
// FRENTE 1.

import { useEffect, useMemo, useState } from 'react'
import { Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { RankingExportButton } from './RankingExportButton'
import {
  getUserTypingTurmas,
  getTypingClassRanking,
  type SpeedRankingItem,
  type SpeedRankingPeriod,
} from '@/services/typingSpeedRankingService'

interface TypingClassRankingCardProps {
  currentUserId?: string
  currentUserName?: string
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
            'text-[11px]',
            isCurrentUser ? 'text-violet-700 dark:text-violet-300' : 'text-neutral-400',
          )}
        >
          {item.avgAccuracy}%
        </span>
        <span className="font-bold text-violet-600 dark:text-violet-400">{item.bestWpm} WPM</span>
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
      <p className="font-mono text-sm font-black text-violet-600 dark:text-violet-400">
        {item.bestWpm} <span className="text-[10px] font-bold">WPM</span>
      </p>
      <p className="text-[10px] text-neutral-400">{item.avgAccuracy}% precisão</p>
    </div>
  )
}

export function TypingClassRankingCard({
  currentUserId,
  currentUserName,
  refreshKey = 0,
  className,
}: TypingClassRankingCardProps) {
  const [state, setState] = useState<LoadState>('loading')
  const [turmas, setTurmas] = useState<string[]>([])
  const [selectedTurma, setSelectedTurma] = useState<string | null>(null)
  const [period, setPeriod] = useState<SpeedRankingPeriod>('all')
  const [items, setItems] = useState<SpeedRankingItem[]>([])
  const [userPosition, setUserPosition] = useState<number | null>(null)
  const [totalSessions, setTotalSessions] = useState(0)

  // Carrega as turmas do aluno (campo `turma` das sessões + matrículas)
  useEffect(() => {
    let cancelled = false
    getUserTypingTurmas(currentUserId, currentUserName)
      .then((list) => {
        if (cancelled) return
        setTurmas(list)
        setSelectedTurma((prev) => (prev && list.includes(prev) ? prev : list[0] || null))
      })
      .catch(() => {
        if (!cancelled) setTurmas([])
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId, refreshKey])

  // Carrega o ranking da turma selecionada
  useEffect(() => {
    if (!selectedTurma) {
      setItems([])
      setUserPosition(null)
      setTotalSessions(0)
      setState('ready')
      return
    }
    let cancelled = false
    setState('loading')
    getTypingClassRanking(selectedTurma, period, currentUserId)
      .then((data) => {
        if (cancelled) return
        setItems(data.items)
        setUserPosition(data.userPosition)
        setTotalSessions(data.totalSessions)
        setState('ready')
      })
      .catch((err) => {
        console.warn('[TypingClassRankingCard] Erro ao carregar ranking da turma:', err)
        if (!cancelled) setState('error')
      })
    return () => {
      cancelled = true
    }
  }, [selectedTurma, period, currentUserId, refreshKey])

  const top3 = useMemo(() => items.filter((i) => i.rank <= 3), [items])
  const rest = useMemo(() => items.filter((i) => i.rank > 3).slice(0, 7), [items])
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
          <Users className="h-4 w-4 text-violet-600" />
          Ranking da Turma
        </h4>
        <div
          className="flex items-center gap-1"
          role="group"
          aria-label="Período do ranking da turma"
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
            fileBase={`ranking_turma_${(selectedTurma || 'todos').toLowerCase().replace(/[^a-z0-9]+/g, '_')}`}
            ariaLabel="Exportar ranking da turma em CSV"
            className="min-h-[44px] px-2 text-[11px] font-bold sm:min-h-[36px]"
          />
        </div>
      </div>

      {/* Seletor de turma — só aparece quando o aluno tem mais de uma */}
      {turmas.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Selecionar turma">
          {turmas.map((t) => (
            <Button
              key={t}
              type="button"
              variant={selectedTurma === t ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedTurma(t)}
              aria-pressed={selectedTurma === t}
              className="min-h-[44px] max-w-full truncate rounded-full px-3 text-[11px] font-bold sm:min-h-[36px]"
            >
              {t}
            </Button>
          ))}
        </div>
      )}

      {state === 'loading' && <SkeletonCardRows rows={3} className="rounded-2xl border-0 p-0" />}

      {state === 'error' && (
        <p className="rounded-xl bg-neutral-50 px-3 py-4 text-center text-xs text-neutral-500 dark:bg-neutral-800/60">
          Não foi possível carregar o ranking da turma agora.
        </p>
      )}

      {isEmpty && !selectedTurma && (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Sem turma vinculada"
          description="Sua turma aparece aqui assim que você fizer parte de uma."
          className="border-dashed py-8"
        />
      )}

      {isEmpty && selectedTurma && (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Turma sem resultados ainda"
          description="Conclua um teste para entrar no ranking da sua turma."
          className="border-dashed py-8"
        />
      )}

      {state === 'ready' && items.length > 0 && selectedTurma && (
        <div className="space-y-3">
          {userPosition && (
            <div className="flex justify-center">
              <Badge className="bg-violet-100 font-bold text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                Você está em {userPosition}º na turma {selectedTurma}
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
            Turma {selectedTurma} · {totalSessions} sess{totalSessions === 1 ? 'ão' : 'ões'}{' '}
            considerada
            {totalSessions === 1 ? '' : 's'}
          </p>
        </div>
      )}
    </div>
  )
}

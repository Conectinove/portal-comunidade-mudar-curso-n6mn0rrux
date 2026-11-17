// src/components/typing/TypingBadgesCard.tsx
// Card "Conquistas e Medalhas" da /typing-lab: grid de medalhas, conquistadas
// coloridas e bloqueadas em cinza com dica de desbloqueio. FRENTE 4.

import { useEffect, useState } from 'react'
import { Award, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import {
  getTypingBadgesWithStatus,
  type TypingBadgeWithStatus,
} from '@/services/typingBadgesService'

interface TypingBadgesCardProps {
  currentUserId?: string
  refreshKey?: number
  className?: string
}

type LoadState = 'loading' | 'ready' | 'error'

export function TypingBadgesCard({
  currentUserId,
  refreshKey = 0,
  className,
}: TypingBadgesCardProps) {
  const [state, setState] = useState<LoadState>('loading')
  const [badges, setBadges] = useState<TypingBadgeWithStatus[]>([])

  useEffect(() => {
    let cancelled = false
    setState('loading')
    getTypingBadgesWithStatus(currentUserId)
      .then((list) => {
        if (cancelled) return
        setBadges(list)
        setState('ready')
      })
      .catch((err) => {
        console.warn('[TypingBadgesCard] Erro ao carregar medalhas:', err)
        if (!cancelled) setState('error')
      })
    return () => {
      cancelled = true
    }
  }, [currentUserId, refreshKey])

  const earnedCount = badges.filter((b) => b.earned).length

  return (
    <div
      className={cn(
        'rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900',
        className,
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-xs font-bold text-neutral-900 dark:text-white">
          <Award className="h-4 w-4 text-amber-500" />
          Conquistas
        </h4>
        {state === 'ready' && (
          <span className="shrink-0 text-[10px] font-bold text-neutral-400">
            {earnedCount}/{badges.length}
          </span>
        )}
      </div>

      {state === 'loading' && <SkeletonCardRows rows={2} className="rounded-2xl border-0 p-0" />}

      {state === 'error' && (
        <p className="rounded-xl bg-neutral-50 px-3 py-4 text-center text-xs text-neutral-500 dark:bg-neutral-800/60">
          Não foi possível carregar suas medalhas agora.
        </p>
      )}

      {state === 'ready' && badges.length === 0 && (
        <EmptyState
          icon={<Award className="h-5 w-5" />}
          title="Nenhuma medalha disponível"
          description="Conclua testes no lab para começar a conquistar."
          className="border-dashed py-8"
        />
      )}

      {state === 'ready' && badges.length > 0 && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-4">
          {badges.map((b) => (
            <div
              key={b.key}
              title={
                b.earned ? `${b.title} — ${b.description}` : `${b.hint}${b.earnedAt ? '' : ''}`
              }
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition-colors',
                b.earned
                  ? cn('bg-gradient-to-br', b.color)
                  : 'border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/60',
              )}
            >
              <span className={cn('text-lg leading-none', !b.earned && 'opacity-40 grayscale')}>
                {b.earned ? b.icon : <Lock className="h-4 w-4 text-neutral-400" />}
              </span>
              <span
                className={cn(
                  'line-clamp-2 text-[9px] font-bold leading-tight',
                  b.earned
                    ? 'text-neutral-800 dark:text-neutral-100'
                    : 'text-neutral-400 dark:text-neutral-500',
                )}
              >
                {b.title}
              </span>
              {!b.earned && (
                <span className="line-clamp-3 text-[8px] leading-tight text-neutral-400 dark:text-neutral-500">
                  {b.hint}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {state === 'ready' && badges.length > 0 && (
        <p className="mt-2 text-center text-[10px] text-neutral-400">
          {earnedCount === 0
            ? 'Conclua testes no lab para desbloquear medalhas'
            : earnedCount === badges.length
              ? 'Parabéns! Você conquistou todas as medalhas 🎉'
              : 'Passe o mouse (ou toque) em uma medalha cinza para ver como desbloquear'}
        </p>
      )}
    </div>
  )
}

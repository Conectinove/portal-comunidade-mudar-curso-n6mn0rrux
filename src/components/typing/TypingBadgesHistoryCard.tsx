import { useCallback, useEffect, useState } from 'react'
import { Award, Clock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/design/PortalPrimitives'
import {
  getTypingBadgesWithStatus,
  type TypingBadgeWithStatus,
} from '@/services/typingBadgesService'

interface TypingBadgesHistoryCardProps {
  userId?: string
  refreshKey?: number
}

function formatEarnedDate(iso?: string): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/**
 * Frente 3: histórico de medalhas — lista ordenada por earned_at (mais recente primeiro),
 * com a data de conquista de cada uma ("Conquistada em 16/11/2026") e vazio orientado.
 */
export function TypingBadgesHistoryCard({ userId, refreshKey = 0 }: TypingBadgesHistoryCardProps) {
  const [badges, setBadges] = useState<TypingBadgeWithStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(false)

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const all = await getTypingBadgesWithStatus(userId)
      const earned = all
        .filter((b) => b.earned)
        .sort((a, b) => (b.earnedAt || '').localeCompare(a.earnedAt || ''))
      setBadges(earned)
    } catch {
      setBadges([])
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  const visible = expanded ? badges : badges.slice(0, 5)

  return (
    <div className="rounded-[20px] border border-amber-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 flex items-center justify-center shadow-2xs">
          <Award className="w-4 h-4" />
        </div>
        <div>
          <h4 className="text-sm font-black text-neutral-900 dark:text-white">
            Histórico de Medalhas
          </h4>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {loading
              ? 'Carregando conquistas…'
              : badges.length > 0
                ? `${badges.length} conquista(s) ao longo do tempo`
                : 'Suas conquistas aparecerão aqui'}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 animate-pulse"
            />
          ))}
        </div>
      ) : badges.length === 0 ? (
        <EmptyState
          icon={<Award className="w-5 h-5" />}
          title="Nenhuma medalha conquistada ainda"
          description="Complete testes de digitação com boa velocidade e precisão para desbloquear sua primeira medalha."
          className="py-4"
        />
      ) : (
        <div className="space-y-2">
          {visible.map((b) => {
            const dateStr = formatEarnedDate(b.earnedAt)
            return (
              <div
                key={b.key}
                className="flex items-center gap-3 rounded-xl border border-neutral-100 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 px-3 py-2.5"
              >
                <span className="text-xl shrink-0" aria-hidden>
                  {b.icon || '🏅'}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-black text-neutral-900 dark:text-white truncate">
                    {b.title || b.key}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    {b.description || 'Conquista do Lab de Digitação'}
                  </div>
                </div>
                {dateStr && (
                  <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900/60 px-2 py-0.5 rounded-full">
                    <Clock className="w-3 h-3" />
                    Conquistada em {dateStr}
                  </span>
                )}
              </div>
            )
          })}
          {badges.length > 5 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setExpanded((v) => !v)}
              className="min-h-[44px] sm:min-h-[36px] w-full text-xs font-bold text-violet-700 dark:text-violet-300"
            >
              {expanded ? 'Mostrar menos' : `Ver todas (${badges.length})`}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

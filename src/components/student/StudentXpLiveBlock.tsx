import { useEffect, useState } from 'react'
import { Loader2, Zap } from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { cn } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'

interface StudentXpLiveBlockProps {
  userId: string
}

/**
 * Bloco compacto "ao vivo" (FRENTE 1) que assina xp_history do aluno
 * em tempo real via PocketBase e mostra o XP total atualizando sem recarregar.
 */
export function StudentXpLiveBlock({ userId }: StudentXpLiveBlockProps) {
  const [xpTotal, setXpTotal] = useState<number>(0)
  const [lastDelta, setLastDelta] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) return
    let isMounted = true
    let lastKnown = 0

    const summarize = async () => {
      try {
        const recs = await pb.collection('xp_history').getFullList({
          filter: `user = "${userId}"`,
          fields: 'id,amount',
          requestKey: `xp_history_sum_${userId}`,
        })
        if (!isMounted) return
        const sum = recs.reduce((acc, r) => acc + (Number(r.amount) || 0), 0)
        lastKnown = sum
        setXpTotal(sum)
      } catch (err) {
        console.warn('Erro ao somar xp_history:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void summarize()

    let unsubscribe: (() => void) | undefined
    void pb
      .collection('xp_history')
      .subscribe('*', (e) => {
        if (!isMounted) return
        const recordUser = String((e.record as { user?: string }).user || '')
        if (recordUser !== userId) return

        const amount = Number((e.record as { amount?: number }).amount) || 0
        if (e.action === 'create') {
          lastKnown += amount
          setLastDelta(amount)
          setXpTotal(lastKnown)
        } else if (e.action === 'delete') {
          lastKnown -= amount
          setXpTotal(Math.max(0, lastKnown))
        } else {
          void summarize()
        }
      })
      .then((unsub) => {
        unsubscribe = unsub
      })
      .catch((err) => console.warn('Erro ao assinar xp_history:', err))

    return () => {
      isMounted = false
      try {
        void unsubscribe?.()
      } catch {
        /* noop */
      }
    }
  }, [userId])

  return (
    <Surface className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md">
          <Zap className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-black tracking-widest text-amber-600 uppercase dark:text-amber-400">
            XP ao vivo
          </p>
          {loading ? (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Calculando…
            </p>
          ) : (
            <p className="text-lg font-black leading-tight text-foreground">
              {xpTotal.toLocaleString('pt-BR')}{' '}
              <span className="text-xs font-bold text-muted-foreground">XP</span>
            </p>
          )}
        </div>
      </div>
      {lastDelta !== null && lastDelta > 0 && (
        <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          +{lastDelta.toLocaleString('pt-BR')} XP
        </span>
      )}
    </Surface>
  )
}

export function StudentXpLiveBlockDemo() {
  const [demoUserId] = useState('demo')
  return (
    <div className={cn('space-y-2')}>
      <StudentXpLiveBlock userId={demoUserId} />
    </div>
  )
}

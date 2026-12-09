import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Gift, History, Sparkles, ArrowRight, PackageOpen } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { listRedemptions, listRewards } from '@/services/community'
import type { RedemptionRecord, RewardRecord } from '@/types/community'
import { Surface } from '@/components/community/CommunityUI'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { cn } from '@/lib/utils'

const REDEMPTION_STATUS_STYLES: Record<string, { label: string; className: string }> = {
  pendente: {
    label: 'Pendente',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  concluido: {
    label: 'Concluído',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  cancelado: {
    label: 'Cancelado',
    className: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
  },
}

export function StudentRewardsSection({ userId }: { userId?: string }) {
  const { user } = useAuth()
  const [rewards, setRewards] = useState<RewardRecord[]>([])
  const [redemptions, setRedemptions] = useState<RedemptionRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    setLoading(true)
    Promise.all([
      listRewards().catch(() => []),
      // resgates do próprio usuário: filtra pelo id autenticado
      listRedemptions().catch(() => []),
    ])
      .then(([rewardsRes, redemptionsRes]) => {
        if (!isMounted) return
        setRewards(rewardsRes)
        setRedemptions(
          userId
            ? redemptionsRes.filter((r) => r.user === userId || r.expand?.user?.id === userId)
            : redemptionsRes,
        )
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [userId])

  const userXp = user?.xp_total || 0

  const myRedemptions = useMemo(() => {
    return redemptions.slice(0, 5)
  }, [redemptions])

  const availableCount = rewards.filter((r) => userXp >= r.xp_cost).length

  if (loading) return <SkeletonCardRows rows={3} />

  return (
    <Surface className="rounded-[24px] border border-violet-100/90 bg-white/90 p-5 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-violet-100 pb-4 dark:border-violet-900/40">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white shadow-xs">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-foreground">Minhas Recompensas</h2>
            <p className="text-xs text-muted-foreground">
              Saldo de XP, prêmios disponíveis com seu saldo e histórico de resgates.
            </p>
          </div>
        </div>

        {/* CTA para o catálogo */}
        <Link
          to="/comunidade/recompensas"
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 px-4 py-2 text-xs font-black text-white shadow-xs hover:opacity-90 transition"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Ver catálogo completo
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Saldo e disponibilidade */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50/70 to-pink-50/50 dark:border-violet-900/40 dark:from-violet-950/30 dark:to-pink-950/20 p-4 space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Saldo de XP
          </span>
          <div className="text-2xl font-black text-foreground">
            {userXp.toLocaleString('pt-BR')}
          </div>
          <span className="text-[11px] text-muted-foreground">acumulado nas suas atividades</span>
        </div>
        <div className="rounded-2xl border border-violet-100 bg-gradient-to-r from-fuchsia-50/70 to-violet-50/50 dark:border-violet-900/40 dark:from-fuchsia-950/30 dark:to-violet-950/20 p-4 space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Prêmios disponíveis
          </span>
          <div className="text-2xl font-black text-foreground">{availableCount}</div>
          <span className="text-[11px] text-muted-foreground">resgatáveis com seu saldo atual</span>
        </div>
        <div className="rounded-2xl border border-violet-100 bg-gradient-to-r from-pink-50/70 to-fuchsia-50/50 dark:border-violet-900/40 dark:from-pink-950/30 dark:to-fuchsia-950/20 p-4 space-y-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Resgates realizados
          </span>
          <div className="text-2xl font-black text-foreground">{myRedemptions.length}</div>
          <span className="text-[11px] text-muted-foreground">desde o início da sua jornada</span>
        </div>
      </div>

      {/* Últimos resgates */}
      <div className="space-y-2">
        <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <History className="h-3.5 w-3.5" />
          Últimos resgates
        </h3>
        {myRedemptions.length === 0 ? (
          <EmptyState
            icon={<PackageOpen className="h-6 w-6 text-violet-500" />}
            title="Nenhum resgate ainda"
            desc="Explore o catálogo e acumule XP nas aulas e missões para trocar por prêmios."
            action={
              <Link
                to="/comunidade/recompensas"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 px-4 py-2 text-xs font-black text-white shadow-xs hover:opacity-90 transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ir ao catálogo
              </Link>
            }
          />
        ) : (
          <ul className="space-y-2">
            {myRedemptions.map((item) => {
              const reward = item.expand?.reward
              const status =
                REDEMPTION_STATUS_STYLES[item.status || 'pendente'] ??
                REDEMPTION_STATUS_STYLES.pendente
              return (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-violet-100 bg-background/70 p-3 dark:border-violet-900/40"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-violet-100 text-lg dark:bg-violet-950/60">
                    {reward?.icon || '🎁'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block truncate text-sm font-black text-foreground">
                      {reward?.name || 'Prêmio'}
                    </strong>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(item.created).toLocaleDateString('pt-BR')}
                      {reward?.xp_cost ? ` · ${reward.xp_cost} XP` : ''}
                    </span>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase',
                      status.className,
                    )}
                  >
                    {status.label}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Surface>
  )
}

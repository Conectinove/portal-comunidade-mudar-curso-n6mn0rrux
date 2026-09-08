import { useEffect, useState } from 'react'
import { Gift, LoaderCircle, Sparkles, Star } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Confetti, EmptyState, PageHeader, Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { listRedemptions, listRewards, redeemReward } from '@/services/community'
import type { RedemptionRecord, RewardRecord } from '@/types/community'

export default function Recompensas() {
  const { user, refreshUser } = useAuth()
  const [rewards, setRewards] = useState<RewardRecord[]>([])
  const [redemptions, setRedemptions] = useState<RedemptionRecord[]>([])
  const [tab, setTab] = useState<'rewards' | 'mine'>('rewards')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [confetti, setConfetti] = useState(false)

  useEffect(() => {
    Promise.all([listRewards(), listRedemptions()])
      .then(([a, b]) => {
        setRewards(a)
        setRedemptions(b)
      })
      .catch(() => toast.error('Não foi possível carregar as recompensas.'))
      .finally(() => setLoading(false))
  }, [])

  const redeem = async (reward: RewardRecord) => {
    setBusy(reward.id)
    try {
      await redeemReward(reward.id)
      await refreshUser()
      setRedemptions(await listRedemptions())
      setConfetti(true)
      toast.success('Resgate realizado!', { icon: '🎁' })
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.includes('XP')
          ? 'XP insuficiente'
          : 'Não foi possível realizar o resgate.',
      )
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-5">
      <Confetti active={confetti} onDone={() => setConfetti(false)} />
      <PageHeader
        eyebrow="USE SEU PROGRESSO"
        title="Recompensas"
        description="Resgate prêmios com XP e transforme sua participação na comunidade em novas experiências."
        action={
          <div className="rounded-2xl bg-white/80 px-4 py-3 text-center shadow-sm dark:bg-white/5">
            <small className="block text-[9px] font-black uppercase tracking-widest text-muted-foreground">
              Seu saldo
            </small>
            <strong className="text-xl font-black text-violet-600">{user?.xp_total || 0} XP</strong>
          </div>
        }
      />
      <div className="filter-tabs">
        <button className={cn(tab === 'rewards' && 'active')} onClick={() => setTab('rewards')}>
          Recompensas
        </button>
        <button className={cn(tab === 'mine' && 'active')} onClick={() => setTab('mine')}>
          Meus resgates
        </button>
      </div>
      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500" />
        </div>
      ) : tab === 'rewards' ? (
        <div className="reward-grid">
          {rewards.map((reward) => {
            const missing = Math.max(0, reward.xp_cost - (user?.xp_total || 0))
            return (
              <Surface key={reward.id} className="reward-card card-lift">
                <span className="reward-emoji">{reward.icon}</span>
                <h3>{reward.name}</h3>
                <p>{reward.description}</p>
                <div className="reward-cost">
                  <Star />
                  {reward.xp_cost} XP
                </div>
                <Button
                  disabled={busy === reward.id || missing > 0}
                  onClick={() => void redeem(reward)}
                  className={cn(
                    'w-full rounded-full font-extrabold',
                    missing === 0 && 'gradient-button',
                  )}
                >
                  {busy === reward.id && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                  {missing > 0 ? `Faltam ${missing} XP` : 'Resgatar'}
                </Button>
              </Surface>
            )
          })}
        </div>
      ) : redemptions.length === 0 ? (
        <EmptyState
          icon={<Gift />}
          title="Nenhum resgate ainda"
          description="Participe da comunidade, ganhe XP e volte quando encontrar seu prêmio favorito."
        />
      ) : (
        <div className="reward-grid">
          {redemptions.map((item) => (
            <Surface key={item.id} className="reward-card">
              <span className="reward-emoji">{item.expand?.reward?.icon || '🎁'}</span>
              <h3>{item.expand?.reward?.name || 'Recompensa'}</h3>
              <p>Resgatada em {new Date(item.created).toLocaleDateString('pt-BR')}.</p>
              <span className="soft-badge mt-4">
                <Sparkles className="mr-1 h-3 w-3" />
                Resgatada
              </span>
            </Surface>
          ))}
        </div>
      )}
    </div>
  )
}

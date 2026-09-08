import { useEffect, useMemo, useState } from 'react'
import { Crown, LoaderCircle, Radio, Trophy } from 'lucide-react'
import { toast } from 'sonner'

import { MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import { cn } from '@/lib/utils'
import { listUsers } from '@/services/community'
import type { UserRecord } from '@/types/community'

export default function Ranking() {
  const { user } = useAuth()
  const [users, setUsers] = useState<UserRecord[]>([])
  const [tab, setTab] = useState<'month' | 'all'>('month')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listUsers()
      .then(setUsers)
      .catch(() => toast.error('Não foi possível carregar o ranking.'))
      .finally(() => setLoading(false))
  }, [])
  useRealtime<UserRecord>('users', (event) => {
    setUsers((current) =>
      event.action === 'delete'
        ? current.filter((item) => item.id !== event.record.id)
        : [...current.filter((item) => item.id !== event.record.id), event.record],
    )
  })
  const ranked = useMemo(
    () =>
      [...users].sort((a, b) =>
        tab === 'month' ? b.xp_month - a.xp_month : b.xp_total - a.xp_total,
      ),
    [users, tab],
  )

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        eyebrow="CLASSIFICAÇÃO DA COMUNIDADE"
        title="Ranking"
        description="Sua evolução é única. Use o ranking como incentivo para participar, aprender e manter a constância."
        action={
          <div className="filter-tabs">
            <button className={cn(tab === 'month' && 'active')} onClick={() => setTab('month')}>
              Mês
            </button>
            <button className={cn(tab === 'all' && 'active')} onClick={() => setTab('all')}>
              Geral
            </button>
          </div>
        }
      />
      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500" />
        </div>
      ) : (
        <>
          <Surface className="podium">
            {ranked.slice(0, 3).map((member, index) => (
              <div className="podium-item" key={member.id}>
                <span className="medal">{index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}</span>
                <MemberAvatar user={member} size={index === 0 ? 'xl' : 'lg'} className="mt-2" />
                <strong>{member.name}</strong>
                <small>{tab === 'month' ? member.xp_month : member.xp_total} XP</small>
                <div className="podium-base">
                  <Crown className="mx-auto h-5 w-5" />
                  <span className="mt-1 block text-xl font-black">#{index + 1}</span>
                </div>
              </div>
            ))}
          </Surface>
          <Surface className="ranking-list">
            <div className="mb-1 flex items-center justify-between px-4 py-3">
              <h2 className="flex items-center gap-2 font-black">
                <Trophy className="h-4 w-4 text-violet-500" />
                Ranking completo
              </h2>
              <span className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-500">
                <Radio className="h-3 w-3" />
                AO VIVO
              </span>
            </div>
            {ranked.map((member, index) => (
              <div
                className={cn('ranking-row', member.id === user?.id && 'current')}
                key={member.id}
              >
                <span className="rank-number">#{index + 1}</span>
                <span className="ranking-person">
                  <MemberAvatar user={member} size="sm" />
                  <span>
                    <strong>
                      {member.name}
                      {member.id === user?.id && ' (você)'}
                    </strong>
                    <small>
                      Nível {member.level || 1} · Ofensiva de {member.streak || 0} dias
                    </small>
                  </span>
                </span>
                <span className="ranking-xp">
                  <strong>{tab === 'month' ? member.xp_month : member.xp_total}</strong>
                  <small>XP</small>
                </span>
              </div>
            ))}
          </Surface>
        </>
      )}
    </div>
  )
}

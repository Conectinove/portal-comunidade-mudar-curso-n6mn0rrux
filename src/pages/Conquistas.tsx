import { useEffect, useState } from 'react'
import { Award, Lock, Medal, Sparkles, Star } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { PageHeader, Surface } from '@/components/community/CommunityUI'
import { cn } from '@/lib/utils'
import { listAchievements, listBadges } from '@/services/community'
import type { AchievementRecord, BadgeRecord } from '@/types/community'

const defaultAchievements = [
  { key: 'primeiro_post', label: 'Primeira publicação', xp_reward: 25 },
  { key: 'ofensiva_7', label: 'Ofensiva de 7 dias', xp_reward: 60 },
  { key: 'cinco_eventos', label: 'Participou de 5 eventos', xp_reward: 80 },
  { key: 'explorador', label: 'Explorador da comunidade', xp_reward: 40 },
]
const badgeDetails = [
  {
    key: 'pioneiro',
    label: 'Pioneiro',
    color: '#8b5cf6',
    detail: 'Por fazer parte dos primeiros passos da comunidade.',
  },
  {
    key: 'acolhedor',
    label: 'Acolhedor',
    color: '#ec4899',
    detail: 'Por apoiar e receber bem outros membros.',
  },
  {
    key: 'consistente',
    label: 'Consistente',
    color: '#10b981',
    detail: 'Conquistado com uma ofensiva de 30 dias.',
  },
  {
    key: 'mentor',
    label: 'Mentor',
    color: '#f59e0b',
    detail: 'Conquistado ao ajudar pessoas em grupos de estudo.',
  },
  {
    key: 'explorador',
    label: 'Explorador',
    color: '#0ea5e9',
    detail: 'Conquistado ao participar de todas as áreas.',
  },
  {
    key: 'destaque',
    label: 'Destaque',
    color: '#6366f1',
    detail: 'Disponível como recompensa especial.',
  },
]

export default function Conquistas() {
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState<'achievements' | 'badges'>(
    searchParams.get('aba') === 'crachas' ? 'badges' : 'achievements',
  )
  const [achievements, setAchievements] = useState<AchievementRecord[]>([])
  const [badges, setBadges] = useState<BadgeRecord[]>([])
  useEffect(() => {
    Promise.all([listAchievements(), listBadges()])
      .then(([a, b]) => {
        setAchievements(a)
        setBadges(b)
      })
      .catch(() => toast.error('Não foi possível carregar suas conquistas.'))
  }, [])

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="CELEBRE CADA PASSO"
        title="Conquistas & Crachás"
        description="Acompanhe os marcos da sua jornada e as insígnias que contam a história da sua participação."
      />
      <div className="filter-tabs">
        <button
          className={cn(tab === 'achievements' && 'active')}
          onClick={() => setTab('achievements')}
        >
          Conquistas
        </button>
        <button className={cn(tab === 'badges' && 'active')} onClick={() => setTab('badges')}>
          Crachás
        </button>
      </div>
      {tab === 'achievements' ? (
        <div className="achievement-grid">
          {defaultAchievements.map((fallback) => {
            const record = achievements.find((item) => item.key === fallback.key)
            const unlocked = Boolean(record?.unlocked_at)
            return (
              <Surface
                key={fallback.key}
                className={cn('achievement-card card-lift', !unlocked && 'locked')}
              >
                <span className="achievement-icon">{unlocked ? <Award /> : <Lock />}</span>
                {!unlocked && <Lock className="lock-overlay h-4 w-4" />}
                <h3>{record?.label || fallback.label}</h3>
                <p>
                  {unlocked
                    ? `Desbloqueada em ${new Date(record!.unlocked_at!).toLocaleDateString('pt-BR')}`
                    : 'Continue participando para desbloquear.'}
                </p>
                <span className="soft-badge mt-4">
                  <Star className="mr-1 h-3 w-3" />+{record?.xp_reward ?? fallback.xp_reward} XP
                </span>
              </Surface>
            )
          })}
        </div>
      ) : (
        <>
          <h2 className="section-title">
            <Medal />
            Insígnias da comunidade
          </h2>
          <div className="badge-grid">
            {badgeDetails.map((fallback) => {
              const record = badges.find((item) => item.key === fallback.key)
              const unlocked = Boolean(record)
              return (
                <Tooltip key={fallback.key}>
                  <TooltipTrigger asChild>
                    <Surface
                      className={cn(
                        'p-5 text-center card-lift',
                        !unlocked && 'opacity-45 grayscale',
                      )}
                    >
                      <span
                        className="badge-hex"
                        style={{
                          background: `linear-gradient(135deg,${record?.color || fallback.color},#ec4899)`,
                        }}
                      >
                        {unlocked ? <Sparkles /> : <Lock />}
                      </span>
                      <h3 className="mt-3 font-black">{record?.label || fallback.label}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {unlocked ? 'Conquistado' : 'Bloqueado'}
                      </p>
                    </Surface>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-52 text-center">
                    <p>{fallback.detail}</p>
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

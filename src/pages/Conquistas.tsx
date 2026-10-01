import { useEffect, useState } from 'react'
import { Award, Lock, Medal, Sparkles, Star } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { PageHeader, Surface } from '@/components/community/CommunityUI'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { useAuth } from '@/contexts/AuthContext'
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
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState<'achievements' | 'badges'>(
    searchParams.get('aba') === 'crachas' ? 'badges' : 'achievements',
  )
  const [achievements, setAchievements] = useState<AchievementRecord[]>([])
  const [badges, setBadges] = useState<BadgeRecord[]>([])
  const [guestDialogOpen, setGuestDialogOpen] = useState(false)
  const [guestDialogTitle, setGuestDialogTitle] = useState<string | undefined>()
  const [guestDialogDescription, setGuestDialogDescription] = useState<string | undefined>()

  const handleGuestAction = (
    title = 'Desbloqueie suas Conquistas!',
    description = 'Crie sua conta gratuita para cumprir desafios, desbloquear crachás exclusivos e registrar seus marcos no Planner 360.',
  ) => {
    setGuestDialogTitle(title)
    setGuestDialogDescription(description)
    setGuestDialogOpen(true)
  }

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
      {/* Header Convidativo com variante visitante se não-logado */}
      <StudentProfileHeader user={user} redirectPath="/comunidade/conquistas" />

      {/* Banner vitrine caso visitante */}
      {!user && (
        <Surface className="p-4 sm:p-5 border-violet-200 dark:border-violet-900/60 bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
              <Medal className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-black text-foreground">
                Vitrine Pública de Conquistas & Crachás 🎖️
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Veja as insígnias e marcos disponíveis para alunos da Comunidade MudarCurso.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() =>
              handleGuestAction(
                'Comece a Colecionar Insígnias!',
                'Crie sua conta grátis para desbloquear suas próprias conquistas e exibir seus crachás.',
              )
            }
            className="rounded-full bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-black shadow-sm shrink-0"
          >
            Quero colecionar crachás
          </Button>
        </Surface>
      )}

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
              <div
                key={fallback.key}
                onClick={() => {
                  if (!user) {
                    handleGuestAction(
                      `Conquista: ${record?.label || fallback.label}`,
                      `Para desbloquear esta conquista e ganhar +${record?.xp_reward ?? fallback.xp_reward} XP, crie sua conta grátis na comunidade!`,
                    )
                  }
                }}
                className={cn(
                  'achievement-card card-lift transition-transform cursor-pointer surface',
                  !unlocked && 'locked',
                )}
              >
                <span className="achievement-icon">{unlocked ? <Award /> : <Lock />}</span>
                {!unlocked && <Lock className="lock-overlay h-4 w-4" />}
                <h3>{record?.label || fallback.label}</h3>
                <p>
                  {unlocked
                    ? `Desbloqueada em ${new Date(record!.unlocked_at!).toLocaleDateString('pt-BR')}`
                    : user
                      ? 'Continue participando para desbloquear.'
                      : 'Cadastre-se para desbloquear esta conquista.'}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="soft-badge">
                    <Star className="mr-1 h-3 w-3" />+{record?.xp_reward ?? fallback.xp_reward} XP
                  </span>
                  {!user && (
                    <span className="text-[10px] font-black text-violet-600 dark:text-violet-400">
                      Ver detalhes →
                    </span>
                  )}
                </div>
              </div>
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
                    <div
                      onClick={() => {
                        if (!user) {
                          handleGuestAction(
                            `Crachá: ${record?.label || fallback.label}`,
                            fallback.detail + ' Crie sua conta grátis para conquistar!',
                          )
                        }
                      }}
                      className={cn(
                        'p-5 text-center card-lift cursor-pointer surface rounded-2xl',
                        !unlocked && 'opacity-70 dark:opacity-60',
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
                        {unlocked ? 'Conquistado' : user ? 'Bloqueado' : 'Exclusivo para membros'}
                      </p>
                    </div>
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
      {/* Dialog de autenticação para visitantes */}
      <GuestAuthDialog
        open={guestDialogOpen}
        onOpenChange={setGuestDialogOpen}
        action="participar"
        customTitle={guestDialogTitle}
        customDescription={guestDialogDescription}
        redirectPath="/comunidade/conquistas"
      />
    </div>
  )
}

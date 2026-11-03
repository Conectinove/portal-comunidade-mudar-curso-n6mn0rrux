import React, { useEffect, useState, useMemo } from 'react'
import {
  Award,
  Lock,
  Medal,
  Sparkles,
  Star,
  CheckCircle2,
  RotateCcw,
  Search,
  Zap,
  Info,
  Calendar,
  Layers,
  ArrowRight,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { PageHeader, Surface } from '@/components/community/CommunityUI'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { listAchievements, listBadges } from '@/services/community'
import {
  listActiveCommunityChallenges,
  type CommunityChallengeWithProgress,
} from '@/services/challengeService'
import { ChallengesSection } from '@/components/community/ChallengesSection'
import type { AchievementRecord, BadgeRecord } from '@/types/community'

interface DefaultAchievementItem {
  key: string
  label: string
  xp_reward: number
  description: string
  condition: string
  icon: string
}

interface DefaultBadgeItem {
  key: string
  label: string
  color: string
  detail: string
  condition: string
  icon: string
}

const defaultAchievements: DefaultAchievementItem[] = [
  {
    key: 'primeiro_post',
    label: 'Primeira publicação',
    xp_reward: 25,
    description:
      'Faça sua primeira publicação no mural da comunidade para se apresentar aos colegas.',
    condition: 'Publicar 1 post no feed',
    icon: '✍️',
  },
  {
    key: 'ofensiva_7',
    label: 'Ofensiva de 7 dias',
    xp_reward: 60,
    description: 'Mantenha seus estudos ativos por 7 dias seguidos na Sala de Aula.',
    condition: 'Atingir 7 dias consecutivos de ofensiva',
    icon: '🔥',
  },
  {
    key: 'cinco_eventos',
    label: 'Participou de 5 eventos',
    xp_reward: 80,
    description: 'Participe de 5 lives, workshops ou encontros ao vivo da comunidade.',
    condition: 'Confirmar presença em 5 eventos',
    icon: '🎙️',
  },
  {
    key: 'explorador',
    label: 'Explorador da comunidade',
    xp_reward: 40,
    description: 'Explore as seções da Sala de Aula, Metas, Ranking e Materiais de Apoio.',
    condition: 'Visitar as áreas principais do portal',
    icon: '🧭',
  },
  {
    key: 'quiz_carreira_concluido',
    label: 'Explorador Vocacional',
    xp_reward: 25,
    description: 'Descubra seus talentos e encontre suas áreas criativas no Quiz de Carreira.',
    condition: 'Concluir o Quiz de Carreira oficial do portal',
    icon: '✨',
  },
]

const badgeDetails: DefaultBadgeItem[] = [
  {
    key: 'pioneiro',
    label: 'Pioneiro',
    color: '#8b5cf6',
    detail: 'Por fazer parte dos primeiros passos da comunidade.',
    condition: 'Membro registrado na fase inicial do portal',
    icon: '🚀',
  },
  {
    key: 'acolhedor',
    label: 'Acolhedor',
    color: '#ec4899',
    detail: 'Por apoiar e receber bem outros membros.',
    condition: 'Interagir e dar boas-vindas aos colegas',
    icon: '🤝',
  },
  {
    key: 'consistente',
    label: 'Consistente',
    color: '#10b981',
    detail: 'Conquistado com uma ofensiva de 30 dias de foco.',
    condition: 'Manter 30 dias ininterruptos de ofensiva',
    icon: '🛡️',
  },
  {
    key: 'mentor',
    label: 'Mentor',
    color: '#f59e0b',
    detail: 'Conquistado ao ajudar pessoas em grupos de estudo.',
    condition: 'Ajudar membros com dúvidas nos grupos',
    icon: '🎓',
  },
  {
    key: 'explorador',
    label: 'Explorador',
    color: '#0ea5e9',
    detail: 'Conquistado ao participar ativamente de todas as áreas.',
    condition: 'Concluir tarefas em todas as trilhas',
    icon: '🗺️',
  },
  {
    key: 'destaque',
    label: 'Destaque',
    color: '#6366f1',
    detail: 'Disponível como recompensa especial da coordenação.',
    condition: 'Estar entre os top alunos do mês',
    icon: '⭐',
  },
]

type StatusFilter = 'todos' | 'conquistados' | 'bloqueados'

export default function Conquistas() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState<'achievements' | 'badges'>(
    searchParams.get('aba') === 'crachas' ? 'badges' : 'achievements',
  )

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos')
  const [searchQuery, setSearchQuery] = useState('')

  const [achievements, setAchievements] = useState<AchievementRecord[]>([])
  const [badges, setBadges] = useState<BadgeRecord[]>([])
  const [challenges, setChallenges] = useState<CommunityChallengeWithProgress[]>([])
  const [challengesLoading, setChallengesLoading] = useState(true)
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

  // Carregamento discreto dos dados do PocketBase
  useEffect(() => {
    let mounted = true
    Promise.all([listAchievements(), listBadges(user?.id), listActiveCommunityChallenges(user?.id)])
      .then(([a, b, c]) => {
        if (mounted) {
          setAchievements(a || [])
          setBadges(b || [])
          setChallenges(c || [])
          setChallengesLoading(false)
        }
      })
      .catch((err) => {
        console.warn('Erro ao carregar conquistas silenciosamente:', err)
        toast.error('Não foi possível sincronizar suas conquistas.')
      })

    return () => {
      mounted = false
    }
  }, [user?.id])

  // Contadores vivos e métricas de Conquistas
  const achievementStats = useMemo(() => {
    const total = defaultAchievements.length
    const unlockedList = defaultAchievements.filter((fallback) => {
      const rec = achievements.find((item) => item.key === fallback.key)
      return Boolean(rec?.unlocked_at)
    })
    const unlockedCount = unlockedList.length
    const totalXp = defaultAchievements.reduce((acc, curr) => acc + curr.xp_reward, 0)
    const earnedXp = unlockedList.reduce((acc, curr) => {
      const rec = achievements.find((item) => item.key === curr.key)
      return acc + (rec?.xp_reward ?? curr.xp_reward)
    }, 0)
    const progressPct = Math.round((unlockedCount / total) * 100)

    return { total, unlockedCount, totalXp, earnedXp, progressPct }
  }, [achievements])

  // Contadores vivos e métricas de Crachás/Badges
  const badgeStats = useMemo(() => {
    const total = badgeDetails.length
    const unlockedList = badgeDetails.filter((fallback) => {
      return badges.some((item) => item.key === fallback.key)
    })
    const unlockedCount = unlockedList.length
    const progressPct = Math.round((unlockedCount / total) * 100)

    return { total, unlockedCount, progressPct }
  }, [badges])

  // Lista filtrada de conquistas
  const filteredAchievements = useMemo(() => {
    return defaultAchievements.filter((fallback) => {
      const rec = achievements.find((item) => item.key === fallback.key)
      const isUnlocked = Boolean(rec?.unlocked_at)

      if (statusFilter === 'conquistados' && !isUnlocked) return false
      if (statusFilter === 'bloqueados' && isUnlocked) return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const labelMatch = (rec?.label || fallback.label).toLowerCase().includes(q)
        const descMatch = fallback.description.toLowerCase().includes(q)
        const condMatch = fallback.condition.toLowerCase().includes(q)
        if (!labelMatch && !descMatch && !condMatch) return false
      }

      return true
    })
  }, [achievements, statusFilter, searchQuery])

  // Lista filtrada de crachás
  const filteredBadges = useMemo(() => {
    return badgeDetails.filter((fallback) => {
      const rec = badges.find((item) => item.key === fallback.key)
      const isUnlocked = Boolean(rec)

      if (statusFilter === 'conquistados' && !isUnlocked) return false
      if (statusFilter === 'bloqueados' && isUnlocked) return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const labelMatch = (rec?.label || fallback.label).toLowerCase().includes(q)
        const descMatch = fallback.detail.toLowerCase().includes(q)
        const condMatch = fallback.condition.toLowerCase().includes(q)
        if (!labelMatch && !descMatch && !condMatch) return false
      }

      return true
    })
  }, [badges, statusFilter, searchQuery])

  return (
    <div className="space-y-4 pb-12">
      {/* Header Convidativo com variante visitante se não-logado */}
      <StudentProfileHeader user={user} redirectPath="/comunidade/conquistas" />

      {/* Seção Desafios da Comunidade com Progresso Real (Frente 1) */}
      <ChallengesSection
        challenges={challenges}
        loading={challengesLoading}
        title="Desafios da Comunidade"
        subtitle="Complete os desafios da semana para desbloquear XP, subir de nível e acelerar seu crachá"
        showAllLink={false}
      />

      {/* Banner vitrine caso visitante */}
      {!user && (
        <Surface className="p-3.5 sm:p-4 border-violet-200 dark:border-violet-900/60 bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-xs">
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
            className="rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-black shadow-xs shrink-0 h-8 px-4"
          >
            Quero colecionar crachás
          </Button>
        </Surface>
      )}

      {/* =========================================================
          1. CABEÇALHO EM FAIXA ÚNICA COM CONTADORES VIVOS
          Padrão Sala de Aula: "🏅 X de Y crachás · ⚡ Z XP" + mini barra de 3px
          ========================================================= */}
      <Surface className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-500/10 via-fuchsia-500/5 to-transparent p-3.5 shadow-xs dark:border-violet-900/60 sm:p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Título e estatísticas vivas */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white shadow-xs">
              {tab === 'achievements' ? (
                <Award className="h-5 w-5" />
              ) : (
                <Medal className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-foreground truncate">
                  {tab === 'achievements'
                    ? 'Conquistas & Desafios'
                    : 'Insígnias & Crachás Oficiais'}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800 shrink-0">
                  <Sparkles className="h-2.5 w-2.5" /> Gamificação 360
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                {tab === 'achievements' ? (
                  <>
                    🏅 {achievementStats.unlockedCount} de {achievementStats.total} conquistas · ⚡{' '}
                    {achievementStats.earnedXp} de {achievementStats.totalXp} XP acumulados
                  </>
                ) : (
                  <>
                    🏅 {badgeStats.unlockedCount} de {badgeStats.total} crachás conquistados · ⚡
                    Insígnias honorárias da comunidade
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Quick Stats Vivos na Mesma Linha */}
          <div className="flex items-center gap-1.5 self-start sm:self-center shrink-0 flex-wrap">
            <span className="inline-flex items-center gap-1 rounded-xl bg-violet-50/90 dark:bg-violet-950/60 border border-violet-200/60 dark:border-violet-800 px-2.5 py-1 text-[11px] font-bold text-violet-700 dark:text-violet-300 shadow-2xs">
              <Medal className="h-3 w-3" />
              {tab === 'achievements'
                ? `${achievementStats.unlockedCount}/${achievementStats.total} Concluídas`
                : `${badgeStats.unlockedCount}/${badgeStats.total} Crachás`}
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-fuchsia-50/90 dark:bg-fuchsia-950/60 border border-fuchsia-200/60 dark:border-fuchsia-800 px-2.5 py-1 text-[11px] font-bold text-fuchsia-700 dark:text-fuchsia-300 shadow-2xs">
              <Zap className="h-3 w-3 text-amber-500 fill-amber-500" />+
              {tab === 'achievements' ? achievementStats.earnedXp : user?.xp_total || 25} XP
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shadow-2xs">
              <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              {tab === 'achievements' ? achievementStats.progressPct : badgeStats.progressPct}%
              desbloqueado
            </span>
          </div>
        </div>

        {/* Mini barra de progresso de 3px no gradiente roxo→rosa */}
        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            <span>Progresso na Coleção</span>
            <span className="text-violet-600 dark:text-violet-400">
              {tab === 'achievements'
                ? `${achievementStats.unlockedCount} de ${achievementStats.total} conquistas (${achievementStats.progressPct}%)`
                : `${badgeStats.unlockedCount} de ${badgeStats.total} crachás (${badgeStats.progressPct}%)`}
            </span>
          </div>
          <Progress
            value={tab === 'achievements' ? achievementStats.progressPct : badgeStats.progressPct}
            className="h-[3px] rounded-full bg-violet-100 dark:bg-violet-950/60 [&>div]:bg-gradient-to-r [&>div]:from-[#b332dc] [&>div]:via-[#9436ea] [&>div]:to-[#d63384]"
          />
        </div>

        {/* Linha de Abas Principais + Filtros Compactos em Pílulas */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/50">
          {/* Alternador de Abas (Conquistas / Crachás) */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('achievements')}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
                tab === 'achievements'
                  ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs'
                  : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
              )}
            >
              <Award className="h-3 w-3" />
              Conquistas ({achievementStats.total})
            </button>

            <button
              type="button"
              onClick={() => setTab('badges')}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
                tab === 'badges'
                  ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs'
                  : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
              )}
            >
              <Medal className="h-3 w-3" />
              Crachás & Insígnias ({badgeStats.total})
            </button>
          </div>

          {/* Filtros Compactos em Pílulas: Todos, Conquistados, Bloqueados */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            <button
              type="button"
              onClick={() => setStatusFilter('todos')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-black transition-all whitespace-nowrap shadow-2xs',
                statusFilter === 'todos'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/80 dark:border-violet-900/60 text-muted-foreground hover:text-foreground',
              )}
            >
              Todos
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('conquistados')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-black transition-all whitespace-nowrap shadow-2xs flex items-center gap-1',
                statusFilter === 'conquistados'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300 hover:text-emerald-800',
              )}
            >
              <CheckCircle2 className="h-3 w-3" />
              Conquistados (
              {tab === 'achievements' ? achievementStats.unlockedCount : badgeStats.unlockedCount})
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('bloqueados')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-black transition-all whitespace-nowrap shadow-2xs flex items-center gap-1',
                statusFilter === 'bloqueados'
                  ? 'bg-muted text-foreground shadow-xs border border-violet-300 dark:border-violet-700'
                  : 'bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/80 dark:border-violet-900/60 text-muted-foreground hover:text-foreground',
              )}
            >
              <Lock className="h-3 w-3" />
              Bloqueados (
              {tab === 'achievements'
                ? achievementStats.total - achievementStats.unlockedCount
                : badgeStats.total - badgeStats.unlockedCount}
              )
            </button>
          </div>
        </div>
      </Surface>

      {/* =========================================================
          2. GRID DENSO DE CONQUISTAS (ABA: CONQUISTAS)
          Grid de 2–3 colunas com espaçamento reduzido (gap-3),
          card compacto: ícone em tamanho proporcional, nome em 1 linha,
          descrição truncada em 1 linha com Tooltip no hover, XP/condição compactos
          ========================================================= */}
      {tab === 'achievements' && (
        <div className="space-y-3">
          {filteredAchievements.length === 0 ? (
            <Surface className="p-6 sm:p-8 rounded-2xl border border-dashed border-violet-200 dark:border-violet-800 text-center space-y-2.5">
              <Award className="h-8 w-8 mx-auto text-violet-400" />
              <h3 className="text-sm font-black text-foreground">Nenhuma conquista neste filtro</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Não encontramos conquistas correspondentes ao filtro &quot;{statusFilter}&quot;.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStatusFilter('todos')}
                className="rounded-xl text-xs font-bold"
              >
                Ver Todas as Conquistas
              </Button>
            </Surface>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredAchievements.map((fallback) => {
                const record = achievements.find((item) => item.key === fallback.key)
                const unlocked = Boolean(record?.unlocked_at)
                const currentXp = record?.xp_reward ?? fallback.xp_reward

                return (
                  <Surface
                    key={fallback.key}
                    onClick={() => {
                      if (!user) {
                        handleGuestAction(
                          `Conquista: ${record?.label || fallback.label}`,
                          `Para desbloquear esta conquista e ganhar +${currentXp} XP, crie sua conta grátis na comunidade!`,
                        )
                      }
                    }}
                    className={cn(
                      'group relative flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 bg-card shadow-xs cursor-pointer',
                      unlocked
                        ? 'border-emerald-300/80 bg-emerald-50/15 dark:border-emerald-800/80 dark:bg-emerald-950/10 hover:border-emerald-400'
                        : 'border-violet-200/80 dark:border-violet-900/60 opacity-80 hover:opacity-100 hover:border-violet-400',
                    )}
                  >
                    <div className="space-y-2">
                      {/* Faixa superior do Card: Ícone proporcional (h-8 w-8) + Status + XP */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={cn(
                              'h-8 w-8 rounded-xl flex items-center justify-center text-sm font-black shrink-0 shadow-2xs',
                              unlocked
                                ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white'
                                : 'bg-muted text-muted-foreground border border-violet-200/60 dark:border-violet-800',
                            )}
                          >
                            {unlocked ? fallback.icon : <Lock className="h-3.5 w-3.5" />}
                          </span>

                          <div className="min-w-0">
                            {/* Destaque sutil: "✓ Conquistado" ou Cadeado discreto */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {unlocked ? (
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 px-1.5 py-0.2 text-[9px] font-black text-emerald-700 dark:text-emerald-300">
                                  <CheckCircle2 className="h-2.5 w-2.5" />
                                  Conquistado
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-muted px-1.5 py-0.2 text-[9px] font-bold text-muted-foreground">
                                  <Lock className="h-2.5 w-2.5" />
                                  Bloqueado
                                </span>
                              )}
                              <span className="soft-badge text-[9px] px-1.5 py-0.2">
                                <Star className="h-2.5 w-2.5 mr-0.5 text-amber-500 fill-amber-500" />
                                +{currentXp} XP
                              </span>
                            </div>

                            {/* Nome em 1 linha */}
                            <h3
                              className="mt-0.5 text-xs sm:text-sm font-black tracking-tight text-foreground truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors"
                              title={record?.label || fallback.label}
                            >
                              {record?.label || fallback.label}
                            </h3>
                          </div>
                        </div>

                        {/* Indicador de Desbloqueio */}
                        <div className="shrink-0 text-right">
                          {unlocked ? (
                            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                              ✓ Desbloqueada
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-muted-foreground">
                              {currentXp} XP
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Descrição truncada em 1 linha com Tooltip para texto completo */}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="text-[11px] text-muted-foreground truncate cursor-help">
                            {fallback.description}
                          </p>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs text-xs p-2.5 space-y-1">
                          <p className="font-bold text-foreground">
                            {record?.label || fallback.label}
                          </p>
                          <p className="text-muted-foreground">{fallback.description}</p>
                          <p className="text-[10px] text-violet-600 dark:text-violet-400 font-semibold">
                            Condição: {fallback.condition}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    {/* Rodapé do Card: Data de desbloqueio ou o que falta desbloquear em uma linha */}
                    <div className="pt-2 mt-2 border-t border-violet-100/80 dark:border-violet-900/40 flex items-center justify-between text-[10px] text-muted-foreground">
                      <div className="truncate min-w-0 pr-2">
                        {unlocked ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold truncate block">
                            📅{' '}
                            {record?.unlocked_at
                              ? new Date(record.unlocked_at).toLocaleDateString('pt-BR')
                              : 'Conquista ativada'}
                          </span>
                        ) : (
                          <span className="truncate block font-medium" title={fallback.condition}>
                            🎯 Falta: {fallback.condition}
                          </span>
                        )}
                      </div>

                      {!user && (
                        <span className="text-[10px] font-black text-violet-600 dark:text-violet-400 shrink-0">
                          Liberar →
                        </span>
                      )}
                    </div>
                  </Surface>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          3. GRID DENSO DE CRACHÁS (ABA: CRACHÁS)
          Grid de 2–3 colunas com espaçamento reduzido (gap-3),
          card compacto: hexágono/badge proporcional, nome em 1 linha,
          descrição truncada em 1 linha com Tooltip no hover, destaque "✓ Conquistado"
          ========================================================= */}
      {tab === 'badges' && (
        <div className="space-y-3">
          {filteredBadges.length === 0 ? (
            <Surface className="p-6 sm:p-8 rounded-2xl border border-dashed border-violet-200 dark:border-violet-800 text-center space-y-2.5">
              <Medal className="h-8 w-8 mx-auto text-violet-400" />
              <h3 className="text-sm font-black text-foreground">Nenhum crachá neste filtro</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Não encontramos insígnias correspondentes ao filtro &quot;{statusFilter}&quot;.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStatusFilter('todos')}
                className="rounded-xl text-xs font-bold"
              >
                Ver Todos os Crachás
              </Button>
            </Surface>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredBadges.map((fallback) => {
                const record = badges.find((item) => item.key === fallback.key)
                const unlocked = Boolean(record)
                const badgeColor = record?.color || fallback.color

                return (
                  <Surface
                    key={fallback.key}
                    onClick={() => {
                      if (!user) {
                        handleGuestAction(
                          `Crachá: ${record?.label || fallback.label}`,
                          fallback.detail + ' Crie sua conta grátis para conquistar!',
                        )
                      }
                    }}
                    className={cn(
                      'group relative flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 bg-card shadow-xs cursor-pointer',
                      unlocked
                        ? 'border-violet-300/90 bg-violet-50/15 dark:border-violet-800/80 dark:bg-violet-950/10 hover:border-violet-400'
                        : 'border-violet-200/80 dark:border-violet-900/60 opacity-75 hover:opacity-100 hover:border-violet-400',
                    )}
                  >
                    <div className="space-y-2">
                      {/* Faixa superior do Card: Hexágono proporcional (h-9 w-9) + Destaque sutil */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Mini hexágono compacto e proporcional */}
                          <div
                            className={cn(
                              'h-9 w-9 rounded-xl flex items-center justify-center text-sm font-black text-white shrink-0 shadow-2xs transition-transform group-hover:scale-105',
                              !unlocked && 'grayscale opacity-70',
                            )}
                            style={{
                              background: unlocked
                                ? `linear-gradient(135deg, ${badgeColor}, #ec4899)`
                                : undefined,
                            }}
                          >
                            {unlocked ? (
                              <Sparkles className="h-4 w-4 drop-shadow-xs" />
                            ) : (
                              <Lock className="h-4 w-4" />
                            )}
                          </div>

                          <div className="min-w-0">
                            {/* Destaque sutil: "✓ Conquistado" ou "Bloqueado" */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {unlocked ? (
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-violet-100 dark:bg-violet-950/80 px-1.5 py-0.2 text-[9px] font-black text-violet-700 dark:text-violet-300">
                                  <CheckCircle2 className="h-2.5 w-2.5 text-violet-600" />✓
                                  Conquistado
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-muted px-1.5 py-0.2 text-[9px] font-bold text-muted-foreground">
                                  <Lock className="h-2.5 w-2.5" />
                                  Bloqueado
                                </span>
                              )}
                              <span className="text-[9px] font-bold text-muted-foreground">
                                Insígnia Oficial
                              </span>
                            </div>

                            {/* Nome do crachá em 1 linha */}
                            <h3
                              className="mt-0.5 text-xs sm:text-sm font-black tracking-tight text-foreground truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors"
                              title={record?.label || fallback.label}
                            >
                              {record?.label || fallback.label}
                            </h3>
                          </div>
                        </div>

                        {/* Ícone de status */}
                        <div className="shrink-0 text-right">
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{ backgroundColor: unlocked ? badgeColor : '#94a3b8' }}
                            title={unlocked ? 'Ativo no perfil' : 'Pendente'}
                          />
                        </div>
                      </div>

                      {/* Descrição truncada em 1 linha com Tooltip para texto completo */}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="text-[11px] text-muted-foreground truncate cursor-help">
                            {fallback.detail}
                          </p>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs text-xs p-2.5 space-y-1">
                          <p className="font-bold text-foreground">
                            {record?.label || fallback.label}
                          </p>
                          <p className="text-muted-foreground">{fallback.detail}</p>
                          <p className="text-[10px] text-violet-600 dark:text-violet-400 font-semibold">
                            Como obter: {fallback.condition}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>

                    {/* Rodapé do Card: O que falta desbloquear em uma linha */}
                    <div className="pt-2 mt-2 border-t border-violet-100/80 dark:border-violet-900/40 flex items-center justify-between text-[10px] text-muted-foreground">
                      <div className="truncate min-w-0 pr-2">
                        {unlocked ? (
                          <span className="text-violet-600 dark:text-violet-400 font-bold truncate block">
                            🏅 Exibido no seu perfil de aluno
                          </span>
                        ) : (
                          <span className="truncate block font-medium" title={fallback.condition}>
                            🎯 {fallback.condition}
                          </span>
                        )}
                      </div>

                      <span className="text-[10px] font-black text-muted-foreground group-hover:text-foreground shrink-0">
                        {unlocked ? 'Ver' : 'Detalhes'} →
                      </span>
                    </div>
                  </Surface>
                )
              })}
            </div>
          )}
        </div>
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

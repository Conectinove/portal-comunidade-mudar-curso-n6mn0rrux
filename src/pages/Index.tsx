import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  CircleCheck,
  Compass,
  FileDown,
  FileText,
  Flame,
  Gift,
  GraduationCap,
  Heart,
  HeartHandshake,
  Link2,
  Medal,
  MessageSquare,
  Moon,
  MessageSquareText,
  Palette,
  PartyPopper,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Swords,
  Target,
  TrendingUp,
  Trophy,
  UserPlus,
  UsersRound,
  Zap,
  Pencil,
  LoaderCircle,
  Newspaper,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useAuth } from '@/contexts/AuthContext'
import { usePortalTheme } from '@/contexts/ThemeContext'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useRealtime } from '@/hooks/use-realtime'
import {
  calculateUserStreak,
  claimMission,
  completeUserOnboarding,
  dashboardStats,
  dismissUserOnboarding,
  evaluateUserOnboardingProgress,
  getUserOnboarding,
  getUserTodayMood,
  listEvents,
  listImportantDates,
  listMissions,
  listMoods,
  listRewards,
  listPosts,
  listTopDownloadedMaterialsOfWeek,
  listUsers,
  localDateKey,
  redeemReward,
  saveMood,
} from '@/services/community'
import type {
  EventRecord,
  ImportantDateRecord,
  MissionRecord,
  MoodRecord,
  MoodValue,
  OnboardingStep,
  PostRecord,
  RewardRecord,
  StudyMaterialRecord,
  UserOnboardingRecord,
  UserRecord,
} from '@/types/community'
import { TypingCommunityLeaderboardCard } from '@/components/typing/TypingCommunityLeaderboardCard'
import { OnboardingChecklistCard } from '@/components/community/OnboardingChecklistCard'
import { ContinueLearningCard } from '@/components/classroom/ContinueLearningCard'
import { moodMeta } from '@/types/community'
import { Confetti, MemberAvatar, MoodPicker, Surface } from '@/components/community/CommunityUI'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { AnimatedCounter } from '@/components/community/AnimatedCounter'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { PlannerShell } from '@/components/community/PlannerShell'
import { Planner360Overview } from '@/components/community/Planner360Overview'
import { getUserPermissions } from '@/lib/roles'
import {
  CommunityPanelConfig,
  DEFAULT_COMMUNITY_PANEL_CONFIG,
  getCommunityPanelConfig,
  saveCommunityPanelConfig,
} from '@/services/communityPanelService'
import { EdicaoAvancadaPainelComunidadeModal } from '@/components/community/EdicaoAvancadaPainelComunidadeModal'
import { CommunityBadgesShowcaseCard } from '@/components/community/CommunityBadgesShowcaseCard'
import { NpsSurveyWidget } from '@/components/community/NpsSurveyWidget'
import { GamificationPanel } from '@/components/classroom/GamificationPanel'
import { cn } from '@/lib/utils'
import { NewsLiveSection } from '@/hooks/useNewsPublisher'

type ExploreCategory = 'aprendizado' | 'comunidade' | 'progresso' | 'ferramentas'

interface ExploreCategoryMeta {
  id: ExploreCategory
  label: string
  description: string
  badgeClass: string
}

const EXPLORE_CATEGORIES: ExploreCategoryMeta[] = [
  {
    id: 'aprendizado',
    label: 'Aprendizado & Cursos',
    description: 'Salas de aula, simulados, resumos e metodologia',
    badgeClass:
      'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 border-violet-200 dark:border-violet-800',
  },
  {
    id: 'comunidade',
    label: 'Comunidade & Interação',
    description: 'Feed de discussões, eventos, grupos e conexões',
    badgeClass:
      'bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-300 border-pink-200 dark:border-pink-800',
  },
  {
    id: 'progresso',
    label: 'Progresso & Gamificação',
    description: 'Metas, certificados, ranking, duelos e conquistas',
    badgeClass:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  {
    id: 'ferramentas',
    label: 'Ferramentas & Gestão',
    description: 'Donna IA, integrações, rotinas e configurações',
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  },
]

interface ExploreTileItem {
  title: string
  caption: string
  icon: typeof Sparkles
  path: string
  color: string
  category: ExploreCategory
  adminOnly?: boolean
}

const exploreTiles: ExploreTileItem[] = [
  // 1. Aprendizado
  {
    title: 'Sala de Aula',
    caption: 'Aulas e trilhas de estudo',
    icon: GraduationCap,
    path: '/comunidade/sala-de-aula',
    color: 'violet',
    category: 'aprendizado',
  },
  {
    title: 'Simulado & Quiz',
    caption: 'Ganhe XP por disciplina',
    icon: Zap,
    path: '/comunidade/simulado',
    color: 'pink',
    category: 'aprendizado',
  },
  {
    title: 'Materiais & PDFs',
    caption: 'Resumos por trilha para download',
    icon: FileDown,
    path: '/comunidade/materiais',
    color: 'violet',
    category: 'aprendizado',
  },
  {
    title: 'Calendário 360',
    caption: 'Eventos, desafios e prazos',
    icon: CalendarDays,
    path: '/comunidade/calendario',
    color: 'pink',
    category: 'aprendizado',
  },

  // 2. Comunidade
  {
    title: 'Feed Oficial',
    caption: 'Destaques e conversas',
    icon: MessageSquareText,
    path: '/comunidade/feed',
    color: 'pink',
    category: 'comunidade',
  },
  {
    title: 'Grupos de Estudo',
    caption: 'Espaços por área',
    icon: UsersRound,
    path: '/comunidade/grupos',
    color: 'orange',
    category: 'comunidade',
  },
  {
    title: 'Eventos',
    caption: 'Lives e workshops',
    icon: CalendarDays,
    path: '/comunidade/eventos',
    color: 'orange',
    category: 'comunidade',
  },
  {
    title: 'Indique Amigos',
    caption: 'Ganhe +30 XP por amigo',
    icon: UserPlus,
    path: '/comunidade/indicacoes',
    color: 'amber',
    category: 'comunidade',
  },

  // 3. Progresso
  {
    title: 'Planner 360',
    caption: 'Metas, desempenho e visão consolidada',
    icon: Target,
    path: '/comunidade',
    color: 'pink',
    category: 'progresso',
  },
  {
    title: 'Ranking & Recordes',
    caption: 'Classificação e Hall da Fama',
    icon: Trophy,
    path: '/comunidade/ranking',
    color: 'amber',
    category: 'progresso',
  },
  {
    title: 'Certificados',
    caption: 'Histórico e validação',
    icon: Award,
    path: '/comunidade/certificados',
    color: 'emerald',
    category: 'progresso',
  },
  {
    title: 'Conquistas',
    caption: 'Seus marcos e medalhas',
    icon: Award,
    path: '/comunidade/conquistas',
    color: 'violet',
    category: 'progresso',
  },
  {
    title: 'Crachás',
    caption: 'Insígnias da comunidade',
    icon: Medal,
    path: '/comunidade/conquistas?aba=crachas',
    color: 'indigo',
    category: 'progresso',
  },
  {
    title: 'Duelo de XP',
    caption: 'Disputa semanal com amigos',
    icon: Swords,
    path: '/comunidade/membros?aba=duelos',
    color: 'pink',
    category: 'progresso',
  },
  {
    title: 'Recompensas',
    caption: 'Resgate com XP',
    icon: Gift,
    path: '/comunidade/recompensas',
    color: 'pink',
    category: 'progresso',
  },

  // 4. Ferramentas
  {
    title: 'Donna Simpática',
    caption: 'Orientação de carreira com IA',
    icon: Bot,
    path: '/comunidade/assistente',
    color: 'violet',
    category: 'ferramentas',
  },
  {
    title: 'Humor & Bem-estar',
    caption: 'Como você se sente hoje',
    icon: HeartHandshake,
    path: '/comunidade/humor',
    color: 'emerald',
    category: 'ferramentas',
  },
  {
    title: 'Gestão de Turmas',
    caption: 'Grade, turmas, Asaas & ao vivo',
    icon: Sparkles,
    path: '/gestao',
    color: 'pink',
    category: 'ferramentas',
  },
  {
    title: 'Integrações',
    caption: 'Apps externos e webhooks',
    icon: Link2,
    path: '/comunidade/configuracoes#integracoes',
    color: 'emerald',
    category: 'ferramentas',
  },
  {
    title: 'Personalização',
    caption: 'Sua experiência e tema',
    icon: Palette,
    path: '/comunidade/configuracoes#personalizacao',
    color: 'orange',
    category: 'ferramentas',
  },
  {
    title: 'Preferências',
    caption: 'Notificações e alertas',
    icon: SlidersHorizontal,
    path: '/comunidade/configuracoes#preferencias',
    color: 'indigo',
    category: 'ferramentas',
  },
  {
    title: 'Painel Admin',
    caption: 'Gestão exclusiva do portal',
    icon: ShieldCheck,
    path: '/comunidade/admin',
    color: 'violet',
    category: 'ferramentas',
    adminOnly: true,
  },
]

const avatarDecorations = ['🏆', '🥈', '🎯', '', '🌟', '', '🔥', '🎓']
const barValues = [52, 72, 44, 86, 67, 94, 61]
const barLabels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const lineValues = [18, 28, 25, 42, 50, 64, 70, 82]

function levelLabel(level: number) {
  if (level >= 8) return 'MESTRE'
  if (level >= 5) return 'VETERANO'
  if (level >= 2) return 'APRENDIZ'
  return 'INICIANTE'
}

function clampPct(value: number) {
  return Math.max(4, Math.min(100, Math.round(value)))
}

function dateParts(value: string) {
  const date = new Date(value)
  return {
    day: String(date.getUTCDate()).padStart(2, '0'),
    month: date
      .toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' })
      .replace('.', '')
      .toUpperCase(),
  }
}

export default function Index() {
  const { user, refreshUser } = useAuth()
  const navigate = useNavigate()
  const perms = getUserPermissions(user)
  const isAdminMaster = perms.isAdminMaster
  const { isDark, themeMode, toggleTheme } = usePortalTheme()

  usePageMeta({
    title: 'Comunidade MudarCurso — Hub Principal & Experiência Gamificada',
    description:
      'Explore trilhas educacionais, ranking de alunos, materiais para download, missões semanais e salas de aula da Comunidade MudarCurso.',
    canonicalUrl: '/comunidade',
    breadcrumbs: [
      { name: 'Início', path: '/' },
      { name: 'Comunidade', path: '/comunidade' },
    ],
  })

  // Configuração persistente do painel da comunidade
  const [panelConfig, setPanelConfig] = useState<CommunityPanelConfig>(
    DEFAULT_COMMUNITY_PANEL_CONFIG,
  )
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editingCardId, setEditingCardId] = useState<string | null>(null)
  const [editingCardTitle, setEditingCardTitle] = useState('')

  const [users, setUsers] = useState<UserRecord[]>([])
  const [missions, setMissions] = useState<MissionRecord[]>([])
  const [rewards, setRewards] = useState<RewardRecord[]>([])
  const [dates, setDates] = useState<ImportantDateRecord[]>([])
  const [events, setEvents] = useState<EventRecord[]>([])
  const [moods, setMoods] = useState<MoodRecord[]>([])
  const [todayMoodRecord, setTodayMoodRecord] = useState<MoodRecord | null>(null)
  const [realStreak, setRealStreak] = useState<number | null>(null)
  const [redeemingRewardId, setRedeemingRewardId] = useState<string | null>(null)
  const [stats, setStats] = useState({ posts: 0, likes: 0, comments: 0, events: 0, activeDays: 0 })
  const [topMaterials, setTopMaterials] = useState<StudyMaterialRecord[]>([])
  const [recentPosts, setRecentPosts] = useState<PostRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [savingMood, setSavingMood] = useState(false)
  const [confetti, setConfetti] = useState(false)

  // Onboarding da comunidade
  const [onboardingSteps, setOnboardingSteps] = useState<OnboardingStep[]>([])
  const [onboardingPercent, setOnboardingPercent] = useState(0)
  const [onboardingCompletedCount, setOnboardingCompletedCount] = useState(0)
  const [onboardingRecord, setOnboardingRecord] = useState<UserOnboardingRecord | null>(null)
  const [onboardingDismissed, setOnboardingDismissed] = useState(false)
  const [claimingOnboardingReward, setClaimingOnboardingReward] = useState(false)

  const loadOnboardingData = async () => {
    try {
      const [evalResult, record] = await Promise.all([
        evaluateUserOnboardingProgress(),
        getUserOnboarding(),
      ])
      setOnboardingSteps(evalResult.steps)
      setOnboardingCompletedCount(evalResult.completedCount)
      setOnboardingPercent(evalResult.percent)
      setOnboardingRecord(record)
      if (record?.dismissed) {
        setOnboardingDismissed(true)
      }
    } catch (onboardingErr) {
      console.warn('Erro ao carregar onboarding:', onboardingErr)
    }
  }

  useEffect(() => {
    Promise.all([
      listUsers(),
      listMissions(),
      listRewards(),
      listImportantDates(),
      listEvents(),
      listMoods(),
      getUserTodayMood().catch(() => null),
      calculateUserStreak().catch(() => 0),
      dashboardStats(),
      loadOnboardingData(),
      listTopDownloadedMaterialsOfWeek(5),
      listPosts(1, 3).catch(() => ({ items: [] as PostRecord[] })),
      getCommunityPanelConfig().catch(() => DEFAULT_COMMUNITY_PANEL_CONFIG),
    ])
      .then(
        ([
          userRows,
          missionRows,
          rewardRows,
          dateRows,
          eventRows,
          moodRows,
          todayMoodResult,
          calculatedStreak,
          statRows,
          _onb,
          topMatRows,
          postsResult,
          loadedPanelConfig,
        ]) => {
          setUsers(userRows)
          setMissions(missionRows)
          setRewards(rewardRows)
          setDates(dateRows)
          setEvents(eventRows)
          setMoods(moodRows)
          setTodayMoodRecord(todayMoodResult)
          setRealStreak(calculatedStreak)
          setStats(statRows)
          setTopMaterials(topMatRows || [])
          setRecentPosts((postsResult as any)?.items || [])
          if (loadedPanelConfig) {
            setPanelConfig(loadedPanelConfig)
          }
        },
      )
      .catch(() => toast.error('Não foi possível carregar todos os dados da comunidade.'))
      .finally(() => setLoading(false))
  }, [])

  useRealtime<UserRecord>('users', (event) => {
    setUsers((current) => {
      if (event.action === 'delete') return current.filter((item) => item.id !== event.record.id)
      return [...current.filter((item) => item.id !== event.record.id), event.record].sort(
        (a, b) => b.xp_month - a.xp_month,
      )
    })
  })

  // Atualização em tempo real para a vitrine de materiais de estudo
  useRealtime<StudyMaterialRecord>('study_materials', () => {
    void listTopDownloadedMaterialsOfWeek(5).then((data) => {
      if (data) setTopMaterials(data)
    })
  })

  const current = users.find((item) => item.id === user?.id) || user!
  const members = users.filter((item) => item.id !== user?.id).slice(0, 8)
  const position = Math.max(1, users.findIndex((item) => item.id === user?.id) + 1)
  const completedMissions = missions.filter((mission) => mission.done).length
  const nextXp = Math.max(350, (current?.level || 1) * 350)
  const progress = Math.min(100, Math.round((((current?.xp_total || 0) % nextXp) / nextXp) * 100))
  const todayMood =
    todayMoodRecord || moods.find((mood) => mood.date.slice(0, 10) === localDateKey())
  const effectiveStreak = realStreak !== null ? realStreak : current?.streak || 0

  const distribution = useMemo(() => {
    const total = Math.max(1, stats.posts + events.length + 3 + moods.length)
    return [
      { label: 'Posts', value: stats.posts, color: '#8b5cf6' },
      { label: 'Eventos', value: events.length, color: '#ec4899' },
      { label: 'Grupos', value: 3, color: '#f59e0b' },
      { label: 'Humor', value: moods.length, color: '#10b981' },
    ].map((item) => ({ ...item, percent: Math.round((item.value / total) * 100) }))
  }, [stats.posts, events.length, moods.length])

  // Mapas auxiliares para renderização ordenada e controle de visibilidade dos blocos
  const blockConfigMap = useMemo(() => {
    const map = new Map<string, { visible: boolean; order: number; title: string }>()
    for (const b of panelConfig.blocks) {
      map.set(b.id, { visible: b.visible, order: b.order, title: b.title })
    }
    return map
  }, [panelConfig.blocks])

  const leftBlocksSorted = useMemo(() => {
    return panelConfig.blocks
      .filter((b) => b.column === 'left' && b.visible)
      .sort((a, b) => a.order - b.order)
  }, [panelConfig.blocks])

  const centerBlocksSorted = useMemo(() => {
    return panelConfig.blocks
      .filter((b) => b.column === 'center' && b.visible)
      .sort((a, b) => a.order - b.order)
  }, [panelConfig.blocks])

  const rightBlocksSorted = useMemo(() => {
    return panelConfig.blocks
      .filter((b) => b.column === 'right' && b.visible)
      .sort((a, b) => a.order - b.order)
  }, [panelConfig.blocks])

  const handleSavePanelConfig = async (newConfig: CommunityPanelConfig): Promise<boolean> => {
    try {
      const ok = await saveCommunityPanelConfig(newConfig)
      if (ok) {
        setPanelConfig(newConfig)
        toast.success('Configurações do painel da comunidade atualizadas e salvas com sucesso!')
        return true
      }
      toast.error('Não foi possível salvar as configurações do painel.')
      return false
    } catch {
      toast.error('Erro ao salvar as configurações no servidor.')
      return false
    }
  }

  const donut = useMemo(() => {
    let cursor = 0
    const stops: string[] = []
    for (const item of distribution) {
      const end = cursor + item.percent
      stops.push(`${item.color} ${cursor}% ${end}%`)
      cursor = end
    }
    if (cursor < 100) stops.push(`#ede9fe ${cursor}% 100%`)
    return `conic-gradient(${stops.join(',')})`
  }, [distribution])

  const handleClaim = async (mission: MissionRecord) => {
    if (mission.done) return
    const optimistic = Math.min(mission.target, mission.progress + 1)
    setMissions((items) =>
      items.map((item) =>
        item.id === mission.id
          ? { ...item, progress: optimistic, done: optimistic >= item.target }
          : item,
      ),
    )
    try {
      const result = await claimMission(mission.id)
      setMissions((items) =>
        items.map((item) =>
          item.id === mission.id ? { ...item, progress: result.progress, done: result.done } : item,
        ),
      )
      if (result.done) {
        setConfetti(true)
        toast.success(`Missão concluída! +${result.xp_reward} XP`, { icon: '🎉' })
        await refreshUser()
      }
    } catch {
      setMissions((items) => items.map((item) => (item.id === mission.id ? mission : item)))
      toast.error('Não foi possível atualizar a missão.')
    }
  }

  const handleMood = async (mood: MoodValue, note: string) => {
    setSavingMood(true)
    try {
      const saved = await saveMood(mood, note)
      setTodayMoodRecord(saved)
      setMoods((items) => [
        ...items.filter(
          (item) => item.id !== saved.id && item.date.slice(0, 10) !== saved.date.slice(0, 10),
        ),
        saved,
      ])
      const newStreak = await calculateUserStreak()
      setRealStreak(newStreak)
      toast.success('Humor registrado! Obrigado por compartilhar. 💜')
      void loadOnboardingData()
    } catch {
      toast.error('Não foi possível registrar seu humor.')
    } finally {
      setSavingMood(false)
    }
  }

  const handleRedeemQuick = async (reward: RewardRecord) => {
    const userXp = current?.xp_total || 0
    if (userXp < reward.xp_cost) {
      toast.error(
        `Saldo insuficiente! Você tem ${userXp} XP e precisa de ${reward.xp_cost} XP para "${reward.name}".`,
      )
      return
    }
    setRedeemingRewardId(reward.id)
    try {
      await redeemReward(reward.id)
      setConfetti(true)
      toast.success(`Resgate realizado com sucesso! Você resgatou "${reward.name}".`, {
        icon: '🎁',
      })
      await refreshUser()
    } catch (err) {
      console.error('Erro ao resgatar recompensa:', err)
      toast.error(
        err instanceof Error && err.message.includes('XP')
          ? 'XP insuficiente para resgatar este prêmio.'
          : 'Não foi possível realizar o resgate. Tente novamente mais tarde.',
      )
    } finally {
      setRedeemingRewardId(null)
    }
  }

  const handleInlineSaveTitle = async (blockId: string, newTitle: string) => {
    const trimmed = newTitle.trim()
    if (!trimmed) {
      setEditingCardId(null)
      return
    }
    const updatedBlocks = panelConfig.blocks.map((b) =>
      b.id === blockId ? { ...b, title: trimmed } : b,
    )
    const updatedConfig: CommunityPanelConfig = {
      ...panelConfig,
      blocks: updatedBlocks,
    }
    await handleSavePanelConfig(updatedConfig)
    setEditingCardId(null)
  }

  const handleDismissOnboarding = async () => {
    setOnboardingDismissed(true)
    await dismissUserOnboarding()
    toast.info('Trilha de primeiros passos ocultada. Você pode visualizá-la a qualquer momento.')
  }

  const handleClaimOnboardingReward = async () => {
    setClaimingOnboardingReward(true)
    try {
      const completedIds = onboardingSteps.filter((s) => s.completed).map((s) => s.id)
      const res = await completeUserOnboarding(completedIds)
      setConfetti(true)
      toast.success(`Parabéns! Trilha de Onboarding concluída: +${res.xp_awarded} XP! 🚀`, {
        icon: '🎉',
      })
      await refreshUser()
      await loadOnboardingData()
    } catch {
      toast.error('Não foi possível resgatar o bônus de onboarding.')
    } finally {
      setClaimingOnboardingReward(false)
    }
  }

  const orbitMetrics = [
    {
      label: 'XP do mês',
      value: current?.xp_month || 0,
      pct: clampPct(((current?.xp_month || 0) / 600) * 100),
      color: '#8b5cf6',
    },
    {
      label: 'Ofensiva (dias)',
      value: effectiveStreak,
      pct: clampPct((effectiveStreak / 21) * 100),
      color: '#f59e0b',
    },
    {
      label: 'Nível',
      value: current?.level || 1,
      pct: clampPct(progress),
      color: '#ec4899',
    },
  ]
  const hasOrbitData = (current?.xp_total || 0) > 0 || effectiveStreak > 0

  if (loading) {
    return (
      <PlannerShell>
        <div className="space-y-6 max-w-7xl mx-auto">
          <SkeletonCardRows rows={3} />
        </div>
      </PlannerShell>
    )
  }

  return (
    <PlannerShell>
      <>
        <Confetti active={confetti} onDone={() => setConfetti(false)} />
        <div className="space-y-6 slim-section-gap">
          {/* Barra superior de status/gestão com botão "Editar Painel" exclusivo para admin_master */}
          {isAdminMaster && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-violet-200/80 bg-violet-50/70 dark:bg-violet-950/30 dark:border-violet-900/60 p-3.5 px-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-2.5 w-2.5 rounded-full bg-violet-600 animate-pulse" />
                <div>
                  <p className="text-xs font-black text-violet-950 dark:text-violet-200">
                    Modo Admin Master Ativo — Customização Total da Comunidade
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Você tem permissão para editar títulos inline, reorganizar/ocultar seções e
                    ajustar as dicas rápidas.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => setIsEditModalOpen(true)}
                  variant="outline"
                  size="sm"
                  className="gap-2 rounded-xl border-violet-300 dark:border-violet-800 bg-white dark:bg-card font-black text-xs text-violet-700 dark:text-violet-300 hover:bg-violet-100/60 shadow-xs min-h-[44px] shrink-0"
                >
                  <Sliders className="h-4 w-4" />
                  Modo de Edição / Layout
                </Button>
              </div>
            </div>
          )}

          {/* Cabeçalho do perfil do aluno compartilhado */}
          <StudentProfileHeader user={current} rankingPosition={position} />

          {/* Planner 360 — linha de métricas + Resumo Consolidado de IA + Órbita */}
          <Planner360Overview
            memberCount={users.length}
            postsThisWeek={recentPosts.length}
            xpTotal={current?.xp_total || 0}
            level={current?.level || 1}
            streak={effectiveStreak}
            position={position}
            missionsCompleted={completedMissions}
            missionsTotal={missions.length}
            upcomingEvents={
              events.filter((ev) => {
                const d = ev.date ? new Date(ev.date) : null
                return d ? d.getTime() >= Date.now() : false
              }).length
            }
            userName={current?.name?.split(' ')[0] || ''}
          />

          {/* Planner 360 — Resumo Consolidado de IA + Órbita de Desempenho + Modo Claro/Escuro */}
          <div className="grid gap-4 lg:grid-cols-4">
            <Surface
              as="section"
              className="relative overflow-hidden rounded-3xl border border-violet-200/70 bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 p-5 text-white shadow-lg shadow-violet-500/10 dark:border-violet-500/30 lg:col-span-2"
            >
              <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
              <div className="relative z-10 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md">
                    <Sparkles className="h-4 w-4 text-amber-300" />
                  </span>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-violet-200">
                      Inteligência da comunidade
                    </p>
                    <h2 className="text-base font-black leading-tight">Resumo Consolidado de IA</h2>
                  </div>
                </div>
                <p className="text-sm font-medium leading-relaxed text-violet-50/95">
                  Você está no <strong>nível {current?.level || 1}</strong> com{' '}
                  <strong>{current?.xp_total || 0} XP</strong> acumulados e uma ofensiva de{' '}
                  <strong>{effectiveStreak} dia(s)</strong>.{' '}
                  {completedMissions > 0
                    ? `Você já concluiu ${completedMissions} missão(ões) nesta rodada.`
                    : 'Há missões esperando por você no painel de missões.'}{' '}
                  Continue assim para subir no ranking mensal!
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold backdrop-blur-md">
                    <Star className="mr-1 inline h-3 w-3 fill-amber-300 text-amber-300" />
                    {current?.xp_month || 0} XP no mês
                  </span>
                  <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold backdrop-blur-md">
                    <Flame className="mr-1 inline h-3 w-3 text-orange-300" />
                    {effectiveStreak} dias de ofensiva
                  </span>
                  <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold backdrop-blur-md">
                    <Trophy className="mr-1 inline h-3 w-3 text-amber-300" />#{position} no ranking
                  </span>
                  <Link
                    to="/comunidade/assistente"
                    className="ml-auto inline-flex items-center gap-1 rounded-full bg-white px-4 py-1.5 text-xs font-black text-violet-700 transition-colors hover:bg-violet-50"
                  >
                    Falar com a Donna
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </Surface>

            <Surface
              as="section"
              className="rounded-3xl border border-violet-100 bg-white/90 p-5 shadow-sm dark:border-violet-500/20 dark:bg-slate-900/80"
            >
              <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-violet-600 dark:text-violet-400">
                <Compass className="h-3.5 w-3.5" />
                Órbita de Desempenho
              </p>
              {hasOrbitData ? (
                <div className="mt-3 flex items-center justify-center">
                  <svg
                    viewBox="0 0 200 200"
                    className="h-44 w-44"
                    role="img"
                    aria-label="Órbita de desempenho: XP, ofensiva e nível"
                  >
                    <circle
                      cx="100"
                      cy="100"
                      r="84"
                      fill="none"
                      strokeWidth="1.5"
                      className="stroke-violet-200 dark:stroke-violet-500/30"
                    />
                    <circle
                      cx="100"
                      cy="100"
                      r="62"
                      fill="none"
                      strokeWidth="1.5"
                      className="stroke-violet-200 dark:stroke-violet-500/30"
                    />
                    <circle
                      cx="100"
                      cy="100"
                      r="40"
                      fill="none"
                      strokeWidth="1.5"
                      className="stroke-violet-200 dark:stroke-violet-500/30"
                    />
                    <circle
                      cx="100"
                      cy="100"
                      r="4"
                      className="fill-violet-400 dark:fill-violet-500"
                    />
                    {orbitMetrics.map((metric, index) => {
                      const angle = (2 * Math.PI * metric.pct) / 100 - Math.PI / 2
                      const radius = 84 - index * 22
                      const cx = 100 + radius * Math.cos(angle)
                      const cy = 100 + radius * Math.sin(angle)
                      return (
                        <g key={metric.label}>
                          <circle cx={cx} cy={cy} r="7" fill={metric.color} opacity="0.25" />
                          <circle cx={cx} cy={cy} r="4.5" fill={metric.color} />
                        </g>
                      )
                    })}
                  </svg>
                </div>
              ) : (
                <EmptyState
                  icon={<Target className="h-5 w-5" />}
                  title="Sem dados de desempenho ainda"
                  desc="Interaja com a comunidade para ver sua órbita de XP, ofensiva e nível."
                  className="py-6"
                />
              )}
              <ul className="mt-3 space-y-1.5">
                {orbitMetrics.map((metric) => (
                  <li
                    key={metric.label}
                    className="flex items-center justify-between text-xs font-bold"
                  >
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: metric.color }}
                      />
                      {metric.label}
                    </span>
                    <span className="text-slate-900 dark:text-slate-100">{metric.value}</span>
                  </li>
                ))}
              </ul>
            </Surface>

            <Surface
              as="section"
              className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-violet-100 bg-white/90 p-5 text-center shadow-sm dark:border-violet-500/20 dark:bg-slate-900/80"
            >
              <span className="soft-badge dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-200">
                Aparência
              </span>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-[0_4px_14px_rgba(168,85,247,0.3)]">
                {isDark ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
              </span>
              <div>
                <p className="text-sm font-black text-slate-900 dark:text-slate-50">
                  Modo {isDark ? 'Escuro' : 'Claro'}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Tema atual: {themeMode === 'system' ? 'Sistema' : isDark ? 'Escuro' : 'Claro'}
                </p>
              </div>
              <Button
                type="button"
                onClick={toggleTheme}
                variant="outline"
                className="gap-2 rounded-xl border-violet-300 bg-white font-black text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:bg-card dark:text-violet-300 dark:hover:bg-violet-950/40"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                Alternar Tema
              </Button>
            </Surface>
          </div>

          {/* Card Destaque: Comunidade MudarCurso & Feed Aberto com Preview Real (se visível na config) */}
          {blockConfigMap.get('feed_banner')?.visible !== false && (
            <section className="relative overflow-hidden rounded-3xl border border-violet-200/80 bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 p-6 sm:p-7 text-white shadow-xl shadow-violet-500/10">
              <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
              <div className="absolute -left-10 -bottom-10 h-56 w-56 rounded-full bg-pink-400/20 blur-2xl pointer-events-none" />

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-2xl space-y-2.5">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-black tracking-wide backdrop-blur-md">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>FEED PÚBLICO ABERTO · SEM CADASTRO</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                    {blockConfigMap.get('feed_banner')?.title ||
                      'Conheça a Comunidade MudarCurso 🎓'}
                  </h2>
                  <p className="text-sm sm:text-base text-violet-100/95 font-medium leading-relaxed">
                    Veja as publicações, resumos compartilhados, conquistas e trocas de experiências
                    dos nossos alunos — grátis, aberto e sem precisar de cadastro prévio.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Button
                      asChild
                      className="rounded-full bg-white text-violet-950 hover:bg-violet-50 font-black text-sm shadow-lg h-11 px-6 group"
                    >
                      <Link to="/comunidade/feed">
                        Acessar o Feed Completo
                        <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="rounded-full border-white/30 bg-white/10 text-white hover:bg-white/20 font-bold text-sm h-11 px-5 backdrop-blur-md"
                    >
                      <Link to="/comunidade/ranking">
                        <Trophy className="mr-2 h-4 w-4 text-amber-300" />
                        Ver Ranking
                      </Link>
                    </Button>
                  </div>
                </div>

                {/* Preview real das últimas publicações */}
                {recentPosts.length > 0 && (
                  <div className="w-full lg:max-w-sm space-y-2.5 shrink-0">
                    <div className="flex items-center justify-between text-xs font-black text-violet-200">
                      <span className="flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                        <MessageSquareText className="h-3.5 w-3.5 text-pink-300" />
                        Últimas do feed
                      </span>
                      <Link
                        to="/comunidade/feed"
                        className="hover:underline flex items-center gap-1"
                      >
                        Ver mais <ChevronRight className="h-3 w-3" />
                      </Link>
                    </div>
                    <div className="space-y-2">
                      {recentPosts.slice(0, 3).map((post) => (
                        <Link
                          key={post.id}
                          to="/comunidade/feed"
                          className="block rounded-2xl bg-white/10 hover:bg-white/15 p-3 backdrop-blur-md border border-white/10 transition-all hover:-translate-y-0.5"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <MemberAvatar
                                user={post.expand?.author as UserRecord}
                                size="sm"
                                className="ring-1 ring-white/30 shrink-0"
                              />
                              <span className="text-xs font-black truncate">
                                {post.expand?.author?.name || 'Membro'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 text-[11px] text-violet-200 font-bold">
                              <span className="flex items-center gap-1">
                                <Heart className="h-3 w-3 fill-pink-400 text-pink-400" />
                                {post.likes_count || 0}
                              </span>
                              <span className="flex items-center gap-1">
                                <MessageSquare className="h-3 w-3 text-violet-200" />
                                {post.comments_count || 0}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-violet-100 line-clamp-2 leading-snug">
                            {post.content}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Painel Avançado de Gamificação & Conquistas (Nível, XP, Badges, Ranking & Toast Flutuante) */}
          <GamificationPanel />

          <div className="dashboard-grid">
            {/* Rail Esquerdo (Gamificação) — Renderização dinâmica respeitando ordem e visibilidade */}
            <aside className="gamification-rail">
              {leftBlocksSorted.map((block) => {
                if (block.id === 'ranking') {
                  return (
                    <Surface key="ranking" className="ranking-card stagger-item" as="section">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 flex-1">
                          <Trophy className="h-4 w-4 text-violet-600 transition-transform duration-200 group-hover:rotate-6 shrink-0" />
                          {isAdminMaster && editingCardId === 'ranking' ? (
                            <input
                              type="text"
                              value={editingCardTitle}
                              autoFocus
                              onChange={(e) => setEditingCardTitle(e.target.value)}
                              onBlur={() => void handleInlineSaveTitle('ranking', editingCardTitle)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter')
                                  void handleInlineSaveTitle('ranking', editingCardTitle)
                                if (e.key === 'Escape') setEditingCardId(null)
                              }}
                              className="text-xs font-black bg-white dark:bg-card border border-violet-300 dark:border-violet-700 rounded px-1.5 py-0.5 outline-hidden"
                            />
                          ) : (
                            <h2
                              className={cn(
                                'flex items-center gap-1.5',
                                isAdminMaster && 'cursor-pointer hover:text-violet-600',
                              )}
                              onClick={() => {
                                if (isAdminMaster) {
                                  setEditingCardId('ranking')
                                  setEditingCardTitle(block.title || 'Ranking de Março')
                                }
                              }}
                              title={isAdminMaster ? 'Clique para editar título inline' : undefined}
                            >
                              <span>{block.title || 'Ranking de Março'}</span>
                              {isAdminMaster && (
                                <Pencil className="h-2.5 w-2.5 opacity-50 hover:opacity-100" />
                              )}
                            </h2>
                          )}
                        </div>
                        <span className="countdown" title="Dias restantes no mês">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-600" />
                          </span>
                          18d
                        </span>
                      </div>
                      <div className="ranking-user-stats">
                        <span>
                          <small>Sua posição</small>
                          <strong>#{(current?.xp_month || 0) === 0 ? '800' : position}</strong>
                        </span>
                        <span>
                          <small>XP no mês</small>
                          <strong>
                            <Star className="h-4 w-4 text-amber-500 fill-amber-400" />
                            <AnimatedCounter value={current?.xp_month || 0} />
                          </strong>
                        </span>
                      </div>
                      <div className="reward-podium">
                        {[
                          ['🥇', '600'],
                          ['🥈', '300'],
                          ['🥉', '150'],
                        ].map(([medal, value]) => (
                          <span key={value}>
                            <i>{medal}</i>
                            <strong>{value}</strong>
                            <small>créd</small>
                          </span>
                        ))}
                      </div>
                      <Link to="/comunidade/ranking" className="rail-link group">
                        <span>Ver Ranking Completo</span>
                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </Surface>
                  )
                }

                if (block.id === 'typing_ranking') {
                  return (
                    <div key="typing_ranking" className="stagger-item">
                      <TypingCommunityLeaderboardCard compact />
                    </div>
                  )
                }

                if (block.id === 'level_xp') {
                  return (
                    <Surface key="level_xp" className="level-card stagger-item" as="section">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100/90 dark:bg-violet-900/40 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                          <Sparkles className="h-3 w-3 text-violet-600 dark:text-violet-400" />
                          {levelLabel(current?.level || 1)}
                        </span>
                        <span className="text-[11px] font-bold text-muted-foreground">
                          {block.title || 'Nível e XP'}
                        </span>
                      </div>
                      <div className="level-trophy">
                        <span className="text-3xl select-none" role="img" aria-label="Troféu">
                          🏆
                        </span>
                        <div className="flex flex-col">
                          <strong>Nível {current?.level || 1}</strong>
                          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
                            Estudante Conectinove
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs font-extrabold">
                        <span className="text-muted-foreground">Progresso</span>
                        <span className="font-mono text-violet-700 dark:text-violet-300">
                          {(current?.xp_total || 0) % nextXp}/{nextXp} XP
                        </span>
                      </div>
                      <Progress
                        value={progress}
                        className="mt-2.5 h-2.5 bg-violet-100 dark:bg-violet-950/60 [&>div]:bg-gradient-to-r [&>div]:from-violet-500 [&>div]:to-pink-500 [&>div]:transition-all [&>div]:duration-500"
                      />
                      <div className="mt-2 flex items-center justify-between text-[10px] font-black uppercase tracking-wider">
                        <span className="text-violet-600 dark:text-violet-400">
                          {100 - progress}% para o próximo nível
                        </span>
                        <span className="text-muted-foreground">{progress}%</span>
                      </div>
                      <Link to="/comunidade/conquistas" className="rail-link group">
                        <span>Ver Conquistas</span>
                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </Surface>
                  )
                }

                if (block.id === 'streak') {
                  return (
                    <Surface
                      key="streak"
                      className={cn(
                        'streak-card stagger-item',
                        !todayMood && effectiveStreak > 0 && 'at-risk',
                      )}
                      as="section"
                    >
                      <div className="flex items-center justify-between">
                        <p className="overline text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                          <Flame className="h-3.5 w-3.5 fill-current text-amber-500" />
                          <span>{block.title ? block.title.toUpperCase() : 'OFENSIVA'}</span>
                        </p>
                        {!todayMood ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">
                            <span className="relative flex h-1.5 w-1.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-600" />
                            </span>
                            Em risco
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Protegida
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="flame-orb" role="img" aria-label="Fogo da ofensiva">
                          🔥
                        </span>
                        <strong className="text-amber-600 dark:text-amber-400">
                          <AnimatedCounter value={effectiveStreak} />
                        </strong>
                        <p>{effectiveStreak === 1 ? 'dia seguido!' : 'dias seguidos!'}</p>
                      </div>
                    </Surface>
                  )
                }

                if (block.id === 'missions') {
                  return (
                    <Surface key="missions" className="missions-card stagger-item" as="section">
                      <div className="flex items-center justify-between">
                        {isAdminMaster && editingCardId === 'missions' ? (
                          <input
                            type="text"
                            value={editingCardTitle}
                            autoFocus
                            onChange={(e) => setEditingCardTitle(e.target.value)}
                            onBlur={() => void handleInlineSaveTitle('missions', editingCardTitle)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter')
                                void handleInlineSaveTitle('missions', editingCardTitle)
                              if (e.key === 'Escape') setEditingCardId(null)
                            }}
                            className="text-xs font-black bg-white dark:bg-card border border-violet-300 dark:border-violet-700 rounded px-1.5 py-0.5 outline-hidden"
                          />
                        ) : (
                          <p
                            className={cn(
                              'overline text-violet-600 dark:text-violet-400 flex items-center gap-1.5',
                              isAdminMaster && 'cursor-pointer hover:underline',
                            )}
                            onClick={() => {
                              if (isAdminMaster) {
                                setEditingCardId('missions')
                                setEditingCardTitle(block.title || 'MISSÕES')
                              }
                            }}
                            title={isAdminMaster ? 'Clique para editar título inline' : undefined}
                          >
                            <Target className="h-3.5 w-3.5" />
                            <span>{block.title ? block.title.toUpperCase() : 'MISSÕES'}</span>
                            {isAdminMaster && (
                              <Pencil className="h-2.5 w-2.5 opacity-50 hover:opacity-100" />
                            )}
                          </p>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-900/40 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:text-violet-300 font-mono">
                          {completedMissions}/{missions.length}
                        </span>
                      </div>
                      <div className="mt-3.5 space-y-2">
                        {missions.map((mission) => {
                          const pct = Math.min(100, (mission.progress / mission.target) * 100)
                          return (
                            <button
                              key={mission.id}
                              disabled={mission.done}
                              onClick={() => void handleClaim(mission)}
                              className={cn('mission-row', mission.done && 'done')}
                              title={
                                mission.done
                                  ? 'Missão já concluída'
                                  : 'Clique para progredir na missão'
                              }
                            >
                              <span className="mission-check">
                                {mission.done ? (
                                  <CircleCheck className="h-4 w-4" />
                                ) : (
                                  mission.progress
                                )}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex justify-between items-center gap-2">
                                  <strong>{mission.title}</strong>
                                  <small>+{mission.xp_reward} XP</small>
                                </span>
                                <span className="mission-progress">
                                  <i style={{ width: `${pct}%` }} />
                                </span>
                                <span className="mt-1 flex items-center justify-between text-[9px] font-extrabold text-muted-foreground">
                                  <span>Progresso</span>
                                  <span className="font-mono">
                                    {mission.progress}/{mission.target}
                                  </span>
                                </span>
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </Surface>
                  )
                }

                return null
              })}
            </aside>

            {/* Coluna Central — Renderização dinâmica respeitando ordem e visibilidade */}
            <div className="dashboard-center">
              {centerBlocksSorted.map((block) => {
                if (block.id === 'onboarding_checklist') {
                  if (
                    (!onboardingDismissed || !onboardingRecord?.reward_claimed) &&
                    onboardingSteps.length > 0
                  ) {
                    return (
                      <section key="onboarding_checklist" className="stagger-item">
                        <OnboardingChecklistCard
                          steps={onboardingSteps}
                          percent={onboardingPercent}
                          completedCount={onboardingCompletedCount}
                          totalCount={onboardingSteps.length}
                          onboardingRecord={onboardingRecord}
                          claimingReward={claimingOnboardingReward}
                          onDismiss={handleDismissOnboarding}
                          onClaimReward={handleClaimOnboardingReward}
                          onStepCompleted={() => void loadOnboardingData()}
                        />
                      </section>
                    )
                  }
                  return null
                }

                if (block.id === 'assistant_hero') {
                  return (
                    <Surface
                      key="assistant_hero"
                      className="assistant-hero stagger-item group"
                      as="section"
                    >
                      <div className="assistant-icon shrink-0">
                        <Sparkles className="h-6 w-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 dark:bg-white/10 px-3 py-1 text-xs font-black text-violet-700 dark:text-violet-300 shadow-xs border border-violet-200/50 dark:border-white/10 backdrop-blur-md">
                          <Sparkles className="h-3.5 w-3.5 text-pink-500 animate-pulse" />
                          <span>{block.title || 'Donna Simpática 🌟'}</span>
                        </span>
                        <h1 className="mt-2 text-xl sm:text-2xl font-black tracking-tight text-foreground">
                          Sua Orientadora de Carreira e Aprendizado
                        </h1>
                        <p className="mt-1 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                          Descubra a trilha ideal para você, explore cursos e profissões e receba
                          orientações personalizadas.
                        </p>
                      </div>
                      <Button
                        className="gradient-button shrink-0 shadow-lg group-hover:shadow-violet-500/25 transition-all min-h-[44px]"
                        onClick={() => navigate('/comunidade/assistente')}
                      >
                        <span>Falar com a Donna</span>
                        <ChevronRight className="h-4 w-4 ml-1 transition-transform group-hover:translate-x-1" />
                      </Button>
                    </Surface>
                  )
                }

                if (block.id === 'members_avatars') {
                  return (
                    <section
                      key="members_avatars"
                      className="members-section stagger-item"
                      aria-label="Membros da Comunidade"
                    >
                      <div className="section-heading">
                        <h2 className="section-title">
                          <UsersRound className="h-5 w-5 text-violet-600" />
                          <span>{block.title || 'Membros da Comunidade'}</span>
                        </h2>
                        <Link
                          to="/comunidade/membros"
                          className="flex items-center gap-1 text-xs font-black text-violet-600 dark:text-violet-400 hover:underline min-h-[36px]"
                        >
                          <span>Ver todos</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                      <TooltipProvider delayDuration={200}>
                        <div className="members-row">
                          {members.map((member, index) => (
                            <Tooltip key={member.id}>
                              <TooltipTrigger asChild>
                                <Link
                                  to="/comunidade/membros"
                                  className="member-chip group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-2xl p-1"
                                >
                                  <div className="relative inline-block transition-transform duration-200 group-hover:scale-105">
                                    <MemberAvatar
                                      user={member}
                                      size="lg"
                                      decoration={avatarDecorations[index]}
                                      className="ring-2 ring-violet-200 dark:ring-violet-900/60 shadow-sm"
                                    />
                                  </div>
                                  <span className="group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                                    {member.name}
                                  </span>
                                </Link>
                              </TooltipTrigger>
                              <TooltipContent className="rounded-xl font-extrabold text-xs">
                                <p>{member.name}</p>
                                <p className="text-[10px] text-muted-foreground font-normal">
                                  Nível {member.level || 1} • {member.xp_total || 0} XP
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          ))}
                        </div>
                      </TooltipProvider>
                    </section>
                  )
                }

                if (block.id === 'continue_learning') {
                  return (
                    <div key="continue_learning" className="stagger-item">
                      <ContinueLearningCard />
                    </div>
                  )
                }

                if (block.id === 'news_card') {
                  return (
                    <section key="news_card" className="stagger-item" aria-label="Notícias">
                      <h2 className="section-title">
                        <Newspaper className="h-5 w-5 text-orange-500" />
                        <span>{block.title || 'Notícias'}</span>
                      </h2>
                      <NewsLiveSection />
                    </section>
                  )
                }

                if (block.id === 'explore_grid') {
                  return (
                    <section key="explore_grid" className="explore-section stagger-item">
                      <h2
                        className={cn(
                          'section-title',
                          isAdminMaster && 'cursor-pointer hover:text-violet-600',
                        )}
                        onClick={() => {
                          if (isAdminMaster) {
                            setEditingCardId('explore_grid')
                            setEditingCardTitle(block.title || 'Explorar Comunidade')
                          }
                        }}
                        title={isAdminMaster ? 'Clique para editar título' : undefined}
                      >
                        <Compass />
                        {isAdminMaster && editingCardId === 'explore_grid' ? (
                          <input
                            type="text"
                            value={editingCardTitle}
                            autoFocus
                            onChange={(e) => setEditingCardTitle(e.target.value)}
                            onBlur={() =>
                              void handleInlineSaveTitle('explore_grid', editingCardTitle)
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter')
                                void handleInlineSaveTitle('explore_grid', editingCardTitle)
                              if (e.key === 'Escape') setEditingCardId(null)
                            }}
                            className="text-sm font-black bg-white dark:bg-card border border-violet-300 dark:border-violet-700 rounded px-1.5 py-0.5 outline-hidden"
                          />
                        ) : (
                          <span className="flex items-center gap-1.5">
                            {block.title || 'Explorar Comunidade'}
                            {isAdminMaster && (
                              <Pencil className="h-3 w-3 opacity-50 hover:opacity-100" />
                            )}
                          </span>
                        )}
                      </h2>
                      <div className="space-y-6">
                        {EXPLORE_CATEGORIES.map((cat) => {
                          const tilesInCat = exploreTiles.filter(
                            (t) =>
                              t.category === cat.id && (!t.adminOnly || user?.role === 'admin'),
                          )
                          if (tilesInCat.length === 0) return null

                          return (
                            <div key={cat.id} className="space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={cn(
                                      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black border',
                                      cat.badgeClass,
                                    )}
                                  >
                                    {cat.label}
                                  </span>
                                  <span className="text-xs text-muted-foreground hidden sm:inline">
                                    {cat.description}
                                  </span>
                                </div>
                                <span className="text-[11px] font-bold text-muted-foreground">
                                  {tilesInCat.length} recursos
                                </span>
                              </div>

                              <div className="explore-grid">
                                {tilesInCat.map((tile, index) => (
                                  <Link
                                    to={tile.path}
                                    key={tile.title}
                                    className={cn(
                                      'explore-tile card-lift icon-wiggle',
                                      `tile-${tile.color}`,
                                    )}
                                    style={{ animationDelay: `${index * 40}ms` }}
                                  >
                                    <span className="tile-icon">
                                      <tile.icon />
                                    </span>
                                    <span>
                                      <strong>{tile.title}</strong>
                                      <small>{tile.caption}</small>
                                    </span>
                                    <ChevronRight />
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </section>
                  )
                }

                if (block.id === 'badges_showcase') {
                  return (
                    <div key="badges_showcase" className="stagger-item">
                      <CommunityBadgesShowcaseCard
                        userId={user?.id}
                        isAdminMaster={isAdminMaster}
                        title={block.title || 'Conquistas & Crachás'}
                        onSaveTitle={async (newTitle) => {
                          await handleInlineSaveTitle('badges_showcase', newTitle)
                        }}
                      />
                    </div>
                  )
                }

                if (block.id === 'statistics') {
                  return (
                    <section key="statistics" className="statistics-section stagger-item">
                      <h2 className="section-title">
                        <BarChart3 />
                        {block.title || 'Estatísticas'}
                      </h2>
                      <div className="stats-panels">
                        <Surface className="activity-panel">
                          <div className="panel-heading">
                            <span>
                              <p className="overline">MOVIMENTO DA SEMANA</p>
                              <h3>Atividade da Comunidade</h3>
                            </span>
                            <span className="soft-badge">+12% ↗</span>
                          </div>
                          <div className="activity-content">
                            <div className="bar-chart" aria-label="Atividade semanal">
                              {barValues.map((value, index) => (
                                <span key={barLabels[index]}>
                                  <i
                                    className="chart-grow"
                                    style={{
                                      height: `${value}%`,
                                      animationDelay: `${index * 70}ms`,
                                    }}
                                  />
                                  <small>{barLabels[index]}</small>
                                </span>
                              ))}
                            </div>
                            <div className="donut-wrap">
                              <div className="donut chart-grow" style={{ background: donut }}>
                                <span>
                                  <strong>
                                    <AnimatedCounter
                                      value={stats.posts + events.length + 3 + moods.length}
                                    />
                                  </strong>
                                  <small>ações</small>
                                </span>
                              </div>
                              <div>
                                <h4>Distribuição por Tipo</h4>
                                {distribution.map((item) => (
                                  <p key={item.label}>
                                    <i style={{ background: item.color }} />
                                    <span>{item.label}</span>
                                    <strong>{item.percent}%</strong>
                                  </p>
                                ))}
                              </div>
                            </div>
                          </div>
                        </Surface>

                        <Surface className="performance-panel">
                          <div className="panel-heading">
                            <span>
                              <p className="overline">ÚLTIMAS 8 SEMANAS</p>
                              <h3>Seu Desempenho</h3>
                            </span>
                            <ChartNoAxesCombined className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                          </div>
                          <svg
                            viewBox="0 0 520 180"
                            className="line-chart"
                            role="img"
                            aria-label="XP por semana"
                          >
                            <defs>
                              <linearGradient id="areaGradient" x1="0" x2="0" y1="0" y2="1">
                                <stop offset="0" stopColor="#8b5cf6" stopOpacity=".35" />
                                <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
                              </linearGradient>
                            </defs>
                            {[30, 70, 110, 150].map((y) => (
                              <line
                                key={y}
                                x1="18"
                                x2="510"
                                y1={y}
                                y2={y}
                                stroke="currentColor"
                                opacity=".08"
                              />
                            ))}
                            <path
                              d={`M 20 ${170 - lineValues[0] * 1.55} ${lineValues.map((value, index) => `L ${20 + index * 69} ${170 - value * 1.55}`).join(' ')} L 503 170 L 20 170 Z`}
                              fill="url(#areaGradient)"
                            />
                            <path
                              className="performance-line"
                              d={`M 20 ${170 - lineValues[0] * 1.55} ${lineValues.map((value, index) => `L ${20 + index * 69} ${170 - value * 1.55}`).join(' ')}`}
                              fill="none"
                              stroke="#8b5cf6"
                              strokeWidth="5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            {lineValues.map((value, index) => (
                              <circle
                                key={index}
                                cx={20 + index * 69}
                                cy={170 - value * 1.55}
                                r="5"
                                fill="white"
                                stroke="#ec4899"
                                strokeWidth="3"
                              />
                            ))}
                          </svg>
                          <div className="stat-chips">
                            <span>
                              <strong>
                                <AnimatedCounter value={stats.posts} />
                              </strong>
                              <small>Posts publicados</small>
                            </span>
                            <span>
                              <strong>
                                <AnimatedCounter value={stats.likes} />
                              </strong>
                              <small>Curtidas recebidas</small>
                            </span>
                            <span>
                              <strong>
                                <AnimatedCounter value={stats.events} />
                              </strong>
                              <small>Eventos participados</small>
                            </span>
                            <span>
                              <strong>
                                <AnimatedCounter value={stats.activeDays} />
                              </strong>
                              <small>Dias ativos</small>
                            </span>
                          </div>
                        </Surface>
                      </div>
                    </section>
                  )
                }

                return null
              })}
            </div>

            {/* Rail Direito (Rotina & Apoio) — Renderização dinâmica respeitando ordem e visibilidade */}
            <aside className="dashboard-right">
              {/* Widget de Pesquisa NPS In-App (exibido apenas se elegível > 30 dias) */}
              <NpsSurveyWidget userId={user?.id} />

              {rightBlocksSorted.map((block) => {
                if (block.id === 'top_materials') {
                  return (
                    <Surface
                      key="top_materials"
                      className="stagger-item overflow-hidden p-5 border border-violet-100 dark:border-white/10"
                      as="section"
                    >
                      <Link
                        to="/comunidade/materiais"
                        className="flex items-center justify-between pb-3 border-b border-violet-100/70 dark:border-white/10 group min-h-[44px]"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-xs">
                            <TrendingUp className="h-4 w-4" />
                          </div>
                          <div>
                            <h2 className="text-sm font-black text-foreground group-hover:text-violet-600 transition flex items-center gap-1.5">
                              {block.title || 'Mais Baixados da Semana'}
                            </h2>
                            <p className="text-[11px] text-muted-foreground">
                              Top 5 resumos e PDFs em alta
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 group-hover:translate-x-0.5 transition" />
                      </Link>

                      {topMaterials.length === 0 ? (
                        <div className="py-6 text-center text-xs text-muted-foreground space-y-2">
                          <FileDown className="mx-auto h-7 w-7 text-muted-foreground/40" />
                          <p className="font-bold">Nenhum material baixado recentemente</p>
                          <Link
                            to="/comunidade/materiais"
                            className="inline-block text-[11px] font-black text-violet-600 dark:text-violet-400 hover:underline min-h-[36px]"
                          >
                            Explorar todos os materiais →
                          </Link>
                        </div>
                      ) : (
                        <div className="mt-3 divide-y divide-violet-100/70 dark:divide-white/5">
                          {topMaterials.map((mat, index) => {
                            const isPdf = mat.type === 'PDF'
                            return (
                              <Link
                                to="/comunidade/materiais"
                                key={mat.id}
                                className="group flex items-center justify-between gap-2.5 py-2.5 hover:bg-violet-50/50 dark:hover:bg-white/5 rounded-xl px-2 -mx-2 transition min-h-[44px]"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="font-mono text-xs font-black text-violet-400 dark:text-violet-500 shrink-0 w-4 text-center">
                                    #{index + 1}
                                  </span>
                                  <div
                                    className={cn(
                                      'grid h-8 w-8 place-items-center rounded-lg text-xs shrink-0',
                                      isPdf
                                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
                                    )}
                                  >
                                    {isPdf ? (
                                      <FileText className="h-4 w-4" />
                                    ) : (
                                      <BookOpen className="h-4 w-4" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <strong className="block text-xs font-bold text-foreground truncate group-hover:text-violet-600 transition">
                                      {mat.title}
                                    </strong>
                                    <span className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                                      <span className="font-semibold text-violet-600 dark:text-violet-400">
                                        {mat.track}
                                      </span>
                                      <span>•</span>
                                      <span>{mat.downloads_count || 0} downloads</span>
                                    </span>
                                  </div>
                                </div>

                                <span className="shrink-0 text-[10px] font-black rounded-full px-2 py-0.5 bg-violet-100/80 text-violet-700 dark:bg-white/10 dark:text-violet-300">
                                  {mat.type}
                                </span>
                              </Link>
                            )
                          })}
                        </div>
                      )}

                      <Link
                        to="/comunidade/materiais"
                        className="mt-3 flex items-center justify-center gap-1 text-center text-xs font-black text-violet-600 hover:text-violet-700 dark:text-violet-400 pt-2 border-t border-violet-100/70 dark:border-white/5 min-h-[36px]"
                      >
                        Ver Biblioteca Completa <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </Surface>
                  )
                }

                if (block.id === 'rewards') {
                  return (
                    <Surface
                      key="rewards"
                      className="rewards-card card-lift stagger-item"
                      as="section"
                    >
                      <Link to="/comunidade/recompensas" className="rail-card-heading min-h-[44px]">
                        <span className="right-icon">
                          <Gift />
                        </span>
                        <span>
                          <h2>{block.title || 'Recompensas'}</h2>
                          <p>Resgate prêmios com XP</p>
                        </span>
                        <ChevronRight />
                      </Link>
                      <div className="mini-rewards">
                        {rewards.slice(0, 2).map((reward) => {
                          const canAfford = (current?.xp_total || 0) >= reward.xp_cost
                          const isRedeeming = redeemingRewardId === reward.id
                          return (
                            <div
                              key={reward.id}
                              className="flex items-center justify-between gap-2 p-1.5 rounded-xl hover:bg-violet-50/50 dark:hover:bg-white/5 transition"
                            >
                              <Link
                                to="/comunidade/recompensas"
                                className="group flex items-center gap-2.5 min-w-0 flex-1"
                              >
                                <span className="text-2xl transition-transform duration-200 group-hover:scale-110 select-none">
                                  {reward.icon}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <strong className="block truncate text-xs group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                                    {reward.name}
                                  </strong>
                                  <small className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                                    <Zap className="h-3 w-3 fill-current text-violet-600 dark:text-violet-400" />
                                    {reward.xp_cost} XP
                                  </small>
                                </span>
                              </Link>
                              <Button
                                type="button"
                                size="sm"
                                disabled={isRedeeming}
                                onClick={() => void handleRedeemQuick(reward)}
                                className={cn(
                                  'h-7 rounded-lg px-2.5 text-[10px] font-black shrink-0 transition-all',
                                  canAfford
                                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:opacity-90 shadow-2xs'
                                    : 'bg-muted text-muted-foreground hover:bg-muted/80',
                                )}
                                title={
                                  canAfford
                                    ? `Resgatar ${reward.name} por ${reward.xp_cost} XP`
                                    : `Saldo insuficiente (${current?.xp_total || 0}/${reward.xp_cost} XP)`
                                }
                              >
                                {isRedeeming ? (
                                  <LoaderCircle className="h-3 w-3 animate-spin" />
                                ) : canAfford ? (
                                  'Resgatar'
                                ) : (
                                  'Falta XP'
                                )}
                              </Button>
                            </div>
                          )
                        })}
                      </div>
                      <Link
                        to="/comunidade/recompensas"
                        className="rail-link group mt-3 min-h-[44px]"
                      >
                        <span>Ver Recompensas</span>
                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </Surface>
                  )
                }

                if (block.id === 'upcoming_dates') {
                  return (
                    <Surface key="upcoming_dates" className="dates-card stagger-item" as="section">
                      <div className="rail-card-heading min-h-[44px]">
                        <span className="right-icon">
                          <CalendarDays />
                        </span>
                        <span>
                          <h2>{block.title || 'Próximas Datas'}</h2>
                          <p>Não perca nada</p>
                        </span>
                      </div>
                      <div className="dates-list">
                        {dates.slice(0, 3).map((date, index) => {
                          const parts = dateParts(date.date)
                          return (
                            <Link
                              to="/comunidade/eventos"
                              key={date.id}
                              className="group min-h-[44px]"
                            >
                              <span className="date-block">
                                <strong>{parts.day}</strong>
                                <small>{parts.month}</small>
                              </span>
                              <span className="min-w-0">
                                <strong className="group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                                  {date.title}
                                </strong>
                                {index === 0 && (
                                  <small className="tomorrow-pill">
                                    <span className="h-1.5 w-1.5 rounded-full bg-pink-500 animate-pulse" />
                                    Amanhã!
                                  </small>
                                )}
                              </span>
                            </Link>
                          )
                        })}
                      </div>
                      <Link to="/comunidade/eventos" className="rail-link group min-h-[44px]">
                        <span>Ver calendário</span>
                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </Surface>
                  )
                }

                if (block.id === 'quick_tip') {
                  return (
                    <Surface
                      key="quick_tip"
                      className="tip-card stagger-item shadow-sm"
                      as="section"
                    >
                      <span className="right-icon shrink-0">
                        <PartyPopper />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2>
                          <span>{block.title || 'Dica Rápida'}</span>
                          <span className="text-[10px] font-bold text-pink-600 dark:text-pink-400">
                            {panelConfig.quickTipTag || '★ Planner 360'}
                          </span>
                        </h2>
                        <p>
                          {panelConfig.quickTipText ||
                            'Mostre bastidores: autenticidade gera confiança e constância desenvolve maestria.'}
                        </p>
                      </div>
                    </Surface>
                  )
                }

                if (block.id === 'mood_tracker') {
                  return (
                    <Surface key="mood_tracker" className="mood-card stagger-item" as="section">
                      <div className="rail-card-heading min-h-[44px]">
                        <span className="right-icon">
                          <HeartHandshake />
                        </span>
                        <span>
                          <h2>{block.title || 'Como está seu humor?'}</h2>
                          <p>
                            {todayMood
                              ? `Hoje: ${moodMeta[todayMood.mood].label}`
                              : 'Registre como você está se sentindo hoje'}
                          </p>
                        </span>
                      </div>
                      <MoodPicker
                        initialMood={todayMood?.mood}
                        compact
                        saving={savingMood}
                        onSave={handleMood}
                      />
                      <Link
                        to="/comunidade/humor"
                        className="rail-link group mt-3 text-center min-h-[44px]"
                      >
                        <span>Ver histórico de humor</span>
                        <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </Surface>
                  )
                }

                return null
              })}
            </aside>
          </div>

          {/* Modal de Edição Avançada do Painel (visível apenas para admin_master) */}
          {isAdminMaster && (
            <EdicaoAvancadaPainelComunidadeModal
              open={isEditModalOpen}
              onOpenChange={setIsEditModalOpen}
              config={panelConfig}
              onSave={handleSavePanelConfig}
            />
          )}
        </div>
      </>
    </PlannerShell>
  )
}

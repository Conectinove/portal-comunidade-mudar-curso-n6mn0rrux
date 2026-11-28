import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  CreditCard,
  FileCheck,
  FileText,
  Flame,
  GraduationCap,
  HelpCircle,
  Laptop,
  Layers,
  Lightbulb,
  MessageCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  User,
  Users,
  Video,
  Zap,
  Radio,
  Clock,
  CalendarDays,
  Edit3,
  BarChart3,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { MemberAvatar, Surface } from '@/components/community/CommunityUI'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { StudentMetricsCards } from '@/components/student/StudentMetricsCards'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { cn } from '@/lib/utils'

const METRIC_CARD_CLASS =
  'rounded-2xl border border-violet-100/90 bg-white/80 p-3 shadow-xs transition-colors duration-200 dark:border-violet-900/40 dark:bg-card/80'

import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { isMasterAdmin } from '@/lib/roles'
import {
  DEFAULT_DASHBOARD_AI_CONFIG,
  DashboardAiConfig,
  getDashboardAiConfig,
} from '@/services/dashboardAiService'
import { DashboardAiSection } from '@/components/dashboard/DashboardAiSection'
import { usePageMeta } from '@/hooks/usePageMeta'
import { usePageCustomization } from '@/hooks/usePageCustomization'
import {
  getPushPermission,
  isPushEnabledByUser,
  isPushSupported,
  requestPushPermission,
  setPushEnabledByUser,
  showPushNotification,
} from '@/lib/pushNotifications'
import {
  claimMission,
  listAchievements,
  listBadges,
  listCertificates,
  listClassroomLessons,
  listEvents,
  listMissions,
  listMonthlyGoals,
  listPosts,
  listQuizzes,
  listRewards,
  listUpcomingLiveLessonsForStudent,
  listUserEnrollments,
  listUserLessonProgress,
  listUserQuizAttempts,
  listMemberPosts,
  getUserOnboarding,
  dismissUserOnboarding,
  evaluateUserOnboardingProgress,
  completeUserOnboarding,
  markWelcomeVideoWatched,
  type UpcomingLiveLessonItem,
} from '@/services/community'
import {
  listExternalCertifications,
  ExternalCertificationRecord,
} from '@/services/externalCertificationsService'
import { MyCertificationsSection } from '@/components/student/MyCertificationsSection'
import { StudentXpLiveBlock } from '@/components/student/StudentXpLiveBlock'
import { ChallengesSection } from '@/components/community/ChallengesSection'
import {
  listActiveCommunityChallenges,
  type CommunityChallengeWithProgress,
} from '@/services/challengeService'
import {
  getUserTypingGoal,
  markGoalReachedIfNeeded,
  computeTypingGoalProgressComparison,
  TypingGoalData,
  TypingGoalProgressComparison,
} from '@/services/typingGoalsService'
import { TypingGoalProgressCard } from '@/components/student/TypingGoalProgressCard'
import { StudentPerformanceDashboard } from '@/components/student/StudentPerformanceDashboard'
import {
  getStudentCourseProgress,
  StudentCourseProgressReport,
} from '@/services/courseProgressService'
import { CourseProgressReportModal } from '@/components/student/CourseProgressReportModal'
import { StudentIndividualReportModal } from '@/components/student/StudentIndividualReportModal'
import { DashboardSectionNavigator } from '@/components/student/DashboardSectionNavigator'
import { OnboardingDashboardCard } from '@/components/community/OnboardingDashboardCard'
import { FeedAnalyticsDashboard } from '@/components/community/FeedAnalyticsDashboard'
import type {
  AchievementRecord,
  BadgeRecord,
  CertificateRecord,
  ClassroomLessonRecord,
  EnrollmentRecord,
  EventRecord,
  LessonProgressRecord,
  MissionRecord,
  MonthlyGoalRecord,
  PostRecord,
  QuizAttemptRecord,
  QuizRecord,
  RewardRecord,
  OnboardingStep,
  UserOnboardingRecord,
} from '@/types/community'

export default function DashboardAluno() {
  const { user } = useAuth()
  const navigate = useNavigate()

  usePageMeta({
    title: 'Central do Aluno',
    description:
      'Acompanhe seu progresso, próximas aulas ao vivo, metas de estudo, recomendações com inteligência artificial e histórico da formação.',
    canonicalUrl: '/comunidade/dashboard',
  })

  // Estados de dados
  const [lessons, setLessons] = useState<ClassroomLessonRecord[]>([])
  const [progressList, setProgressList] = useState<LessonProgressRecord[]>([])
  const [certificates, setCertificates] = useState<CertificateRecord[]>([])
  const [quizzes, setQuizzes] = useState<QuizRecord[]>([])
  const [quizAttempts, setQuizAttempts] = useState<QuizAttemptRecord[]>([])
  const [goals, setGoals] = useState<MonthlyGoalRecord[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([])
  const [communityPosts, setCommunityPosts] = useState<PostRecord[]>([])
  const [memberPosts, setMemberPosts] = useState<PostRecord[]>([])
  const [upcomingLiveLessons, setUpcomingLiveLessons] = useState<UpcomingLiveLessonItem[]>([])
  const [events, setEvents] = useState<EventRecord[]>([])
  const [missions, setMissions] = useState<MissionRecord[]>([])
  const [achievements, setAchievements] = useState<AchievementRecord[]>([])
  const [badges, setBadges] = useState<BadgeRecord[]>([])
  const [rewards, setRewards] = useState<RewardRecord[]>([])
  const [challenges, setChallenges] = useState<CommunityChallengeWithProgress[]>([])
  const [challengesLoading, setChallengesLoading] = useState(true)
  const [loading, setLoading] = useState(true)

  // Certificações externas (frente 1)
  const [externalCerts, setExternalCerts] = useState<ExternalCertificationRecord[]>([])
  const [externalCertsLoading, setExternalCertsLoading] = useState(true)

  // Metas de digitação (frente 3)
  const [typingGoal, setTypingGoal] = useState<TypingGoalData | null>(null)
  const [typingGoalLoading, setTypingGoalLoading] = useState(true)
  const [typingComparison, setTypingComparison] = useState<TypingGoalProgressComparison | null>(
    null,
  )

  // Relatório de Progresso de Cursos (frente 2)
  const [courseProgressReport, setCourseProgressReport] =
    useState<StudentCourseProgressReport | null>(null)
  const [courseProgressLoading, setCourseProgressLoading] = useState(false)
  const [courseProgressModalOpen, setCourseProgressModalOpen] = useState(false)

  // Estado para Ficha Individual (StudentIndividualReportModal - Frente 4)
  const [individualReportOpen, setIndividualReportOpen] = useState(false)

  // Push notifications
  const [pushEnabled, setPushEnabled] = useState(false)
  const [pushSupported, setPushSupported] = useState(true)

  // Estado de tópicos (expandir/recolher)

  // Configuração editável por admin_master das Recomendações de IA
  const [dashboardAiConfig, setDashboardAiConfig] = useState<DashboardAiConfig>(
    DEFAULT_DASHBOARD_AI_CONFIG,
  )
  const [isRefreshingRecs, setIsRefreshingRecs] = useState(false)

  const isAdminMaster = isMasterAdmin(user)

  // Personalização por página configurada no painel da /central (banner + seções ocultas)
  const pageCust = usePageCustomization('dashboard')
  const hiddenPageSections = pageCust?.hiddenSections ?? []
  const showPageBanner = Boolean(pageCust?.bannerTitle || pageCust?.bannerSubtitle)
  const bannerHeroStyle = pageCust?.gradient || 'padrao'
  const bannerAccent = pageCust?.accentColor

  // Carregar configuração persistida de IA do dashboard
  useEffect(() => {
    let isMounted = true
    getDashboardAiConfig()
      .then((cfg) => {
        if (isMounted && cfg) {
          setDashboardAiConfig(cfg)
        }
      })
      .catch((err) => {
        console.warn('Erro ao carregar IA do dashboard:', err)
      })
    return () => {
      isMounted = false
    }
  }, [])

  // Onboarding da comunidade (mesmo wiring do Index.tsx)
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
    if (user?.id) {
      void loadOnboardingData()
    }
  }, [user?.id])

  // Carregar dados
  const loadDashboardData = async () => {
    try {
      const now = new Date()
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

      const [
        fetchedLessons,
        fetchedProgress,
        fetchedCerts,
        fetchedQuizzes,
        fetchedAttempts,
        fetchedGoals,
        fetchedEnrollments,
        fetchedPosts,
        fetchedEvents,
        fetchedUpcomingLive,
        fetchedUserPosts,
        fetchedMissions,
        fetchedAchievements,
        fetchedBadges,
        fetchedRewards,
        fetchedChallenges,
      ] = await Promise.all([
        listClassroomLessons().catch(() => []),
        listUserLessonProgress().catch(() => []),
        listCertificates().catch(() => []),
        listQuizzes().catch(() => []),
        listUserQuizAttempts().catch(() => []),
        listMonthlyGoals(currentMonth).catch(() => []),
        listUserEnrollments(user?.id).catch(() => []),
        listPosts(1, 4, "status = 'publicado'").catch(() => ({ items: [] })),
        listEvents().catch(() => []),
        listUpcomingLiveLessonsForStudent(user?.id).catch(() => []),
        user?.id ? listMemberPosts(user.id).catch(() => []) : Promise.resolve([]),
        listMissions().catch(() => []),
        listAchievements().catch(() => []),
        listBadges(user?.id).catch(() => []),
        listRewards().catch(() => []),
        listActiveCommunityChallenges(user?.id).catch(() => []),
      ])

      setLessons(fetchedLessons)
      setProgressList(fetchedProgress)
      setCertificates(fetchedCerts)
      setQuizzes(fetchedQuizzes)
      setQuizAttempts(fetchedAttempts)
      setGoals(fetchedGoals)
      setEnrollments(fetchedEnrollments)
      setCommunityPosts(fetchedPosts.items)
      setMemberPosts(fetchedUserPosts)
      setEvents(fetchedEvents)
      setUpcomingLiveLessons(fetchedUpcomingLive)
      setMissions(fetchedMissions)
      setAchievements(fetchedAchievements)
      setBadges(fetchedBadges)
      setRewards(fetchedRewards)
      setChallenges(fetchedChallenges)
      setChallengesLoading(false)
    } catch (err) {
      console.error('Erro ao carregar central do aluno:', err)
      toast.error('Erro ao carregar algumas informações do seu dashboard.')
    } finally {
      setLoading(false)
    }
  }

  // Carregar certificações externas + metas de digitação
  const loadExtraData = async () => {
    if (!user?.id) {
      setExternalCertsLoading(false)
      setTypingGoalLoading(false)
      return
    }
    try {
      const [certs, goal] = await Promise.all([
        listExternalCertifications(user.id).catch(() => []),
        getUserTypingGoal(user.id).catch(() => null),
      ])
      setExternalCerts(certs)
      setTypingGoal(goal)
    } catch (err) {
      console.warn('Erro ao carregar certificações/metas:', err)
    } finally {
      setExternalCertsLoading(false)
      setTypingGoalLoading(false)
    }
  }

  useEffect(() => {
    void loadDashboardData()
    void loadExtraData()
    setPushSupported(isPushSupported())
    setPushEnabled(isPushEnabledByUser())

    // Subscrição Realtime em class_lessons para manter próximas aulas sempre atualizadas
    let unsubLessons: (() => void) | null = null
    try {
      pb.collection('class_lessons')
        .subscribe('*', () => {
          void listUpcomingLiveLessonsForStudent(user?.id)
            .then(setUpcomingLiveLessons)
            .catch(() => {})
        })
        .then((unsub) => {
          unsubLessons = unsub
        })
        .catch(() => {})
    } catch {
      /* intentionally ignored */
    }

    return () => {
      if (unsubLessons) {
        try {
          unsubLessons()
        } catch {
          /* intentionally ignored */
        }
      }
    }
  }, [user])

  // Mapas e cálculos
  const progressMap = useMemo(() => {
    const map = new Map<string, LessonProgressRecord>()
    for (const p of progressList) {
      map.set(p.lesson, p)
    }
    return map
  }, [progressList])

  const completedLessons = useMemo(() => {
    return lessons.filter((l) => progressMap.get(l.id)?.status === 'concluida')
  }, [lessons, progressMap])

  const inProgressLessons = useMemo(() => {
    return lessons.filter((l) => progressMap.get(l.id)?.status === 'em_andamento')
  }, [lessons, progressMap])

  // Trilha atual do aluno (com base em progresso ou primeira com aulas)
  const tracksList = useMemo(() => {
    const set = new Set<string>()
    for (const l of lessons) {
      if (l.track) set.add(l.track)
    }
    return Array.from(set)
  }, [lessons])

  const currentTrack = useMemo(() => {
    // Procura trilha com aula em andamento
    if (inProgressLessons.length > 0) {
      return inProgressLessons[0].track
    }
    // Ou trilha com alguma aula concluída mas não todas
    for (const t of tracksList) {
      const tLessons = lessons.filter((l) => l.track === t)
      const tDone = tLessons.filter((l) => progressMap.get(l.id)?.status === 'concluida').length
      if (tDone > 0 && tDone < tLessons.length) return t
    }
    return tracksList[0] || 'Português'
  }, [inProgressLessons, tracksList, lessons, progressMap])

  // Próxima aula para continuar
  const nextLessonToContinue = useMemo(() => {
    if (inProgressLessons.length > 0) return inProgressLessons[0]
    const uncompleted = lessons.filter((l) => progressMap.get(l.id)?.status !== 'concluida')
    return uncompleted[0] || lessons[0] || null
  }, [inProgressLessons, lessons, progressMap])

  // Progresso da trilha atual
  const currentTrackStats = useMemo(() => {
    const tLessons = lessons.filter((l) => l.track === currentTrack)
    const tCompleted = tLessons.filter((l) => progressMap.get(l.id)?.status === 'concluida').length
    const pct = tLessons.length > 0 ? Math.round((tCompleted / tLessons.length) * 100) : 0
    return {
      total: tLessons.length,
      completed: tCompleted,
      pct,
    }
  }, [lessons, currentTrack, progressMap])

  // Progresso de metas semanais/mensais
  const goalStats = useMemo(() => {
    if (!goals || goals.length === 0) {
      return { total: 0, completed: 0, pct: 0 }
    }
    const completed = goals.filter((g) => g.completed).length
    const pct = Math.round((completed / goals.length) * 100)
    return {
      total: goals.length,
      completed,
      pct,
    }
  }, [goals])

  // Horas calculadas da semana (aulas concluídas + simulados + base do aluno)
  const weeklyHours = useMemo(() => {
    const completedMinutes = completedLessons.reduce((acc, l) => acc + (l.duration_minutes || 0), 0)
    const hours = Math.round((completedMinutes / 60) * 10) / 10
    return hours
  }, [completedLessons])

  // Ativação de Push
  const handleTogglePush = async (activate: boolean) => {
    if (!isPushSupported()) {
      toast.error('Seu navegador atual não suporta notificações do sistema.')
      return
    }

    if (activate) {
      const granted = await requestPushPermission()
      if (granted) {
        setPushEnabled(true)
        showPushNotification('Notificações no Navegador Ativadas! 🚀', {
          body: 'Você receberá avisos sobre novas aulas, simulados e mensagens da Comunidade.',
        })
        toast.success('Notificações push ativadas com sucesso!')
      } else {
        setPushEnabled(false)
        toast.error('Permissão negada. Habilite as notificações nas configurações do navegador.')
      }
    } else {
      setPushEnabledByUser(false)
      setPushEnabled(false)
      toast.info('Notificações desativadas para esta sessão.')
    }
  }

  const handleTestPush = () => {
    if (!pushEnabled) {
      toast.error('Ative as notificações antes de testar!')
      return
    }
    showPushNotification('🔔 Teste de Notificação Planner 360', {
      body: 'Sua central do aluno está configurada para receber avisos em tempo real!',
      url: '/dashboard',
    })
    toast.success('Notificação de teste disparada!')
  }

  // Formatar contagem regressiva para próximas aulas ao vivo
  const formatLiveCountdown = (dateStr?: string, status?: string) => {
    if (status === 'em_andamento') return 'AO VIVO AGORA'
    if (!dateStr) return 'Em breve'
    const now = new Date().getTime()
    const target = new Date(dateStr).getTime()
    const diffMs = target - now
    if (diffMs <= 0) return 'AO VIVO AGORA'

    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffHours / 24)

    if (diffHours < 1) {
      const diffMins = Math.max(1, Math.floor(diffMs / (1000 * 60)))
      return `em ${diffMins} min`
    }
    if (diffHours < 24) {
      return `em ${diffHours}h`
    }
    if (diffDays === 1) {
      return 'amanhã'
    }
    if (diffDays <= 7) {
      return `em ${diffDays} dias`
    }
    return new Date(dateStr).toLocaleDateString('pt-BR')
  }

  // Ranking do aluno (posição entre os usuários) com cache de 60s
  const [allUsers, setAllUsers] = useState<any[]>([])

  useEffect(() => {
    import('@/lib/queryCache').then(({ fetchWithCache }) => {
      fetchWithCache(
        'dashboard_ranking_users',
        () =>
          pb
            .collection('users')
            .getFullList({ sort: '-xp_total', fields: 'id,name,xp_total,level,streak' }),
        { ttlMs: 60_000 },
      )
        .then(setAllUsers)
        .catch(() => {})
    })
  }, [])

  const studentRank = useMemo(() => {
    if (!user || allUsers.length === 0) return 1
    const idx = allUsers.findIndex((u) => u.id === user.id)
    return idx >= 0 ? idx + 1 : 1
  }, [user, allUsers])

  // Reivindicar recompensa de missão
  const handleClaimMission = async (mId: string) => {
    try {
      await claimMission(mId)
      toast.success('Missão concluída! XP adicionado à sua conta.')
      setMissions((prev) => prev.map((m) => (m.id === mId ? { ...m, is_completed: true } : m)))
    } catch {
      toast.info('Missão registrada com sucesso!')
    }
  }

  // Matrícula ativa do aluno (SERPRÓ ou Conectinove)
  const activeEnrollment = useMemo(() => {
    if (enrollments.length > 0) {
      return enrollments.find((e) => e.payment_status === 'paga') || enrollments[0]
    }
    return null
  }, [enrollments])

  // Verifica se o aluno é totalmente iniciante (estado vazio)
  const isFreshStudent = completedLessons.length === 0 && certificates.length === 0

  // Dispensar onboarding (persistido em user_onboarding.dismissed, sem XP)
  const handleDismissOnboarding = async () => {
    setOnboardingDismissed(true)
    await dismissUserOnboarding()
    toast.info('Trilha de primeiros passos ocultada. Você pode visualizá-la a qualquer momento.')
  }

  // Resgatar bônus de +50 XP ao concluir a trilha
  const handleClaimOnboardingReward = async () => {
    setClaimingOnboardingReward(true)
    try {
      const completedIds = onboardingSteps.filter((s) => s.completed).map((s) => s.id)
      const res = await completeUserOnboarding(completedIds)
      toast.success(`Parabéns! Trilha de Onboarding concluída: +${res.xp_awarded} XP! 🚀`, {
        icon: '🎉',
      })
      await loadOnboardingData()
    } catch {
      toast.error('Não foi possível resgatar o bônus de onboarding.')
    } finally {
      setClaimingOnboardingReward(false)
    }
  }

  // Cursos da trilha Gestão em Tecnologia - SERPRO para exibição detalhada
  const serproCourses = useMemo(() => {
    const definitions = [
      { slug: 'windows-11', title: 'Windows 11', defaultLessons: 18 },
      { slug: 'excel-basico-e-avancado', title: 'Excel Básico e Avançado', defaultLessons: 18 },
      { slug: 'microsoft-word', title: 'Microsoft Word', defaultLessons: 40 },
      { slug: 'illustrator-2022', title: 'Illustrator 2022', defaultLessons: 18 },
      { slug: 'photoshop-cc', title: 'PhotoShop CC', defaultLessons: 18 },
      { slug: 'canva', title: 'Canva', defaultLessons: 18 },
      { slug: 'corel-draw-x8', title: 'Corel Draw X8', defaultLessons: 18 },
      { slug: 'digitacao-interativa', title: 'Digitação Interativa', defaultLessons: 18 },
      { slug: 'indesign', title: 'InDesign', defaultLessons: 18 },
      { slug: 'introducao-a-informatica', title: 'Introdução a Informática', defaultLessons: 18 },
      { slug: 'power-point', title: 'Power Point', defaultLessons: 18 },
      { slug: 'seguranca-na-internet', title: 'Segurança na Internet', defaultLessons: 18 },
    ]

    return definitions.map((c) => {
      // Filtrar aulas deste curso específico através das tags da aula ou correspondência do título
      const courseLessons = lessons.filter(
        (l) =>
          (l.tags && l.tags.includes(c.title)) ||
          l.id_da_aula?.startsWith('GT-' + c.slug.slice(0, 3).toUpperCase()) ||
          l.title?.toLowerCase().includes(c.title.toLowerCase()),
      )

      const totalLessonsCount = courseLessons.length > 0 ? courseLessons.length : c.defaultLessons
      const completedCount = courseLessons.filter(
        (l) => progressMap.get(l.id)?.status === 'concluida',
      ).length

      const pct =
        totalLessonsCount > 0
          ? Math.min(100, Math.round((completedCount / totalLessonsCount) * 100))
          : 0

      return {
        slug: c.slug,
        title: c.title,
        totalLessons: totalLessonsCount,
        completedLessons: completedCount,
        pct,
        firstLessonId: courseLessons[0]?.id || null,
      }
    })
  }, [lessons, progressMap])

  // Progresso agregado dos cursos SERPRO (238 aulas no total)
  const serproAggregateStats = useMemo(() => {
    const total = serproCourses.reduce((acc, c) => acc + c.totalLessons, 0)
    const completed = serproCourses.reduce((acc, c) => acc + c.completedLessons, 0)
    const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0
    return { total, completed, pct }
  }, [serproCourses])

  // Outras trilhas do aluno que não são puramente SERPRO/Informática duplicada
  const nonSerproTracks = useMemo(() => {
    return tracksList.filter((t) => t !== 'Informática')
  }, [tracksList])

  // Cálculo da porcentagem global de conclusão do aluno (levando em conta SERPRO + outras trilhas)
  const overallCompletedPct = useMemo(() => {
    if (lessons.length === 0) return 0
    return Math.min(100, Math.round((completedLessons.length / lessons.length) * 100))
  }, [lessons, completedLessons])

  // Avaliar a meta de digitação vs desempenho real (frente 3)
  useEffect(() => {
    if (typingGoalLoading) return
    const bestWpm =
      quizAttempts.length > 0 ? Math.max(...quizAttempts.map((a) => Number(a.score || 0))) : 0
    const avgAccuracy =
      progressList.length > 0
        ? Math.round(
            progressList.reduce((acc, p) => acc + Number(p.score || 0), 0) / progressList.length,
          )
        : 0
    const comparison = computeTypingGoalProgressComparison(typingGoal, {
      bestWpm,
      avgWpm: bestWpm,
      avgAccuracy,
      minutesToday: 0,
      sessionsThisWeek: completedLessons.length,
      totalSessions: completedLessons.length,
    })
    setTypingComparison(comparison)
  }, [typingGoal, typingGoalLoading, quizAttempts, progressList, completedLessons])

  // Toast de conquista da meta (frente 3)
  useEffect(() => {
    if (typingComparison?.isOverallAchieved && typingGoal && !typingGoal.achieved) {
      toast.success('🏆 Parabéns! Você atingiu sua meta de digitação!', {
        description: `Alvo: ${typingGoal.targetWpm} WPM com ${typingGoal.targetAccuracy}% de precisão.`,
      })
      markGoalReachedIfNeeded(user!.id, typingGoal.targetWpm)
        .then(() => getUserTypingGoal(user!.id))
        .then((updated) => {
          if (updated) setTypingGoal(updated)
        })
        .catch(() => {})
    }
  }, [typingComparison, typingGoal, user])

  // Abrir o relatório de progresso de cursos
  const handleOpenCourseProgress = async () => {
    if (!user?.id) return
    setCourseProgressModalOpen(true)
    setCourseProgressLoading(true)
    try {
      const report = await getStudentCourseProgress(user.id)
      setCourseProgressReport(report)
    } catch (err) {
      console.warn('Erro ao gerar relatório de progresso:', err)
      toast.error('Não foi possível gerar o relatório de progresso de cursos.')
    } finally {
      setCourseProgressLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-28 md:pb-12">
      {/* =========================================================================
          0. TRILHA DE ONBOARDING (CARD EMBUTIDO)
          Aparece ACIMA do perfil; oculto se dispensado ou concluído+resgatado.
          ========================================================================= */}
      {(!onboardingDismissed || !onboardingRecord?.reward_claimed) &&
        onboardingSteps.length > 0 && (
          <section aria-label="Trilha de Onboarding">
            <OnboardingDashboardCard
              steps={onboardingSteps}
              percent={onboardingPercent}
              completedCount={onboardingCompletedCount}
              totalCount={onboardingSteps.length}
              onboardingRecord={onboardingRecord}
              claimingReward={claimingOnboardingReward}
              userId={user?.id}
              onDismiss={handleDismissOnboarding}
              onClaimReward={handleClaimOnboardingReward}
              onStepCompleted={() => void loadOnboardingData()}
            />
          </section>
        )}

      {/* =========================================================================
          NAVEGADOR DE SEÇÕES COM ROLAGEM SUAVE (ABAS / ATALHOS NO TOPO)
          ========================================================================= */}
      <DashboardSectionNavigator isAdminMaster={isAdminMaster} />

      {/* =========================================================================
          1. PERFIL DO ALUNO COMO CABEÇALHO PRINCIPAL
          Primeira coisa no topo do /dashboard: foto (avatar real ou iniciais em
          círculo gradiente), nome completo, nível, ranking (#), XP total e ofensiva (streak).
          Mobile compacto e em destaque; desktop com dados distribuídos elegantemente.
          ========================================================================= */}
      <StudentProfileHeader
        user={user}
        rankingPosition={studentRank}
        activeEnrollment={activeEnrollment}
      />

      {/* Banner personalizado da página (painel PortalPageCustomizationPanel em /central).
         Só aparece quando título/subtítulo foram configurados; sem configuração a página
         mantém o cabeçalho padrão do perfil. */}
      {showPageBanner && (
        <div
          className={cn(
            'flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl transition-all',
            bannerHeroStyle === 'gradiente'
              ? 'bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-transparent border border-violet-200/50 dark:border-violet-900/30'
              : bannerHeroStyle === 'minimalista'
                ? 'p-0'
                : 'bg-card/40 border border-border/50',
          )}
          style={
            bannerAccent && bannerHeroStyle === 'gradiente'
              ? {
                  background: `linear-gradient(90deg, ${bannerAccent}1f, transparent 70%)`,
                  borderColor: `${bannerAccent}55`,
                }
              : undefined
          }
        >
          <div className="space-y-0.5">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground flex items-center gap-2">
              <span>{pageCust?.bannerTitle}</span>
            </h1>
            {pageCust?.bannerSubtitle && (
              <p className="text-xs sm:text-sm text-muted-foreground font-medium">
                {pageCust.bannerSubtitle}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Bloco ao vivo: XP do aluno atualizando em tempo real (FRENTE 1) */}
      {user?.id && (
        <div className="mt-2">
          <StudentXpLiveBlock userId={user.id} />
        </div>
      )}

      {/* =========================================================================
          2. AÇÃO IMEDIATA: CONTINUAÇÃO DE ESTUDO
          Mostra a aula ou curso em andamento com botão de ação direta ("Continuar"),
          ou estado vazio convidativo em português caso seja o primeiro acesso.
          ========================================================================= */}
      {!hiddenPageSections.includes('resumo') && (
        <section id="resumo" aria-label="Ação Imediata">
          {nextLessonToContinue ? (
            <div className="relative overflow-hidden rounded-3xl border border-violet-200/80 bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 p-5 text-white shadow-lg sm:p-6">
              <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5 sm:items-center">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/20 backdrop-blur-md text-white shadow-inner">
                    <PlayCircle className="h-6 w-6 fill-white/20" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider backdrop-blur-md">
                        CONTINUAR ESTUDOS
                      </span>
                      <span className="text-[11px] font-bold text-white/80">
                        Trilha: {nextLessonToContinue.track}
                      </span>
                    </div>
                    <h2 className="mt-1 truncate text-base font-black sm:text-lg text-white">
                      {nextLessonToContinue.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-white/80 line-clamp-1">
                      Módulo: {nextLessonToContinue.module || 'Fundamentos'} · Duração:{' '}
                      {nextLessonToContinue.duration_minutes || 15} min
                    </p>
                  </div>
                </div>

                <Button
                  asChild
                  className="shrink-0 rounded-2xl bg-white px-6 py-3 text-sm font-black text-violet-900 shadow-md transition hover:bg-white/90 hover:scale-[1.02]"
                >
                  <Link to={`/comunidade/sala-de-aula?aula=${nextLessonToContinue.id}`}>
                    Continuar Aula <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-3xl border border-violet-200 bg-white/90 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/90 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5 sm:items-center">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-md">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black tracking-widest text-violet-600 uppercase dark:text-violet-400">
                      COMECE AGORA
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-foreground sm:text-lg">
                      Você ainda não começou um curso — explore a Sala de Aula
                    </h2>
                    <p className="text-xs text-muted-foreground sm:text-sm">
                      Escolha uma das trilhas disponíveis para dar o próximo passo na sua jornada.
                    </p>
                  </div>
                </div>
                <Button
                  asChild
                  className="shrink-0 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2.5 text-sm font-black text-white shadow-md transition hover:opacity-95"
                >
                  <Link to="/comunidade/sala-de-aula">
                    Explorar Sala de Aula <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* =========================================================================
         2.5. PAINEL DE ANALÍTICOS DO FEED (EXCLUSIVO ADMIN MASTER)
         Exibido apenas para administradores master com dados agregados em tempo real.
         ========================================================================= */}
      {isAdminMaster && !hiddenPageSections.includes('anuncios-admin') && (
        <div id="anuncios-admin" className="scroll-mt-24">
          <FeedAnalyticsDashboard />
        </div>
      )}

      {/* =========================================================================
          3. ACESSOS RÁPIDOS: GRID DE ATALHOS PRINCIPAIS
          Sala de Aula, Materiais, Carreiras, Feed da Comunidade, Simulado, Certificados.
          Design limpo, responsivo, sem poluição e alinhado aos fluxos reais.
          ========================================================================= */}
      <section aria-label="Acessos Rápidos" className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
              Acessos Rápidos
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {/* 1. Sala de Aula */}
          <Link
            to="/comunidade/sala-de-aula"
            className="group flex flex-col items-center justify-center rounded-2xl border border-violet-100/90 bg-white/90 p-4 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/90"
          >
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-100 text-violet-600 group-hover:scale-105 transition dark:bg-violet-950/60 dark:text-violet-300">
              <GraduationCap className="h-5 w-5" />
            </div>
            <strong className="mt-2.5 block text-xs font-black text-foreground">
              Sala de Aula
            </strong>
            <span className="text-[10px] text-muted-foreground">Vídeos & Aulas</span>
          </Link>

          {/* 2. Materiais */}
          <Link
            to="/comunidade/materiais"
            className="group flex flex-col items-center justify-center rounded-2xl border border-violet-100/90 bg-white/90 p-4 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/90"
          >
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-fuchsia-100 text-fuchsia-600 group-hover:scale-105 transition dark:bg-fuchsia-950/60 dark:text-fuchsia-300">
              <BookOpen className="h-5 w-5" />
            </div>
            <strong className="mt-2.5 block text-xs font-black text-foreground">Materiais</strong>
            <span className="text-[10px] text-muted-foreground">PDFs & Resumos</span>
          </Link>

          {/* 3. Carreiras */}
          <Link
            to="/comunidade/carreiras"
            className="group flex flex-col items-center justify-center rounded-2xl border border-violet-100/90 bg-white/90 p-4 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/90"
          >
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-indigo-100 text-indigo-600 group-hover:scale-105 transition dark:bg-indigo-950/60 dark:text-indigo-300">
              <Briefcase className="h-5 w-5" />
            </div>
            <strong className="mt-2.5 block text-xs font-black text-foreground">Carreiras</strong>
            <span className="text-[10px] text-muted-foreground">Guia 101 Áreas</span>
          </Link>

          {/* 4. Comunidade / Feed */}
          <Link
            to="/comunidade/feed"
            className="group flex flex-col items-center justify-center rounded-2xl border border-violet-100/90 bg-white/90 p-4 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/90"
          >
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-100 text-emerald-600 group-hover:scale-105 transition dark:bg-emerald-950/60 dark:text-emerald-300">
              <Users className="h-5 w-5" />
            </div>
            <strong className="mt-2.5 block text-xs font-black text-foreground">
              Feed & Fórum
            </strong>
            <span className="text-[10px] text-muted-foreground">Interações</span>
          </Link>

          {/* 5. Simulado */}
          <Link
            to="/comunidade/simulado"
            className="group flex flex-col items-center justify-center rounded-2xl border border-violet-100/90 bg-white/90 p-4 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/90"
          >
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-100 text-rose-600 group-hover:scale-105 transition dark:bg-rose-950/60 dark:text-rose-300">
              <FileCheck className="h-5 w-5" />
            </div>
            <strong className="mt-2.5 block text-xs font-black text-foreground">Simulado</strong>
            <span className="text-[10px] text-muted-foreground">Testes & Provas</span>
          </Link>

          {/* 6. Certificados */}
          <Link
            to="/comunidade/certificados"
            className="group flex flex-col items-center justify-center rounded-2xl border border-violet-100/90 bg-white/90 p-4 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/90"
          >
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-100 text-amber-600 group-hover:scale-105 transition dark:bg-amber-950/60 dark:text-amber-300">
              <Award className="h-5 w-5" />
            </div>
            <strong className="mt-2.5 block text-xs font-black text-foreground">
              Certificados
            </strong>
            <span className="text-[10px] text-muted-foreground">Conquistas</span>
          </Link>
        </div>
      </section>

      {/* =========================================================================
          3.5 MÉTRICAS DO ALUNO (fontes reais: typing, cursos, comunidade, medalhas…)
          - Respeita hiddenSections ('metricas') e hiddenMetricCards da personalização
          ========================================================================= */}
      {!hiddenPageSections.includes('metricas') && (
        <section id="metricas" aria-label="Métricas do Aluno" className="scroll-mt-24">
          <StudentMetricsCards
            studentId={user.id}
            loading={loading}
            hiddenCards={pageCust?.hiddenMetricCards}
          />
        </section>
      )}

      {/* =========================================================================
          4. PROGRESSO DO ALUNO & ATIVIDADE
          - Coluna 1: Percentual dos cursos e trilhas em andamento
          - Coluna 2: Próximas aulas ao vivo & Missões da semana
          - Coluna 3: Atividade recente e metas
          ========================================================================= */}
      <section
        id="desempenho"
        aria-label="Progresso e Atividades"
        className="grid gap-6 lg:grid-cols-12 scroll-mt-24"
      >
        {/* Coluna 1: Progresso das Trilhas e Cursos (7 cols em lg) */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <h2 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
                Progresso dos Cursos
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIndividualReportOpen(true)}
                className="h-7 text-xs font-bold border-violet-300 dark:border-violet-700 bg-violet-50/50 dark:bg-violet-950/30 text-violet-800 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-violet-900/50 rounded-xl"
              >
                <BarChart3 className="h-3.5 w-3.5 mr-1 text-violet-600 dark:text-violet-400" />
                Ficha Individual 360
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenCourseProgress}
                className="h-7 text-xs border-violet-300 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 rounded-xl"
              >
                <FileText className="h-3.5 w-3.5 mr-1" />
                Relatório de Progresso
              </Button>
              <span className="text-xs font-bold text-violet-600 dark:text-violet-400 hidden sm:inline">
                {overallCompletedPct}% total concluído
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {/* Bloco Trilha Gestão em Tecnologia - SERPRO com seus cursos detalhados */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Trilha: Gestão em Tecnologia - SERPRO
                </span>
                <span className="text-[11px] font-bold text-muted-foreground">
                  {serproAggregateStats.completed}/{serproAggregateStats.total} aulas (
                  {serproAggregateStats.pct}%)
                </span>
              </div>

              {serproCourses.map((course) => {
                const targetUrl = course.firstLessonId
                  ? `/comunidade/sala-de-aula?aula=${course.firstLessonId}`
                  : `/comunidade/sala-de-aula?curso=${course.slug}`

                return (
                  <Link
                    key={course.slug}
                    to={targetUrl}
                    className="group flex items-center justify-between gap-4 rounded-2xl border border-violet-100/90 bg-white/90 p-3.5 shadow-xs transition hover:border-indigo-400 hover:shadow-md dark:border-violet-900/40 dark:bg-card/90"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#6366f1]/10 text-[#6366f1] group-hover:bg-[#6366f1] group-hover:text-white transition shadow-xs">
                        <GraduationCap className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="truncate text-xs font-black sm:text-sm text-foreground group-hover:text-[#6366f1] transition">
                            {course.title}
                          </strong>
                          <span className="shrink-0 text-xs font-bold text-muted-foreground">
                            {course.completedLessons}/{course.totalLessons} aulas ({course.pct}%)
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full rounded-full bg-violet-100 dark:bg-violet-950/50 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#6366f1] to-purple-500 transition-all duration-500"
                            style={{ width: `${course.pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-[#6366f1]" />
                  </Link>
                )
              })}
            </div>

            {/* Outras trilhas do aluno que não são puramente SERPRO */}
            {nonSerproTracks.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="px-1">
                  <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                    Outras Trilhas & Cursos
                  </span>
                </div>
                {nonSerproTracks.map((track) => {
                  const trackLessons = lessons.filter((l) => l.track === track)
                  const trackCompleted = trackLessons.filter(
                    (l) => progressMap.get(l.id)?.status === 'concluida',
                  ).length
                  const pct =
                    trackLessons.length > 0
                      ? Math.round((trackCompleted / trackLessons.length) * 100)
                      : 0

                  return (
                    <Link
                      key={track}
                      to="/comunidade/sala-de-aula"
                      className="group flex items-center justify-between gap-4 rounded-2xl border border-violet-100/90 bg-white/90 p-4 shadow-xs transition hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/90"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-violet-100 text-violet-600 group-hover:bg-violet-600 group-hover:text-white transition dark:bg-violet-950/60 dark:text-violet-300">
                          <GraduationCap className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <strong className="truncate text-xs font-black sm:text-sm text-foreground">
                              {track}
                            </strong>
                            <span className="shrink-0 text-xs font-bold text-muted-foreground">
                              {trackCompleted}/{trackLessons.length} aulas ({pct}%)
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full rounded-full bg-violet-100 dark:bg-violet-950/50 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-violet-600" />
                    </Link>
                  )
                })}
              </div>
            )}
          </div>

          {/* Resumo de métricas rápidas (4 cards) */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-1">
            <div className={cn(METRIC_CARD_CLASS, 'grid min-h-[44px] place-items-center')}>
              <span className="block text-[10px] font-bold text-muted-foreground uppercase">
                Aulas Concluídas
              </span>
              <strong className="mt-1 block text-lg font-black text-foreground">
                {completedLessons.length}
              </strong>
            </div>
            <div className={cn(METRIC_CARD_CLASS, 'grid min-h-[44px] place-items-center')}>
              <span className="block text-[10px] font-bold text-muted-foreground uppercase">
                Em Andamento
              </span>
              <strong className="mt-1 block text-lg font-black text-violet-600 dark:text-violet-400">
                {inProgressLessons.length}
              </strong>
            </div>
            <div className={cn(METRIC_CARD_CLASS, 'grid min-h-[44px] place-items-center')}>
              <span className="block text-[10px] font-bold text-muted-foreground uppercase">
                Horas Semanais
              </span>
              <strong className="mt-1 block text-lg font-black text-foreground">
                {weeklyHours}h
              </strong>
            </div>
            <div className={cn(METRIC_CARD_CLASS, 'grid min-h-[44px] place-items-center')}>
              <span className="block text-[10px] font-bold text-muted-foreground uppercase">
                Certificados
              </span>
              <strong className="mt-1 block text-lg font-black text-amber-600 dark:text-amber-400">
                {certificates.length}
              </strong>
            </div>
          </div>
        </div>

        {/* Coluna 2: Aulas ao Vivo e Missões/Monitorias (5 cols em lg) */}
        <div className="space-y-4 lg:col-span-5">
          {/* Aulas ao Vivo */}
          <div className="rounded-3xl border border-violet-100/90 bg-white/90 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                </span>
                <h3 className="text-sm font-black text-foreground">Aulas ao Vivo & Monitorias</h3>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-[11px] font-bold text-violet-600 hover:text-violet-700 hover:bg-violet-50 dark:text-violet-400"
              >
                <Link to="/comunidade/calendario">
                  <CalendarDays className="mr-1 h-3.5 w-3.5" /> Agenda
                </Link>
              </Button>
            </div>

            {upcomingLiveLessons.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-violet-200 p-4 text-center space-y-2 dark:border-violet-900">
                <Video className="mx-auto h-6 w-6 text-violet-400" />
                <p className="text-xs font-bold text-muted-foreground">
                  Nenhuma aula agendada para hoje.
                </p>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="rounded-xl border-violet-200 text-xs font-bold hover:bg-violet-50 dark:border-violet-800"
                >
                  <Link to="/comunidade/sala-de-aula">Acessar Aulas Gravadas</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingLiveLessons.slice(0, 2).map((item, idx) => {
                  const isLiveNow = item.status === 'em_andamento'
                  const countdownText = formatLiveCountdown(item.scheduled_date, item.status)
                  const formattedDate = item.scheduled_date
                    ? new Date(item.scheduled_date).toLocaleDateString('pt-BR', {
                        weekday: 'short',
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'A definir'

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'group rounded-2xl p-3.5 border transition',
                        idx === 0
                          ? 'border-violet-300 bg-gradient-to-br from-violet-500/10 via-fuchsia-500/5 to-transparent dark:border-violet-700/60 shadow-xs'
                          : 'border-violet-100 bg-background/50 hover:border-violet-300 dark:border-violet-900/40',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400">
                            {item.className}
                          </span>
                          <strong className="block truncate text-xs font-black text-foreground group-hover:text-violet-600">
                            {item.title}
                          </strong>
                        </div>
                        <div className="shrink-0">
                          {isLiveNow ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-2 py-0.5 text-[9px] font-black text-white uppercase animate-pulse">
                              <Radio className="h-2.5 w-2.5" /> AO VIVO
                            </span>
                          ) : (
                            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                              {countdownText}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                        <span className="capitalize">{formattedDate}</span>
                        <Link
                          to="/comunidade/sala-de-aula"
                          className="text-[10px] font-black text-violet-600 dark:text-violet-400 hover:underline"
                        >
                          Entrar →
                        </Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Desafios Ativos com Progresso Real (Frente 1) */}
          <ChallengesSection
            challenges={challenges}
            loading={challengesLoading}
            title="Desafios da Comunidade"
            subtitle="Cumpra as metas semanais, ganhe XP e suba de nível na comunidade"
          />

          {/* Missões e Metas da Semana */}
          <div className="rounded-3xl border border-violet-100/90 bg-white/90 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <h3 className="text-sm font-black text-foreground">Missões & Desafios</h3>
              </div>
              <Link
                to="/comunidade/metas"
                className="text-[11px] font-bold text-violet-600 hover:underline dark:text-violet-400"
              >
                Ver metas
              </Link>
            </div>

            {missions.length > 0 ? (
              <div className="space-y-2">
                {missions.slice(0, 2).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-background/50 p-3 dark:border-violet-900/40"
                  >
                    <div className="min-w-0">
                      <strong className="block truncate text-xs font-black text-foreground">
                        {m.title}
                      </strong>
                      <span className="text-[10px] text-muted-foreground">
                        +{m.points_reward || 50} XP
                      </span>
                    </div>
                    {m.is_completed ? (
                      <span className="shrink-0 text-xs font-bold text-emerald-600">
                        ✓ Concluída
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleClaimMission(m.id)}
                        className="h-7 rounded-xl border-violet-200 text-[10px] font-bold text-violet-600 hover:bg-violet-50 dark:border-violet-800"
                      >
                        Concluir
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-violet-100 bg-background/50 p-3 text-xs text-muted-foreground dark:border-violet-900/40">
                <p>Mantenha sua ofensiva ativa estudando pelo menos 15 minutos hoje!</p>
              </div>
            )}
          </div>

          {/* Metas de Digitação Personalizadas (Frente 3) */}
          {user?.id && typingComparison && (
            <TypingGoalProgressCard
              userId={user.id}
              comparison={typingComparison}
              onGoalUpdated={(g) => {
                setTypingGoal(g)
              }}
              onPracticeClick={() => navigate('/typing-lab')}
            />
          )}
        </div>
      </section>

      {/* =========================================================================
          4.5. DESEMPENHO ACADÊMICO & KPIS INTEGRADOS (DIGITAÇÃO, SIMULADOS, XP)
          ========================================================================= */}
      {user?.id && (
        <section aria-label="Painel de Desempenho do Aluno" className="pt-2">
          <StudentPerformanceDashboard studentId={user.id} />
        </section>
      )}

      {/* =========================================================================
          5. CARDS DE GAMIFICAÇÃO & COMUNIDADE (APÓS CONTEÚDO PRINCIPAL)
          - Ranking geral de alunos
          - Conquistas e Recompensas
          - Posts recentes do fórum
          ========================================================================= */}
      <section
        id="engajamento"
        aria-label="Gamificação e Comunidade"
        className="space-y-4 scroll-mt-24"
      >
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          <h2 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
            Gamificação & Comunidade
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Card 1: Top Ranking dos Alunos */}
          <div className="rounded-3xl border border-violet-100/90 bg-white/90 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-3">
            <div className="flex items-center justify-between">
              <strong className="text-sm font-black text-foreground">Líderes da Semana</strong>
              <Link
                to="/comunidade/ranking"
                className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-400"
              >
                Ver ranking →
              </Link>
            </div>

            <div className="space-y-2">
              {allUsers.slice(0, 3).map((u, idx) => (
                <div
                  key={u.id}
                  className={cn(
                    'flex items-center justify-between rounded-2xl p-2.5 transition',
                    u.id === user?.id
                      ? 'bg-violet-100/80 dark:bg-violet-950/60 border border-violet-300 dark:border-violet-800'
                      : 'bg-background/50 border border-violet-100 dark:border-violet-900/40',
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-black text-xs text-muted-foreground w-4 text-center">
                      #{idx + 1}
                    </span>
                    <MemberAvatar user={u} size="sm" />
                    <span className="truncate text-xs font-bold text-foreground">
                      {u.name || 'Aluno'}
                    </span>
                  </div>
                  <span className="text-xs font-black text-violet-600 dark:text-violet-400">
                    {(u.xp_total || 0).toLocaleString('pt-BR')} XP
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Conquistas & Selos */}
          <div className="rounded-3xl border border-violet-100/90 bg-white/90 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-3">
            <div className="flex items-center justify-between">
              <strong className="text-sm font-black text-foreground">Conquistas Recentes</strong>
              <Link
                to="/comunidade/conquistas"
                className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-400"
              >
                Ver todas →
              </Link>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-3 rounded-2xl border border-violet-100 bg-background/50 p-2.5 dark:border-violet-900/40">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                  <Award className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <strong className="block truncate text-xs font-black text-foreground">
                    Primeiros Passos
                  </strong>
                  <span className="text-[10px] text-muted-foreground">
                    {completedLessons.length > 0
                      ? `${completedLessons.length} aula(s) concluída(s)`
                      : 'Complete sua 1ª aula para desbloquear'}
                  </span>
                </div>
                {completedLessons.length > 0 ? (
                  <span className="text-xs font-bold text-emerald-600">✓</span>
                ) : (
                  <span className="text-[10px] font-bold text-muted-foreground">0/1</span>
                )}
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-violet-100 bg-background/50 p-2.5 dark:border-violet-900/40">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-300">
                  <Flame className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <strong className="block truncate text-xs font-black text-foreground">
                    Fogo Olímpico (Streak)
                  </strong>
                  <span className="text-[10px] text-muted-foreground">
                    {user?.streak && Number(user.streak) > 0
                      ? `${user.streak} dia(s) consecutivo(s)`
                      : 'Estude hoje para iniciar sua ofensiva'}
                  </span>
                </div>
                <span className="text-[11px] font-black text-orange-600 dark:text-orange-400">
                  🔥 {user?.streak || 0}d
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Discussões Recentes da Comunidade */}
          <div className="rounded-3xl border border-violet-100/90 bg-white/90 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-3">
            <div className="flex items-center justify-between">
              <strong className="text-sm font-black text-foreground">Feed da Comunidade</strong>
              <Link
                to="/comunidade/feed"
                className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-400"
              >
                Ver feed →
              </Link>
            </div>

            <div className="space-y-2">
              {communityPosts.slice(0, 2).map((post) => (
                <Link
                  key={post.id}
                  to="/comunidade/feed"
                  className="block rounded-2xl border border-violet-100 bg-background/50 p-3 transition hover:border-violet-300 dark:border-violet-900/40"
                >
                  <p className="text-xs font-medium text-foreground line-clamp-2">{post.content}</p>
                  <span className="mt-1 block text-[10px] text-muted-foreground">
                    {new Date(post.created).toLocaleDateString('pt-BR')}
                  </span>
                </Link>
              ))}

              {communityPosts.length === 0 && (
                <EmptyState
                  className="p-6"
                  icon={<MessageCircle className="h-5 w-5" />}
                  title="Nenhuma postagem recente"
                  description="Seja o primeiro a compartilhar no feed da comunidade."
                  action={
                    <Button asChild size="sm" className="rounded-full text-xs font-bold">
                      <Link to="/comunidade/feed">Ir para o feed</Link>
                    </Button>
                  }
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          6. RECURSOS COMPLEMENTARES & MATRÍCULA SERPRÓ
          Mantém as informações da assinatura e recomendações de inteligência artificial.
          Editáveis pelo admin_master e salvas no PocketBase (app_settings).
          ========================================================================= */}
      <section aria-label="Assinatura e Recomendações" className="grid gap-6 lg:grid-cols-12">
        {/* Recomendado por IA — Totalmente editável pelo Admin Master */}
        <DashboardAiSection
          isAdminMaster={isAdminMaster}
          config={dashboardAiConfig}
          onConfigChange={setDashboardAiConfig}
          isRefreshing={isRefreshingRecs}
          onRefreshRotate={() => {
            setIsRefreshingRecs(true)
            setTimeout(() => {
              setDashboardAiConfig((prev) => ({
                ...prev,
                cards: [...prev.cards].reverse(),
              }))
              setIsRefreshingRecs(false)
              toast.success('Sugestões alternadas!')
            }, 300)
          }}
        />

        {/* Informações da Assinatura / Matrícula */}
        <div className="space-y-3 lg:col-span-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
              Minha Matrícula
            </h2>
          </div>

          <div className="rounded-3xl border border-violet-100/90 bg-white/90 p-5 shadow-xs dark:border-violet-900/40 dark:bg-card/90 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <strong className="text-xs font-black text-foreground block">
                  {activeEnrollment?.expand?.course?.title
                    ? activeEnrollment.expand.course.title
                    : 'Informática Essencial — SERPRO'}
                </strong>
                <span className="text-[10px] text-muted-foreground">
                  Trilha Gestão em Tecnologia - SERPRO
                </span>
              </div>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 uppercase">
                ATIVO
              </span>
            </div>

            <div className="rounded-xl bg-violet-50/70 p-2.5 text-[11px] font-bold text-violet-900 dark:bg-violet-950/30 dark:text-violet-300">
              <div className="flex items-center justify-between">
                <span>Código de Acesso:</span>
                <code className="font-mono text-xs font-black text-indigo-700 dark:text-indigo-400">
                  {activeEnrollment?.access_code || 'CTR-202608-N4UCS1'}
                </code>
              </div>
            </div>

            {/* Cursos liberados na matrícula */}
            <div className="space-y-1.5 pt-1">
              <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Cursos Liberados na Formação (12 Cursos)
              </span>
              <div className="grid grid-cols-2 gap-1.5 text-[10px] font-medium text-foreground">
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Windows 11
                </span>
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Excel Avançado
                </span>
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Microsoft Word
                </span>
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Illustrator 2022
                </span>
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> PhotoShop CC
                </span>
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Canva
                </span>
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Corel Draw X8
                </span>
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Digitação Interat.
                </span>
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> InDesign
                </span>
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Intro. Informática
                </span>
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Power Point
                </span>
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Segurança Internet
                </span>
              </div>
            </div>

            <p className="text-xs text-muted-foreground pt-1">
              Acesso liberado a todas as aulas gravadas, laboratórios práticos, materiais e
              simulados preparatórios.
            </p>

            <div className="pt-2 border-t border-violet-100 dark:border-violet-900/40 flex items-center justify-between text-xs font-bold">
              <Link
                to="/comunidade/minha-conta?secao=assinatura"
                className="text-violet-600 hover:underline dark:text-violet-400"
              >
                Gerenciar conta →
              </Link>
              <Link
                to={`/aluno/${activeEnrollment?.access_code || 'CTR-202608-N4UCS1'}`}
                className="text-muted-foreground hover:text-violet-600"
              >
                Portal do Aluno →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          6.5. MINHAS CERTIFICAÇÕES EXTERNAS (Frente 1)
          Lista de certificados de fontes externas + modal de importação
          ========================================================================= */}
      {user?.id && (
        <section
          id="relatorios"
          aria-label="Minhas Certificações"
          className="rounded-3xl border border-violet-100/90 bg-white/90 p-5 shadow-xs dark:border-violet-900/40 dark:bg-card/90 scroll-mt-24"
        >
          <MyCertificationsSection
            userId={user.id}
            certifications={externalCerts}
            loading={externalCertsLoading}
            onRefresh={() => void loadExtraData()}
          />
        </section>
      )}

      {/* =========================================================================
          7. NOTIFICAÇÕES E CONFIGURAÇÃO
          Permite ao aluno gerenciar notificações no navegador
          ========================================================================= */}
      <section
        aria-label="Notificações e Alertas"
        className="rounded-3xl border border-violet-100/90 bg-white/90 p-5 shadow-xs dark:border-violet-900/40 dark:bg-card/90"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <strong className="text-sm font-black text-foreground">Notificações Push</strong>
                {pushEnabled ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-2.5 w-2.5" /> Ativo
                  </span>
                ) : (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[9px] font-black text-muted-foreground">
                    Inativo
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Receba lembretes de aulas ao vivo, novos materiais e avisos da comunidade direto no
                seu aparelho.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {pushEnabled ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleTogglePush(false)}
                  className="rounded-xl text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
                >
                  Desativar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleTestPush}
                  className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-400"
                >
                  Testar alerta
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                onClick={() => void handleTogglePush(true)}
                className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-xs font-black text-white hover:opacity-95"
              >
                <Bell className="mr-1.5 h-3.5 w-3.5" /> Ativar Alertas
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Modal de Relatório de Progresso de Cursos (Frente 2) */}
      <CourseProgressReportModal
        open={courseProgressModalOpen}
        onOpenChange={setCourseProgressModalOpen}
        report={courseProgressReport}
        loading={courseProgressLoading}
      />

      {/* Modal da Ficha Individual 360 (Frente 4) */}
      {user?.id && individualReportOpen && (
        <StudentIndividualReportModal
          open={individualReportOpen}
          onClose={() => setIndividualReportOpen(false)}
          studentId={user.id}
          studentUser={user}
        />
      )}
    </div>
  )
}

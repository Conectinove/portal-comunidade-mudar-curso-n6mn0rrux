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
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { MemberAvatar, Surface } from '@/components/community/CommunityUI'
import { cn } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import {
  getPushPermission,
  isPushEnabledByUser,
  isPushSupported,
  requestPushPermission,
  setPushEnabledByUser,
  showPushNotification,
} from '@/lib/pushNotifications'
import {
  listCertificates,
  listClassroomLessons,
  listEvents,
  listMonthlyGoals,
  listPosts,
  listQuizzes,
  listUpcomingLiveLessonsForStudent,
  listUserEnrollments,
  listUserLessonProgress,
  listUserQuizAttempts,
  listMemberPosts,
  type UpcomingLiveLessonItem,
} from '@/services/community'
import type {
  CertificateRecord,
  ClassroomLessonRecord,
  EnrollmentRecord,
  EventRecord,
  LessonProgressRecord,
  MonthlyGoalRecord,
  PostRecord,
  QuizAttemptRecord,
  QuizRecord,
} from '@/types/community'

export default function DashboardAluno() {
  const { user } = useAuth()
  const navigate = useNavigate()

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
  const [loading, setLoading] = useState(true)

  // Push notifications
  const [pushEnabled, setPushEnabled] = useState(false)
  const [pushSupported, setPushSupported] = useState(true)

  // Estado de tópicos (expandir/recolher)
  const [showAllTopics, setShowAllTopics] = useState(false)

  // Refresh animation para "Recomendado para você"
  const [recommendationSeed, setRecommendationSeed] = useState(0)
  const [isRefreshingRecs, setIsRefreshingRecs] = useState(false)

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
      ] = await Promise.all([
        listClassroomLessons(),
        listUserLessonProgress(),
        listCertificates(),
        listQuizzes(),
        listUserQuizAttempts(),
        listMonthlyGoals(currentMonth).catch(() => []),
        listUserEnrollments(user?.id),
        listPosts(1, 4, "status = 'publicado'").catch(() => ({ items: [] })),
        listEvents().catch(() => []),
        listUpcomingLiveLessonsForStudent(user?.id).catch(() => []),
        user?.id ? listMemberPosts(user.id).catch(() => []) : Promise.resolve([]),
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
    } catch (err) {
      console.error('Erro ao carregar central do aluno:', err)
      toast.error('Erro ao carregar algumas informações do seu dashboard.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadDashboardData()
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
      onClickUrl: '/dashboard',
    })
    toast.success('Notificação de teste disparada!')
  }

  // Tópicos seguidos pelo aluno (vindos do perfil do usuário ou lista padrão)
  const allStudentTopics = useMemo(() => {
    if (user?.topics && Array.isArray(user.topics) && user.topics.length > 0) {
      return user.topics
    }
    const list = [
      'Português & Interpretação',
      'Matemática & Raciocínio',
      'Redação Nota 1000',
      'Informática para Concursos',
      'Metodologia Planner 360',
      'Simulados & Desafios',
      'Gestão do Tempo',
      'Carreira Pública',
      'Produtividade & Foco',
      'Desenvolvimento Pessoal',
    ]
    return list
  }, [user?.topics])

  const displayedTopics = showAllTopics ? allStudentTopics : allStudentTopics.slice(0, 5)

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

  // Recurso de IA: Recomendações calculadas
  const aiRecommendations = useMemo(() => {
    const recs: Array<{
      id: string
      icon: any
      iconColor: string
      bgIcon: string
      text: string
      actionLabel: string
      actionUrl: string
    }> = []

    // 1. Frequência / Aulas
    if (completedLessons.length === 0) {
      recs.push({
        id: 'start-lesson',
        icon: Flame,
        iconColor: 'text-amber-500',
        bgIcon: 'bg-amber-50 dark:bg-amber-950/40',
        text: 'Você ainda não concluiu nenhuma aula esta semana. Quer retomar com uma aula curta de 10 min?',
        actionLabel: 'Aula rápida →',
        actionUrl: nextLessonToContinue
          ? `/comunidade/sala-de-aula?aula=${nextLessonToContinue.id}`
          : '/comunidade/sala-de-aula',
      })
    } else if (inProgressLessons.length > 0) {
      recs.push({
        id: 'continue-lesson',
        icon: PlayCircle,
        iconColor: 'text-violet-500',
        bgIcon: 'bg-violet-50 dark:bg-violet-950/40',
        text: `Você tem a aula "${inProgressLessons[0].title}" em andamento. Conclua hoje para ganhar +20 XP!`,
        actionLabel: 'Continuar aula →',
        actionUrl: `/comunidade/sala-de-aula?aula=${inProgressLessons[0].id}`,
      })
    } else {
      recs.push({
        id: 'frequency-ok',
        icon: Flame,
        iconColor: 'text-rose-500',
        bgIcon: 'bg-rose-50 dark:bg-rose-950/40',
        text: `Sua sequência atual é de ${user?.streak || 0} dias! Mantenha a constância para subir no ranking.`,
        actionLabel: 'Aula rápida →',
        actionUrl: '/comunidade/sala-de-aula',
      })
    }

    // 2. Portfólio / Certificado / Projetos
    if (certificates.length === 0) {
      recs.push({
        id: 'no-cert',
        icon: Briefcase,
        iconColor: 'text-indigo-500',
        bgIcon: 'bg-indigo-50 dark:bg-indigo-950/40',
        text: 'Seu portfólio de certificados pode receber 1 novo selo. Conclua uma trilha completa para emitir.',
        actionLabel: 'Ir ao portfólio →',
        actionUrl: '/comunidade/certificados',
      })
    } else {
      recs.push({
        id: 'cert-ready',
        icon: Award,
        iconColor: 'text-emerald-500',
        bgIcon: 'bg-emerald-50 dark:bg-emerald-950/40',
        text: `Você possui ${certificates.length} certificado(s) emitido(s). Publique no LinkedIn e compartilhe seu sucesso!`,
        actionLabel: 'Ver certificados →',
        actionUrl: '/comunidade/certificados',
      })
    }

    // 3. Metas / Simulados
    if (goalStats.pct < 70) {
      recs.push({
        id: 'goals-low',
        icon: Target,
        iconColor: 'text-fuchsia-500',
        bgIcon: 'bg-fuchsia-50 dark:bg-fuchsia-950/40',
        text: `Sua meta semanal ainda está abaixo de 70% (${goalStats.pct}% concluído). Dedique mais tempo para alcançá-la.`,
        actionLabel: 'Revisar metas →',
        actionUrl: '/comunidade/metas',
      })
    } else {
      recs.push({
        id: 'simulado-rec',
        icon: Zap,
        iconColor: 'text-amber-500',
        bgIcon: 'bg-amber-50 dark:bg-amber-950/40',
        text: 'Excelente ritmo de metas! Teste seus conhecimentos no Simulado Semanal e dispute o Hall da Fama.',
        actionLabel: 'Fazer simulado →',
        actionUrl: '/comunidade/simulado',
      })
    }

    return recs
  }, [completedLessons, inProgressLessons, nextLessonToContinue, user, certificates, goalStats])

  // Recomendações personalizadas "Recomendado para você"
  const personalizedCards = useMemo(() => {
    const list = [
      {
        title: 'Português & Sintaxe Aplicada',
        category: 'Comunicação & Escrita',
        match: 96,
        description:
          'O aluno demonstrou forte interesse em Redação e Português. Esta trilha aprofunda regência verbal e crase, acelerando o fechamento do edital.',
        link: '/comunidade/sala-de-aula',
      },
      {
        title: 'Segurança da Informação e Redes',
        category: 'Tecnologia & Inovação',
        match: 94,
        description:
          'Baseado no seu desempenho nos simulados de informática, este módulo fecha as 3 lacunas mais frequentes em provas de tecnologia.',
        link: '/comunidade/sala-de-aula',
      },
      {
        title: 'Gestão do Tempo e Método 360',
        category: 'Alta Performance',
        match: 91,
        description:
          'Otimize sua rotina de estudos com blocos de foco de 45 minutos e revisões espaçadas, reduzindo o cansaço diário.',
        link: '/comunidade/metas',
      },
    ]

    // Se mudar a seed (refresh do botão), rotaciona a ordem
    if (recommendationSeed % 2 === 1) {
      return [...list].reverse()
    }
    return list
  }, [recommendationSeed])

  // Matrícula ativa do aluno (SERPRÓ ou Conectinove)
  const activeEnrollment = useMemo(() => {
    if (enrollments.length > 0) {
      return enrollments.find((e) => e.payment_status === 'paga') || enrollments[0]
    }
    return null
  }, [enrollments])

  // Verifica se o aluno é totalmente iniciante (estado vazio)
  const isFreshStudent = completedLessons.length === 0 && certificates.length === 0

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-12">
      {/* =========================================================================
          SEÇÃO 1 (SCREENSHOT 1): TOPO DO DASHBOARD
          - Banner "PRÓXIMO PASSO"
          - Seção "IA de aprendizagem" (3 cards)
          - Seção "Jornada de carreira" (6 cards)
          - Seção "Trilhas Recomendadas" (linhas com progresso fino)
          ========================================================================= */}

      {/* Banner PRÓXIMO PASSO */}
      <div className="relative overflow-hidden rounded-[26px] border border-violet-100 bg-white/90 p-5 shadow-sm transition hover:shadow-md dark:border-violet-900/40 dark:bg-card/90 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
              <Zap className="h-5 w-5 fill-current" />
            </div>
            <div>
              <span className="text-[10px] font-black tracking-widest text-violet-600 uppercase dark:text-violet-400">
                PRÓXIMO PASSO
              </span>
              <p className="mt-0.5 text-sm font-semibold text-foreground/90 sm:text-base">
                Comece uma trilha de aprendizado e dê o primeiro passo na sua carreira criativa.
              </p>
            </div>
          </div>
          <Button
            asChild
            className="shrink-0 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2.5 text-sm font-black text-white shadow-md transition hover:opacity-95 hover:shadow-violet-500/25"
          >
            <Link to="/comunidade/sala-de-aula">
              Explorar trilhas <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Grid com IA de Aprendizagem + Jornada de Carreira */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* IA de aprendizagem (4 ou 5 colunas em lg) */}
        <div className="space-y-3 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <h2 className="text-base font-black tracking-tight">IA de aprendizagem</h2>
          </div>

          <div className="space-y-3">
            {aiRecommendations.map((rec) => {
              const Icon = rec.icon
              return (
                <div
                  key={rec.id}
                  className="rounded-[22px] border border-violet-100/90 bg-white/80 p-4 shadow-sm transition hover:border-violet-300 dark:border-violet-900/40 dark:bg-card/80"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${rec.bgIcon} ${rec.iconColor}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium leading-relaxed text-foreground/90">
                        {rec.text}
                      </p>
                      <Link
                        to={rec.actionUrl}
                        className="mt-2.5 inline-flex items-center text-xs font-bold text-violet-600 transition hover:text-violet-700 hover:underline dark:text-violet-400"
                      >
                        {rec.actionLabel}
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Jornada de carreira (7 colunas em lg) */}
        <div className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <h2 className="text-base font-black tracking-tight">Jornada de carreira</h2>
            </div>
            <Link
              to="/comunidade/sala-de-aula"
              className="inline-flex items-center text-xs font-bold text-muted-foreground transition hover:text-violet-600"
            >
              Explorar <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Grid de 6 cards 3x2 */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {/* Card 1: Trilha atual */}
            <div className="rounded-[22px] border border-violet-100/90 bg-white/80 p-3.5 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="mb-2 grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
                <GraduationCap className="h-4 w-4" />
              </div>
              <span className="block text-[10px] font-bold text-muted-foreground">
                Trilha atual
              </span>
              <strong className="block truncate text-xs font-black text-foreground">
                {currentTrack}
              </strong>
              <small className="block text-[10px] text-muted-foreground">
                {currentTrackStats.pct}% concluída
              </small>
            </div>

            {/* Card 2: Próxima habilidade */}
            <div className="rounded-[22px] border border-violet-100/90 bg-white/80 p-3.5 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="mb-2 grid h-8 w-8 place-items-center rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300">
                <Lightbulb className="h-4 w-4" />
              </div>
              <span className="block text-[10px] font-bold text-muted-foreground">
                Próxima habilidade
              </span>
              <strong className="block truncate text-xs font-black text-foreground">
                Interpretação e Foco
              </strong>
              <small className="block text-[10px] text-muted-foreground">Recomendada pela IA</small>
            </div>

            {/* Card 3: Carreira relacionada */}
            <div className="rounded-[22px] border border-violet-100/90 bg-white/80 p-3.5 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="mb-2 grid h-8 w-8 place-items-center rounded-xl bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300">
                <Briefcase className="h-4 w-4" />
              </div>
              <span className="block text-[10px] font-bold text-muted-foreground">
                Carreira relacionada
              </span>
              <strong className="block truncate text-xs font-black text-foreground">
                Analista & Concursos
              </strong>
              <small className="block text-[10px] text-muted-foreground">
                Compatível com sua trilha
              </small>
            </div>

            {/* Card 4: Projeto recomendado */}
            <div className="rounded-[22px] border border-violet-100/90 bg-white/80 p-3.5 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="mb-2 grid h-8 w-8 place-items-center rounded-xl bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300">
                <Layers className="h-4 w-4" />
              </div>
              <span className="block text-[10px] font-bold text-muted-foreground">
                Projeto recomendado
              </span>
              <strong className="block truncate text-xs font-black text-violet-600 dark:text-violet-400">
                Mapa Mental 360
              </strong>
              <small className="block text-[10px] text-muted-foreground">Para seu portfólio</small>
            </div>

            {/* Card 5: Oportunidade */}
            <div className="rounded-[22px] border border-violet-100/90 bg-white/80 p-3.5 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="mb-2 grid h-8 w-8 place-items-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Target className="h-4 w-4" />
              </div>
              <span className="block text-[10px] font-bold text-muted-foreground">
                Oportunidade
              </span>
              <strong className="block truncate text-xs font-black text-foreground">
                Edital SERPRÓ 2026
              </strong>
              <small className="block text-[10px] text-muted-foreground">
                Alinhada ao seu perfil
              </small>
            </div>

            {/* Card 6: Certificado próximo */}
            <div className="rounded-[22px] border border-violet-100/90 bg-white/80 p-3.5 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="mb-2 grid h-8 w-8 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                <Award className="h-4 w-4" />
              </div>
              <span className="block text-[10px] font-bold text-muted-foreground">
                Certificado próximo
              </span>
              <strong className="block truncate text-xs font-black text-foreground">
                Cert. {currentTrack}
              </strong>
              <small className="block text-[10px] text-muted-foreground">Faltam poucas aulas</small>
            </div>
          </div>
        </div>
      </div>

      {/* Trilhas Recomendadas */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black tracking-tight">Trilhas Recomendadas</h2>
          <Link
            to="/comunidade/sala-de-aula"
            className="inline-flex items-center text-xs font-bold text-muted-foreground transition hover:text-violet-600"
          >
            Ver todas <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="space-y-2.5">
          {tracksList.map((track) => {
            const trackLessons = lessons.filter((l) => l.track === track)
            const trackCompleted = trackLessons.filter(
              (l) => progressMap.get(l.id)?.status === 'concluida',
            ).length
            const pct =
              trackLessons.length > 0 ? Math.round((trackCompleted / trackLessons.length) * 100) : 0

            return (
              <Link
                key={track}
                to={`/comunidade/sala-de-aula`}
                className="group flex items-center justify-between gap-4 rounded-[22px] border border-violet-100/90 bg-white/80 p-4 shadow-sm transition hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/80"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-violet-100 text-violet-600 group-hover:bg-violet-600 group-hover:text-white transition dark:bg-violet-950/60 dark:text-violet-300">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <strong className="block truncate text-xs font-black sm:text-sm text-foreground">
                      Trilha: {track}
                    </strong>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1.5 flex-1 rounded-full bg-violet-100 dark:bg-violet-950/50 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="shrink-0 text-[10px] font-bold text-muted-foreground">
                        {pct}%
                      </span>
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-violet-600" />
              </Link>
            )
          })}
        </div>
      </div>

      {/* =========================================================================
          SEÇÃO 2 (SCREENSHOT 2): MEIO DO DASHBOARD
          - Coluna esquerda: "Atalhos rápidos" (grid 4x2)
          - Centro: "Meus Sites e Recursos" (2 linhas)
          - Coluna direita: "Resumo de progresso" (grid 2 colunas com 8 stats)
          - Abaixo: "Recomendado para você" (com refresh) + "Notificações Push"
          ========================================================================= */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Coluna esquerda: Atalhos rápidos (4 cols em lg) */}
        <div className="space-y-3 lg:col-span-4">
          <h2 className="text-base font-black tracking-tight">Atalhos rápidos</h2>
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-4">
            {/* 1. Continuar curso */}
            <Link
              to={
                nextLessonToContinue
                  ? `/comunidade/sala-de-aula?aula=${nextLessonToContinue.id}`
                  : '/comunidade/sala-de-aula'
              }
              className="flex flex-col items-center justify-center rounded-[20px] border border-violet-100/90 bg-white/80 p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow dark:border-violet-900/40 dark:bg-card/80"
            >
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
                <PlayCircle className="h-5 w-5" />
              </div>
              <span className="mt-2 block text-[10px] font-black leading-tight text-foreground">
                Continuar curso
              </span>
            </Link>

            {/* 2. Minha trilha */}
            <Link
              to="/comunidade/sala-de-aula"
              className="flex flex-col items-center justify-center rounded-[20px] border border-violet-100/90 bg-white/80 p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow dark:border-violet-900/40 dark:bg-card/80"
            >
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300">
                <Layers className="h-5 w-5" />
              </div>
              <span className="mt-2 block text-[10px] font-black leading-tight text-foreground">
                Minha trilha
              </span>
            </Link>

            {/* 3. Portfólio (redireciona para sala de aula / conquistas) */}
            <Link
              to="/comunidade/conquistas"
              className="flex flex-col items-center justify-center rounded-[20px] border border-violet-100/90 bg-white/80 p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow dark:border-violet-900/40 dark:bg-card/80"
            >
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Briefcase className="h-5 w-5" />
              </div>
              <span className="mt-2 block text-[10px] font-black leading-tight text-foreground">
                Portfólio
              </span>
            </Link>

            {/* 4. Certificados */}
            <Link
              to="/comunidade/certificados"
              className="flex flex-col items-center justify-center rounded-[20px] border border-violet-100/90 bg-white/80 p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow dark:border-violet-900/40 dark:bg-card/80"
            >
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                <Award className="h-5 w-5" />
              </div>
              <span className="mt-2 block text-[10px] font-black leading-tight text-foreground">
                Certificados
              </span>
            </Link>

            {/* 5. Agenda */}
            <Link
              to="/comunidade/calendario"
              className="flex flex-col items-center justify-center rounded-[20px] border border-violet-100/90 bg-white/80 p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow dark:border-violet-900/40 dark:bg-card/80"
            >
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300">
                <Calendar className="h-5 w-5" />
              </div>
              <span className="mt-2 block text-[10px] font-black leading-tight text-foreground">
                Agenda
              </span>
            </Link>

            {/* 6. Comunidade */}
            <Link
              to="/comunidade/feed"
              className="flex flex-col items-center justify-center rounded-[20px] border border-violet-100/90 bg-white/80 p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow dark:border-violet-900/40 dark:bg-card/80"
            >
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Users className="h-5 w-5" />
              </div>
              <span className="mt-2 block text-[10px] font-black leading-tight text-foreground">
                Comunidade
              </span>
            </Link>

            {/* 7. Pagamentos (gestão se admin, ou tela de matrícula) */}
            <Link
              to={user?.role === 'admin' ? '/gestao' : '/matricula/serpro'}
              className="flex flex-col items-center justify-center rounded-[20px] border border-violet-100/90 bg-white/80 p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow dark:border-violet-900/40 dark:bg-card/80"
            >
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300">
                <CreditCard className="h-5 w-5" />
              </div>
              <span className="mt-2 block text-[10px] font-black leading-tight text-foreground">
                Pagamentos
              </span>
            </Link>

            {/* 8. Suporte (assistente IA) */}
            <Link
              to="/comunidade/assistente"
              className="flex flex-col items-center justify-center rounded-[20px] border border-violet-100/90 bg-white/80 p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow dark:border-violet-900/40 dark:bg-card/80"
            >
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
                <HelpCircle className="h-5 w-5" />
              </div>
              <span className="mt-2 block text-[10px] font-black leading-tight text-foreground">
                Suporte
              </span>
            </Link>
          </div>
        </div>

        {/* Centro: Meus Sites e Recursos (4 cols em lg) */}
        <div className="space-y-3 lg:col-span-4">
          <h2 className="text-base font-black tracking-tight">Meus Sites e Recursos</h2>
          <div className="space-y-3">
            <Link
              to="/comunidade/materiais"
              className="group block rounded-[22px] border border-violet-100/90 bg-white/80 p-4 shadow-sm transition hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/80"
            >
              <div className="flex items-start gap-3.5">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <strong className="block truncate text-xs font-black text-violet-600 dark:text-violet-400">
                      Estudos de caso de 10 minutos
                    </strong>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-violet-600" />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                    Mais de 30 estudos de caso e resumos em PDF para fixar o método Planner 360 em
                    poucos minutos.
                  </p>
                </div>
              </div>
            </Link>

            <Link
              to="/comunidade/sala-de-aula"
              className="group block rounded-[22px] border border-violet-100/90 bg-white/80 p-4 shadow-sm transition hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/80"
            >
              <div className="flex items-start gap-3.5">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300">
                  <Video className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <strong className="block truncate text-xs font-black text-fuchsia-600 dark:text-fuchsia-400">
                      Vídeo-aulas rápidas
                    </strong>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-fuchsia-600" />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                    Conteúdo prático e direto ao ponto para aplicar no dia a dia, com +20 XP por
                    aula.
                  </p>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Coluna direita: Resumo de progresso e Próximas Aulas (4 cols em lg) */}
        <div className="space-y-6 lg:col-span-4">
          {/* Card: Próximas Aulas ao Vivo (Grade das turmas do aluno) */}
          <div className="rounded-[26px] border border-violet-100/90 bg-white/90 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                </span>
                <h2 className="text-base font-black tracking-tight text-foreground">
                  Próximas Aulas ao Vivo
                </h2>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-[11px] font-bold text-violet-600 hover:text-violet-700 hover:bg-violet-50 dark:text-violet-400"
              >
                <Link to="/comunidade/calendario">
                  <CalendarDays className="mr-1 h-3.5 w-3.5" /> Ver agenda completa
                </Link>
              </Button>
            </div>

            {upcomingLiveLessons.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-violet-200 p-5 text-center space-y-2 dark:border-violet-900">
                <Video className="mx-auto h-6 w-6 text-violet-400" />
                <p className="text-xs font-bold text-muted-foreground">
                  Nenhuma aula agendada no momento para suas turmas.
                </p>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="rounded-xl border-violet-200 text-xs font-bold hover:bg-violet-50 dark:border-violet-800"
                >
                  <Link to="/comunidade/sala-de-aula">Ir para Sala de Aula →</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingLiveLessons.slice(0, 3).map((item, idx) => {
                  const isFirst = idx === 0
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
                    : 'Data a definir'

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'group relative rounded-2xl p-3.5 transition border',
                        isFirst
                          ? 'border-violet-300 bg-gradient-to-br from-violet-500/10 via-fuchsia-500/5 to-transparent dark:border-violet-700/60 shadow-sm'
                          : 'border-violet-100/90 bg-background/50 hover:border-violet-300 dark:border-violet-900/40',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400">
                              {item.className}
                            </span>
                            <span className="text-[10px] text-muted-foreground">·</span>
                            <span className="text-[10px] font-medium text-muted-foreground">
                              {item.instructorName || 'Prof. Ronaldo Conectinove'}
                            </span>
                          </div>
                          <strong className="block text-xs font-black text-foreground group-hover:text-violet-600 transition line-clamp-1">
                            {item.title}
                          </strong>
                        </div>

                        {/* Badge de contagem regressiva pulsante se for o mais próximo */}
                        <div className="shrink-0">
                          {isLiveNow ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-2.5 py-0.5 text-[9px] font-black text-white uppercase animate-pulse shadow-sm">
                              <Radio className="h-2.5 w-2.5 animate-spin" /> AO VIVO
                            </span>
                          ) : isFirst ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-2.5 py-0.5 text-[9px] font-black text-white shadow-sm shadow-violet-500/20">
                              <Clock className="h-2.5 w-2.5" /> {countdownText}
                            </span>
                          ) : (
                            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                              {countdownText}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                        <span className="flex items-center gap-1 capitalize">
                          <Calendar className="h-3 w-3 text-violet-500" /> {formattedDate}
                        </span>
                        <Link
                          to="/comunidade/sala-de-aula"
                          className="inline-flex items-center text-[10px] font-black text-violet-600 dark:text-violet-400 hover:underline"
                        >
                          Entrar na sala →
                        </Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <h2 className="text-base font-black tracking-tight">Resumo de progresso</h2>

          {/* Grid de 8 stat-cards (2 colunas) */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Stat 1: Em andamento */}
            <div className="flex items-center justify-between rounded-[20px] border border-violet-100/90 bg-white/80 p-3 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
                <BookOpen className="h-4 w-4" />
              </div>
              <div className="text-right">
                <strong className="block text-lg font-black leading-none">
                  {inProgressLessons.length}
                </strong>
                <small className="text-[10px] font-bold text-muted-foreground">Em andamento</small>
              </div>
            </div>

            {/* Stat 2: Horas na semana */}
            <div className="flex items-center justify-between rounded-[20px] border border-violet-100/90 bg-white/80 p-3 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300">
                <Target className="h-4 w-4" />
              </div>
              <div className="text-right">
                <strong className="block text-lg font-black leading-none">{weeklyHours}h</strong>
                <small className="text-[10px] font-bold text-muted-foreground">
                  Horas na semana
                </small>
              </div>
            </div>

            {/* Stat 3: Sequência atual */}
            <div className="flex items-center justify-between rounded-[20px] border border-violet-100/90 bg-white/80 p-3 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
                <Flame className="h-4 w-4" />
              </div>
              <div className="text-right">
                <strong className="block text-lg font-black leading-none">
                  {user?.streak || 0}d
                </strong>
                <small className="text-[10px] font-bold text-muted-foreground">
                  Sequência atual
                </small>
              </div>
            </div>

            {/* Stat 4: Certificados */}
            <div className="flex items-center justify-between rounded-[20px] border border-violet-100/90 bg-white/80 p-3 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Award className="h-4 w-4" />
              </div>
              <div className="text-right">
                <strong className="block text-lg font-black leading-none">
                  {certificates.length}
                </strong>
                <small className="text-[10px] font-bold text-muted-foreground">Certificados</small>
              </div>
            </div>

            {/* Stat 5: Projetos concluídos */}
            <div className="flex items-center justify-between rounded-[20px] border border-violet-100/90 bg-white/80 p-3 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300">
                <Briefcase className="h-4 w-4" />
              </div>
              <div className="text-right">
                <strong className="block text-lg font-black leading-none">
                  {completedLessons.length}
                </strong>
                <small className="text-[10px] font-bold text-muted-foreground">
                  Aulas concluídas
                </small>
              </div>
            </div>

            {/* Stat 6: Progresso da trilha */}
            <div className="flex flex-col justify-between rounded-[20px] border border-violet-100/90 bg-white/80 p-3 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="flex items-center justify-between">
                <div className="grid h-8 w-8 place-items-center rounded-xl bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300">
                  <Layers className="h-4 w-4" />
                </div>
                <strong className="text-lg font-black leading-none text-violet-600 dark:text-violet-400">
                  {currentTrackStats.pct}%
                </strong>
              </div>
              <div className="mt-2">
                <div className="h-1.5 w-full rounded-full bg-violet-100 dark:bg-violet-950/50 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                    style={{ width: `${currentTrackStats.pct}%` }}
                  />
                </div>
                <small className="mt-1 block text-[9px] font-bold text-muted-foreground text-right">
                  Progresso da trilha
                </small>
              </div>
            </div>

            {/* Stat 7: Meta semanal */}
            <div className="flex flex-col justify-between rounded-[20px] border border-violet-100/90 bg-white/80 p-3 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="flex items-center justify-between">
                <div className="grid h-8 w-8 place-items-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
                  <Target className="h-4 w-4" />
                </div>
                <strong className="text-lg font-black leading-none text-sky-600 dark:text-sky-400">
                  {goalStats.pct}%
                </strong>
              </div>
              <div className="mt-2">
                <div className="h-1.5 w-full rounded-full bg-sky-100 dark:bg-sky-950/50 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-500"
                    style={{ width: `${goalStats.pct}%` }}
                  />
                </div>
                <small className="mt-1 block text-[9px] font-bold text-muted-foreground text-right">
                  Meta semanal
                </small>
              </div>
            </div>

            {/* Stat 8: Nível atual */}
            <div className="flex items-center justify-between rounded-[20px] border border-violet-100/90 bg-white/80 p-3 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300">
                <Trophy className="h-4 w-4" />
              </div>
              <div className="text-right">
                <strong className="block text-base font-black leading-none text-foreground">
                  Lv {user?.level || 1}
                </strong>
                <small className="text-[10px] font-bold text-muted-foreground">
                  {user?.level && user.level >= 5
                    ? 'Avançado'
                    : user?.level && user.level >= 3
                      ? 'Intermediário'
                      : 'Iniciante'}
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Linha abaixo do meio: "Recomendado para você" + "Notificações Push" */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recomendado para você (8 cols em lg) */}
        <div className="space-y-3 lg:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <h2 className="text-base font-black tracking-tight">Recomendado para você</h2>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Sugestões geradas por IA com base nos seus selos, trilhas concluídas e desempenho.
              </p>
            </div>
            <button
              onClick={() => {
                setIsRefreshingRecs(true)
                setTimeout(() => {
                  setRecommendationSeed((v) => v + 1)
                  setIsRefreshingRecs(false)
                  toast.success('Sugestões de IA atualizadas!')
                }, 350)
              }}
              className="grid h-8 w-8 place-items-center rounded-xl border border-violet-100 bg-white/80 text-muted-foreground transition hover:border-violet-300 hover:text-violet-600 dark:border-violet-900/40 dark:bg-card/80"
              title="Recalcular recomendações de IA"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshingRecs ? 'animate-spin text-violet-600' : ''}`}
              />
            </button>
          </div>

          <div className="space-y-3">
            {personalizedCards.map((rec) => (
              <Link
                key={rec.title}
                to={rec.link}
                className="group block rounded-[22px] border border-violet-100/90 bg-white/80 p-4 shadow-sm transition hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/80"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <strong className="text-sm font-black text-foreground group-hover:text-violet-600 transition">
                        {rec.title}
                      </strong>
                      <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                        {rec.match}% match
                      </span>
                    </div>
                    <span className="block text-[11px] font-bold text-muted-foreground">
                      {rec.category}
                    </span>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-violet-600" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {rec.description}
                </p>
              </Link>
            ))}
          </div>
        </div>

        {/* Notificações Push (4 cols em lg) */}
        <div className="space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <h2 className="text-base font-black tracking-tight">Notificações Push</h2>
            </div>
            {pushEnabled ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" /> Ativado
              </span>
            ) : (
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-black text-muted-foreground">
                Inativo
              </span>
            )}
          </div>

          <div className="rounded-[22px] border border-violet-100/90 bg-white/80 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/80 space-y-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Receba alertas no navegador sobre aulas ao vivo, fórum da comunidade, metas da semana
              e lembretes de estudo.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {pushEnabled ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleTogglePush(false)}
                    className="rounded-xl text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-900"
                  >
                    Desativar
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => void handleTogglePush(true)}
                    className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-xs font-black text-white hover:opacity-95"
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Re-inscrever
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  onClick={() => void handleTogglePush(true)}
                  className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-xs font-black text-white hover:opacity-95"
                >
                  <Bell className="mr-1.5 h-3.5 w-3.5" /> Ativar Notificações
                </Button>
              )}
            </div>

            {pushEnabled && (
              <div className="pt-2 border-t border-violet-100 dark:border-violet-900/40">
                <button
                  onClick={handleTestPush}
                  className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-400"
                >
                  Testar agora →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          SEÇÃO 3 (SCREENSHOT 3): COLUNAS INFERIORES
          - Coluna esquerda: Perfil do aluno + "Meus Tópicos"
          - Centro: Estado de atividade ("Você não tem nenhuma atividade...") + "Modelo de Capacidade"
          - Coluna direita: "Minha assinatura" (Plano Conectinove) + "Comunidade" (posts em destaque)
          ========================================================================= */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Coluna esquerda: Perfil + Meus Tópicos (4 cols em lg) */}
        <div className="space-y-6 lg:col-span-4">
          {/* Card Perfil do aluno */}
          <div className="overflow-hidden rounded-[26px] border border-violet-100/90 bg-white/80 shadow-sm dark:border-violet-900/40 dark:bg-card/80">
            {/* Header com gradiente */}
            <div className="h-20 bg-gradient-to-r from-violet-400/50 via-purple-300/40 to-pink-300/50 dark:from-violet-950/60 dark:via-purple-950/50 dark:to-pink-950/50" />

            <div className="px-5 pb-5">
              <div className="-mt-10 mb-3 flex items-end justify-between">
                <div className="ring-4 ring-white dark:ring-background rounded-2xl overflow-hidden shadow">
                  <MemberAvatar user={user} size="lg" />
                </div>
                <Link
                  to="/comunidade/minha-conta?secao=perfil"
                  className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-violet-600"
                >
                  ✏️ editar
                </Link>
              </div>

              <h3 className="text-base font-black text-foreground">{user?.name || 'Aluno'}</h3>
              <span className="block text-xs font-bold text-violet-600 dark:text-violet-400">
                {activeEnrollment ? 'Aluno SERPRÓ Conectinove' : 'Estudante Conectinove'}
              </span>

              {user?.bio && (
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                  {user.bio}
                </p>
              )}

              <div className="mt-4 pt-3 border-t border-violet-100 dark:border-violet-900/40">
                <Link
                  to="/comunidade/minha-conta"
                  className="inline-flex items-center text-xs font-bold text-muted-foreground hover:text-violet-600"
                >
                  minha conta →
                </Link>
              </div>
            </div>
          </div>

          {/* Card Meus Tópicos */}
          <div className="rounded-[26px] border border-violet-100/90 bg-white/80 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-foreground">Meus Tópicos</h3>
              </div>
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 uppercase">
                SEGUINDO {allStudentTopics.length} TÓPICOS
              </span>
            </div>

            {/* Chips de tópicos */}
            <div className="space-y-1.5 pt-1">
              {displayedTopics.map((topic) => (
                <div
                  key={topic}
                  className="rounded-xl border border-violet-100/90 bg-background/50 px-3.5 py-2 text-xs font-bold text-foreground/90 transition hover:border-violet-300 dark:border-violet-900/40"
                >
                  {topic}
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-col gap-2">
              {allStudentTopics.length > 5 && (
                <button
                  onClick={() => setShowAllTopics((v) => !v)}
                  className="flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-violet-600"
                >
                  {showAllTopics ? (
                    <>
                      Mostrar menos <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Mostrar mais ({allStudentTopics.length - 5}){' '}
                      <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              )}
              <Link
                to="/comunidade/sala-de-aula"
                className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-400"
              >
                Ver todos os tópicos →
              </Link>
            </div>
          </div>
        </div>

        {/* Centro: Atividade + Modelo de Capacidade (4 cols em lg) */}
        <div className="space-y-6 lg:col-span-4">
          {/* Card Estado de atividade */}
          <div className="rounded-[26px] border border-violet-100/90 bg-white/80 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/80 text-center space-y-4">
            <div>
              <strong className="block text-sm font-black text-foreground">
                {isFreshStudent
                  ? 'Você não tem nenhuma atividade para exibir.'
                  : 'Sua atividade recente na comunidade'}
              </strong>
              <p className="mt-1 text-xs text-muted-foreground">
                {isFreshStudent
                  ? 'Aqui estão algumas maneiras de começar sua rotina:'
                  : 'Continue acelerando seus estudos com as ações recomendadas:'}
              </p>
            </div>

            {/* 3 cards de ação inicial */}
            <div className="grid grid-cols-3 gap-2">
              {/* Card 1: Faça um curso */}
              <Link
                to="/comunidade/sala-de-aula"
                className="group flex flex-col items-center justify-center rounded-2xl border border-violet-100/80 bg-background/50 p-2.5 text-center transition hover:border-violet-300 hover:shadow-sm dark:border-violet-900/40"
              >
                <div className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300 group-hover:scale-110 transition">
                  <BookOpen className="h-4 w-4" />
                </div>
                <span className="mt-2 block text-[10px] font-black leading-tight text-foreground">
                  Faça um curso
                </span>
              </Link>

              {/* Card 2: Obtenha uma Certificação */}
              <Link
                to="/comunidade/certificados"
                className="group flex flex-col items-center justify-center rounded-2xl border border-violet-100/80 bg-background/50 p-2.5 text-center transition hover:border-violet-300 hover:shadow-sm dark:border-violet-900/40"
              >
                <div className="grid h-8 w-8 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300 group-hover:scale-110 transition">
                  <Award className="h-4 w-4" />
                </div>
                <span className="mt-2 block text-[10px] font-black leading-tight text-foreground">
                  Obtenha uma Certificação
                </span>
              </Link>

              {/* Card 3: Participar da Comunidade */}
              <Link
                to="/comunidade/feed"
                className="group flex flex-col items-center justify-center rounded-2xl border border-violet-100/80 bg-background/50 p-2.5 text-center transition hover:border-violet-300 hover:shadow-sm dark:border-violet-900/40"
              >
                <div className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300 group-hover:scale-110 transition">
                  <Users className="h-4 w-4" />
                </div>
                <span className="mt-2 block text-[10px] font-black leading-tight text-foreground">
                  Participar da Comunidade
                </span>
              </Link>
            </div>
          </div>

          {/* Card Modelo de Capacidade */}
          <div className="rounded-[26px] border border-violet-100/90 bg-white/80 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/80 space-y-4">
            <h3 className="text-sm font-black text-foreground">Modelo de Capacidade</h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Card 1: Faça a Autoavaliação */}
              <Link
                to="/comunidade/simulado"
                className="group block rounded-2xl border border-violet-100/80 bg-background/50 p-3.5 transition hover:border-violet-300 hover:shadow-sm dark:border-violet-900/40"
              >
                <div className="mb-2 grid h-7 w-7 place-items-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
                  <FileCheck className="h-4 w-4" />
                </div>
                <strong className="block text-xs font-black text-foreground">
                  Faça a Autoavaliação
                </strong>
                <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                  Comece medindo suas habilidades e conhecimentos atuais.
                </p>
                <span className="mt-3 inline-flex items-center text-[10px] font-black text-violet-600 dark:text-violet-400 group-hover:underline">
                  Comece a Avaliação →
                </span>
              </Link>

              {/* Card 2: Meu Caminho de Aprendizagem */}
              <Link
                to="/comunidade/metas"
                className="group block rounded-2xl border border-violet-100/80 bg-background/50 p-3.5 transition hover:border-violet-300 hover:shadow-sm dark:border-violet-900/40"
              >
                <div className="mb-2 grid h-7 w-7 place-items-center rounded-lg bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300">
                  <Layers className="h-4 w-4" />
                </div>
                <strong className="block text-xs font-black text-foreground">
                  Meu Plano de Aprendizagem
                </strong>
                <p className="mt-1 text-[11px] text-muted-foreground">{goalStats.pct}% concluído</p>
                <span className="mt-3 inline-flex items-center text-[10px] font-black text-violet-600 dark:text-violet-400 group-hover:underline">
                  Comece →
                </span>
              </Link>
            </div>

            <div className="text-center pt-2">
              <Link
                to="/comunidade/metas"
                className="text-xs font-bold text-muted-foreground hover:text-violet-600 transition"
              >
                Visualizar Modelo de Capacidade →
              </Link>
            </div>
          </div>
        </div>

        {/* Coluna direita: Minha assinatura + Comunidade (4 cols em lg) */}
        <div className="space-y-6 lg:col-span-4">
          {/* Card Minha assinatura */}
          <div className="rounded-[26px] border border-violet-100/90 bg-white/80 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <h3 className="text-sm font-black text-foreground">Minha assinatura</h3>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <strong className="text-sm font-black text-foreground">
                  {activeEnrollment
                    ? activeEnrollment.expand?.course?.title ||
                      'Curso SERPRÓ — Tecnologia, Métodos & Carreira Pública'
                    : 'Plano Conectinove'}
                </strong>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 uppercase">
                  EFETIVO
                </span>
              </div>
              {activeEnrollment && (
                <div className="rounded-xl bg-violet-50/70 p-2 text-[11px] font-bold text-violet-800 dark:bg-violet-950/30 dark:text-violet-300">
                  <span>Código de Acesso: </span>
                  <code className="font-mono text-xs">{activeEnrollment.access_code}</code>
                </div>
              )}
              <span className="block text-[10px] font-bold text-muted-foreground">
                {activeEnrollment?.paid_at
                  ? `PAGO EM: ${new Date(activeEnrollment.paid_at).toLocaleDateString('pt-BR')} · VIGÊNCIA ATÉ 2027`
                  : 'VIGÊNCIA: 08/09/2026 - 08/09/2027'}
              </span>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {activeEnrollment
                  ? 'Sua matrícula oficial no curso SERPRÓ está ativa com acesso liberado às aulas ao vivo, materiais em PDF e certificação.'
                  : 'Aproveite todas as ferramentas e recursos exclusivos para membros e acelere sua carreira.'}
              </p>
            </div>

            <div className="pt-2 border-t border-violet-100 dark:border-violet-900/40 flex items-center justify-between">
              <Link
                to="/comunidade/minha-conta?secao=assinatura"
                className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-400"
              >
                minha assinatura →
              </Link>
              {activeEnrollment && (
                <Link
                  to={`/aluno/${activeEnrollment.access_code}`}
                  className="text-xs font-bold text-muted-foreground hover:text-violet-600"
                >
                  Portal do Aluno →
                </Link>
              )}
            </div>
          </div>

          {/* Card Comunidade */}
          <div className="rounded-[26px] border border-violet-100/90 bg-white/80 p-5 shadow-sm dark:border-violet-900/40 dark:bg-card/80 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <h3 className="text-sm font-black text-foreground">Comunidade</h3>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              Participe das últimas discussões da comunidade — compartilhe suas ideias, faça
              perguntas e ofereça sua experiência hoje mesmo!
            </p>

            {/* 2 posts em destaque */}
            <div className="space-y-2.5 pt-1">
              {communityPosts.slice(0, 2).map((post) => {
                const authorName = (post.expand as any)?.author?.name || 'Membro da Comunidade'
                return (
                  <Link
                    key={post.id}
                    to="/comunidade/feed"
                    className="block rounded-2xl border border-violet-100/80 bg-background/50 p-3.5 transition hover:border-violet-300 hover:shadow-sm dark:border-violet-900/40"
                  >
                    <strong className="block text-xs font-black text-violet-600 line-clamp-1 dark:text-violet-400">
                      {post.content.length > 50 ? post.content.slice(0, 50) + '...' : post.content}
                    </strong>
                    <span className="mt-1 block text-[10px] text-muted-foreground">
                      Por: {authorName} · {new Date(post.created).toLocaleDateString('pt-BR')}
                    </span>
                    <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                      {post.content}
                    </p>
                  </Link>
                )
              })}

              {communityPosts.length === 0 && (
                <div className="rounded-2xl border border-dashed border-violet-200 p-4 text-center text-xs text-muted-foreground dark:border-violet-900">
                  Nenhuma postagem recente. Seja o primeiro a publicar no feed!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

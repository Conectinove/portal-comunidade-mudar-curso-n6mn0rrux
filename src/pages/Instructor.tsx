import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Users,
  GraduationCap,
  BookOpen,
  ClipboardList,
  Sparkles,
  Layers,
  FileDown,
  UserCheck,
  Radio,
  ArrowRight,
  ExternalLink,
  Clock,
  CheckCircle2,
  AlertCircle,
  Calendar,
  MessageSquare,
  Search,
  Filter,
  RefreshCw,
  Home,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { AccessDenied } from '@/components/common/AccessDenied'
import { RoleBadge } from '@/components/common/RoleBadge'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface CourseClassItem {
  id: string
  name: string
  course: string
  teacher: string
  schedule_days?: string
  schedule_start_time?: string
  schedule_end_time?: string
  status?: string
  is_live?: boolean
  current_lesson_id?: string
  expand?: {
    course?: {
      id: string
      title: string
      slug: string
      accent_color?: string
    }
    teacher?: {
      id: string
      name: string
      email: string
    }
  }
  // Estatísticas calculadas
  studentsCount?: number
  lessonsCount?: number
  completedLessonsCount?: number
  avgProgress?: number
}

interface LessonSubmissionItem {
  id: string
  assignment_id: string
  user: string
  course_slug?: string
  module_id?: string
  lesson_id?: string
  submission_text?: string
  attachment_url?: string
  status: 'enviado' | 'avaliado' | 'pendente_ajuste'
  feedback?: string
  score?: number
  created: string
  updated: string
  expand?: {
    user?: {
      id: string
      name: string
      email: string
      avatar?: string
    }
  }
}

interface CourseItem {
  id: string
  title: string
  slug: string
  accent_color?: string
}

export default function Instructor() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const perms = getUserPermissions(user)

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [classes, setClasses] = useState<CourseClassItem[]>([])
  const [submissions, setSubmissions] = useState<LessonSubmissionItem[]>([])
  const [courses, setCourses] = useState<CourseItem[]>([])
  const [totalPublishedLessons, setTotalPublishedLessons] = useState(0)

  // Filtros e busca
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<'todos' | 'ativas' | 'ao_vivo'>('todos')
  const [submissionFilter, setSubmissionFilter] = useState<
    'todas' | 'enviado' | 'avaliado' | 'pendente_ajuste'
  >('todas')

  // Modal de Avaliação de Entrega
  const [selectedSubmission, setSelectedSubmission] = useState<LessonSubmissionItem | null>(null)
  const [feedbackText, setFeedbackText] = useState('')
  const [scoreValue, setScoreValue] = useState<number>(100)
  const [newStatus, setNewStatus] = useState<'avaliado' | 'pendente_ajuste'>('avaliado')
  const [savingFeedback, setSavingFeedback] = useState(false)

  // Busca e consolidação de dados escopados ao instrutor logado
  const loadInstructorData = async () => {
    if (!user) return
    try {
      // 1. Cursos
      const coursesRes = await pb.collection('courses').getFullList<CourseItem>({
        fields: 'id,title,slug,accent_color',
        sort: 'title',
        requestKey: null,
      })
      setCourses(coursesRes)

      const coursesMap = new Map<string, CourseItem>()
      coursesRes.forEach((c) => coursesMap.set(c.id, c))

      // 2. Turmas:
      // Se professor: filtrar por teacher = user.id. Se não achar turmas vinculadas pelo id
      // e for admin_master, carregar todas as turmas para que o admin visualize o painel.
      // Caso seja professor e não tenha turmas com seu teacher_id, traz apenas as atribuídas a ele.
      let classesList: CourseClassItem[] = []
      if (perms.isAdminMaster) {
        // Admin Master vê as turmas com expand de curso e professor
        classesList = await pb.collection('course_classes').getFullList<CourseClassItem>({
          expand: 'course,teacher',
          sort: '-created',
          requestKey: null,
        })
      } else {
        // Professor escopado: turmas onde teacher = user.id
        classesList = await pb.collection('course_classes').getFullList<CourseClassItem>({
          filter: `teacher = "${user.id}"`,
          expand: 'course,teacher',
          sort: '-created',
          requestKey: null,
        })
      }

      const classIds = classesList.map((c) => c.id)

      // 3. Matrículas das turmas do professor (para contagem de alunos reais)
      const enrollmentsRes = await pb.collection('enrollments').getFullList({
        fields: 'id,class,student,payment_status',
        requestKey: null,
      })

      // 4. Aulas das turmas (class_lessons)
      const classLessonsRes = await pb.collection('class_lessons').getFullList({
        fields: 'id,class,status',
        requestKey: null,
      })

      // 5. Total de aulas publicadas
      let publishedLessonsCount = 0
      if (classIds.length > 0) {
        const matchingLessons = classLessonsRes.filter((l) => classIds.includes((l as any).class))
        publishedLessonsCount = matchingLessons.length
      } else {
        // Fallback para aulas no catálogo geral caso não tenha turmas
        const allLessonsRes = await pb.collection('classroom_lessons').getList(1, 1, {
          filter: 'published = true',
          requestKey: null,
        })
        publishedLessonsCount = allLessonsRes.totalItems || 0
      }
      setTotalPublishedLessons(publishedLessonsCount)

      // Calcula agregados por turma
      const enrichedClasses = classesList.map((c) => {
        const classEnrollments = enrollmentsRes.filter((e) => (e as any).class === c.id)
        const classLessons = classLessonsRes.filter((l) => (l as any).class === c.id)
        const completed = classLessons.filter((l) => (l as any).status === 'concluida').length
        const totalL = classLessons.length
        const progress = totalL > 0 ? Math.round((completed / totalL) * 100) : 0

        return {
          ...c,
          studentsCount: classEnrollments.length,
          lessonsCount: totalL,
          completedLessonsCount: completed,
          avgProgress: progress,
        }
      })
      setClasses(enrichedClasses)

      // 6. Entregas de atividades (lesson_submissions)
      // Carrega com expand de user
      const subsRes = await pb
        .collection('lesson_submissions')
        .getList<LessonSubmissionItem>(1, 20, {
          expand: 'user',
          sort: '-created',
          requestKey: null,
        })
      setSubmissions(subsRes.items || [])
    } catch (err) {
      console.error('[Instructor] Erro ao carregar dados do instrutor:', err)
      toast.error('Erro ao sincronizar informações do painel.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    if (!authLoading && user && (perms.isProfessor || perms.isAdminMaster)) {
      void loadInstructorData()
    } else if (!authLoading) {
      setLoading(false)
    }
  }, [authLoading, user])

  const handleRefresh = () => {
    setRefreshing(true)
    void loadInstructorData()
  }

  // Filtragem de turmas
  const filteredClasses = useMemo(() => {
    return classes.filter((c) => {
      const matchesSearch =
        searchTerm === '' ||
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.expand?.course?.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.schedule_days?.toLowerCase().includes(searchTerm.toLowerCase())

      if (!matchesSearch) return false

      if (filterStatus === 'ativas') return c.status === 'ativa'
      if (filterStatus === 'ao_vivo') return Boolean(c.is_live)
      return true
    })
  }, [classes, searchTerm, filterStatus])

  // Filtragem de entregas
  const filteredSubmissions = useMemo(() => {
    return submissions.filter((sub) => {
      if (submissionFilter === 'todas') return true
      return sub.status === submissionFilter
    })
  }, [submissions, submissionFilter])

  // Métricas agregadas de resumo
  const metrics = useMemo(() => {
    const totalTurmas = classes.length
    const totalAlunos = classes.reduce((sum, c) => sum + (c.studentsCount || 0), 0)
    const aulasPublicadas = totalPublishedLessons
    const pendentes = submissions.filter((s) => s.status === 'enviado').length
    const turmasAoVivo = classes.filter((c) => c.is_live).length

    return {
      totalTurmas,
      totalAlunos,
      aulasPublicadas,
      pendentes,
      turmasAoVivo,
    }
  }, [classes, totalPublishedLessons, submissions])

  // Submissão do feedback
  const handleSaveFeedback = async () => {
    if (!selectedSubmission) return
    setSavingFeedback(true)
    try {
      const updated = await pb
        .collection('lesson_submissions')
        .update<LessonSubmissionItem>(selectedSubmission.id, {
          status: newStatus,
          feedback: feedbackText,
          score: Number(scoreValue) || 0,
        })
      toast.success(
        newStatus === 'avaliado'
          ? 'Avaliação registrada com sucesso!'
          : 'Status alterado para pendente de ajuste.',
      )
      setSubmissions((prev) =>
        prev.map((s) => (s.id === selectedSubmission.id ? { ...s, ...updated } : s)),
      )
      setSelectedSubmission(null)
    } catch (err) {
      console.error('Erro ao salvar avaliação:', err)
      toast.error('Não foi possível salvar o feedback da entrega.')
    } finally {
      setSavingFeedback(false)
    }
  }

  const openFeedbackModal = (sub: LessonSubmissionItem) => {
    setSelectedSubmission(sub)
    setFeedbackText(sub.feedback || '')
    setScoreValue(sub.score ?? 100)
    setNewStatus(sub.status === 'avaliado' ? 'avaliado' : 'avaliado')
  }

  // Guarda de autenticação e papel: apenas professor e admin_master
  if (authLoading || loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 space-y-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
        <p className="text-sm font-bold text-muted-foreground animate-pulse">
          Carregando o Painel do Instrutor...
        </p>
      </div>
    )
  }

  if (!user || (!perms.isProfessor && !perms.isAdminMaster)) {
    return (
      <AccessDenied
        title="Acesso Restrito a Instrutores"
        description="Esta página é exclusiva para professores e coordenadores acadêmicos da Comunidade MudarCurso. Seu papel atual não possui permissão de instrutor."
        requiredRole="professor"
        allowedRoles={['professor', 'admin_master']}
        backUrl="/gestao"
        backLabel="Voltar para a Gestão"
        actionLabel="Ir para a Comunidade"
        actionUrl="/comunidade"
        icon="👨‍🏫"
      />
    )
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      {/* ============================================================== */}
      {/* 1. HEADER DO PAINEL DO INSTRUTOR COM IDENTIDADE VIOLETA/ROSA   */}
      {/* ============================================================== */}
      <div className="relative overflow-hidden rounded-[28px] border border-violet-100/90 bg-gradient-to-r from-white via-violet-50/40 to-pink-50/40 p-5 sm:p-7 shadow-sm backdrop-blur-md dark:border-violet-900/50 dark:bg-card/90">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-gradient-to-br from-violet-600/15 via-pink-500/15 to-transparent blur-3xl" />

        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 via-[#9436ea] to-pink-500 text-white shadow-lg shadow-violet-500/25">
              <GraduationCap className="h-7 w-7" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-white shadow-xs">
                  <Sparkles className="h-3 w-3" /> Painel do Instrutor
                </span>
                <RoleBadge user={user} size="sm" />
                {metrics.turmasAoVivo > 0 && (
                  <Badge className="bg-red-500 text-white text-[10px] font-black uppercase animate-pulse">
                    🔴 {metrics.turmasAoVivo} Turma{metrics.turmasAoVivo > 1 ? 's' : ''} Ao Vivo
                  </Badge>
                )}
              </div>

              <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                Olá, Professor {user?.name?.split(' ')[0] || 'Docente'}!
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Acompanhe suas turmas, alunos matriculados, chamadas de presença e avaliação de
                atividades.
              </p>
            </div>
          </div>

          {/* Botões de Ação do Header */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
              className="h-10 rounded-2xl border-violet-200 dark:border-violet-800 text-xs font-bold gap-1.5 hover:bg-violet-50 dark:hover:bg-violet-950/40"
              title="Atualizar dados agora"
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5 text-violet-600', refreshing && 'animate-spin')}
              />
              <span>Atualizar</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              asChild
              className="h-10 rounded-2xl border-violet-200 dark:border-violet-800 text-xs font-bold gap-1.5 hover:bg-violet-50 dark:hover:bg-violet-950/40"
            >
              <Link to="/comunidade">
                <Home className="h-3.5 w-3.5 text-violet-600" />
                <span>Comunidade</span>
              </Link>
            </Button>

            <Button
              type="button"
              size="sm"
              asChild
              className="h-10 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white hover:opacity-95 text-xs font-black gap-1.5 shadow-md shadow-violet-500/20 px-4"
            >
              <Link to="/gestao">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Gestão Completa</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. CARDS-RESUMO COM DADOS REAIS DO BANCO                      */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Minhas Turmas */}
        <div className="relative overflow-hidden rounded-3xl border border-violet-100 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-violet-900/40 dark:bg-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              Minhas Turmas
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
              <BookOpen className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-foreground">{metrics.totalTurmas}</span>
            <span className="text-xs font-bold text-muted-foreground">
              {metrics.totalTurmas === 1 ? 'turma ativa' : 'turmas ativas'}
            </span>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-violet-600 dark:text-violet-400">
            <span>Escopo pedagógico atribuído</span>
          </div>
        </div>

        {/* Total de Alunos */}
        <div className="relative overflow-hidden rounded-3xl border border-violet-100 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-violet-900/40 dark:bg-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              Total de Alunos
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pink-100 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-foreground">{metrics.totalAlunos}</span>
            <span className="text-xs font-bold text-muted-foreground">alunos matriculados</span>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-pink-600 dark:text-pink-400">
            <span>Matrículas vinculadas às turmas</span>
          </div>
        </div>

        {/* Aulas Publicadas */}
        <div className="relative overflow-hidden rounded-3xl border border-violet-100 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-violet-900/40 dark:bg-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              Aulas Publicadas
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <GraduationCap className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-foreground">{metrics.aulasPublicadas}</span>
            <span className="text-xs font-bold text-muted-foreground">conteúdos na grade</span>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
            <span>Aulas e transmissões preparadas</span>
          </div>
        </div>

        {/* Entregas Pendentes */}
        <div className="relative overflow-hidden rounded-3xl border border-violet-100 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-violet-900/40 dark:bg-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              Entregas Pendentes
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
              <ClipboardList className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-foreground">{metrics.pendentes}</span>
            <span className="text-xs font-bold text-muted-foreground">aguardando correção</span>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
            <span>
              {submissions.length} envio{submissions.length === 1 ? '' : 's'} no total
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. ACESSO RÁPIDO (GRID DE ATALHOS PEDAGÓGICOS)                */}
      {/* ============================================================== */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-pink-500" />
            <h2 className="text-lg font-black text-foreground">Acesso Rápido às Ferramentas</h2>
          </div>
          <span className="text-xs text-muted-foreground font-semibold">
            Módulos integrados da Gestão Conectinove
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Chamada & Presença */}
          <Link
            to="/gestao?tab=presenca"
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-b from-white to-violet-50/20 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card dark:hover:border-violet-700"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 transition-transform group-hover:scale-105 dark:bg-emerald-950/50 dark:text-emerald-300">
                <UserCheck className="h-6 w-6" />
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-emerald-600" />
            </div>
            <div className="mt-4">
              <h3 className="font-black text-sm text-foreground group-hover:text-emerald-600 transition">
                Chamada & Presença
              </h3>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                Frequência diária dos alunos, status presente/falta e justificativas.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-border/50 text-[11px] font-black text-emerald-600 flex items-center gap-1">
              Abrir Chamada <ArrowRight className="h-3 w-3" />
            </div>
          </Link>

          {/* Simulados & Quizzes */}
          <Link
            to="/gestao?tab=comunidade-simulados"
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-b from-white to-violet-50/20 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card dark:hover:border-violet-700"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-100 text-purple-700 transition-transform group-hover:scale-105 dark:bg-purple-950/50 dark:text-purple-300">
                <Layers className="h-6 w-6" />
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-purple-600" />
            </div>
            <div className="mt-4">
              <h3 className="font-black text-sm text-foreground group-hover:text-purple-600 transition">
                Simulados & Quizzes
              </h3>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                Banco de questões, desafios com XP e relatórios de aproveitamento.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-border/50 text-[11px] font-black text-purple-600 flex items-center gap-1">
              Gerenciar Questões <ArrowRight className="h-3 w-3" />
            </div>
          </Link>

          {/* Materiais de Apoio */}
          <Link
            to="/gestao?tab=materiais"
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-b from-white to-violet-50/20 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card dark:hover:border-violet-700"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 transition-transform group-hover:scale-105 dark:bg-blue-950/50 dark:text-blue-300">
                <FileDown className="h-6 w-6" />
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-blue-600" />
            </div>
            <div className="mt-4">
              <h3 className="font-black text-sm text-foreground group-hover:text-blue-600 transition">
                Materiais de Apoio
              </h3>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                Envio e repositório de apostilas, listas de exercícios e PDFs das aulas.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-border/50 text-[11px] font-black text-blue-600 flex items-center gap-1">
              Ver Repositório <ArrowRight className="h-3 w-3" />
            </div>
          </Link>

          {/* MagicAuthor */}
          <Link
            to="/gestao?tab=magic-author"
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-pink-100 bg-gradient-to-b from-white to-pink-50/20 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-md dark:border-pink-900/40 dark:bg-card dark:hover:border-pink-700"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white transition-transform group-hover:scale-105 shadow-xs">
                <Sparkles className="h-6 w-6" />
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-pink-600" />
            </div>
            <div className="mt-4">
              <h3 className="font-black text-sm text-foreground group-hover:text-pink-600 transition">
                MagicAuthor (Aulas IA)
              </h3>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                Criador interativo de aulas com blocos, mídias e inteligência artificial.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-border/50 text-[11px] font-black text-pink-600 flex items-center gap-1">
              Criar com MagicAuthor <ArrowRight className="h-3 w-3" />
            </div>
          </Link>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 4. LISTA DE TURMAS DO INSTRUTOR COM DETALHES E AÇÕES          */}
      {/* ============================================================== */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-foreground flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-violet-600" />
              Turmas do Instrutor ({filteredClasses.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Acompanhe o cronograma, número de alunos e faça a chamada em tempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Campo de Busca */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por turma, curso ou dia..."
                className="h-9 w-60 rounded-xl pl-8 text-xs font-bold"
              />
            </div>

            {/* Filtro de Status */}
            <div className="flex items-center gap-1 rounded-xl bg-violet-100/60 p-1 dark:bg-white/5">
              <button
                type="button"
                onClick={() => setFilterStatus('todos')}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-bold transition',
                  filterStatus === 'todos'
                    ? 'bg-white text-violet-700 shadow-2xs dark:bg-card dark:text-violet-300'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Todas
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('ativas')}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-bold transition',
                  filterStatus === 'ativas'
                    ? 'bg-white text-violet-700 shadow-2xs dark:bg-card dark:text-violet-300'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Ativas
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('ao_vivo')}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-bold transition',
                  filterStatus === 'ao_vivo'
                    ? 'bg-white text-red-600 shadow-2xs dark:bg-card dark:text-red-400'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Ao Vivo
              </button>
            </div>
          </div>
        </div>

        {/* Lista de Turmas ou Estado Vazio */}
        {filteredClasses.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-violet-200 bg-violet-50/40 p-8 text-center dark:border-violet-900/60 dark:bg-white/[0.02]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
              <BookOpen className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-base font-black text-foreground">
              Você ainda não tem turmas atribuídas
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
              {classes.length === 0
                ? 'Nenhuma turma foi vinculada ao seu usuário como professor até o momento. Acesse a gestão completa para criar ou atribuir turmas.'
                : 'Nenhuma turma corresponde aos filtros aplicados.'}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {classes.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('')
                    setFilterStatus('todos')
                  }}
                  className="rounded-2xl text-xs font-bold"
                >
                  Limpar Filtros
                </Button>
              )}
              <Button
                size="sm"
                asChild
                className="gradient-button rounded-2xl text-xs font-black shadow-sm"
              >
                <Link to="/gestao">
                  <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                  Ver gestão completa
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredClasses.map((item) => {
              const courseTitle =
                item.expand?.course?.title ||
                courses.find((c) => c.id === item.course)?.title ||
                'Curso Regular'
              const courseAccent = item.expand?.course?.accent_color || '#8b5cf6'

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-3xl border border-violet-100 bg-white p-5 shadow-sm transition hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card"
                >
                  <div className="space-y-3">
                    {/* Header da Turma */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className="inline-block rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white truncate max-w-[200px]"
                          style={{ backgroundColor: courseAccent }}
                        >
                          {courseTitle}
                        </span>
                        <h3 className="mt-1 text-base font-black text-foreground leading-snug truncate">
                          {item.name}
                        </h3>
                      </div>

                      {item.is_live && (
                        <Badge className="bg-red-500 text-white text-[10px] font-black uppercase animate-pulse shrink-0">
                          AO VIVO
                        </Badge>
                      )}
                    </div>

                    {/* Horários e Dias */}
                    <div className="rounded-2xl bg-violet-50/60 p-3 text-xs space-y-1.5 dark:bg-white/[0.03]">
                      <div className="flex items-center gap-2 text-muted-foreground font-semibold">
                        <Calendar className="h-3.5 w-3.5 text-violet-600 shrink-0" />
                        <span className="truncate">
                          {item.schedule_days || 'Dias flexíveis / EAD'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground font-semibold">
                        <Clock className="h-3.5 w-3.5 text-pink-500 shrink-0" />
                        <span>
                          {item.schedule_start_time || '19:00'} às{' '}
                          {item.schedule_end_time || '21:00'}
                        </span>
                      </div>
                    </div>

                    {/* Estatísticas de Alunos e Aulas */}
                    <div className="grid grid-cols-2 gap-2 pt-1 text-center">
                      <div className="rounded-2xl border border-border/60 p-2">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                          Alunos
                        </span>
                        <strong className="text-base font-black text-foreground">
                          {item.studentsCount ?? 0}
                        </strong>
                      </div>
                      <div className="rounded-2xl border border-border/60 p-2">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                          Progresso Médio
                        </span>
                        <strong className="text-base font-black text-emerald-600">
                          {item.avgProgress ?? 0}%
                        </strong>
                      </div>
                    </div>

                    {/* Barra de Progresso Curricular */}
                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                        <span>Aulas da turma</span>
                        <span>
                          {item.completedLessonsCount || 0} / {item.lessonsCount || 0} concluídas
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-white/10">
                        <div
                          className="h-full bg-gradient-to-r from-violet-600 to-pink-500 transition-all duration-300"
                          style={{ width: `${item.avgProgress || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Ações da Turma: Chamada e Abrir Aulas */}
                  <div className="mt-5 pt-3 border-t border-border/60 flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      asChild
                      className="flex-1 rounded-2xl text-xs font-black gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                    >
                      <Link to={`/gestao?tab=presenca&turma=${item.id}`}>
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Chamada</span>
                      </Link>
                    </Button>

                    <Button
                      size="sm"
                      asChild
                      className="flex-1 rounded-2xl bg-violet-600 text-white hover:bg-violet-700 text-xs font-black gap-1.5 shadow-xs"
                    >
                      <Link to={`/gestao?tab=turmas&turma=${item.id}`}>
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Abrir Aulas</span>
                      </Link>
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* 5. LISTA DE ÚLTIMAS ENTREGAS COM AVALIAÇÃO EM MODAL           */}
      {/* ============================================================== */}
      <div className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-foreground flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-amber-500" />
              Últimas Entregas de Alunos ({filteredSubmissions.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Atividades e respostas enviadas pelos estudantes nos blocos interativos das aulas.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-violet-100/60 p-1 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setSubmissionFilter('todas')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-bold transition',
                submissionFilter === 'todas'
                  ? 'bg-white text-violet-700 shadow-2xs dark:bg-card dark:text-violet-300'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setSubmissionFilter('enviado')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-bold transition',
                submissionFilter === 'enviado'
                  ? 'bg-white text-amber-700 shadow-2xs dark:bg-card dark:text-amber-300'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Pendentes
            </button>
            <button
              type="button"
              onClick={() => setSubmissionFilter('avaliado')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-bold transition',
                submissionFilter === 'avaliado'
                  ? 'bg-white text-emerald-700 shadow-2xs dark:bg-card dark:text-emerald-300'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Avaliadas
            </button>
            <button
              type="button"
              onClick={() => setSubmissionFilter('pendente_ajuste')}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-bold transition',
                submissionFilter === 'pendente_ajuste'
                  ? 'bg-white text-rose-700 shadow-2xs dark:bg-card dark:text-rose-300'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Em Ajuste
            </button>
          </div>
        </div>

        {filteredSubmissions.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-violet-200 bg-white/50 p-6 text-center text-xs text-muted-foreground dark:border-violet-900/60 dark:bg-card/50">
            Nenhuma entrega encontrada para o filtro selecionado.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredSubmissions.map((sub) => {
              const studentName = sub.expand?.user?.name || 'Aluno'
              const studentEmail = sub.expand?.user?.email || 'aluno@conectinove.com.br'
              const dateFormatted = new Date(sub.created).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })

              const statusBadge =
                sub.status === 'enviado' ? (
                  <Badge className="bg-amber-500 text-white text-[10px] font-black uppercase">
                    Pendente
                  </Badge>
                ) : sub.status === 'avaliado' ? (
                  <Badge className="bg-emerald-600 text-white text-[10px] font-black uppercase">
                    Nota: {sub.score ?? 100}
                  </Badge>
                ) : (
                  <Badge className="bg-rose-500 text-white text-[10px] font-black uppercase">
                    Reajuste
                  </Badge>
                )

              return (
                <div
                  key={sub.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-violet-100 bg-white p-4 shadow-sm transition hover:border-violet-300 dark:border-violet-900/40 dark:bg-card"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <MemberAvatar user={sub.expand?.user as any} size="sm" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-black text-foreground truncate">
                          {studentName}
                        </strong>
                        {statusBadge}
                        <span className="text-[11px] text-muted-foreground">· {dateFormatted}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {studentEmail} {sub.course_slug ? `· Curso: ${sub.course_slug}` : ''}
                      </p>
                      {sub.submission_text && (
                        <p className="mt-2 rounded-xl bg-violet-50/70 p-2.5 text-xs text-foreground/90 font-medium line-clamp-2 dark:bg-white/[0.03]">
                          "{sub.submission_text}"
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {sub.attachment_url && (
                      <Button
                        size="sm"
                        variant="outline"
                        asChild
                        className="rounded-xl text-xs font-bold gap-1"
                      >
                        <a href={sub.attachment_url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3 w-3" />
                          <span>Anexo</span>
                        </a>
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={() => openFeedbackModal(sub)}
                      className={cn(
                        'rounded-xl text-xs font-black gap-1',
                        sub.status === 'enviado'
                          ? 'gradient-button'
                          : 'border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-white/5',
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{sub.status === 'enviado' ? 'Avaliar' : 'Editar Nota'}</span>
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* 6. MODAL DE AVALIAÇÃO DE ENTREGA                              */}
      {/* ============================================================== */}
      <Dialog
        open={Boolean(selectedSubmission)}
        onOpenChange={(open) => !open && setSelectedSubmission(null)}
      >
        <DialogContent className="max-w-lg rounded-3xl border-violet-100 dark:border-violet-900">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground">
              Avaliar Entrega do Aluno
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {selectedSubmission?.expand?.user?.name || 'Aluno'} · Submissão ID:{' '}
              <span className="font-mono">{selectedSubmission?.id}</span>
            </DialogDescription>
          </DialogHeader>

          {selectedSubmission && (
            <div className="space-y-4 py-2 text-xs">
              {/* Resposta do Aluno */}
              <div className="rounded-2xl bg-violet-50/70 p-3.5 dark:bg-white/[0.03] space-y-1">
                <span className="font-extrabold text-[11px] uppercase tracking-wider text-muted-foreground block">
                  Conteúdo enviado:
                </span>
                <p className="text-foreground text-xs whitespace-pre-wrap leading-relaxed">
                  {selectedSubmission.submission_text || 'Sem texto anexado.'}
                </p>
                {selectedSubmission.attachment_url && (
                  <div className="pt-2">
                    <a
                      href={selectedSubmission.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-black text-violet-600 underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Visualizar anexo enviado
                    </a>
                  </div>
                )}
              </div>

              {/* Status e Nota */}
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 block font-bold text-muted-foreground">
                  <span>Status da Avaliação:</span>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as any)}
                    className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value="avaliado">Aprovado / Avaliado</option>
                    <option value="pendente_ajuste">Pendente de Ajuste</option>
                  </select>
                </label>

                <label className="space-y-1 block font-bold text-muted-foreground">
                  <span>Nota (0 a 100):</span>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={scoreValue}
                    onChange={(e) => setScoreValue(Number(e.target.value))}
                    className="h-10 rounded-2xl font-bold"
                  />
                </label>
              </div>

              {/* Feedback pedagógico */}
              <label className="space-y-1 block font-bold text-muted-foreground">
                <span>Feedback do Professor para o Aluno:</span>
                <Textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Escreva orientações, elogios ou pontos de melhoria para o estudante..."
                  className="rounded-2xl min-h-[90px] text-xs font-normal"
                />
              </label>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedSubmission(null)}
              className="rounded-2xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleSaveFeedback}
              disabled={savingFeedback}
              className="gradient-button rounded-2xl text-xs font-black"
            >
              {savingFeedback ? 'Salvando...' : 'Salvar Avaliação'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

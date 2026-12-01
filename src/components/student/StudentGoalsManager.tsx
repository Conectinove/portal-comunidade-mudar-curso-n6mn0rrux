import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Target,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  Sparkles,
  Trophy,
  Flame,
  BookOpen,
  Keyboard,
  MessageSquare,
  TrendingUp,
  Award,
  Download,
  Calendar,
} from 'lucide-react'
import {
  downloadIcsFile,
  convertGoalsToIcsEvents,
  convertSingleGoalToIcsEvent,
  type CalendarExportEvent,
} from '@/utils/icsExporter'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { getStudentPerformance } from '@/services/studentPerformanceService'
import { listUserLessonProgress } from '@/services/community'
import {
  dispatchGoalCreated,
  dispatchGoalAchieved,
} from '@/services/studentGoalNotificationService'
import {
  calculateStudentCompetencies,
  type StudentCompetencyItem,
} from '@/services/studentCompetencyService'

export type TargetMetric =
  | 'aulas_concluidas'
  | 'minutos_digitacao'
  | 'posts'
  | 'ofensiva'
  | 'competencia'
  | 'projeto'
  | 'personalizada'

export interface StudentGoalItem {
  id: string
  student: string
  goal_id?: string
  title?: string
  description: string
  type: 'aprendizagem' | 'aplicacao' | 'portfolio' | 'carreira' | 'frequencia'
  target_metric?: TargetMetric | string
  target_value?: number
  current_value?: number
  due_date?: string
  status: 'planejada' | 'em_andamento' | 'concluida' | 'atrasada' | 'cancelada'
  criteria?: string
  evidence_text?: string
  evidence_url?: string
  completed_at?: string
  created?: string
  updated?: string
}

const METRIC_OPTIONS: Array<{
  value: TargetMetric
  label: string
  icon: typeof BookOpen
  unit: string
  defaultTarget: number
}> = [
  {
    value: 'projeto',
    label: 'Projeto Prático / Documento (Editor ou Portfólio)',
    icon: Award,
    unit: 'projetos',
    defaultTarget: 1,
  },
  {
    value: 'competencia',
    label: 'Competência do Radar (Desempenho Real)',
    icon: TrendingUp,
    unit: '%',
    defaultTarget: 80,
  },
  {
    value: 'aulas_concluidas',
    label: 'Aulas Concluídas',
    icon: BookOpen,
    unit: 'aulas',
    defaultTarget: 10,
  },
  {
    value: 'minutos_digitacao',
    label: 'Minutos de Digitação (Lab)',
    icon: Keyboard,
    unit: 'minutos',
    defaultTarget: 60,
  },
  {
    value: 'posts',
    label: 'Publicações no Feed / Fórum',
    icon: MessageSquare,
    unit: 'posts',
    defaultTarget: 5,
  },
  {
    value: 'ofensiva',
    label: 'Ofensiva de Estudos',
    icon: Flame,
    unit: 'dias',
    defaultTarget: 7,
  },
  {
    value: 'personalizada',
    label: 'Meta Personalizada (Progresso Manual)',
    icon: Target,
    unit: 'pontos',
    defaultTarget: 100,
  },
]

export function StudentGoalsManager() {
  const { user } = useAuth()
  const { toast } = useToast()

  const [goals, setGoals] = useState<StudentGoalItem[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [filterStatus, setFilterStatus] = useState<'todas' | 'em_andamento' | 'concluida'>('todas')

  // Métricas do estado real do aluno para cálculo automático
  const [realMetrics, setRealMetrics] = useState<{
    completedLessons: number
    typingMinutes: number
    postsCount: number
    streakDays: number
    projectsCount: number
  }>({
    completedLessons: 0,
    typingMinutes: 0,
    postsCount: 0,
    streakDays: 0,
    projectsCount: 0,
  })

  // Competências reais calculadas
  const [competencies, setCompetencies] = useState<StudentCompetencyItem[]>([])
  const [selectedCompetencyId, setSelectedCompetencyId] = useState<string>('teorico')

  // Modal de Criar / Editar
  const [modalOpen, setModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<StudentGoalItem | null>(null)
  const [saving, setSaving] = useState(false)

  // Formulário
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [metric, setMetric] = useState<TargetMetric>('competencia')
  const [targetValue, setTargetValue] = useState<number>(80)
  const [currentValue, setCurrentValue] = useState<number>(0)
  const [dueDate, setDueDate] = useState('')
  const [goalType, setGoalType] = useState<
    'aprendizagem' | 'aplicacao' | 'portfolio' | 'carreira' | 'frequencia'
  >('aprendizagem')

  // Carrega métricas e competências reais do usuário
  const loadRealMetrics = useCallback(async () => {
    if (!user?.id) return
    try {
      const [perf, progressList, portfolioItems, lessonSubmissions] = await Promise.all([
        getStudentPerformance(user.id).catch(() => null),
        listUserLessonProgress().catch(() => []),
        // portfolio_items não tem author/user — filtra via relation portfolio → portfolios.user
        pb
          .collection('portfolio_items')
          .getFullList({
            filter: `portfolio.user = "${user.id}"`,
            requestKey: null,
          })
          .catch(() => []),
        // campo real é `user` (lesson_submissions) — filtro `student` dava 400
        pb
          .collection('lesson_submissions')
          .getFullList({
            filter: `user = "${user.id}"`,
            requestKey: null,
          })
          .catch(() => []),
      ])

      const completedLessons = Array.isArray(progressList)
        ? progressList.filter((p) => p.status === 'concluida').length
        : perf?.completedLessonsCount || 0

      const typingMinutes = perf?.typingMinutesPracticed || 0
      const postsCount = perf?.communityEngagement?.feedPosts || 0
      const streakDays = perf?.streak || user.streak || 0
      const projectsCount = (portfolioItems?.length || 0) + (lessonSubmissions?.length || 0)

      setRealMetrics({
        completedLessons,
        typingMinutes,
        postsCount,
        streakDays,
        projectsCount,
      })

      // Calcula radar de competências reais
      const compReport = await calculateStudentCompetencies(user.id, perf, progressList)
      setCompetencies(compReport.competencies)
      if (compReport.competencies.length > 0 && !selectedCompetencyId) {
        setSelectedCompetencyId(compReport.competencies[0].id)
      }
    } catch (err) {
      console.warn('Erro ao carregar métricas reais do aluno:', err)
    }
  }, [user?.id, user?.streak, selectedCompetencyId])

  // Carrega metas da coleção student_goals
  const loadGoals = useCallback(async () => {
    if (!user?.id) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const records = await pb.collection('student_goals').getFullList<StudentGoalItem>({
        filter: `student = "${user.id}"`,
        sort: '-created',
        requestKey: null,
      })
      // Metas semanais (target_metric "semanal_*") têm painel próprio: não entram nesta lista
      setGoals(records.filter((r) => !String(r.target_metric || '').startsWith('semanal_')))
    } catch (err) {
      console.warn('Erro ao carregar metas da coleção student_goals:', err)
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    void loadRealMetrics()
    void loadGoals()
  }, [loadRealMetrics, loadGoals])

  // Resolve o valor atual de uma meta baseado no estado real, competência ou manual
  const resolveCurrentValue = useCallback(
    (goal: StudentGoalItem): number => {
      const rawMetric = String(goal.target_metric || '')
      if (rawMetric.startsWith('competencia:') || rawMetric === 'competencia') {
        const compId = rawMetric.includes(':') ? rawMetric.split(':')[1] : goal.criteria
        const found = competencies.find((c) => c.id === compId)
        if (found) return found.level
        return Number(goal.current_value) || 0
      }
      if (rawMetric === 'aulas_concluidas') return realMetrics.completedLessons
      if (rawMetric === 'minutos_digitacao') return realMetrics.typingMinutes
      if (rawMetric === 'posts') return realMetrics.postsCount
      if (rawMetric === 'ofensiva') return realMetrics.streakDays
      if (rawMetric === 'projeto') {
        // Se a meta tiver um current_value explícito gravado maior que o real, usa o maior
        return Math.max(realMetrics.projectsCount, Number(goal.current_value) || 0)
      }
      // Fallback para current_value registrado
      return Number(goal.current_value) || 0
    },
    [realMetrics, competencies],
  )

  // Abertura do Modal de Criação
  const handleOpenCreate = () => {
    setEditingGoal(null)
    setTitle('')
    setDescription('')
    setMetric('competencia')
    const firstComp = competencies[0]
    if (firstComp) {
      setSelectedCompetencyId(firstComp.id)
      setTargetValue(Math.min(100, Math.max(firstComp.level + 15, 80)))
      setCurrentValue(firstComp.level)
      setTitle(`Dominar ${firstComp.name} (${Math.min(100, Math.max(firstComp.level + 15, 80))}%)`)
    } else {
      setTargetValue(80)
      setCurrentValue(0)
    }
    setGoalType('aprendizagem')

    const in30Days = new Date()
    in30Days.setDate(in30Days.getDate() + 30)
    setDueDate(in30Days.toISOString().slice(0, 10))
    setModalOpen(true)
  }

  // Abertura do Modal de Edição
  const handleOpenEdit = (goal: StudentGoalItem) => {
    setEditingGoal(goal)
    setTitle(goal.title || goal.description || '')
    setDescription(goal.description || '')

    const rawMetric = String(goal.target_metric || '')
    if (rawMetric.startsWith('competencia:') || rawMetric === 'competencia') {
      setMetric('competencia')
      const compId = rawMetric.includes(':') ? rawMetric.split(':')[1] : goal.criteria || 'teorico'
      setSelectedCompetencyId(compId)
    } else {
      setMetric((goal.target_metric as TargetMetric) || 'aulas_concluidas')
    }

    setTargetValue(Number(goal.target_value) || 10)
    setCurrentValue(Number(goal.current_value) || resolveCurrentValue(goal))
    setGoalType(goal.type || 'aprendizagem')
    setDueDate(goal.due_date ? goal.due_date.slice(0, 10) : '')
    setModalOpen(true)
  }

  // Quando o usuário muda a competência selecionada no modal
  const handleCompetencySelect = (compId: string) => {
    setSelectedCompetencyId(compId)
    const comp = competencies.find((c) => c.id === compId)
    if (comp) {
      setCurrentValue(comp.level)
      const nextTarget = Math.min(100, Math.max(comp.level + 15, 80))
      setTargetValue(nextTarget)
      if (!title || title.startsWith('Dominar ')) {
        setTitle(`Dominar ${comp.name} (${nextTarget}%)`)
      }
    }
  }

  // Salvar (Criar ou Atualizar)
  const handleSaveGoal = async () => {
    if (!user?.id) return
    const cleanTitle = title.trim() || description.trim()
    if (!cleanTitle) {
      toast({
        title: 'Título obrigatório',
        description: 'Dê um nome ou objetivo para sua meta.',
        variant: 'destructive',
      })
      return
    }

    if (targetValue <= 0) {
      toast({
        title: 'Valor alvo inválido',
        description: 'Informe um valor alvo maior que zero.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      let finalMetricString: string = metric
      let autoCurrent = currentValue

      if (metric === 'competencia') {
        finalMetricString = `competencia:${selectedCompetencyId}`
        const comp = competencies.find((c) => c.id === selectedCompetencyId)
        autoCurrent = comp?.level || 0
      } else if (metric === 'personalizada') {
        autoCurrent = currentValue
      } else {
        autoCurrent = resolveCurrentValue({ target_metric: metric } as any)
      }

      const payload: Record<string, any> = {
        student: user.id,
        title: cleanTitle,
        description: description.trim() || cleanTitle,
        type: goalType,
        target_metric: finalMetricString,
        target_value: Number(targetValue),
        current_value: Number(autoCurrent),
        criteria: metric === 'competencia' ? selectedCompetencyId : undefined,
        due_date: dueDate ? new Date(`${dueDate}T23:59:59`).toISOString() : undefined,
        origin: 'aluno',
      }

      if (editingGoal) {
        const updated = await pb
          .collection('student_goals')
          .update<StudentGoalItem>(editingGoal.id, payload)
        setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)))
        toast({
          title: 'Meta atualizada! 🎯',
          description: 'Suas alterações foram salvas com sucesso.',
        })
      } else {
        payload.goal_id = `goal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
        payload.status = autoCurrent >= targetValue ? 'concluida' : 'em_andamento'
        if (payload.status === 'concluida') {
          payload.completed_at = new Date().toISOString()
        }

        const created = await pb.collection('student_goals').create<StudentGoalItem>(payload)
        setGoals((prev) => [created, ...prev])

        // Dispara notificação multicanal (portal, e-mail transacional, navegador, whatsapp)
        void dispatchGoalCreated(user.id, cleanTitle, user.email, user.name)
        if (payload.status === 'concluida') {
          void dispatchGoalAchieved(user.id, cleanTitle, user.email, user.name)
        }

        toast({
          title: 'Meta criada com sucesso! 🚀',
          description: 'Acompanhe seu progresso diário nesta tela.',
        })
      }

      setModalOpen(false)
    } catch (err: any) {
      console.error('Erro ao salvar meta:', err)
      toast({
        title: 'Erro ao salvar meta',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // Marcar como concluída manualmente
  const handleToggleCompleted = async (goal: StudentGoalItem) => {
    if (!user?.id) return
    const isNowCompleted = goal.status !== 'concluida'
    const newStatus = isNowCompleted ? 'concluida' : 'em_andamento'
    const completedAt = isNowCompleted ? new Date().toISOString() : ''

    try {
      const updated = await pb.collection('student_goals').update<StudentGoalItem>(goal.id, {
        status: newStatus,
        completed_at: completedAt,
      })
      setGoals((prev) => prev.map((g) => (g.id === updated.id ? updated : g)))

      if (isNowCompleted) {
        void dispatchGoalAchieved(user.id, goal.title || goal.description, user.email, user.name)
        toast({
          title: 'Parabéns pela conquista! 🏆',
          description: `Você concluiu a meta "${goal.title || goal.description}".`,
        })
      } else {
        toast({
          title: 'Meta reaberta',
          description: 'A meta voltou para o status em andamento.',
        })
      }
    } catch (err: any) {
      toast({
        title: 'Erro ao atualizar meta',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    }
  }

  // Excluir meta
  const handleDeleteGoal = async (goalId: string) => {
    try {
      await pb.collection('student_goals').delete(goalId)
      setGoals((prev) => prev.filter((g) => g.id !== goalId))
      toast({
        title: 'Meta removida',
        description: 'A meta foi excluída com sucesso.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir meta',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    }
  }

  // Exportar prazos de metas em arquivo .ics universal
  const handleExportAllGoalsIcs = () => {
    const events = convertGoalsToIcsEvents(goals)
    if (events.length === 0) {
      toast({
        title: 'Nenhum prazo encontrado',
        description: 'Cadastre metas com data limite para poder exportá-las para a agenda.',
      })
      return
    }
    downloadIcsFile(events, 'metas-de-estudo-mudarcurso.ics')
    toast({
      title: 'Calendário exportado!',
      description: `${events.length} prazo(s) exportado(s) em formato .ics. Abra o arquivo para adicioná-los à sua agenda.`,
    })
  }

  const handleExportSingleGoalIcs = (goal: StudentGoalItem) => {
    const event = convertSingleGoalToIcsEvent(goal)
    if (!event) {
      toast({
        title: 'Meta sem prazo definido',
        description: 'Defina uma data limite na meta para poder exportá-la para o calendário.',
        variant: 'destructive',
      })
      return
    }
    const safeTitle = (goal.title || goal.description || 'meta')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .slice(0, 30)
    downloadIcsFile([event], `meta-${safeTitle}.ics`)
    toast({
      title: 'Meta exportada!',
      description: 'Arquivo .ics baixado. Abra para sincronizar com seu calendário favorito.',
    })
  }

  // Filtragem
  const filteredGoals = useMemo(() => {
    if (filterStatus === 'todas') return goals
    if (filterStatus === 'concluida') return goals.filter((g) => g.status === 'concluida')
    return goals.filter((g) => g.status !== 'concluida')
  }, [goals, filterStatus])

  // Contadores
  const activeCount = goals.filter((g) => g.status !== 'concluida').length
  const completedCount = goals.filter((g) => g.status === 'concluida').length

  const activeCompForModal = competencies.find((c) => c.id === selectedCompetencyId)

  return (
    <section
      aria-label="Minhas Metas de Estudo"
      className="rounded-3xl border border-violet-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-6"
    >
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-violet-100 dark:border-zinc-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              <Target className="h-5 w-5" />
            </span>
            <h3 className="font-display font-black text-xl text-zinc-900 dark:text-white">
              Metas e Objetivos do Aluno
            </h3>
            <Badge className="bg-violet-600 text-white font-bold text-xs">
              {goals.length} {goals.length === 1 ? 'meta' : 'metas'}
            </Badge>
          </div>
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Defina metas por competência do seu radar ou métricas dinâmicas com cálculo automático
            de progresso a partir do seu desempenho real.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={handleExportAllGoalsIcs}
            className="border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-violet-300 font-bold text-xs h-9 rounded-xl"
            title="Exportar todos os prazos de metas em arquivo .ics universal"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Exportar Prazos (.ics)
          </Button>

          <Button
            onClick={handleOpenCreate}
            className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-9 rounded-xl shadow-xs shadow-violet-500/20"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Nova Meta
          </Button>
        </div>
      </div>

      {/* Mini KPIs de Metas */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-violet-100 bg-violet-50/40 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <span className="text-[11px] font-bold text-zinc-500">Total de Metas</span>
          <p className="text-lg font-black text-zinc-900 dark:text-white mt-0.5">{goals.length}</p>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400">
            Em Andamento
          </span>
          <p className="text-lg font-black text-amber-900 dark:text-amber-300 mt-0.5">
            {activeCount}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
            Concluídas
          </span>
          <p className="text-lg font-black text-emerald-900 dark:text-emerald-300 mt-0.5">
            {completedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400">
            Taxa de Conclusão
          </span>
          <p className="text-lg font-black text-indigo-900 dark:text-indigo-300 mt-0.5">
            {goals.length > 0 ? Math.round((completedCount / goals.length) * 100) : 0}%
          </p>
        </div>
      </div>

      {/* Filtros de Status */}
      <div className="flex items-center gap-1.5 p-1 bg-violet-50/60 dark:bg-zinc-800/60 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setFilterStatus('todas')}
          className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
            filterStatus === 'todas'
              ? 'bg-white text-violet-700 shadow-2xs dark:bg-zinc-900 dark:text-white'
              : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
          }`}
        >
          Todas ({goals.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus('em_andamento')}
          className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
            filterStatus === 'em_andamento'
              ? 'bg-white text-violet-700 shadow-2xs dark:bg-zinc-900 dark:text-white'
              : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
          }`}
        >
          Ativas ({activeCount})
        </button>
        <button
          type="button"
          onClick={() => setFilterStatus('concluida')}
          className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
            filterStatus === 'concluida'
              ? 'bg-white text-violet-700 shadow-2xs dark:bg-zinc-900 dark:text-white'
              : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
          }`}
        >
          Concluídas ({completedCount})
        </button>
      </div>

      {/* Lista de Metas */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl bg-violet-50" />
          <Skeleton className="h-24 w-full rounded-2xl bg-violet-50" />
          <Skeleton className="h-24 w-full rounded-2xl bg-violet-50" />
        </div>
      ) : filteredGoals.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/30 p-8 text-center dark:border-zinc-700 dark:bg-zinc-900/40">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center mb-3">
            <Trophy className="h-6 w-6" />
          </div>
          <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white">
            Nenhuma meta encontrada neste filtro
          </h4>
          <p className="text-xs text-zinc-500 max-w-md mx-auto mt-1 mb-4 leading-relaxed">
            Estabeleça uma meta de estudos para acompanhar seu progresso diário, acumular pontos e
            manter o foco até conquistar sua certificação!
          </p>
          <Button
            onClick={handleOpenCreate}
            size="sm"
            className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Criar Minha Primeira Meta
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGoals.map((goal) => {
            const isCompleted = goal.status === 'concluida'
            const current = resolveCurrentValue(goal)
            const target = Number(goal.target_value) || 1
            const percent = Math.min(100, Math.round((current / target) * 100))

            const rawMetric = String(goal.target_metric || '')
            const isCompetencyGoal =
              rawMetric.startsWith('competencia:') || rawMetric === 'competencia'

            let label = 'Meta Personalizada'
            let unit = 'un'
            let IconComp = Target

            if (isCompetencyGoal) {
              const compId = rawMetric.includes(':') ? rawMetric.split(':')[1] : goal.criteria
              const found = competencies.find((c) => c.id === compId)
              label = found ? `Competência: ${found.name}` : 'Competência do Radar'
              unit = '%'
              IconComp = TrendingUp
            } else {
              const opt = METRIC_OPTIONS.find((m) => m.value === goal.target_metric)
              if (opt) {
                label = opt.label
                unit = opt.unit
                IconComp = opt.icon
              }
            }

            const formattedDeadline = goal.due_date
              ? new Date(goal.due_date).toLocaleDateString('pt-BR')
              : null

            return (
              <div
                key={goal.id}
                className={`rounded-2xl border p-4.5 transition-all flex flex-col justify-between space-y-4 ${
                  isCompleted
                    ? 'border-emerald-200/90 bg-emerald-50/30 dark:border-emerald-950 dark:bg-emerald-950/10'
                    : 'border-violet-100 bg-white hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-900 shadow-2xs'
                }`}
              >
                <div className="space-y-3">
                  {/* Cabeçalho do Card */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isCompleted
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                        }`}
                      >
                        <IconComp className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white line-clamp-1">
                          {goal.title || goal.description}
                        </h4>
                        <span className="text-[11px] font-semibold text-zinc-500 line-clamp-1">
                          {label}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isCompleted ? (
                        <Badge className="bg-emerald-600 text-white font-bold text-[10px] inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Concluída
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-violet-300 text-violet-700 dark:text-violet-400 font-bold text-[10px]"
                        >
                          {percent}%
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Descrição se houver */}
                  {goal.description && goal.description !== goal.title && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
                      {goal.description}
                    </p>
                  )}

                  {/* Barra de Progresso Real */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-zinc-500">Progresso calculado</span>
                      <span className="text-zinc-900 dark:text-white">
                        {current} / {target} {unit}
                      </span>
                    </div>
                    <Progress value={percent} className="h-2 bg-violet-100 dark:bg-zinc-800" />
                  </div>
                </div>

                {/* Rodapé do Card com Prazos e Ações */}
                <div className="flex items-center justify-between pt-2 border-t border-violet-50 dark:border-zinc-800/80 text-[11px]">
                  <div className="flex items-center gap-1.5 text-zinc-500 font-semibold">
                    <Clock className="h-3.5 w-3.5 text-violet-500" />
                    <span>{formattedDeadline ? `Prazo: ${formattedDeadline}` : 'Sem prazo'}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleCompleted(goal)}
                      className={`h-7 px-2 text-xs font-bold rounded-lg ${
                        isCompleted
                          ? 'text-zinc-500 hover:text-zinc-700'
                          : 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400'
                      }`}
                      title={isCompleted ? 'Reabrir meta' : 'Marcar como concluída'}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      {isCompleted ? 'Reabrir' : 'Concluir'}
                    </Button>

                    {goal.due_date && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleExportSingleGoalIcs(goal)}
                        className="h-7 w-7 p-0 text-zinc-500 hover:text-violet-700 rounded-lg"
                        title="Exportar prazo desta meta em .ics"
                        aria-label="Exportar prazo em .ics"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenEdit(goal)}
                      className="h-7 w-7 p-0 text-zinc-500 hover:text-violet-700 rounded-lg"
                      title="Editar meta"
                      aria-label="Editar meta"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteGoal(goal.id)}
                      className="h-7 w-7 p-0 text-zinc-400 hover:text-rose-600 rounded-lg"
                      title="Excluir meta"
                      aria-label="Excluir meta"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal de Criação / Edição de Metas */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="font-display font-black text-lg text-zinc-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-600" />
              {editingGoal ? 'Editar Meta de Estudos' : 'Nova Meta de Estudos'}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Escolha uma métrica dinâmica ou competência do seu radar para calcular o progresso
              automaticamente a partir do portal.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Título da Meta *
              </Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Dominar Conteúdo Teórico (85%)"
                className="h-9 text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Tipo / Métrica de Acompanhamento *
              </Label>
              <Select
                value={metric}
                onValueChange={(val) => {
                  const m = val as TargetMetric
                  setMetric(m)
                  if (m === 'competencia') {
                    const first = competencies[0]
                    if (first) {
                      setSelectedCompetencyId(first.id)
                      setTargetValue(Math.min(100, Math.max(first.level + 15, 80)))
                      setCurrentValue(first.level)
                    }
                  } else {
                    const opt = METRIC_OPTIONS.find((o) => o.value === m)
                    if (opt) setTargetValue(opt.defaultTarget)
                  }
                }}
              >
                <SelectTrigger className="h-9 text-xs rounded-xl">
                  <SelectValue placeholder="Selecione a métrica" />
                </SelectTrigger>
                <SelectContent>
                  {METRIC_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs font-semibold">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Seletor Dinâmico de Competência do Radar */}
            {metric === 'competencia' && (
              <div className="space-y-2 p-3 rounded-2xl bg-violet-50/60 border border-violet-100 dark:bg-zinc-800/60 dark:border-zinc-700">
                <Label className="text-xs font-bold text-violet-900 dark:text-violet-200">
                  Competência do Radar do Aluno
                </Label>
                <Select value={selectedCompetencyId} onValueChange={handleCompetencySelect}>
                  <SelectTrigger className="h-9 text-xs rounded-xl bg-white dark:bg-zinc-900">
                    <SelectValue placeholder="Selecione a competência" />
                  </SelectTrigger>
                  <SelectContent>
                    {competencies.map((comp) => (
                      <SelectItem key={comp.id} value={comp.id} className="text-xs font-semibold">
                        {comp.name} — Nível atual: {comp.level}%
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {activeCompForModal && (
                  <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-400 pt-1">
                    <span>
                      Nível atual aferido:{' '}
                      <strong className="text-violet-700 dark:text-violet-300 font-bold">
                        {activeCompForModal.level}%
                      </strong>
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      Peso no radar: {activeCompForModal.weight}x
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {metric === 'competencia' ? 'Nível Alvo (% desejado) *' : 'Alvo Desejado *'}
                </Label>
                <Input
                  type="number"
                  min={1}
                  max={metric === 'competencia' ? 100 : undefined}
                  value={targetValue}
                  onChange={(e) => setTargetValue(Math.max(1, Number(e.target.value) || 1))}
                  className="h-9 text-xs rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Data Limite (Prazo)
                </Label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
            </div>

            {metric === 'personalizada' && (
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Valor Atual (Progresso Manual)
                </Label>
                <Input
                  type="number"
                  min={0}
                  value={currentValue}
                  onChange={(e) => setCurrentValue(Math.max(0, Number(e.target.value) || 0))}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Observações ou Detalhes
              </Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Focar no módulo prático e simulados para subir o nível"
                className="h-9 text-xs rounded-xl"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
              className="text-xs font-bold rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleSaveGoal}
              disabled={saving}
              className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl shadow-xs"
            >
              {saving ? 'Salvando...' : editingGoal ? 'Salvar Alterações' : 'Criar Meta'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

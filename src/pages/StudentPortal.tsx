import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  GraduationCap,
  Layers,
  BookOpen,
  Award,
  Users,
  Keyboard,
  SlidersHorizontal,
  Plus,
  Trash2,
  Check,
  Bell,
  Search,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Download,
  TrendingUp,
  CheckCircle2,
  Compass,
  Briefcase,
  Bookmark,
  Trophy,
  FolderKanban,
  FileText,
  User,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Loader2,
  MoveUp,
  MoveDown,
  GripVertical,
  Smartphone,
  ChevronRight as ChevronIcon,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { canAccessAdvancedEdition } from '@/lib/roles'
import { ContinueLearningCard } from '@/components/classroom/ContinueLearningCard'
import { StudentCourseProgressSection } from '@/components/student/StudentCourseProgressSection'

import { StudentWishlistSection } from '@/components/student/StudentWishlistSection'
import {
  getStudentShortcuts,
  updateStudentShortcuts,
  saveMasterShortcuts,
  listStudentReminders,
  createStudentReminder,
  toggleReminderConfirmation,
  deleteStudentReminder,
  DEFAULT_WIDGETS_ORDER,
  type StudentShortcutItem,
  type StudentShortcutsConfig,
  type StudentLessonReminder,
  type StudentWidgetVisibility,
} from '@/services/studentPortal'
import {
  getStudentPortalConfig,
  saveStudentPortalConfig,
  type StudentPortalConfig,
} from '@/services/studentPortalConfigService'
import { StudentPerformanceDashboard } from '@/components/student/StudentPerformanceDashboard'
import {
  GerenciarAtalhosModal,
  renderShortcutIcon,
} from '@/components/student/GerenciarAtalhosModal'
import { EditableInlineText } from '@/components/student/EditableInlineText'
import { StudentNextStepsBlock } from '@/components/student/StudentNextStepsBlock'
import { getStudentPerformance, StudentPerformanceData } from '@/services/studentPerformanceService'
import { StudentAiRecommendationsSection } from '@/components/student/StudentAiRecommendationsSection'
import { StudentProgressVisualDashboard } from '@/components/student/StudentProgressVisualDashboard'
import {
  fetchOfficialCourses,
  fetchUpcomingEvents,
  type PortalOfficialCourse,
  type PortalUpcomingEvent,
} from '@/services/labPortalIntegration'
import {
  StudentOfficialCoursesCard,
  StudentUpcomingEventsCard,
} from '@/components/student/StudentEventsAndCoursesCards'

// Leveza: componentes de abas secundárias e modais carregados sob demanda
// (code-splitting) — não pesam o bundle/primeiro paint da Sala do Aluno.
const StudentJourneyTab = lazy(() => import('@/components/student/StudentJourneyTab'))
const StudentGeneralProgressSection = lazy(() =>
  import('@/components/student/StudentGeneralProgressSection').then((m) => ({
    default: m.StudentGeneralProgressSection,
  })),
)
const StudentPortalEmbeddedSection = lazy(() =>
  import('@/components/student/StudentPortalEmbeddedSection').then((m) => ({
    default: m.StudentPortalEmbeddedSection,
  })),
)
const StudentCompetencyReportCard = lazy(() =>
  import('@/components/student/StudentCompetencyReportCard').then((m) => ({
    default: m.StudentCompetencyReportCard,
  })),
)
const StudentAiPersonalizationPanel = lazy(() =>
  import('@/components/student/StudentAiPersonalizationPanel').then((m) => ({
    default: m.StudentAiPersonalizationPanel,
  })),
)
const EdicaoAvancadaAlunoModal = lazy(() =>
  import('@/components/student/EdicaoAvancadaAlunoModal').then((m) => ({
    default: m.EdicaoAvancadaAlunoModal,
  })),
)

/** Fallback de carregamento para seções carregadas sob demanda (lazy). */
function TabSuspenseFallback() {
  return (
    <div className="space-y-4 py-4" role="status" aria-label="Carregando seção…">
      <Skeleton className="h-8 w-56 bg-violet-100 dark:bg-zinc-800" />
      <SkeletonCardRows rows={3} />
    </div>
  )
}
import { StudentGoalsManager } from '@/components/student/StudentGoalsManager'
import { StudentWeeklyGoalCard } from '@/components/student/StudentWeeklyGoalCard'
import { StudentXpEvolutionChart } from '@/components/student/StudentXpEvolutionChart'
import { StudentDisciplineRecommendations } from '@/components/student/StudentDisciplineRecommendations'
import { StudentClassCalendar } from '@/components/student/StudentClassCalendar'
import { StudentGoogleCalendarPanel } from '@/components/student/StudentGoogleCalendarPanel'
import { Calendar as CalendarCheckIcon } from 'lucide-react'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'

// Itens da barra lateral e menus com os rótulos VERBATIM exigidos:
// "Sala do aluno", "Progresso Geral", "Minha Jornada", "Playbook", "Trilhas",
// "Trilha Adaptativa", "Cursos", "Carreiras", "Recursos Salvos", "Ranking",
// "Portfólio", "Certificados", "Avaliações", "Perfil"
export const STUDENT_PORTAL_MENUS = [
  { id: 'sala-do-aluno', label: 'Sala do aluno', icon: Layers },
  { id: 'progresso-geral', label: 'Progresso Geral', icon: TrendingUp },
  { id: 'metas-do-aluno', label: 'Metas do Aluno', icon: CheckCircle2 },
  { id: 'agenda-google', label: 'Google Agenda', icon: CalendarCheckIcon },
  { id: 'jornada', label: 'Minha Jornada', icon: Compass },
  { id: 'playbook', label: 'Playbook', icon: BookOpen },
  { id: 'trilhas', label: 'Trilhas', icon: Layers },
  { id: 'trilha-adaptativa', label: 'Trilha Adaptativa', icon: Sparkles },
  { id: 'cursos', label: 'Cursos', icon: BookOpen },
  { id: 'carreiras', label: 'Carreiras', icon: Compass },
  { id: 'recursos-salvos', label: 'Recursos Salvos', icon: Bookmark },
  { id: 'ranking', label: 'Ranking', icon: Trophy },
  { id: 'portfolio', label: 'Portfólio', icon: FolderKanban },
  { id: 'certificados', label: 'Certificados', icon: Award },
  { id: 'avaliacoes', label: 'Avaliações', icon: FileText },
  { id: 'perfil', label: 'Perfil', icon: User },
]

interface StudentTrackProgress {
  id: string
  title: string
  category: string
  progress: number
  color: string
  fontFamily: string
  active?: boolean
}

function getTrackVisual(categoryOrTitle: string) {
  const lower = (categoryOrTitle || '').toLowerCase()
  if (lower.includes('marketing') || lower.includes('vendas')) {
    return { color: '#ec4899', fontFamily: 'Poppins, sans-serif', label: 'Marketing' }
  }
  if (
    lower.includes('informática') ||
    lower.includes('informatica') ||
    lower.includes('tecnologia') ||
    lower.includes('excel')
  ) {
    return { color: '#6366f1', fontFamily: 'Inter, sans-serif', label: 'Informática' }
  }
  if (
    lower.includes('redação') ||
    lower.includes('redacao') ||
    lower.includes('enem') ||
    lower.includes('escrita')
  ) {
    return { color: '#f59e0b', fontFamily: 'Lato, sans-serif', label: 'Redação' }
  }
  if (
    lower.includes('concurso') ||
    lower.includes('serpro') ||
    lower.includes('público') ||
    lower.includes('publico')
  ) {
    return { color: '#0ea5e9', fontFamily: 'Montserrat, sans-serif', label: 'Concursos' }
  }
  return { color: '#8b5cf6', fontFamily: 'Quicksand, sans-serif', label: 'Geral' }
}

function getGreeting(firstName: string) {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 12) {
    return {
      title: `Bom dia, ${firstName}!`,
      subtitle: 'Vamos aproveitar o dia de estudo?',
    }
  }
  if (hour >= 12 && hour < 18) {
    return {
      title: `Boa tarde, ${firstName}!`,
      subtitle: 'Pronto para continuar aprendendo?',
    }
  }
  return {
    title: `Boa noite, ${firstName}!`,
    subtitle: 'Hora de avançar mais uma etapa!',
  }
}

/** Data/hora atual no formato brasileiro usado no modal de lembretes. */
function formatDateTimeBR(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function StudentPortal() {
  const { user, loading: authLoading } = useAuth()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const currentTab = searchParams.get('tab') || 'sala-do-aluno'

  const [loading, setLoading] = useState(true)
  const [studentTracks, setStudentTracks] = useState<StudentTrackProgress[]>([])
  const [advancedEditMode, setAdvancedEditMode] = useState(false)
  const [shortcutsConfig, setShortcutsConfig] = useState<StudentShortcutsConfig | null>(null)
  const [portalConfig, setPortalConfig] = useState<StudentPortalConfig | null>(null)
  const [reminders, setReminders] = useState<StudentLessonReminder[]>([])
  const [loadError, setLoadError] = useState(false)

  // Modais de IA e Configuração Master
  const [aiPanelOpen, setAiPanelOpen] = useState(false)
  const [advancedModalOpen, setAdvancedModalOpen] = useState(false)

  // Modal Novo Lembrete
  const [reminderModalOpen, setReminderModalOpen] = useState(false)
  const [reminderTitle, setReminderTitle] = useState('')
  const [reminderDateTime, setReminderDateTime] = useState('') // Preenchida ao abrir o modal com a data real
  const [reminderChannel, setReminderChannel] = useState<'push' | 'email' | 'push_email'>(
    'push_email',
  )
  const [savingReminder, setSavingReminder] = useState(false)

  // Modal Gerenciar Atalhos (Avançado + Admin Master CRUD/Importar)
  const [manageShortcutsModalOpen, setManageShortcutsModalOpen] = useState(false)

  // Drag-and-drop state para widgets na tela
  const [draggedWidgetIndex, setDraggedWidgetIndex] = useState<number | null>(null)
  const [dragOverWidgetIndex, setDragOverWidgetIndex] = useState<number | null>(null)

  // Drag-and-drop state para atalhos no banner
  const [draggedScIndex, setDraggedScIndex] = useState<number | null>(null)
  const [dragOverScIndex, setDragOverScIndex] = useState<number | null>(null)

  // Dados reais adicionais do PocketBase — contadores começam em 0 (nunca número fictício)
  const [tracksCount, setTracksCount] = useState(0)
  const [realCertificatesCount, setRealCertificatesCount] = useState(0)
  const [certificatesLoaded, setCertificatesLoaded] = useState(false)
  const [upcomingLessonsText, setUpcomingLessonsText] = useState(
    'Você está em dia! Explore um novo curso.',
  )
  const [studentPerformance, setStudentPerformance] = useState<StudentPerformanceData | null>(null)
  // Próximos eventos + cursos oficiais (labPortalIntegration): null = carregando, [] = vazio real
  const [upcomingEvents, setUpcomingEvents] = useState<PortalUpcomingEvent[] | null>(null)
  const [officialCourses, setOfficialCourses] = useState<PortalOfficialCourse[] | null>(null)
  // Notificações não lidas — contagem real (0 = sem badge, nunca número fictício)
  const [unreadNotifications, setUnreadNotifications] = useState(0)

  const canEditAdvanced = canAccessAdvancedEdition(user)
  const isAdminMaster = canEditAdvanced
  const studentName = user?.name || user?.email?.split('@')[0] || 'Aluno'
  const firstName = studentName.split(' ')[0]
  const greeting = useMemo(() => getGreeting(firstName), [firstName])

  const userId = user?.id

  useEffect(() => {
    if (!userId) return
    let isMounted = true

    async function loadData() {
      try {
        // Leveza: TODAS as consultas em paralelo (antes: certificados e trilhas
        // encadeavam 2 round-trips extras após o Promise.all inicial).
        // Eventos + cursos oficiais (labPortalIntegration) entram no MESMO Promise.all:
        // cada consulta tem try/catch interno, falha vira [] sem derrubar o card.
        const [sc, rem, pConf, perf, certs, trks, evts, ofCourses, notifs] = await Promise.all([
          getStudentShortcuts(userId),
          listStudentReminders(userId),
          getStudentPortalConfig(),
          getStudentPerformance(userId).catch(() => null),
          pb
            .collection('certificates')
            .getList(1, 1, { filter: `user="${userId}"` })
            .catch(() => null),
          // learning_tracks não tem campo "order" — ordenar por created (400 se 'order')
          pb
            .collection('learning_tracks')
            .getList(1, 10, { sort: '-created', requestKey: null })
            .catch(() => null),
          fetchUpcomingEvents(userId, 4).catch(() => ({ events: [], errors: [] })),
          fetchOfficialCourses(4).catch(() => ({ courses: [], errors: [] })),
          // Contagem REAL de notificações não lidas (falha = 0 → sem badge falsa)
          pb
            .collection('notifications')
            .getList(1, 1, { filter: `user="${userId}" && read=false`, requestKey: null })
            .then((r) => r.totalItems)
            .catch(() => 0),
        ])

        if (!isMounted) return
        setShortcutsConfig(sc)
        setReminders(rem)
        setPortalConfig(pConf)

        if (perf) {
          setStudentPerformance(perf)
          if (perf.totalLessonsCount > 0) {
            const pending = Math.max(0, perf.totalLessonsCount - perf.completedLessonsCount)
            setUpcomingLessonsText(
              pending > 0
                ? `Você tem ${pending} aula(s) pendente(s) no seu cronograma.`
                : 'Parabéns! Todas as aulas do seu cronograma estão concluídas.',
            )
          }
        }

        if (certs) {
          setRealCertificatesCount(certs.totalItems)
          setCertificatesLoaded(true)
        }

        // Contagem e trilhas com progresso real do aluno
        if (trks && trks.totalItems > 0) {
          setTracksCount(trks.totalItems)
          // Progresso REAL por trilha: casa a trilha com o curso de mesmo título
          // na lista de progresso consolidado (courseProgressService); sem inventar %.
          const mappedTracks: StudentTrackProgress[] = trks.items.map((t: any) => {
            const visual = getTrackVisual(t.category || t.title)
            const courseMatch = perf?.coursesProgressList?.find((c) => c.courseTitle === t.title)
            return {
              id: t.id,
              title: t.title || 'Trilha Sem Nome',
              category: t.category || visual.label,
              progress: courseMatch ? courseMatch.progressPercent : 0,
              color: visual.color,
              fontFamily: visual.fontFamily,
              active: courseMatch ? courseMatch.status === 'em_andamento' : false,
            }
          })
          setStudentTracks(mappedTracks)
        } else if (perf?.coursesProgressList?.length) {
          // Sem learning_tracks no banco: deriva as trilhas do progresso real de cursos
          setStudentTracks(
            perf.coursesProgressList.map((c) => {
              const visual = getTrackVisual(c.courseTitle)
              return {
                id: `course-${c.courseId}`,
                title: c.courseTitle,
                category: visual.label,
                progress: c.progressPercent,
                color: visual.color,
                fontFamily: visual.fontFamily,
                active: c.status === 'em_andamento',
              } as StudentTrackProgress
            }),
          )
        } else {
          // Sem trilhas e sem matrícula no banco = vazio real; nunca inventar trilha.
          setStudentTracks([])
        }

        // Eventos + cursos oficiais: resultado real do banco (falha já virou [] acima,
        // então aqui só publica — sem inventar dado e sem derrubar o portal).
        if (isMounted) {
          setUpcomingEvents(evts.events)
          setOfficialCourses(ofCourses.courses)
          setUnreadNotifications(Number(notifs) || 0)
        }
      } catch (err) {
        console.error('Erro ao carregar dados do aluno:', err)
        setLoadError(true)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void loadData()
    return () => {
      isMounted = false
    }
  }, [userId])

  // Navegação INTERNA que não sai da página /aluno (requisito do usuário verbatim)
  const handleTabChange = useCallback(
    (tabId: string) => {
      setSearchParams({ tab: tabId })
    },
    [setSearchParams],
  )

  // Atalhos: toggle visibilidade
  const handleToggleShortcut = async (id: string) => {
    if (!shortcutsConfig) return
    const updated = shortcutsConfig.shortcuts.map((sc) =>
      sc.id === id ? { ...sc, enabled: !sc.enabled } : sc,
    )
    const newConfig = { ...shortcutsConfig, shortcuts: updated }
    setShortcutsConfig(newConfig)
    try {
      await updateStudentShortcuts(shortcutsConfig.id, { shortcuts: updated })
      toast({ title: 'Atalho atualizado!' })
    } catch {
      toast({ title: 'Erro ao salvar atalho', variant: 'destructive' })
    }
  }

  // Atalhos: mover com setas touch subir/descer
  const handleMoveShortcut = async (index: number, direction: 'up' | 'down') => {
    if (!shortcutsConfig) return
    const list = [...shortcutsConfig.shortcuts]
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= list.length) return
    const temp = list[index]
    list[index] = list[targetIdx]
    list[targetIdx] = temp

    const reordered = list.map((item, idx) => ({ ...item, order: idx + 1 }))
    setShortcutsConfig({ ...shortcutsConfig, shortcuts: reordered })
    try {
      await updateStudentShortcuts(shortcutsConfig.id, { shortcuts: reordered })
      toast({ title: 'Ordem salva automaticamente!' })
    } catch {
      toast({ title: 'Erro ao reordenar', variant: 'destructive' })
    }
  }

  // Atalhos: drag and drop nativo no grid/painel
  const handleShortcutDrop = async (dropIndex: number) => {
    if (!shortcutsConfig || draggedScIndex === null || draggedScIndex === dropIndex) {
      setDraggedScIndex(null)
      setDragOverScIndex(null)
      return
    }

    const list = [...shortcutsConfig.shortcuts]
    const [removed] = list.splice(draggedScIndex, 1)
    list.splice(dropIndex, 0, removed)

    const reordered = list.map((item, idx) => ({ ...item, order: idx + 1 }))
    setShortcutsConfig({ ...shortcutsConfig, shortcuts: reordered })
    setDraggedScIndex(null)
    setDragOverScIndex(null)

    try {
      await updateStudentShortcuts(shortcutsConfig.id, { shortcuts: reordered })
      toast({ title: 'Atalho reordenado e salvo automaticamente!' })
    } catch {
      toast({ title: 'Erro ao salvar reordenação', variant: 'destructive' })
    }
  }

  // Widgets: alternar visibilidade com persistência automática no PocketBase
  const handleToggleWidget = async (widgetKey: keyof StudentWidgetVisibility) => {
    if (!shortcutsConfig) return
    const updatedVis = {
      ...shortcutsConfig.widget_visibility,
      [widgetKey]: !shortcutsConfig.widget_visibility[widgetKey],
    }
    setShortcutsConfig({ ...shortcutsConfig, widget_visibility: updatedVis })
    try {
      await updateStudentShortcuts(shortcutsConfig.id, { widget_visibility: updatedVis })
      toast({ title: 'Widget atualizado e salvo automaticamente!' })
    } catch {
      toast({ title: 'Erro ao salvar widget', variant: 'destructive' })
    }
  }

  // Widgets: mover ordem com botões touch subir/descer
  const handleMoveWidget = async (index: number, direction: 'up' | 'down') => {
    if (!shortcutsConfig) return
    const currentOrder = [
      ...(shortcutsConfig.widget_visibility.widgets_order || DEFAULT_WIDGETS_ORDER),
    ]
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= currentOrder.length) return

    const temp = currentOrder[index]
    currentOrder[index] = currentOrder[targetIdx]
    currentOrder[targetIdx] = temp

    const updatedVis: StudentWidgetVisibility = {
      ...shortcutsConfig.widget_visibility,
      widgets_order: currentOrder,
    }
    setShortcutsConfig({ ...shortcutsConfig, widget_visibility: updatedVis })

    try {
      await updateStudentShortcuts(shortcutsConfig.id, { widget_visibility: updatedVis })
      toast({ title: 'Ordem de widgets salva automaticamente!' })
    } catch {
      toast({ title: 'Erro ao salvar ordem dos widgets', variant: 'destructive' })
    }
  }

  // Widgets: drag and drop nativo
  const handleWidgetDrop = async (dropIndex: number) => {
    if (!shortcutsConfig || draggedWidgetIndex === null || draggedWidgetIndex === dropIndex) {
      setDraggedWidgetIndex(null)
      setDragOverWidgetIndex(null)
      return
    }

    const currentOrder = [
      ...(shortcutsConfig.widget_visibility.widgets_order || DEFAULT_WIDGETS_ORDER),
    ]
    const [removed] = currentOrder.splice(draggedWidgetIndex, 1)
    currentOrder.splice(dropIndex, 0, removed)

    const updatedVis: StudentWidgetVisibility = {
      ...shortcutsConfig.widget_visibility,
      widgets_order: currentOrder,
    }
    setShortcutsConfig({ ...shortcutsConfig, widget_visibility: updatedVis })
    setDraggedWidgetIndex(null)
    setDragOverWidgetIndex(null)

    try {
      await updateStudentShortcuts(shortcutsConfig.id, { widget_visibility: updatedVis })
      toast({ title: 'Widgets reordenados e salvos automaticamente!' })
    } catch {
      toast({ title: 'Erro ao salvar reordenação', variant: 'destructive' })
    }
  }

  // Modal Gerenciar Atalhos: callback ao salvar lista
  const handleSaveShortcutsFromModal = async (updatedList: StudentShortcutItem[]) => {
    if (!shortcutsConfig) return
    const newConfig = { ...shortcutsConfig, shortcuts: updatedList }
    setShortcutsConfig(newConfig)
    await updateStudentShortcuts(shortcutsConfig.id, { shortcuts: updatedList })
  }

  const handleSaveMasterShortcutsFromModal = async (masterList: StudentShortcutItem[]) => {
    await saveMasterShortcuts(masterList)
  }

  // Atualização de campos de texto do portalConfig via EditableInlineText
  const handleUpdateText = async (keyPath: string, newValue: string) => {
    if (!portalConfig) return
    const keys = keyPath.split('.')
    const updated = JSON.parse(JSON.stringify(portalConfig))
    let current: any = updated
    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) current[keys[i]] = {}
      current = current[keys[i]]
    }
    current[keys[keys.length - 1]] = newValue
    setPortalConfig(updated)
    try {
      await saveStudentPortalConfig(updated, user?.id)
      toast({ title: 'Texto atualizado e salvo!' })
    } catch {
      toast({ title: 'Erro ao salvar texto', variant: 'destructive' })
    }
  }

  // Lembretes
  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !reminderTitle.trim()) return
    setSavingReminder(true)
    try {
      const created = await createStudentReminder(user.id, {
        title: reminderTitle.trim(),
        scheduled_datetime: reminderDateTime.trim(),
        channel: reminderChannel,
        confirmed: true,
      })
      setReminders((prev) => [created, ...prev])
      setReminderModalOpen(false)
      setReminderTitle('')
      toast({
        title: 'Lembrete agendado! 🔔',
        description: 'Você receberá os avisos de início conforme configurado.',
      })
    } catch {
      toast({ title: 'Erro ao criar lembrete', variant: 'destructive' })
    } finally {
      setSavingReminder(false)
    }
  }

  const handleToggleConfirm = async (id: string, current: boolean) => {
    setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, confirmed: !current } : r)))
    await toggleReminderConfirmation(id, !current)
  }

  const handleDeleteReminder = async (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id))
    await deleteStudentReminder(id)
    toast({ title: 'Lembrete removido' })
  }

  const handleGeneratePdfSummary = () => {
    window.print()
  }

  // Derivados memoizados — nunca recalculados a cada render
  const confirmedCount = useMemo(() => reminders.filter((r) => r.confirmed).length, [reminders])
  const totalReminders = reminders.length
  const confirmedPercent = useMemo(
    () => (totalReminders > 0 ? Math.round((confirmedCount / totalReminders) * 100) : 100),
    [confirmedCount, totalReminders],
  )

  const visibleShortcuts = useMemo(
    () => (shortcutsConfig?.shortcuts || []).filter((sc) => sc.enabled),
    [shortcutsConfig],
  )
  const widgetVis: StudentWidgetVisibility = useMemo(
    () =>
      shortcutsConfig?.widget_visibility || {
        trilhas: true,
        proximas_aulas: true,
        certificados: true,
        assinatura: true,
        lembretes: true,
        atividade_vazia: true,
        widgets_order: DEFAULT_WIDGETS_ORDER,
      },
    [shortcutsConfig],
  )

  const widgetsOrder = useMemo(() => widgetVis.widgets_order || DEFAULT_WIDGETS_ORDER, [widgetVis])

  // Média de progresso das trilhas calculada UMA vez por mudança de dados (não a cada render)
  const trackAverageProgress = useMemo(
    () =>
      studentTracks.length > 0
        ? Math.round(studentTracks.reduce((acc, t) => acc + t.progress, 0) / studentTracks.length)
        : 0,
    [studentTracks],
  )

  /** Dica de estudo dinâmica: derivada dos dados reais do aluno; genérica rotacionada por dia quando não há dados. */
  const studyTip = useMemo(() => {
    const pending = studentPerformance
      ? Math.max(
          0,
          (studentPerformance.totalLessonsCount || 0) -
            (studentPerformance.completedLessonsCount || 0),
        )
      : 0
    const streak = studentPerformance?.streak || 0
    const tips: string[] = []
    if (pending > 0)
      tips.push(
        `Você tem ${pending} aula(s) pendente(s) no cronograma. Reserve 20 minutos hoje para avançar!`,
      )
    if (streak > 0)
      tips.push(
        `Ofensiva de ${streak} dia(s) seguidos! Um estudo curto hoje mantém sua sequência ativa.`,
      )
    const nearDone = studentTracks
      .filter((t) => t.progress >= 60 && t.progress < 100)
      .sort((a, b) => b.progress - a.progress)[0]
    if (nearDone)
      tips.push(
        `Você está a poucos passos de concluir "${nearDone.title}" (${nearDone.progress}%). Finalize hoje!`,
      )
    if (tips.length === 0) {
      const generic = [
        'Estudos curtos e frequentes retêm mais do que maratonas. Faça uma pausa breve a cada 25 minutos.',
        'Revise por 5 minutos o conteúdo de ontem antes de começar — a retenção sobe bastante.',
        'Explique em voz alta o que aprendeu hoje: ensinar é um dos jeitos mais rápidos de fixar.',
        'Defina uma meta pequena e clara para a sessão de hoje — progresso constante vence intensidade.',
      ]
      tips.push(generic[new Date().getDate() % generic.length])
    }
    return tips[new Date().getDate() % tips.length]
  }, [studentPerformance, studentTracks])

  if (loading) {
    return (
      <div
        className="min-h-dvh bg-[#faf8ff] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 flex"
        aria-busy="true"
      >
        <div
          className="hidden md:block w-64 shrink-0 border-r border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 p-5 space-y-3"
          aria-hidden="true"
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-xl bg-violet-100 dark:bg-zinc-800" />
          ))}
        </div>
        <main className="flex-1 min-w-0 p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
          <div className="space-y-2 pb-6 border-b border-violet-100 dark:border-zinc-800">
            <Skeleton className="h-8 w-64 bg-violet-100 dark:bg-zinc-800" />
            <Skeleton className="h-4 w-80 bg-violet-50 dark:bg-zinc-800/60" />
          </div>
          <div className="flex gap-4 sm:gap-6 overflow-hidden pb-3 border-b border-violet-100 dark:border-zinc-800">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-4 w-24 shrink-0 bg-violet-100 dark:bg-zinc-800" />
            ))}
          </div>
          <div className="space-y-4" aria-hidden="true">
            <Skeleton className="h-36 w-full rounded-3xl bg-violet-100 dark:bg-zinc-800" />
            <div className="grid gap-4 md:grid-cols-3">
              <Skeleton className="h-44 rounded-2xl bg-violet-50 dark:bg-zinc-800/60" />
              <Skeleton className="h-44 rounded-2xl bg-violet-50 dark:bg-zinc-800/60" />
              <Skeleton className="h-44 rounded-2xl bg-violet-50 dark:bg-zinc-800/60" />
            </div>
            <SkeletonCardRows rows={3} />
          </div>
          <span className="sr-only" role="status">
            Carregando portal do aluno…
          </span>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-[#faf8ff] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 flex">
      <a
        href="#conteudo-aluno"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-violet-600 focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-white"
      >
        Pular para o conteúdo principal
      </a>
      {/* SIDEBAR ESQUERDA FIXA COM TODOS OS 14 MENUS EXATOS QUE NÃO SAEM DA PÁGINA */}
      <aside className="w-64 shrink-0 border-r border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 hidden md:flex flex-col justify-between py-5 px-3 sticky top-0 h-dvh overflow-y-auto">
        <div>
          {/* Top Brand */}
          <div className="flex items-center justify-between px-3 mb-6">
            <button
              type="button"
              onClick={() => handleTabChange('sala-do-aluno')}
              className="flex min-h-[44px] items-center gap-2 text-left"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white font-black text-sm shadow-xs">
                🎓
              </span>
              <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                MudarCurso
              </span>
            </button>
            <button
              type="button"
              className="text-zinc-400 hover:text-zinc-600 p-1"
              aria-label="Minimizar painel"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          {/* Menus do Painel do Aluno - reproduzidos verbatim */}
          <nav className="space-y-1" aria-label="Seções do portal do aluno">
            {STUDENT_PORTAL_MENUS.map((item) => {
              const Icon = item.icon
              const active = currentTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleTabChange(item.id)}
                  className={`w-full flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold transition text-left ${
                    active
                      ? 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 font-extrabold shadow-xs'
                      : 'text-zinc-600 hover:bg-violet-50/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-violet-600' : 'text-zinc-400'}`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* Bottom Sidebar: Onboarding / Primeiros Passos e Dica Contextual */}
        <div className="pt-4 border-t border-violet-100 dark:border-zinc-800 px-2 mt-4 space-y-2">
          <div className="rounded-xl border border-violet-200/60 bg-linear-to-br from-violet-50 to-indigo-50/50 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex items-center gap-1.5 text-[11px] font-black text-violet-800 dark:text-violet-300">
              <span>💡</span>
              <span>Dica de Estudo</span>
            </div>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1 leading-snug">
              {studyTip}
            </p>
          </div>

          <Link
            to="/aluno/onboarding"
            className="flex items-center justify-between rounded-xl bg-violet-50 p-3 text-xs font-bold text-violet-800 hover:bg-violet-100 dark:bg-violet-950/60 dark:text-violet-300 transition"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-600" />
              Primeiros Passos
            </span>
            <ChevronIcon className="h-4 w-4" />
          </Link>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <main
        id="conteudo-aluno"
        tabIndex={-1}
        className="flex-1 min-w-0 p-4 sm:p-8 max-w-7xl mx-auto focus:outline-none"
      >
        {/* HEADER: Saudação Dinâmica por Horário + Edição avançada restrita a Admin Master + Busca + Sino */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-violet-100 dark:border-zinc-800">
          <div>
            {authLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-8 w-64 bg-violet-100 dark:bg-zinc-800" />
                <Skeleton className="h-4 w-80 bg-violet-50 dark:bg-zinc-800/60" />
              </div>
            ) : (
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white tracking-tight">
                  {greeting.title}{' '}
                  <span className="text-violet-700 dark:text-violet-400">Bem-vindo de volta!</span>
                </h1>
                <p className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mt-1 flex items-center gap-2 flex-wrap">
                  <span>{greeting.subtitle}</span>
                  {studentPerformance && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300 bg-violet-100/70 dark:bg-violet-950/60 px-2 py-0.5 rounded-md">
                      🔥 {studentPerformance.streak || 0} dias de ofensiva • ⭐{' '}
                      {studentPerformance.xpTotal || 0} XP
                    </span>
                  )}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Modo de Edição Avançada e Painel IA restritos ao Admin Master */}
            {canEditAdvanced && (
              <>
                <Button
                  variant={advancedEditMode ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setAdvancedEditMode(!advancedEditMode)}
                  className={`h-11 sm:h-9 text-xs font-bold border-violet-300 dark:border-zinc-700 ${
                    advancedEditMode
                      ? 'bg-violet-600 text-white hover:bg-violet-700 shadow-sm shadow-violet-500/20'
                      : 'text-zinc-700 hover:bg-violet-50 dark:text-zinc-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  {advancedEditMode ? 'Concluir Edição' : 'Edição Avançada'}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAiPanelOpen(true)}
                  className="h-11 sm:h-9 text-xs font-bold border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300 dark:hover:bg-amber-950/40"
                >
                  <Sparkles className="mr-1.5 h-3.5 w-3.5 text-amber-600 fill-amber-500/20" />
                  IA Master
                </Button>
              </>
            )}

            <button
              type="button"
              aria-label="Buscar"
              onClick={() => handleTabChange('cursos')}
              className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-violet-200 bg-white text-violet-700 hover:bg-violet-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-violet-400"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              to="/comunidade/notificacoes"
              aria-label="Notificações"
              className="relative flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-violet-200 bg-white text-violet-700 hover:bg-violet-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-violet-400"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-black text-white">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </Link>
          </div>
        </header>

        {/* AVISO DE ERRO DE CARREGAMENTO — nunca silencioso */}
        {loadError && (
          <div
            role="alert"
            className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
          >
            <span>
              Não foi possível carregar alguns dados da sala. Verifique sua conexão e tente
              novamente.
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.location.reload()}
              className="h-11 sm:h-9 shrink-0 border-amber-300 text-amber-800 dark:border-amber-800 dark:text-amber-300"
            >
              Tentar novamente
            </Button>
          </div>
        )}

        {/* MODO DE EDIÇÃO AVANÇADA ATIVO — EXCLUSIVO ADMIN MASTER */}
        {canEditAdvanced && advancedEditMode && (
          <div className="mt-4 rounded-3xl border border-violet-300 bg-violet-50/90 p-5 dark:border-violet-900 dark:bg-violet-950/40 shadow-sm transition">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-violet-800 dark:text-violet-300">
                    Modo de Edição Avançada Ativo
                  </h3>
                  <Badge className="bg-amber-500 text-white font-extrabold text-[10px] hover:bg-amber-600">
                    Painel Master
                  </Badge>
                </div>
                <p className="text-xs text-violet-700 dark:text-violet-400 mt-1">
                  Reordene e ative/desative widgets e atalhos na tela. Suas preferências são salvas
                  automaticamente.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => setAiPanelOpen(true)}
                  className="bg-amber-500 text-white hover:bg-amber-600 text-xs font-bold h-11 sm:h-9 shadow-xs"
                >
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                  Personalização IA
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setAdvancedModalOpen(true)}
                  className="border-violet-300 text-violet-700 hover:bg-violet-100 text-xs font-bold h-11 sm:h-9"
                >
                  <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
                  Configurações do Portal
                </Button>
                <Button
                  size="sm"
                  onClick={() => setManageShortcutsModalOpen(true)}
                  className="bg-violet-600 text-white hover:bg-violet-700 text-xs font-bold h-11 sm:h-9 shadow-sm shadow-violet-500/20"
                >
                  <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
                  Gerenciar Atalhos
                </Button>
              </div>
            </div>

            {/* Chaves de Ativação / Desativação de Widgets */}
            <div className="mt-4 pt-3 border-t border-violet-200 dark:border-violet-900/60 flex flex-wrap gap-4 text-xs font-bold">
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={widgetVis.trilhas}
                  onCheckedChange={() => handleToggleWidget('trilhas')}
                />
                <span>Progresso das Trilhas</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={widgetVis.proximas_aulas}
                  onCheckedChange={() => handleToggleWidget('proximas_aulas')}
                />
                <span>Próximas Aulas</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={widgetVis.certificados}
                  onCheckedChange={() => handleToggleWidget('certificados')}
                />
                <span>Certificados</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={widgetVis.lembretes}
                  onCheckedChange={() => handleToggleWidget('lembretes')}
                />
                <span>Lembretes de Aulas</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={widgetVis.assinatura}
                  onCheckedChange={() => handleToggleWidget('assinatura')}
                />
                <span>Minha Assinatura</span>
              </label>
            </div>

            {/* Reorganização de blocos/widgets na tela (drag-and-drop + touch) */}
            <div className="mt-4 pt-3 border-t border-violet-200 dark:border-violet-900/60">
              <span className="text-[11px] font-black uppercase tracking-wider text-violet-800 dark:text-violet-300 block mb-2">
                Ordem dos Blocos na Sala do Aluno (Arraste ou use Subir/Descer):
              </span>
              <div className="flex flex-wrap gap-2">
                {widgetsOrder
                  .filter((wKey) => wKey !== 'atalhos')
                  .map((wKey, idx) => {
                    const labelMap: Record<string, string> = {
                      atalhos: '📌 Meus Atalhos',
                      lembretes: '⏰ Lembretes de Aulas',
                      metricas_topo: '📊 Trilhas & Certificados',
                      atividades_recentes: '🚀 Começar / Atividades',
                    }
                    return (
                      <div
                        key={wKey}
                        draggable
                        onDragStart={() => setDraggedWidgetIndex(idx)}
                        onDragOver={(e) => {
                          e.preventDefault()
                          setDragOverWidgetIndex(idx)
                        }}
                        onDrop={() => handleWidgetDrop(idx)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-white dark:bg-zinc-900 text-xs font-bold shadow-2xs transition ${
                          draggedWidgetIndex === idx
                            ? 'opacity-30 border-dashed border-violet-500'
                            : ''
                        } ${dragOverWidgetIndex === idx ? 'border-violet-600 scale-105' : 'border-violet-200 dark:border-zinc-800'}`}
                      >
                        <GripVertical className="h-3.5 w-3.5 text-zinc-400 cursor-grab active:cursor-grabbing" />
                        <span>{labelMap[wKey] || wKey}</span>
                        <div className="flex items-center ml-1 border-l pl-1 border-zinc-200 dark:border-zinc-800">
                          <button
                            type="button"
                            aria-label="Subir"
                            disabled={idx === 0}
                            onClick={() => handleMoveWidget(idx, 'up')}
                            className="p-0.5 text-zinc-400 hover:text-violet-600 disabled:opacity-20"
                          >
                            <MoveUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            aria-label="Descer"
                            disabled={idx === widgetsOrder.length - 1}
                            onClick={() => handleMoveWidget(idx, 'down')}
                            className="p-0.5 text-zinc-400 hover:text-violet-600 disabled:opacity-20"
                          >
                            <MoveDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
              </div>
            </div>
          </div>
        )}

        {/* TABS SUPERIORES HORIZONTAIS COM OS MENUS PRINCIPAIS */}
        <div className="mt-6 flex border-b border-violet-100 dark:border-zinc-800 gap-4 sm:gap-6 overflow-x-auto scrollbar-none pb-0.5">
          {STUDENT_PORTAL_MENUS.map((tab) => (
            <button
              key={tab.id}
              aria-current={currentTab === tab.id ? 'page' : undefined}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`flex min-h-[44px] items-center pb-3 text-xs sm:text-sm font-extrabold transition border-b-2 whitespace-nowrap ${
                currentTab === tab.id
                  ? 'border-violet-600 text-violet-700 dark:text-violet-400 font-black'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* CONTEÚDO DAS ABAS INTERNAS (PERMANECE NA MESMA PÁGINA) */}
        {currentTab === 'progresso-geral' ? (
          <div className="mt-8 slim-section-gap space-y-8">
            <StudentProgressVisualDashboard />
            <Suspense fallback={<TabSuspenseFallback />}>
              <StudentCompetencyReportCard studentId={user?.id || ''} studentName={user?.name} />
              <StudentGeneralProgressSection
                studentId={user?.id}
                studentName={user?.name}
                studentEmail={user?.email}
              />
            </Suspense>
          </div>
        ) : currentTab === 'metas-do-aluno' ? (
          <div className="mt-8">
            <StudentGoalsManager />
          </div>
        ) : currentTab === 'agenda-google' ? (
          <div className="mt-8">
            <StudentGoogleCalendarPanel />
          </div>
        ) : currentTab === 'jornada' ? (
          <div className="mt-8">
            <Suspense fallback={<TabSuspenseFallback />}>
              <StudentJourneyTab />
            </Suspense>
          </div>
        ) : currentTab !== 'sala-do-aluno' ? (
          /* Renderização Embutida dos Menus listados sem sair do /aluno
             (trilha-adaptativa e avaliacoes compartilham o módulo de Simulados) */
          <div className="mt-8">
            <Suspense fallback={<TabSuspenseFallback />}>
              <StudentPortalEmbeddedSection
                tabId={currentTab === 'trilha-adaptativa' ? 'avaliacoes' : currentTab}
                studentId={user?.id}
                studentName={user?.name}
                studentEmail={user?.email}
              />
            </Suspense>
          </div>
        ) : (
          /* =======================================================
             SALA DO ALUNO (VISÃO PADRÃO) COM ORDENAÇÃO DINÂMICA
             ======================================================= */
          <div className="slim-section-gap space-y-8 mt-8">
            {/* 📌 MEUS ATALHOS — PRIMEIRA SEÇÃO DO CONTEÚDO (pedido do usuário):
                vem antes de Progresso das Trilhas, Próximas Aulas, Próximos
                Eventos, Cursos oficiais, Lembretes e Atividade. */}
            <section
              id="meus-atalhos"
              tabIndex={-1}
              className="animate-in fade-in duration-300 scroll-mt-4 focus:outline-none"
            >
              <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-violet-600 font-bold">📌</span>
                    <EditableInlineText
                      value={portalConfig?.atalhosTitle || 'Meus atalhos'}
                      onSave={(val) => handleUpdateText('atalhosTitle', val)}
                      isEditMode={canEditAdvanced && advancedEditMode}
                      tag="h3"
                      className="font-display font-black text-base text-zinc-900 dark:text-white"
                    />
                    <Badge className="bg-violet-600 text-white font-black text-xs hover:bg-violet-700">
                      {visibleShortcuts.length}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2">
                    {advancedEditMode && (
                      <span className="text-[11px] text-violet-600 font-bold hidden sm:inline">
                        Arraste os cards para reorganizar
                      </span>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setManageShortcutsModalOpen(true)}
                      className="text-xs font-bold text-violet-700 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-zinc-800 h-11 sm:h-8"
                    >
                      <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
                      Gerenciar Atalhos
                    </Button>
                  </div>
                </div>

                {/* Grid dos Cards de Atalhos com Suporte a Drag-and-drop e Setinhas */}
                {visibleShortcuts.length === 0 ? (
                  <EmptyState
                    icon={<SlidersHorizontal className="h-5 w-5 text-violet-600" />}
                    title="Nenhum atalho visível no momento"
                    description="Ative atalhos existentes ou crie novos para acessar rapidamente suas seções favoritas."
                    action={
                      <Button
                        size="sm"
                        onClick={() => setManageShortcutsModalOpen(true)}
                        className="h-11 sm:h-9 bg-violet-600 text-white text-xs"
                      >
                        Configurar Atalhos
                      </Button>
                    }
                  />
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {visibleShortcuts.map((sc, idx) => {
                      const isDraggable = advancedEditMode
                      const isExternal = sc.isExternal || sc.path.startsWith('http')
                      return (
                        <div
                          key={sc.id}
                          draggable={isDraggable}
                          onDragStart={() => setDraggedScIndex(idx)}
                          onDragOver={(e) => {
                            e.preventDefault()
                            setDragOverScIndex(idx)
                          }}
                          onDrop={() => handleShortcutDrop(idx)}
                          className={`group relative flex items-center justify-between rounded-xl border p-3.5 shadow-2xs transition ${
                            draggedScIndex === idx
                              ? 'opacity-30 border-dashed border-violet-500'
                              : ''
                          } ${
                            dragOverScIndex === idx
                              ? 'border-violet-600 scale-105'
                              : 'border-violet-100 bg-white hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-900/60'
                          }`}
                        >
                          {isExternal ? (
                            <a
                              href={sc.path}
                              target="_blank"
                              rel="noreferrer"
                              className="flex min-h-[44px] items-center gap-2.5 flex-1 min-w-0"
                            >
                              <div
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                                aria-hidden="true"
                                style={{
                                  backgroundColor: `${sc.color || '#7c3aed'}15`,
                                  color: sc.color || '#7c3aed',
                                }}
                              >
                                {renderShortcutIcon(sc.icon, 'h-4 w-4', sc.color)}
                              </div>
                              <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 truncate group-hover:text-violet-600">
                                {sc.title}
                              </span>
                              <ExternalLink className="h-3 w-3 text-zinc-400 shrink-0 ml-1" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                // Se for rota interna com ?tab=, navega sem recarregar a tela
                                if (sc.path.includes('tab=')) {
                                  const tabMatch = sc.path.match(/tab=([^&]+)/)
                                  if (tabMatch && tabMatch[1]) {
                                    handleTabChange(tabMatch[1])
                                    return
                                  }
                                }
                                if (sc.path === '/aluno') {
                                  handleTabChange('sala-do-aluno')
                                  return
                                }
                                window.location.href = sc.path
                              }}
                              className="flex min-h-[44px] items-center gap-2.5 flex-1 min-w-0 text-left"
                            >
                              <div
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                                style={{
                                  backgroundColor: `${sc.color || '#7c3aed'}15`,
                                  color: sc.color || '#7c3aed',
                                }}
                              >
                                {renderShortcutIcon(sc.icon, 'h-4 w-4', sc.color)}
                              </div>
                              <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 truncate group-hover:text-violet-600">
                                {sc.title}
                              </span>
                            </button>
                          )}

                          {/* Setinhas de ordenação lateral + Grip */}
                          <div className="flex items-center gap-1 pl-2 text-zinc-300 group-hover:text-zinc-500">
                            {idx > 0 && (
                              <button
                                type="button"
                                aria-label="Mover à esquerda"
                                onClick={() => handleMoveShortcut(idx, 'up')}
                                className="flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 items-center justify-center text-zinc-500 hover:text-violet-600 p-0.5"
                              >
                                <ChevronLeft className="h-3 w-3" />
                              </button>
                            )}
                            {idx < visibleShortcuts.length - 1 && (
                              <button
                                type="button"
                                aria-label="Mover à direita"
                                onClick={() => handleMoveShortcut(idx, 'down')}
                                className="flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 items-center justify-center text-zinc-500 hover:text-violet-600 p-0.5"
                              >
                                <ChevronRight className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Recursos com que o aluno se matriculou (cursos/trilhas reais) */}
                {studentTracks.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-violet-100 dark:border-zinc-800">
                    <p className="text-[11px] font-black uppercase tracking-wider text-violet-800 dark:text-violet-300 mb-2">
                      Cursos e trilhas em que você está matriculado
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {studentTracks.slice(0, 6).map((trk) => (
                        <button
                          key={trk.id}
                          type="button"
                          onClick={() => handleTabChange('trilhas')}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold transition hover:brightness-95"
                          style={{
                            borderColor: `${trk.color}40`,
                            color: trk.color,
                            backgroundColor: `${trk.color}10`,
                          }}
                        >
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{ backgroundColor: trk.color }}
                            aria-hidden="true"
                          />
                          <span className="max-w-48 truncate">{trk.title}</span>
                          <span className="text-zinc-500 dark:text-zinc-400">{trk.progress}%</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Seção Recomendações IA Publicadas (visível quando configurada e publicada) */}
            {portalConfig?.aiRecommendations && (
              <section className="animate-in fade-in duration-300">
                <StudentAiRecommendationsSection
                  config={portalConfig.aiRecommendations}
                  isEditMode={canEditAdvanced && advancedEditMode}
                  isAdminMaster={isAdminMaster}
                  onUpdateTitle={(val) => handleUpdateText('aiRecommendations.title', val)}
                  onUpdateSubtitle={(val) => handleUpdateText('aiRecommendations.subtitle', val)}
                />
              </section>
            )}

            {/* Banner Hero Personalizável "Sala de Aula Planner 360" */}
            <section className="relative overflow-hidden rounded-3xl border border-violet-200/80 bg-linear-to-br from-violet-600 via-indigo-600 to-violet-800 p-6 sm:p-8 text-white shadow-md dark:border-zinc-800">
              <div className="relative z-10 max-w-2xl space-y-2">
                <Badge className="bg-white/20 text-white font-extrabold text-[11px] hover:bg-white/30 backdrop-blur-xs">
                  {portalConfig?.heroBadge || 'Sala de Aula Planner 360'}
                </Badge>
                <div className="text-xl sm:text-2xl font-black tracking-tight">
                  <EditableInlineText
                    value={portalConfig?.plannerTitle || 'Sala de Aula Planner 360'}
                    onSave={(val) => handleUpdateText('plannerTitle', val)}
                    isEditMode={canEditAdvanced && advancedEditMode}
                    tag="h2"
                    className="font-display inline-block"
                  />
                </div>
                <div>
                  <EditableInlineText
                    value={
                      portalConfig?.plannerSubtitle ||
                      'Organize seus estudos, acompanhe seu progresso e conquiste seus certificados com suporte inteligente.'
                    }
                    onSave={(val) => handleUpdateText('plannerSubtitle', val)}
                    isEditMode={canEditAdvanced && advancedEditMode}
                    tag="p"
                    className="text-xs sm:text-sm text-violet-100 font-medium leading-relaxed"
                  />
                </div>
              </div>
              <div className="absolute -right-8 -bottom-8 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            </section>

            {/* Card "Continuar de Onde Parou" NO TOPO DA ABA PRINCIPAL */}
            <section className="animate-in fade-in duration-300">
              <ContinueLearningCard />
            </section>

            {/* Progresso por curso (% concluído por matrícula, via lesson_progress) */}
            <section className="animate-in fade-in duration-300">
              <StudentCourseProgressSection />
            </section>

            {/* Lista de desejos de cursos */}
            <section className="animate-in fade-in duration-300">
              <StudentWishlistSection />
            </section>

            {/* Bloco Dinâmico: Próximos Passos Recomendados */}
            <section className="animate-in fade-in duration-300">
              <StudentNextStepsBlock onNavigateTab={(tab) => handleTabChange(tab)} />
            </section>

            {/* 1) Dashboard Visual de Progresso com Gráficos SVG (Trilhas, Cursos, Semanas, XP) */}
            <section className="animate-in fade-in duration-300">
              <StudentProgressVisualDashboard />
            </section>

            {/* 2) Evolução de XP ao longo do tempo (histórico real de xp_history) */}
            <section className="animate-in fade-in duration-300">
              <StudentXpEvolutionChart />
            </section>

            {/* 3) Meta semanal personalizada com progresso da semana atual */}
            <section className="animate-in fade-in duration-300">
              <StudentWeeklyGoalCard />
            </section>

            {/* 4) Painel de Metas Personalizadas do Aluno (com barra de progresso real) */}
            <section className="animate-in fade-in duration-300">
              <StudentGoalsManager />
            </section>

            {/* 5) Calendário de aulas das turmas matriculadas */}
            <section className="animate-in fade-in duration-300">
              <StudentClassCalendar />
            </section>

            {/* 6) Recomendações de aulas por disciplina */}
            <section className="animate-in fade-in duration-300">
              <StudentDisciplineRecommendations />
            </section>

            {/* 7) Integração Google Calendar com Agendamento de Estudos */}
            <section className="animate-in fade-in duration-300">
              <StudentGoogleCalendarPanel />
            </section>

            {/* Desempenho do Aluno Integrado com Dados Reais */}
            <section>
              <StudentPerformanceDashboard />
            </section>

            {/* RENDERIZAÇÃO DOS BLOCOS RESPEITANDO widgetsOrder */}
            {/* 'atalhos' agora é sempre a PRIMEIRA seção do conteúdo (renderizado
                acima, fora desta lista — não pode ser reordenado para baixo). */}
            {widgetsOrder
              .filter((blockKey) => blockKey !== 'atalhos')
              .map((blockKey) => {
                if (blockKey === 'lembretes' && widgetVis.lembretes) {
                  return (
                    <section key="lembretes">
                      <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-violet-600">⏰</span>
                              <EditableInlineText
                                value={
                                  portalConfig?.lembretesTitle || 'Lembretes das próximas aulas'
                                }
                                onSave={(val) => handleUpdateText('lembretesTitle', val)}
                                isEditMode={canEditAdvanced && advancedEditMode}
                                tag="h3"
                                className="font-display font-black text-base text-zinc-900 dark:text-white"
                              />
                            </div>
                            <div>
                              <EditableInlineText
                                value={
                                  portalConfig?.lembretesSubtitle ||
                                  'Receba avisos por push ou e-mail e confirme presença para não perder o início.'
                                }
                                onSave={(val) => handleUpdateText('lembretesSubtitle', val)}
                                isEditMode={canEditAdvanced && advancedEditMode}
                                tag="p"
                                className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-0.5"
                              />
                            </div>
                          </div>
                          <Button
                            onClick={() => {
                              setReminderDateTime(formatDateTimeBR(new Date()))
                              setReminderModalOpen(true)
                            }}
                            className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-11 sm:h-9 shadow-sm shadow-violet-500/20"
                          >
                            <Plus className="mr-1.5 h-4 w-4" />
                            Novo lembrete
                          </Button>
                        </div>

                        {/* Checklist de confirmação */}
                        <div className="mt-3 mb-4">
                          <div
                            aria-live="polite"
                            className="flex items-center justify-between text-xs font-bold text-zinc-600 dark:text-zinc-300 mb-1.5"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <CheckCircle2 className="h-4 w-4 text-violet-600" />
                              Checklist de confirmação
                            </span>
                            <span>
                              {confirmedCount}/{totalReminders} confirmados
                            </span>
                          </div>
                          <Progress
                            value={confirmedPercent}
                            className="h-2 bg-violet-100 dark:bg-zinc-800"
                          />
                        </div>

                        {/* Lista dos lembretes */}
                        <div className="space-y-2">
                          {reminders.length === 0 && (
                            <EmptyState
                              icon={<Bell className="h-5 w-5 text-violet-600" />}
                              title="Nenhum lembrete ainda"
                              description='Crie o primeiro com "Novo lembrete" para receber avisos das próximas aulas.'
                              className="border-dashed bg-violet-50/50 px-5 py-6 dark:border-zinc-700 dark:bg-zinc-900/50"
                            />
                          )}
                          {reminders.map((reminder) => (
                            <div
                              key={reminder.id}
                              className="flex items-center justify-between rounded-xl border border-violet-100 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
                            >
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleConfirm(reminder.id, reminder.confirmed)
                                  }
                                  className={`flex h-11 w-11 sm:h-6 sm:w-6 items-center justify-center rounded-md border transition ${
                                    reminder.confirmed
                                      ? 'bg-violet-600 border-violet-600 text-white'
                                      : 'border-zinc-300 hover:border-violet-500'
                                  }`}
                                  aria-label={
                                    reminder.confirmed
                                      ? `Desmarcar confirmação de ${reminder.title}`
                                      : `Confirmar ${reminder.title}`
                                  }
                                >
                                  {reminder.confirmed && <Check className="h-3.5 w-3.5" />}
                                </button>

                                <div>
                                  <h4 className="font-extrabold text-xs sm:text-sm text-zinc-900 dark:text-zinc-100">
                                    {reminder.title}
                                  </h4>
                                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-zinc-500">
                                    <span>{reminder.scheduled_datetime}</span>
                                    <span>•</span>
                                    <span className="inline-flex items-center gap-1">
                                      <Smartphone className="h-3 w-3" />
                                      {reminder.channel === 'push_email'
                                        ? 'Push + e-mail'
                                        : reminder.channel}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <Badge className="bg-violet-600 text-white text-[11px] font-bold hover:bg-violet-700">
                                  {reminder.confirmed ? 'Confirmado' : 'Pendente'}
                                </Badge>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteReminder(reminder.id)}
                                  className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:p-1 text-zinc-400 hover:text-red-500 p-3 sm:p-1 transition"
                                  aria-label="Excluir lembrete"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  )
                }

                if (blockKey === 'metricas_topo') {
                  return (
                    <section key="metricas_topo" className="grid gap-4 md:grid-cols-3">
                      {/* Card 1: Progresso das trilhas */}
                      {widgetVis.trilhas && (
                        <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                                <Layers className="h-4 w-4 text-violet-600" />
                                Progresso das trilhas
                              </div>
                              <Badge className="bg-violet-600 text-white font-bold text-xs">
                                {tracksCount} ativa(s)
                              </Badge>
                            </div>

                            <div className="mt-4">
                              <span className="text-3xl font-black text-zinc-900 dark:text-white">
                                {studentPerformance?.courseAverageProgressPercent ??
                                  trackAverageProgress}
                                %
                              </span>
                              <Progress
                                value={
                                  studentPerformance?.courseAverageProgressPercent ??
                                  trackAverageProgress
                                }
                                className="h-2 mt-2 bg-violet-100 dark:bg-zinc-800"
                              />
                            </div>

                            <div className="mt-4 space-y-3 text-xs">
                              {studentTracks.slice(0, 4).map((trk) => (
                                <div key={trk.id} className="space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span
                                      className="truncate pr-2 font-bold flex items-center gap-1.5"
                                      style={{
                                        fontFamily: trk.fontFamily,
                                        color: trk.active ? trk.color : undefined,
                                      }}
                                    >
                                      <span
                                        className="inline-block w-2 h-2 rounded-full"
                                        style={{ backgroundColor: trk.color }}
                                      />
                                      {trk.title}
                                      {trk.active && (
                                        <span
                                          className="text-[10px] uppercase px-1.5 py-0.2 rounded font-black border"
                                          style={{
                                            borderColor: `${trk.color}40`,
                                            color: trk.color,
                                            backgroundColor: `${trk.color}10`,
                                          }}
                                        >
                                          Ativa
                                        </span>
                                      )}
                                    </span>
                                    <span className="font-extrabold text-zinc-800 dark:text-zinc-200">
                                      {trk.progress}%
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                                    <div
                                      className="h-full rounded-full transition-all duration-500"
                                      style={{
                                        width: `${trk.progress}%`,
                                        backgroundColor: trk.color,
                                      }}
                                    />
                                  </div>
                                </div>
                              ))}
                              {studentTracks.length === 0 && (
                                <EmptyState
                                  icon={<Layers className="h-5 w-5 text-violet-600" />}
                                  title="Nenhuma trilha ativa encontrada"
                                  description="Matricule-se em uma trilha para acompanhar seu progresso aqui."
                                  className="border-none bg-transparent px-0 py-3 text-left shadow-none"
                                />
                              )}
                            </div>
                          </div>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleTabChange('trilhas')}
                            className="mt-5 w-full border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 text-xs font-black h-11 sm:h-9"
                          >
                            Ver trilhas
                          </Button>
                        </div>
                      )}

                      {/* Card 2: Próximas aulas */}
                      {widgetVis.proximas_aulas && (
                        <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-100 text-violet-600 text-xs">
                                ▶
                              </span>
                              <EditableInlineText
                                value={portalConfig?.proximasAulasTitle || 'Próximas aulas'}
                                onSave={(val) => handleUpdateText('proximasAulasTitle', val)}
                                isEditMode={canEditAdvanced && advancedEditMode}
                                tag="span"
                                className="font-bold text-zinc-700 dark:text-zinc-300"
                              />
                            </div>

                            <div className="mt-4 space-y-3">
                              {reminders.length > 0 ? (
                                reminders.slice(0, 4).map((lesson) => (
                                  <div
                                    key={lesson.id}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-violet-100 bg-violet-50/40 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60"
                                  >
                                    <span className="min-w-0 truncate text-xs font-bold text-zinc-800 dark:text-zinc-200">
                                      {lesson.title}
                                    </span>
                                    {lesson.scheduled_datetime && (
                                      <span className="shrink-0 text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                                        {lesson.scheduled_datetime}
                                      </span>
                                    )}
                                  </div>
                                ))
                              ) : (
                                <EmptyState
                                  icon={<BookOpen className="h-5 w-5 text-violet-600" />}
                                  title="Nenhuma aula agendada por aqui"
                                  description={upcomingLessonsText}
                                  className="border-dashed bg-violet-50/50 px-4 py-5 dark:border-zinc-700 dark:bg-zinc-900/50"
                                />
                              )}
                            </div>
                          </div>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleTabChange('cursos')}
                            className="mt-5 w-full border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 text-xs font-black h-11 sm:h-9"
                          >
                            Continuar estudando
                          </Button>
                        </div>
                      )}

                      {/* Card 2b: Próximos eventos (dados reais de events/community_events) */}
                      {widgetVis.proximas_aulas && (
                        <StudentUpcomingEventsCard
                          events={upcomingEvents}
                          onOpenAgenda={() => handleTabChange('agenda-google')}
                        />
                      )}

                      {/* Card 2c: Cursos oficiais em destaque (dados reais de courses) */}
                      {widgetVis.proximas_aulas && (
                        <StudentOfficialCoursesCard courses={officialCourses} />
                      )}

                      {/* Card 3: Certificados */}
                      {widgetVis.certificados && (
                        <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                                <Award className="h-4 w-4 text-violet-600" />
                                Certificados
                              </div>
                              <Badge
                                variant="outline"
                                className="border-violet-300 text-violet-700 text-xs font-bold"
                              >
                                {realCertificatesCount > 0
                                  ? `${realCertificatesCount} emitido(s)`
                                  : 'Aguardando aulas'}
                              </Badge>
                            </div>

                            <div className="mt-4">
                              <span className="text-3xl font-black text-zinc-900 dark:text-white">
                                {certificatesLoaded ? realCertificatesCount : '…'}
                              </span>
                              <div className="mt-2 flex items-center justify-between text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                                <span>
                                  {studentPerformance?.externalCertificationsCount
                                    ? `${studentPerformance.externalCertificationsCount} certificação(ões) externa(s)`
                                    : 'Certificados & Atividades'}
                                </span>
                                <Download className="h-4 w-4 text-violet-600" />
                              </div>
                            </div>
                          </div>

                          <div className="mt-5 flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleTabChange('certificados')}
                              className="flex-1 border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 text-xs font-black h-11 sm:h-9"
                            >
                              Ver todos
                            </Button>
                            <Button
                              size="sm"
                              onClick={handleGeneratePdfSummary}
                              className="flex-1 bg-violet-600 text-white hover:bg-violet-700 text-xs font-black shadow-xs shadow-violet-500/20 h-11 sm:h-9"
                            >
                              <FileText className="mr-1 h-3.5 w-3.5" />
                              Resumo PDF
                            </Button>
                          </div>
                        </div>
                      )}
                    </section>
                  )
                }

                if (blockKey === 'atividades_recentes') {
                  return (
                    <section key="atividades_recentes" className="grid gap-6 lg:grid-cols-3">
                      {/* Atividade / Maneiras de começar */}
                      <div className="lg:col-span-2 rounded-2xl border border-violet-200/80 bg-white p-6 sm:p-8 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 flex flex-col items-center justify-center text-center">
                        <EditableInlineText
                          value="Você não tem nenhuma atividade para exibir."
                          onSave={() => {}}
                          isEditMode={canEditAdvanced && advancedEditMode}
                          tag="h3"
                          className="font-display text-base sm:text-lg font-black text-zinc-900 dark:text-white"
                        />
                        <EditableInlineText
                          value="Comece explorando os cursos recomendados ou realize um simulado rápido para testar seus conhecimentos."
                          onSave={() => {}}
                          isEditMode={canEditAdvanced && advancedEditMode}
                          tag="p"
                          className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-1 max-w-md"
                        />
                        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-xl">
                          <button
                            type="button"
                            onClick={() => handleTabChange('cursos')}
                            className="flex flex-col items-center justify-center rounded-2xl border border-violet-100 bg-violet-50/40 p-5 hover:border-violet-300 hover:bg-violet-50 dark:border-zinc-800 dark:bg-zinc-900/60 transition group text-center"
                          >
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400 mb-3 group-hover:scale-105 transition">
                              <BookOpen className="h-6 w-6" />
                            </div>
                            <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                              Faça um curso
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTabChange('certificados')}
                            className="flex flex-col items-center justify-center rounded-2xl border border-violet-100 bg-violet-50/40 p-5 hover:border-violet-300 hover:bg-violet-50 dark:border-zinc-800 dark:bg-zinc-900/60 transition group text-center"
                          >
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400 mb-3 group-hover:scale-105 transition">
                              <Award className="h-6 w-6" />
                            </div>
                            <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                              Obtenha uma Certificação
                            </span>
                          </button>

                          <Link
                            to="/comunidade"
                            className="flex flex-col items-center justify-center rounded-2xl border border-violet-100 bg-violet-50/40 p-5 hover:border-violet-300 hover:bg-violet-50 dark:border-zinc-800 dark:bg-zinc-900/60 transition group text-center"
                          >
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400 mb-3 group-hover:scale-105 transition">
                              <Users className="h-6 w-6" />
                            </div>
                            <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                              Participar da Comunidade
                            </span>
                          </Link>
                        </div>
                      </div>

                      {/* Coluna 3: Card do Aluno + Minha Assinatura */}
                      <div className="space-y-4">
                        {/* Card Avatar / Perfil */}
                        <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden relative">
                          <div className="h-16 bg-gradient-to-r from-violet-300 to-indigo-300 -mx-5 -mt-5 mb-3" />
                          <div className="flex items-end gap-3 -mt-10 mb-3">
                            <div className="h-16 w-16 rounded-2xl border-4 border-white bg-violet-600 text-white font-black text-xl flex items-center justify-center shadow-md dark:border-zinc-900">
                              {firstName.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <h4 className="font-display font-black text-sm text-zinc-900 dark:text-white truncate">
                                  {studentName}
                                </h4>
                                <button
                                  type="button"
                                  onClick={() => handleTabChange('perfil')}
                                  className="flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 items-center justify-center text-zinc-500 hover:text-violet-600 p-0.5"
                                  title="Editar perfil"
                                  aria-label="Editar perfil"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                              </div>
                              <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400 block">
                                Estudante Conectinove
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleTabChange('perfil')}
                            className="inline-flex min-h-[44px] items-center gap-1 text-xs font-extrabold text-violet-700 hover:text-violet-900 dark:text-violet-400"
                          >
                            minha conta
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>

                        {/* Card Minha Assinatura */}
                        {widgetVis.assinatura && (
                          <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                            <div className="flex items-center gap-1.5 text-xs font-black text-zinc-900 dark:text-white">
                              <ShieldCheck className="h-4 w-4 text-violet-600" />
                              Minha assinatura
                            </div>

                            <div className="mt-3">
                              <h4 className="text-sm font-extrabold text-zinc-900 dark:text-white">
                                Plano Conectinove
                              </h4>
                              <Badge
                                variant="outline"
                                className="mt-1 border-violet-300 text-violet-700 dark:border-violet-700 dark:text-violet-300 text-[10px] font-black"
                              >
                                EFETIVO: 19/10/2026 – 19/10/2027
                              </Badge>
                            </div>

                            <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed font-medium">
                              Aproveite todas as ferramentas e recursos exclusivos para membros e
                              acelere sua carreira.
                            </p>

                            <div className="mt-4 pt-3 border-t border-violet-100 dark:border-zinc-800">
                              <button
                                type="button"
                                onClick={() => {
                                  // Leva aos atalhos fixados (📌 Meus atalhos) e aos
                                  // recursos com que o aluno se matriculou — mesma página.
                                  if (currentTab !== 'sala-do-aluno') {
                                    handleTabChange('sala-do-aluno')
                                  }
                                  const scrollToAtalhos = () => {
                                    document.getElementById('meus-atalhos')?.scrollIntoView({
                                      behavior: window.matchMedia(
                                        '(prefers-reduced-motion: reduce)',
                                      ).matches
                                        ? 'auto'
                                        : 'smooth',
                                      block: 'start',
                                    })
                                  }
                                  if (document.getElementById('meus-atalhos')) {
                                    scrollToAtalhos()
                                  } else {
                                    window.setTimeout(scrollToAtalhos, 180)
                                  }
                                }}
                                className="inline-flex min-h-[44px] items-center gap-1 text-xs font-extrabold text-violet-700 hover:text-violet-900 dark:text-violet-400"
                              >
                                Abrir 📌 Meus atalhos
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </section>
                  )
                }

                return null
              })}
          </div>
        )}
      </main>

      {/* MODAL: NOVO LEMBRETE */}
      {reminderModalOpen && (
        <Dialog open={reminderModalOpen} onOpenChange={setReminderModalOpen}>
          <DialogContent className="max-w-md rounded-2xl border-violet-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">Novo Lembrete de Aula</DialogTitle>
            </DialogHeader>

            <form onSubmit={handleCreateReminder} className="space-y-4 mt-2">
              <div>
                <Label htmlFor="rem-title" className="text-xs font-bold">
                  Título do Lembrete
                </Label>
                <Input
                  id="rem-title"
                  placeholder="Ex: Aula ao vivo com tutor"
                  value={reminderTitle}
                  onChange={(e) => setReminderTitle(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="rem-dt" className="text-xs font-bold">
                  Data e Horário
                </Label>
                <Input
                  id="rem-dt"
                  value={reminderDateTime}
                  onChange={(e) => setReminderDateTime(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-xs font-bold">Canal de Notificação</Label>
                <div className="grid grid-cols-3 gap-2 mt-1.5">
                  {[
                    { id: 'push', label: 'Push' },
                    { id: 'email', label: 'E-mail' },
                    { id: 'push_email', label: 'Push + e-mail' },
                  ].map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      aria-pressed={reminderChannel === ch.id}
                      onClick={() => setReminderChannel(ch.id as any)}
                      className={`min-h-[44px] py-2 px-2 text-xs font-bold rounded-xl border text-center transition ${
                        reminderChannel === ch.id
                          ? 'border-violet-600 bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300 font-extrabold'
                          : 'border-zinc-200 text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 sm:h-9"
                  onClick={() => setReminderModalOpen(false)}
                  disabled={savingReminder}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={savingReminder || !reminderTitle.trim()}
                  className="bg-violet-600 text-white hover:bg-violet-700 font-bold h-11 sm:h-9"
                >
                  {savingReminder ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    'Salvar Lembrete'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* MODAL: GERENCIAR ATALHOS COMPLETO (Admin Master: Criar, Editar, Excluir, Importar em Lote JSON + Reordenar) */}
      <GerenciarAtalhosModal
        open={manageShortcutsModalOpen}
        onOpenChange={setManageShortcutsModalOpen}
        shortcuts={shortcutsConfig?.shortcuts || []}
        isAdminMaster={isAdminMaster}
        onSaveShortcuts={handleSaveShortcutsFromModal}
        onSaveMasterShortcuts={handleSaveMasterShortcutsFromModal}
      />

      {/* MODAL / PAINEL DE PERSONALIZAÇÃO IA AVANÇADA MASTER */}
      <Dialog open={aiPanelOpen} onOpenChange={setAiPanelOpen}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-white dark:bg-zinc-900 border-violet-200 dark:border-zinc-800 max-h-[90vh] overflow-y-auto">
          {portalConfig && (
            <div className="p-2">
              <Suspense fallback={<SkeletonCardRows rows={2} className="p-4" />}>
                <StudentAiPersonalizationPanel
                  config={portalConfig}
                  onConfigChange={(newConfig) => {
                    setPortalConfig(newConfig)
                  }}
                />
              </Suspense>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL EDIÇÃO AVANÇADA DO PORTAL DO ALUNO MASTER */}
      {advancedModalOpen && portalConfig && (
        <Suspense fallback={null}>
          <EdicaoAvancadaAlunoModal
            open={advancedModalOpen}
            onOpenChange={setAdvancedModalOpen}
            config={portalConfig}
            onConfigSaved={(newConfig) => {
              setPortalConfig(newConfig)
            }}
            userId={user?.id}
          />
        </Suspense>
      )}
    </div>
  )
}

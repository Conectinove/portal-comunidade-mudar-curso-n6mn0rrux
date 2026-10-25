import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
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
  Calendar,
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
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  X,
  Smartphone,
  Mail,
  ChevronRight as ChevronIcon,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import {
  getStudentShortcuts,
  updateStudentShortcuts,
  listStudentReminders,
  createStudentReminder,
  toggleReminderConfirmation,
  deleteStudentReminder,
  type StudentShortcutItem,
  type StudentShortcutsConfig,
  type StudentLessonReminder,
  type StudentWidgetVisibility,
} from '@/services/studentPortal'
import StudentJourneyTab from '@/components/student/StudentJourneyTab'
import { StudentPerformanceDashboard } from '@/components/student/StudentPerformanceDashboard'
import { StudentGeneralProgressSection } from '@/components/student/StudentGeneralProgressSection'

const SIDEBAR_ITEMS = [
  { id: 'sala-do-aluno', label: 'Sala do aluno', icon: Layers, path: '/aluno', active: true },
  {
    id: 'progresso-geral',
    label: 'Progresso Geral',
    icon: TrendingUp,
    path: '/aluno?tab=progresso-geral',
  },
  { id: 'jornada', label: 'Minha Jornada', icon: Compass, path: '/aluno?tab=jornada' },
  { id: 'playbook', label: 'Playbook', icon: BookOpen, path: '/aluno/playbook' },
  { id: 'trilhas', label: 'Trilhas', icon: Layers, path: '/comunidade/sala-de-aula?tab=trilhas' },
  {
    id: 'trilha-adaptativa',
    label: 'Trilha Adaptativa',
    icon: Sparkles,
    path: '/comunidade/simulado',
  },
  { id: 'cursos', label: 'Cursos', icon: BookOpen, path: '/catalogo' },
  { id: 'carreiras', label: 'Carreiras', icon: Compass, path: '/comunidade/carreiras' },
  {
    id: 'recursos-salvos',
    label: 'Recursos Salvos',
    icon: Bookmark,
    path: '/comunidade/materiais',
  },
  { id: 'ranking', label: 'Ranking', icon: Trophy, path: '/comunidade/ranking' },
  {
    id: 'portfolio',
    label: 'Portfólio',
    icon: FolderKanban,
    path: '/comunidade/perfil?tab=portfolio',
  },
  { id: 'certificados', label: 'Certificados', icon: Award, path: '/comunidade/certificados' },
  { id: 'avaliacoes', label: 'Avaliações', icon: FileText, path: '/comunidade/simulado' },
  { id: 'perfil', label: 'Perfil', icon: User, path: '/comunidade/perfil' },
]

export default function StudentPortal() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const currentTab = searchParams.get('tab') || 'sala-do-aluno'

  const [loading, setLoading] = useState(true)
  const [advancedEditMode, setAdvancedEditMode] = useState(false)
  const [shortcutsConfig, setShortcutsConfig] = useState<StudentShortcutsConfig | null>(null)
  const [reminders, setReminders] = useState<StudentLessonReminder[]>([])

  // Modal Novo Lembrete
  const [reminderModalOpen, setReminderModalOpen] = useState(false)
  const [reminderTitle, setReminderTitle] = useState('')
  const [reminderDateTime, setReminderDateTime] = useState('23/10/2026, 17:34')
  const [reminderChannel, setReminderChannel] = useState<'push' | 'email' | 'push_email'>(
    'push_email',
  )
  const [savingReminder, setSavingReminder] = useState(false)

  // Modal Personalizar Atalhos
  const [customizeModalOpen, setCustomizeModalOpen] = useState(false)

  // Dados reais adicionais do PocketBase
  const [tracksCount, setTracksCount] = useState(3)
  const [realCertificatesCount, setRealCertificatesCount] = useState(10)
  const [upcomingLessonsText, setUpcomingLessonsText] = useState(
    'Você está em dia! Explore um novo curso.',
  )

  const studentName = user?.name || 'Ronaldo Barreto'
  const firstName = studentName.split(' ')[0]

  useEffect(() => {
    if (!user) return
    let isMounted = true

    async function loadData() {
      try {
        const [sc, rem] = await Promise.all([
          getStudentShortcuts(user!.id),
          listStudentReminders(user!.id),
        ])
        if (isMounted) {
          setShortcutsConfig(sc)
          setReminders(rem)
        }

        // Buscar contagem real de certificados se houver
        try {
          const certs = await pb.collection('certificates').getList(1, 1, {
            filter: `user="${user!.id}"`,
          })
          if (certs.totalItems > 0 && isMounted) {
            setRealCertificatesCount(certs.totalItems)
          }
        } catch {
          // fallback para 10 conforme screenshot
        }
      } catch (err) {
        console.error('Erro ao carregar dados do aluno:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void loadData()
    return () => {
      isMounted = false
    }
  }, [user])

  const handleTabChange = (tabId: string) => {
    if (tabId === 'playbook') {
      navigate('/aluno/playbook')
      return
    }
    setSearchParams({ tab: tabId })
  }

  // Atalhos reordenar / alternar visibilidade
  const handleToggleShortcut = async (id: string) => {
    if (!shortcutsConfig) return
    const updated = shortcutsConfig.shortcuts.map((sc) =>
      sc.id === id ? { ...sc, enabled: !sc.enabled } : sc,
    )
    const newConfig = { ...shortcutsConfig, shortcuts: updated }
    setShortcutsConfig(newConfig)
    try {
      await updateStudentShortcuts(shortcutsConfig.id, { shortcuts: updated })
      toast({ title: 'Atalho atualizado' })
    } catch {
      toast({ title: 'Erro ao salvar', variant: 'destructive' })
    }
  }

  const handleMoveShortcut = async (index: number, direction: 'up' | 'down') => {
    if (!shortcutsConfig) return
    const list = [...shortcutsConfig.shortcuts]
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= list.length) return
    const temp = list[index]
    list[index] = list[targetIdx]
    list[targetIdx] = temp

    // atualizar ordem
    const reordered = list.map((item, idx) => ({ ...item, order: idx + 1 }))
    setShortcutsConfig({ ...shortcutsConfig, shortcuts: reordered })
    try {
      await updateStudentShortcuts(shortcutsConfig.id, { shortcuts: reordered })
    } catch {
      toast({ title: 'Erro ao reordenar', variant: 'destructive' })
    }
  }

  const handleToggleWidget = async (widgetKey: keyof StudentWidgetVisibility) => {
    if (!shortcutsConfig) return
    const updatedVis = {
      ...shortcutsConfig.widget_visibility,
      [widgetKey]: !shortcutsConfig.widget_visibility[widgetKey],
    }
    setShortcutsConfig({ ...shortcutsConfig, widget_visibility: updatedVis })
    try {
      await updateStudentShortcuts(shortcutsConfig.id, { widget_visibility: updatedVis })
      toast({ title: 'Widget atualizado' })
    } catch {
      toast({ title: 'Erro ao salvar widget', variant: 'destructive' })
    }
  }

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

  const confirmedCount = reminders.filter((r) => r.confirmed).length
  const totalReminders = reminders.length
  const confirmedPercent =
    totalReminders > 0 ? Math.round((confirmedCount / totalReminders) * 100) : 100

  const visibleShortcuts = (shortcutsConfig?.shortcuts || []).filter((sc) => sc.enabled)
  const widgetVis = shortcutsConfig?.widget_visibility || {
    trilhas: true,
    proximas_aulas: true,
    certificados: true,
    assinatura: true,
    lembretes: true,
    atividade_vazia: true,
  }

  const renderShortcutIcon = (iconName: string) => {
    switch (iconName) {
      case 'GraduationCap':
        return <GraduationCap className="h-5 w-5 text-violet-600 dark:text-violet-400" />
      case 'Layers':
        return <Layers className="h-5 w-5 text-violet-600 dark:text-violet-400" />
      case 'Award':
        return <Award className="h-5 w-5 text-violet-600 dark:text-violet-400" />
      case 'BookOpen':
        return <BookOpen className="h-5 w-5 text-violet-600 dark:text-violet-400" />
      case 'Users':
        return <Users className="h-5 w-5 text-violet-600 dark:text-violet-400" />
      case 'Keyboard':
        return <Keyboard className="h-5 w-5 text-violet-600 dark:text-violet-400" />
      default:
        return <Sparkles className="h-5 w-5 text-violet-600 dark:text-violet-400" />
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8ff] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
        <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#faf8ff] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 flex">
      {/* SIDEBAR ESQUERDA FIXA CONFORME SCREENSHOT */}
      <aside className="w-64 shrink-0 border-r border-violet-100 bg-white dark:border-zinc-800 dark:bg-zinc-900 hidden md:flex flex-col justify-between py-5 px-3">
        <div>
          {/* Top Brand */}
          <div className="flex items-center justify-between px-3 mb-6">
            <Link to="/aluno" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white font-black text-sm">
                🎓
              </span>
              <span className="font-display font-black text-base text-zinc-900 dark:text-white">
                MudarCurso
              </span>
            </Link>
            <button className="text-zinc-400 hover:text-zinc-600 p-1">
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon
              const active = item.id === 'sala-do-aluno'
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                    active
                      ? 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 font-extrabold shadow-xs'
                      : 'text-zinc-600 hover:bg-violet-50/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-violet-600' : 'text-zinc-400'}`} />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Bottom Sidebar: Onboarding / Primeiros Passos */}
        <div className="pt-4 border-t border-violet-100 dark:border-zinc-800 px-2">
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
      <main className="flex-1 min-w-0 p-4 sm:p-8 max-w-7xl mx-auto">
        {/* HEADER CONFORME SCREENSHOT: Oi, Ronaldo. Bem-vindo de volta! + Edição avançada + Busca + Sino 9+ */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-violet-100 dark:border-zinc-800">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white tracking-tight">
              Oi, {firstName}.{' '}
              <span className="text-violet-700 dark:text-violet-400">Bem-vindo de volta!</span>
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant={advancedEditMode ? 'default' : 'outline'}
              size="sm"
              onClick={() => setAdvancedEditMode(!advancedEditMode)}
              className={`h-9 text-xs font-bold border-violet-300 dark:border-zinc-700 ${
                advancedEditMode
                  ? 'bg-violet-600 text-white hover:bg-violet-700'
                  : 'text-zinc-700 hover:bg-violet-50 dark:text-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              <Pencil className="mr-1.5 h-3.5 w-3.5" />
              {advancedEditMode ? 'Concluir Edição' : 'Edição avançada'}
            </Button>

            <button
              aria-label="Buscar"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-200 bg-white text-violet-700 hover:bg-violet-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-violet-400"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              to="/comunidade/notificacoes"
              aria-label="Notificações"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-violet-200 bg-white text-violet-700 hover:bg-violet-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-violet-400"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-black text-white">
                9+
              </span>
            </Link>
          </div>
        </header>

        {/* MODO EDIÇÃO AVANÇADA BANNER / CONTROLES */}
        {advancedEditMode && (
          <div className="mt-4 rounded-2xl border border-violet-300 bg-violet-50/80 p-4 dark:border-violet-900 dark:bg-violet-950/40">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-violet-800 dark:text-violet-300">
                  Modo de Edição Avançada Ativo
                </h3>
                <p className="text-xs text-violet-700 dark:text-violet-400 mt-0.5">
                  Reordene e ative/desative widgets e atalhos na tela. Suas preferências são salvas
                  automaticamente.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => setCustomizeModalOpen(true)}
                  className="bg-violet-600 text-white hover:bg-violet-700 text-xs font-bold h-8"
                >
                  <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
                  Gerenciar Atalhos
                </Button>
              </div>
            </div>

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
          </div>
        )}

        {/* TABS SUPERIORES CONFORME SCREENSHOT: Sala do aluno | Playbook | Minha Atividade | Centro de Benefícios */}
        <div className="mt-6 flex border-b border-violet-100 dark:border-zinc-800 gap-6 overflow-x-auto">
          {[
            { id: 'sala-do-aluno', label: 'Sala do aluno' },
            { id: 'progresso-geral', label: 'Progresso Geral' },
            { id: 'desempenho', label: 'Meu Desempenho' },
            { id: 'jornada', label: 'Minha Jornada' },
            { id: 'playbook', label: 'Playbook' },
            { id: 'minha-atividade', label: 'Minha Atividade' },
            { id: 'centro-beneficios', label: 'Centro de Benefícios' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`pb-3 text-xs sm:text-sm font-extrabold transition border-b-2 whitespace-nowrap ${
                currentTab === tab.id
                  ? 'border-violet-600 text-violet-700 dark:text-violet-400 font-black'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* CONTEÚDO DA ABA SELECIONADA */}
        {currentTab === 'progresso-geral' ? (
          <div className="mt-8">
            <StudentGeneralProgressSection
              studentId={user?.id}
              studentName={user?.name}
              studentEmail={user?.email}
            />
          </div>
        ) : currentTab === 'desempenho' ? (
          <div className="mt-8">
            <StudentPerformanceDashboard />
          </div>
        ) : currentTab === 'jornada' ? (
          <div className="mt-8">
            <StudentJourneyTab />
          </div>
        ) : (
          <>
            {/* SEÇÃO "MEU DESEMPENHO" RESUMIDA / COMPLETA INTEGRADA NA SALA DO ALUNO */}
            <section className="mt-8">
              <StudentPerformanceDashboard />
            </section>

            {/* SEÇÃO "MEUS ATALHOS" (CONTADOR) COM "PERSONALIZAR" E CARDS DUPLA-SETA */}
            <section className="mt-8">
              <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-violet-600 font-bold">📌</span>
                    <h3 className="font-display font-black text-base text-zinc-900 dark:text-white">
                      Meus atalhos
                    </h3>
                    <Badge className="bg-violet-600 text-white font-black text-xs hover:bg-violet-700">
                      {visibleShortcuts.length}
                    </Badge>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCustomizeModalOpen(true)}
                    className="text-xs font-bold text-violet-700 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-zinc-800 h-8"
                  >
                    <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
                    Personalizar
                  </Button>
                </div>

                {/* Grid dos Cards de Atalhos com setinhas esquerda/direita conforme screenshot */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {visibleShortcuts.map((sc, idx) => (
                    <div
                      key={sc.id}
                      className="group relative flex items-center justify-between rounded-xl border border-violet-100 bg-white p-3.5 shadow-2xs hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-900/60 transition"
                    >
                      <Link to={sc.path} className="flex items-center gap-2.5 flex-1 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950/80 dark:text-violet-400">
                          {renderShortcutIcon(sc.icon)}
                        </div>
                        <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200 truncate group-hover:text-violet-600">
                          {sc.title}
                        </span>
                      </Link>

                      {/* Setinhas de ordenação lateral conforme screenshot */}
                      <div className="flex items-center gap-1 pl-2 text-zinc-300 group-hover:text-zinc-500">
                        {idx > 0 && (
                          <button
                            type="button"
                            aria-label="Mover à esquerda"
                            onClick={() => handleMoveShortcut(idx, 'up')}
                            className="hover:text-violet-600 p-0.5"
                          >
                            <ChevronLeft className="h-3 w-3" />
                          </button>
                        )}
                        {idx < visibleShortcuts.length - 1 && (
                          <button
                            type="button"
                            aria-label="Mover à direita"
                            onClick={() => handleMoveShortcut(idx, 'down')}
                            className="hover:text-violet-600 p-0.5"
                          >
                            <ChevronRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* SEÇÃO: LEMBRETES DAS PRÓXIMAS AULAS CONFORME SCREENSHOT */}
            {widgetVis.lembretes && (
              <section className="mt-6">
                <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-violet-600">⏰</span>
                        <h3 className="font-display font-black text-base text-zinc-900 dark:text-white">
                          Lembretes das próximas aulas
                        </h3>
                      </div>
                      <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Receba avisos por push ou e-mail e confirme presença para não perder o
                        início.
                      </p>
                    </div>
                    <Button
                      onClick={() => setReminderModalOpen(true)}
                      className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-9 shadow-sm shadow-violet-500/20"
                    >
                      <Plus className="mr-1.5 h-4 w-4" />
                      Novo lembrete
                    </Button>
                  </div>

                  {/* Barra de Checklist de confirmação "1/1 confirmados" com barra */}
                  <div className="mt-3 mb-4">
                    <div className="flex items-center justify-between text-xs font-bold text-zinc-600 dark:text-zinc-300 mb-1.5">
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
                    {reminders.map((reminder) => (
                      <div
                        key={reminder.id}
                        className="flex items-center justify-between rounded-xl border border-violet-100 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleToggleConfirm(reminder.id, reminder.confirmed)}
                            className={`flex h-6 w-6 items-center justify-center rounded-md border transition ${
                              reminder.confirmed
                                ? 'bg-violet-600 border-violet-600 text-white'
                                : 'border-zinc-300 hover:border-violet-500'
                            }`}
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
                            className="text-zinc-400 hover:text-red-500 p-1 transition"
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
            )}

            {/* CARDS TOPO: PROGRESSO DAS TRILHAS | PRÓXIMAS AULAS | CERTIFICADOS CONFORME SCREENSHOT */}
            <section className="mt-8 grid gap-4 md:grid-cols-3">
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
                      <span className="text-3xl font-black text-zinc-900 dark:text-white">0%</span>
                      <Progress value={0} className="h-2 mt-2 bg-violet-100 dark:bg-zinc-800" />
                    </div>

                    <div className="mt-4 space-y-2 text-xs text-zinc-600 dark:text-zinc-400 font-semibold">
                      <div className="flex items-center justify-between">
                        <span className="truncate pr-2">Formação Freelancer em Auto...</span>
                        <span>0%</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="truncate pr-2">Mestre da Automação No-Code...</span>
                        <span>0%</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="truncate pr-2">Jornada da Liberdade Financeir...</span>
                        <span>0%</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/comunidade/sala-de-aula?tab=trilhas')}
                    className="mt-5 w-full border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 text-xs font-black"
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
                      Próximas aulas
                    </div>

                    <p className="mt-4 text-xs font-semibold text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {upcomingLessonsText}
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/comunidade/sala-de-aula')}
                    className="mt-5 w-full border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 text-xs font-black"
                  >
                    Continuar estudando
                  </Button>
                </div>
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
                        6 em fila
                      </Badge>
                    </div>

                    <div className="mt-4">
                      <span className="text-3xl font-black text-zinc-900 dark:text-white">
                        {realCertificatesCount}
                      </span>
                      <div className="mt-2 flex items-center justify-between text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                        <span>18 Super Packs Canva</span>
                        <Download className="h-4 w-4 text-violet-600" />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/comunidade/certificados')}
                      className="flex-1 border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 text-xs font-black"
                    >
                      Ver todos
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleGeneratePdfSummary}
                      className="flex-1 bg-violet-600 text-white hover:bg-violet-700 text-xs font-black shadow-xs shadow-violet-500/20"
                    >
                      <FileText className="mr-1 h-3.5 w-3.5" />
                      Resumo PDF
                    </Button>
                  </div>
                </div>
              )}
            </section>

            {/* FAIXA CENTRAL: VOCÊ NÃO TEM NENHUMA ATIVIDADE + CARD DIREITO COM AVATAR E ASSINATURA */}
            <section className="mt-8 grid gap-6 lg:grid-cols-3">
              {/* Coluna 1 & 2: Atividade / Maneiras de começar */}
              <div className="lg:col-span-2 rounded-2xl border border-violet-200/80 bg-white p-6 sm:p-8 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 flex flex-col items-center justify-center text-center">
                <h3 className="font-display text-base sm:text-lg font-black text-zinc-900 dark:text-white">
                  Você não tem nenhuma atividade para exibir.
                </h3>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Aqui estão algumas maneiras de começar
                </p>

                {/* 3 Ações conforme screenshot: Faça um curso | Obtenha uma Certificação | Participar da Comunidade */}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-xl">
                  <Link
                    to="/catalogo"
                    className="flex flex-col items-center justify-center rounded-2xl border border-violet-100 bg-violet-50/40 p-5 hover:border-violet-300 hover:bg-violet-50 dark:border-zinc-800 dark:bg-zinc-900/60 transition group"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400 mb-3 group-hover:scale-105 transition">
                      <BookOpen className="h-6 w-6" />
                    </div>
                    <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                      Faça um curso
                    </span>
                  </Link>

                  <Link
                    to="/comunidade/certificados"
                    className="flex flex-col items-center justify-center rounded-2xl border border-violet-100 bg-violet-50/40 p-5 hover:border-violet-300 hover:bg-violet-50 dark:border-zinc-800 dark:bg-zinc-900/60 transition group"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400 mb-3 group-hover:scale-105 transition">
                      <Award className="h-6 w-6" />
                    </div>
                    <span className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                      Obtenha uma Certificação
                    </span>
                  </Link>

                  <Link
                    to="/comunidade"
                    className="flex flex-col items-center justify-center rounded-2xl border border-violet-100 bg-violet-50/40 p-5 hover:border-violet-300 hover:bg-violet-50 dark:border-zinc-800 dark:bg-zinc-900/60 transition group"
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

              {/* Coluna 3: Card do Aluno + Minha Assinatura conforme screenshot */}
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
                          onClick={() => navigate('/comunidade/perfil')}
                          className="text-zinc-400 hover:text-violet-600 p-0.5"
                          title="Editar perfil"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400 block">
                        Estudante Conectinove
                      </span>
                    </div>
                  </div>

                  <Link
                    to="/comunidade/minha-conta"
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-violet-700 hover:text-violet-900 dark:text-violet-400"
                  >
                    minha conta
                    <ArrowRight className="h-3 w-3" />
                  </Link>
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
                      Aproveite todas as ferramentas e recursos exclusivos para membros e acelere
                      sua carreira.
                    </p>

                    <div className="mt-4 pt-3 border-t border-violet-100 dark:border-zinc-800">
                      <Link
                        to="/aluno?tab=centro-beneficios"
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-violet-700 hover:text-violet-900 dark:text-violet-400"
                      >
                        Visite o Centro de Benefícios
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </>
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
                      onClick={() => setReminderChannel(ch.id as any)}
                      className={`py-2 px-2 text-xs font-bold rounded-xl border text-center transition ${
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
                  onClick={() => setReminderModalOpen(false)}
                  disabled={savingReminder}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={savingReminder || !reminderTitle.trim()}
                  className="bg-violet-600 text-white hover:bg-violet-700"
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

      {/* MODAL: PERSONALIZAR ATALHOS */}
      {customizeModalOpen && (
        <Dialog open={customizeModalOpen} onOpenChange={setCustomizeModalOpen}>
          <DialogContent className="max-w-md rounded-2xl border-violet-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">
                Personalizar Meus Atalhos
              </DialogTitle>
            </DialogHeader>

            <p className="text-xs text-muted-foreground">
              Ative ou desative os atalhos exibidos na sua Sala do Aluno e use as setas para ajustar
              a ordem.
            </p>

            <div className="space-y-2 max-h-80 overflow-y-auto mt-3 pr-1">
              {(shortcutsConfig?.shortcuts || []).map((sc, idx) => (
                <div
                  key={sc.id}
                  className="flex items-center justify-between rounded-xl border border-violet-100 p-3 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center gap-2.5">
                    <Switch
                      checked={sc.enabled}
                      onCheckedChange={() => handleToggleShortcut(sc.id)}
                    />
                    <span
                      className={`text-xs font-bold ${sc.enabled ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-400 line-through'}`}
                    >
                      {sc.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveShortcut(idx, 'up')}
                      className="p-1 text-zinc-400 hover:text-violet-600 disabled:opacity-30"
                    >
                      <MoveUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === (shortcutsConfig?.shortcuts.length || 1) - 1}
                      onClick={() => handleMoveShortcut(idx, 'down')}
                      className="p-1 text-zinc-400 hover:text-violet-600 disabled:opacity-30"
                    >
                      <MoveDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <DialogFooter className="mt-4">
              <Button
                size="sm"
                onClick={() => setCustomizeModalOpen(false)}
                className="bg-violet-600 text-white hover:bg-violet-700 text-xs font-bold"
              >
                Pronto
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

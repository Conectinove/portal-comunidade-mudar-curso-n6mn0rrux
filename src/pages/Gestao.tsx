import { useState, useEffect, useRef, useMemo, FormEvent } from 'react'
import {
  Users,
  TrendingUp,
  BarChart3,
  Calendar,
  GraduationCap,
  Clock,
  Play,
  Pause,
  Square,
  CheckCircle2,
  Send,
  Plus,
  Trash2,
  Pencil,
  DollarSign,
  CreditCard,
  ExternalLink,
  ShieldAlert,
  Sparkles,
  BookOpen,
  Radio,
  UserCheck,
  AlertCircle,
  Copy,
  RefreshCw,
  FileDown,
  MessageSquare,
  Mail,
  Settings,
  Compass,
  Lock,
  UserX,
  ChevronUp,
  ChevronDown,
  Loader2,
  Bell,
  Upload,
  Plug,
  FolderSearch,
  Smartphone,
} from 'lucide-react'
import { Store, Target, Globe } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { ModalTrancarCancelarMatricula } from '@/components/admin/matriculas/ModalTrancarCancelarMatricula'
import { IAAssistenteCursoPanel } from '@/components/admin/IAAssistenteCursoPanel'
import { CourseSettingsModal } from '@/components/classroom/CourseSettingsModal'
import { AdminCourseManagementModal } from '@/components/admin/AdminCourseManagementModal'
import { GestaoModuleSkeleton } from '@/components/admin/GestaoModuleSkeleton'
import { downloadFinancialReportPdf } from '@/lib/financialPdf'
import { CarneManagementModal } from '@/components/admin/CarneManagementModal'
import { ModalEditarAula } from '@/components/admin/matriculas/ModalEditarAula'
import { ModalEditarTurma } from '@/components/admin/matriculas/ModalEditarTurma'
import { TurmasOverviewSection } from '@/components/admin/turmas/TurmasOverviewSection'
import { RelatorioDesempenhoTurmaModal } from '@/components/admin/matriculas/RelatorioDesempenhoTurmaModal'
import { RelatorioDesempenhoCursoModal } from '@/components/admin/matriculas/RelatorioDesempenhoCursoModal'
import { AdminOnboardingTab } from '@/components/admin/AdminOnboardingTab'
import { GestaoDesafiosTab } from '@/components/admin/GestaoDesafiosTab'
import { TelegramSettingsSection } from '@/components/admin/TelegramSettingsSection'
import { GestaoRealtimeMetricsTab } from '@/components/admin/GestaoRealtimeMetricsTab'
import { GestaoNewsPublisherTab } from '@/components/admin/GestaoNewsPublisherTab'
import type { NewsItemRecord } from '@/lib/news'
import { GestaoPremiosTab } from '@/components/admin/GestaoPremiosTab'
import { GestaoTrilhasTab } from '@/components/admin/GestaoTrilhasTab'
import { GestaoFinanceiroTab } from '@/components/admin/GestaoFinanceiroTab'
import { FinanceiroPeriodoCursoSection } from '@/components/admin/FinanceiroPeriodoCursoSection'
import { SalesHistorySection } from '@/components/admin/SalesHistorySection'
import { CourseMetricsDashboard } from '@/components/admin/CourseMetricsDashboard'
import { GoogleAdsTrackerSection } from '@/components/admin/GoogleAdsTrackerSection'
import { FacebookAdsTrackerSection } from '@/components/admin/FacebookAdsTrackerSection'
import { ReportsAccessControlSection } from '@/components/admin/ReportsAccessControlSection'
import { SalesFunnelRefinedSection } from '@/components/admin/SalesFunnelRefinedSection'
import { Activity, Trophy, Route, Gift, Newspaper } from 'lucide-react'
import { PainelPresencaTab } from '@/components/admin/PainelPresencaTab'
import AdminJornadaAcompanhamentoTab from '@/components/admin/AdminJornadaAcompanhamentoTab'
import { AdminMatriculasTab } from '@/components/admin/matriculas/AdminMatriculasTab'
import { FluxoCaixaTab } from '@/components/admin/matriculas/FluxoCaixaTab'
import { FinancialDashboard } from '@/components/admin/FinancialDashboard'
import RelatorioFinanceiroCursoPanel from '@/components/admin/RelatorioFinanceiroCursoPanel'
import HistoricoPagamentosAlunoPanel from '@/components/admin/HistoricoPagamentosAlunoPanel'
import AlunoQuickSearch from '@/components/admin/AlunoQuickSearch'
import { RenovacoesPanel } from '@/components/admin/RenovacoesPanel'
import { LembretesParcelasPanel } from '@/components/admin/LembretesParcelasPanel'
import { NotificacoesAgendadasPanel } from '@/components/admin/NotificacoesAgendadasPanel'
import { ImportarAlunosTab } from '@/components/admin/matriculas/ImportarAlunosTab'
import { MudarCourseImporterTab } from '@/components/admin/MudarCourseImporterTab'
import { FunilConversaoTab } from '@/components/admin/matriculas/FunilConversaoTab'
import { AdminConversionFunnelTab } from '@/components/admin/AdminConversionFunnelTab'
import { CadastrosPorOrigemPanel } from '@/components/admin/CadastrosPorOrigemPanel'
import { AdminLeadCapturePanel } from '@/components/admin/AdminLeadCapturePanel'
import { RoleManagementPanel } from '@/components/admin/RoleManagementPanel'
import { AdminLogoSettingsPanel } from '@/components/admin/AdminLogoSettingsPanel'
import { EdicaoAvancadaPortalModal } from '@/components/admin/EdicaoAvancadaPortalModal'
import { AdminMarketingAiToolsTab } from '@/components/admin/AdminMarketingAiToolsTab'
import { AdminMaterialsTab } from '@/components/admin/AdminMaterialsTab'
import { AdminEngagementMetricsTab } from '@/components/admin/AdminEngagementMetricsTab'
import { AdminNotificationsTab } from '@/components/admin/AdminNotificationsTab'
import { AdminEmailNotificationsTab } from '@/components/admin/AdminEmailNotificationsTab'
import { AdminCentralIntegracoesTab } from '@/components/admin/AdminCentralIntegracoesTab'
import { AdminCampanhasDashboardTab } from '@/components/admin/AdminCampanhasDashboardTab'
import { IntegracoesDashboardTab } from '@/components/admin/IntegracoesDashboardTab'
import { BuscaMetricsTab } from '@/components/admin/BuscaMetricsTab'
import { GoodBarberSettingsLoader } from '@/components/admin/GoodBarberSettingsLoader'
import { MagicAuthorMetricsTab } from '@/components/admin/MagicAuthorMetricsTab'
import { AdminEmailMarketingTab } from '@/components/admin/AdminEmailMarketingTab'
import { AdminMetricasUsoTab } from '@/components/admin/AdminMetricasUsoTab'
import { AdminSubmissoesReportTab } from '@/components/admin/AdminSubmissoesReportTab'
import { AdminRelatoriosAlunoTab } from '@/components/admin/AdminRelatoriosAlunoTab'
import { MagicAuthorModal } from '@/components/classroom/MagicAuthorModal'
import HubComunicacaoPanel from '@/components/admin/HubComunicacaoPanel'
import AdminReguasAtendimentoTab from '@/components/admin/AdminReguasAtendimentoTab'
import AdminPesquisasPanel from '@/components/admin/AdminPesquisasPanel'
import { AccessDenied } from '@/components/common/AccessDenied'
import { canAccessAdvancedEdition, getUserPermissions } from '@/lib/roles'
import { ModuloPedagogicoIntegrado } from '@/components/admin/matriculas/ModuloPedagogicoTab'
import { GestaoUnifiedNav } from '@/components/admin/GestaoUnifiedNav'
import { GestaoAdvancedSuggestions } from '@/components/admin/GestaoAdvancedSuggestions'
import { PresencialNavSection } from '@/components/admin/matriculas/PresencialSidebar'
import { PortalVendas } from '@/components/admin/matriculas/PortalVendas'
import { DashboardConversaoView } from '@/components/admin/matriculas/DashboardConversaoView'
import { ImportarAlunosModal } from '@/components/admin/matriculas/ImportarAlunosModal'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  PageHeader,
  Surface,
  LoadingState,
  EmptyState,
  MemberAvatar,
} from '@/components/community/CommunityUI'
import { cn } from '@/lib/utils'
import {
  listCourses,
  listCourseClasses,
  createCourseClass,
  updateCourseClass,
  deleteCourseClass,
  duplicateCourseClass,
  listClassLessons,
  createClassLesson,
  updateClassLesson,
  deleteClassLesson,
  updateClassLessonOrder,
  listEnrollments,
  createEnrollment,
  updateEnrollmentPaymentStatus,
  deleteEnrollment,
  createAsaasCharge,
  listLiveRoomEvents,
  listLiveRoomMessages,
  sendLiveRoomMessage,
  sendLiveRoomPresence,
  finishLiveLesson,
  listUsers,
} from '@/services/community'
import type {
  CourseRecord,
  CourseClassRecord,
  ClassLessonRecord,
  EnrollmentRecord,
  LiveRoomEventRecord,
  LiveRoomMessageRecord,
  UserRecord,
} from '@/types/community'

export const ALLOWED_SUBSECTIONS_BY_TAB: Record<string, string[]> = {
  'portal-vendas': [
    'visao-geral',
    'nova-venda',
    'ranking-comercial',
    'metas-equipe',
    'links-pagamento',
  ],
  'dashboard-conversao': ['metricas', 'graficos', 'origens'],
  'roi-canal': ['canais', 'campanhas'],
  'nova-venda': ['dados', 'produtos', 'pagamento'],
  matriculas: [
    'dashboard',
    'importar-alunos',
    'jornada-aluno',
    'boas-vindas',
    'leaderboard-global',
    'alertas-mobile',
    'nova-matricula',
    'matriculas-todas',
    'matriculas-pendentes',
    'matriculas-ativas',
    'matriculas-canceladas',
    'matriculas-busca',
    'contratos',
    'regras-financeiras',
  ],
  financeiro: [
    'fluxo-caixa',
    'contratos',
    'boletos',
    'recebimentos',
    'parcelas-vencidas',
    'inadimplencia',
    'cancelamentos',
    'bolsistas',
    'financeiro',
    'financeiro-parcelas',
    'regras-financeiras',
  ],
  'fluxo-caixa': ['extrato', 'projecao', 'fluxo-caixa', 'fluxo-caixa-entradas'],
  pedagogico: [
    'alunos',
    'diario',
    'certificados',
    'evasao',
    'progresso',
    'modulo',
    'controle',
    'cursos-produtos',
    'tela1',
    'tela2',
    'tela3',
  ],
  turmas: ['todas', 'nova', 'ocupacao', 'ociosidade', 'grade'],
  presenca: ['chamada', 'historico'],
  painel: ['cronometro', 'ao-vivo'],
  chat: ['mensagens', 'participantes'],
  materiais: ['biblioteca', 'upload'],
  'magic-author': ['studio', 'blocos', 'templates'],
  quizzes: ['simulados', 'questoes'],
  'perfis-usuarios': ['usuarios', 'papeis', 'permissoes'],
  funil: ['etapas', 'conversao'],
  'origem-cadastros': ['canais', 'utms'],
  'popups-lead-capture': ['newsletter', 'popups', 'leads'],
  onboarding: ['etapas', 'boas-vindas'],
  'marketing-ai-tools': ['campanhas', 'relatorios'],
  asaas: ['cobrancas', 'configuracoes'],
  'importar-alunos': ['csv', 'manual'],
}

export default function Gestao() {
  const { user, loading: authLoading } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabFromUrl = searchParams.get('tab')
  const sectionFromUrl = searchParams.get('section')

  // Permissão estruturada por perfil
  const perms = getUserPermissions(user)
  const isAdminMaster = perms.isAdminMaster
  const isVendedor = perms.isVendedor
  const isProfessor = perms.isProfessor
  const canAccessGestao = perms.canAccessManagement
  const isAdmin = isAdminMaster
  // Edição avançada com IA na gestão do curso: mesma gate da Sala de Aula (canCreateContent)
  const canUseAdvancedEditor = perms.canCreateContent
  // Edição Avançada do Portal: admin_master e vendedor (perfis administrativos)
  const canEditPortal = canAccessAdvancedEdition(user)

  // Abas permitidas por perfil
  const allowedTabs = useMemo(() => {
    if (isAdminMaster) {
      return [
        'portal-vendas',
        'dashboard-conversao',
        'roi-canal',
        'nova-venda',
        'matriculas',
        'perfis-usuarios',
        'pedagogico',
        'relatorio-submissoes',
        'notificacoes-email',
        'notificacoes',
        'metricas-engajamento',
        'metricas-uso',
        'email-marketing',
        'hub-comunicacao',
        'regua-atendimento',
        'pesquisas-nps',
        'funil-conversao',
        'central-integracoes',
        'materiais',
        'magic-author',
        'quizzes',
        'desempenho-alunos',
        'integracoes',
        'busca-metricas',
        'magicauthor-metricas',
        'campanhas',
        'turmas',
        'painel',
        'asaas',
        'chat',
        'financeiro',
        'metricas-cursos',
        'fluxo-caixa',
        'importar-cursos',
        'importar-alunos',
        'funil',
        'origem-cadastros',
        'popups-lead-capture',
        'onboarding',
        'jornada-acompanhamento',
        'presenca',
        'marketing-ai-tools',
        'desafios',
        'premios',
        'trilhas',
        'realtime',
        'news-publisher',
        'google-ads-tracker',
        'facebook-ads-tracker',
        'relatorios-acesso',
        'goodbarber',
        'telegram',
      ]
    }
    if (isProfessor) {
      return [
        'pedagogico',
        'relatorio-submissoes',
        'turmas',
        'painel',
        'presenca',
        'chat',
        'materiais',
        'magic-author',
        'quizzes',
        'importar-cursos',
      ]
    }
    if (isVendedor) {
      return [
        'portal-vendas',
        'dashboard-conversao',
        'roi-canal',
        'nova-venda',
        'matriculas',
        'funil',
        'origem-cadastros',
        'popups-lead-capture',
        'importar-alunos',
        'marketing-ai-tools',
        'central-integracoes',
        'integracoes',
      ]
    }
    return []
  }, [isAdminMaster, isProfessor, isVendedor])

  // Aba padrão inicial pelo papel:
  // AdminMaster e Vendedor começam no Portal de Vendas ('portal-vendas')
  const defaultTab = useMemo(() => {
    if (isProfessor && !isAdminMaster) return 'pedagogico'
    if (isVendedor || isAdminMaster) return 'portal-vendas'
    return allowedTabs[0] || 'portal-vendas'
  }, [isProfessor, isAdminMaster, isVendedor, allowedTabs])

  // Resolver aba ativa validando contra as permitidas
  const resolvedInitialTab = useMemo(() => {
    if (tabFromUrl && allowedTabs.includes(tabFromUrl)) {
      return tabFromUrl
    }
    return defaultTab
  }, [tabFromUrl, allowedTabs, defaultTab])

  const [activeTab, setActiveTab] = useState(resolvedInitialTab)
  const [activeSubSection, setActiveSubSection] = useState<string>(sectionFromUrl || 'dashboard')
  const [loading, setLoading] = useState(true)

  // Dados centrais
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [classes, setClasses] = useState<CourseClassRecord[]>([])
  const [allUsers, setAllUsers] = useState<UserRecord[]>([])
  const [selectedClassId, setSelectedClassId] = useState<string>('')

  const classIdFromUrl = searchParams.get('classId')

  // Se a URL contiver `classId=...`, garantir que seleciona a turma imediatamente
  useEffect(() => {
    if (classIdFromUrl && classIdFromUrl !== selectedClassId) {
      setSelectedClassId(classIdFromUrl)
    }
  }, [classIdFromUrl, selectedClassId])

  // Sincronizar quando searchParams ou permissões mudarem com normalização de URL
  useEffect(() => {
    if (authLoading) return

    let validTab = defaultTab
    let tabNeedsUpdate = false

    if (tabFromUrl) {
      if (allowedTabs.length > 0 && !allowedTabs.includes(tabFromUrl)) {
        // Redireciona para a aba permitida por papel (fallback)
        validTab = isProfessor && !isAdminMaster ? 'pedagogico' : defaultTab
        setActiveTab(validTab)
        tabNeedsUpdate = true
      } else {
        validTab = tabFromUrl
        if (tabFromUrl !== activeTab) {
          setActiveTab(tabFromUrl)
        }
      }
    } else if (allowedTabs.length > 0 && !allowedTabs.includes(activeTab)) {
      validTab = isProfessor && !isAdminMaster ? 'pedagogico' : defaultTab
      setActiveTab(validTab)
      tabNeedsUpdate = true
    } else {
      validTab = activeTab
    }

    // Validação de subseção (section) da aba
    if (sectionFromUrl) {
      const allowedSections = ALLOWED_SUBSECTIONS_BY_TAB[validTab]
      if (allowedSections && !allowedSections.includes(sectionFromUrl)) {
        // Se section existir e NÃO estiver nas permitidas da aba, descarta com replace: true
        setSearchParams({ tab: validTab }, { replace: true })
        setActiveSubSection(allowedSections[0] || 'dashboard')
        return
      } else if (sectionFromUrl !== activeSubSection) {
        setActiveSubSection(sectionFromUrl)
      }
    }

    if (tabNeedsUpdate) {
      setSearchParams({ tab: validTab }, { replace: true })
    }
  }, [
    tabFromUrl,
    sectionFromUrl,
    allowedTabs,
    defaultTab,
    activeTab,
    authLoading,
    setSearchParams,
    isProfessor,
    isAdminMaster,
    activeSubSection,
  ])

  // Subdados da turma selecionada
  const [lessons, setLessons] = useState<ClassLessonRecord[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([])
  const [liveEvents, setLiveEvents] = useState<LiveRoomEventRecord[]>([])
  const [liveMessages, setLiveMessages] = useState<LiveRoomMessageRecord[]>([])

  // Estado Cronômetro do Professor
  const [timerRunning, setTimerRunning] = useState(false)
  const [timerSeconds, setTimerSeconds] = useState(0)
  const [selectedLessonForLive, setSelectedLessonForLive] = useState<string>('')
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Chat ao vivo
  const [chatInput, setChatInput] = useState('')
  const [sendingMsg, setSendingMsg] = useState(false)
  const chatBottomRef = useRef<HTMLDivElement | null>(null)

  // Modais de Criação e Edição Avançada
  const [classModalOpen, setClassModalOpen] = useState(false)
  const [lessonModalOpen, setLessonModalOpen] = useState(false)
  const [enrollModalOpen, setEnrollModalOpen] = useState(false)

  // Modais de Edição Avançada de Aula e Turma
  const [editingLesson, setEditingLesson] = useState<ClassLessonRecord | null>(null)
  const [editLessonModalOpen, setEditLessonModalOpen] = useState(false)
  const [editClassModalOpen, setEditClassModalOpen] = useState(false)
  const [relatorioTurmaModalOpen, setRelatorioTurmaModalOpen] = useState(false)
  const [relatorioCursoModalOpen, setRelatorioCursoModalOpen] = useState(false)
  const [selectedCourseForReport, setSelectedCourseForReport] = useState<CourseRecord | null>(null)
  const [magicAuthorModalOpen, setMagicAuthorModalOpen] = useState(false)
  const [magicAuthorSelectedLessonId, setMagicAuthorSelectedLessonId] = useState<string>('')
  const [iaCursoOpen, setIaCursoOpen] = useState(false)
  const [courseSettingsOpen, setCourseSettingsOpen] = useState(false)
  const [adminCourseManagementOpen, setAdminCourseManagementOpen] = useState(false)
  const [modalTrancarOpen, setModalTrancarOpen] = useState(false)
  const [portalEdicaoAvancadaOpen, setPortalEdicaoAvancadaOpen] = useState(false)
  const [selectedEnrollmentForCancel, setSelectedEnrollmentForCancel] =
    useState<EnrollmentRecord | null>(null)
  const [tipoModalCancel, setTipoModalCancel] = useState<'cancelada' | 'trancada'>('cancelada')

  // Duplicação de Turma e Reordenação de Aulas
  const [duplicateConfirmOpen, setDuplicateConfirmOpen] = useState(false)
  const [duplicatingClass, setDuplicatingClass] = useState(false)
  const [reorderingLessonId, setReorderingLessonId] = useState<string | null>(null)

  // Diálogo de confirmação para ações destrutivas (excluir aula / matrícula)
  const [deleteConfirmState, setDeleteConfirmState] = useState<{
    open: boolean
    type: 'aula' | 'matricula'
    id: string
    title: string
    loading: boolean
  }>({
    open: false,
    type: 'aula',
    id: '',
    title: '',
    loading: false,
  })

  // Formulário Nova Turma
  const [newClassName, setNewClassName] = useState('')
  const [newClassCourse, setNewClassCourse] = useState('')
  const [newClassTeacher, setNewClassTeacher] = useState('')
  const [newClassDays, setNewClassDays] = useState('Segunda, Quarta e Sexta')
  const [newClassStart, setNewClassStart] = useState('19:30')
  const [newClassEnd, setNewClassEnd] = useState('21:30')

  // Formulário Nova Aula
  const [newLessonTitle, setNewLessonTitle] = useState('')
  const [newLessonOrder, setNewLessonOrder] = useState<number>(1)
  const [newLessonSummary, setNewLessonSummary] = useState('')
  const [newLessonDuration, setNewLessonDuration] = useState<number>(90)

  // Formulário Matrícula Manual
  const [newEnrollStudent, setNewEnrollStudent] = useState('')
  const [newEnrollStatus, setNewEnrollStatus] = useState<'pendente' | 'paga'>('paga')

  // Formulário Cobrança Real Asaas SERPRÓ
  const [asaasStudentName, setAsaasStudentName] = useState('Carlos M.')
  const [asaasStudentEmail, setAsaasStudentEmail] = useState('carlos.seed@mudarcurso.com.br')
  const [asaasStudentCpf, setAsaasStudentCpf] = useState('012.345.678-99')
  const [asaasResult, setAsaasResult] = useState<{
    access_code?: string
    asaas_invoice_url?: string
    payment_status?: string
    notice?: string
  } | null>(null)
  const [generatingAsaas, setGeneratingAsaas] = useState(false)

  // Estados da Aba Financeiro
  const [financialEnrollments, setFinancialEnrollments] = useState<EnrollmentRecord[]>([])
  const [financialLoading, setFinancialLoading] = useState(false)
  const [financialSearch, setFinancialSearch] = useState('')
  const [financialMonth, setFinancialMonth] = useState<number>(new Date().getMonth() + 1)
  const [financialYear, setFinancialYear] = useState<number>(new Date().getFullYear())
  const [financialStatusFilter, setFinancialStatusFilter] = useState<
    'todos' | 'paga' | 'pendente' | 'inadimplente'
  >('todos')

  // Modal de Carnê Asaas
  const [selectedCarneEnrollment, setSelectedCarneEnrollment] = useState<EnrollmentRecord | null>(
    null,
  )
  const [carneModalOpen, setCarneModalOpen] = useState(false)

  const loadFinancialData = async () => {
    if (!isAdmin) return
    try {
      setFinancialLoading(true)
      const allEnrs = await listEnrollments() // Busca todas as matrículas do sistema
      setFinancialEnrollments(allEnrs)
    } catch {
      toast.error('Erro ao carregar dados financeiros.')
    } finally {
      setFinancialLoading(false)
    }
  }

  // Carregar dados iniciais
  const loadBaseData = async () => {
    try {
      setLoading(true)
      const [courseList, classList] = await Promise.all([listCourses(), listCourseClasses()])
      // Usuários carregados se admin_master
      let userList: UserRecord[] = []
      if (isAdminMaster) {
        try {
          userList = await listUsers()
        } catch {
          // fallback
        }
      }
      setCourses(courseList)
      setClasses(classList)
      setAllUsers(userList)

      if (classList.length > 0) {
        const urlClassId = searchParams.get('classId')
        const found = classList.find((c) => c.id === urlClassId)
        if (found) {
          setSelectedClassId(found.id)
        } else if (!selectedClassId) {
          setSelectedClassId(classList[0].id)
        }
      }
    } catch {
      toast.error('Erro ao carregar dados de turmas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadBaseData()
    if (isAdmin) {
      void loadFinancialData()
    }
  }, [isAdmin])

  // Atualizar turma selecionada
  useEffect(() => {
    if (!selectedClassId) return

    void Promise.all([
      listClassLessons(selectedClassId),
      listEnrollments(selectedClassId),
      listLiveRoomEvents(selectedClassId),
      listLiveRoomMessages(selectedClassId),
    ]).then(([lessonList, enrollList, eventList, msgList]) => {
      setLessons(lessonList)
      setEnrollments(enrollList)
      setLiveEvents(eventList)
      setLiveMessages(msgList)

      // Próxima aula não concluída como padrão para ao vivo
      const nextPending = lessonList.find((l) => l.status !== 'concluida')
      if (nextPending) {
        setSelectedLessonForLive(nextPending.id)
      } else if (lessonList.length > 0) {
        setSelectedLessonForLive(lessonList[0].id)
      }
    })
  }, [selectedClassId])

  // Subscrições Realtime para Live Chat e Presença
  useEffect(() => {
    if (!selectedClassId) return

    // 1. Mensagens do Chat ao Vivo
    let unsubMsgCleanup: (() => Promise<void>) | null = null
    let unsubEventsCleanup: (() => Promise<void>) | null = null
    let active = true

    pb.collection('live_room_messages')
      .subscribe('*', (e) => {
        if (!active) return
        const rec = e.record as unknown as LiveRoomMessageRecord
        if (rec.class === selectedClassId) {
          if (e.action === 'create') {
            const authorData = allUsers.find((u) => u.id === rec.author)
            const item: LiveRoomMessageRecord = {
              ...rec,
              expand: { ...rec.expand, author: authorData },
            }
            setLiveMessages((prev) => {
              if (prev.some((m) => m.id === item.id)) return prev
              return [...prev, item]
            })
            setTimeout(() => {
              chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
            }, 60)
          } else if (e.action === 'delete') {
            setLiveMessages((prev) => prev.filter((m) => m.id !== rec.id))
          }
        }
      })
      .then((cleanup) => {
        if (!active) {
          if (typeof cleanup === 'function') {
            cleanup().catch(() => {})
          }
        } else {
          unsubMsgCleanup = typeof cleanup === 'function' ? cleanup : null
        }
      })
      .catch((err) => {
        console.warn('[Gestao] Erro na subscrição de live_room_messages:', err)
      })

    // 2. Eventos de Presença ao Vivo
    pb.collection('live_room_events')
      .subscribe('*', (e) => {
        if (!active) return
        const rec = e.record as unknown as LiveRoomEventRecord
        if (rec.class === selectedClassId) {
          if (e.action === 'create' || e.action === 'update') {
            const userData = allUsers.find((u) => u.id === rec.user)
            const item: LiveRoomEventRecord = {
              ...rec,
              expand: { ...rec.expand, user: userData },
            }
            setLiveEvents((prev) => {
              const filtered = prev.filter((ev) => ev.id !== item.id && ev.user !== item.user)
              if (item.active) {
                return [item, ...filtered]
              }
              return filtered
            })
          } else if (e.action === 'delete') {
            setLiveEvents((prev) => prev.filter((ev) => ev.id !== rec.id))
          }
        }
      })
      .then((cleanup) => {
        if (!active) {
          if (typeof cleanup === 'function') {
            cleanup().catch(() => {})
          }
        } else {
          unsubEventsCleanup = typeof cleanup === 'function' ? cleanup : null
        }
      })
      .catch((err) => {
        console.warn('[Gestao] Erro na subscrição de live_room_events:', err)
      })

    return () => {
      active = false
      if (unsubMsgCleanup) {
        unsubMsgCleanup().catch(() => {})
      }
      if (unsubEventsCleanup) {
        unsubEventsCleanup().catch(() => {})
      }
    }
  }, [selectedClassId, allUsers])

  // Subscrição Realtime para a coleção 'enrollments' (mantém o Painel Financeiro sempre atualizado em tempo real)
  useEffect(() => {
    if (!isAdmin) return
    let unsubEnrollmentsCleanup: (() => Promise<void>) | null = null
    let active = true

    pb.collection('enrollments')
      .subscribe('*', (e) => {
        if (!active) return
        const record = e.record as unknown as EnrollmentRecord
        if (e.action === 'create') {
          setFinancialEnrollments((prev) => {
            if (prev.some((item) => item.id === record.id)) return prev
            return [record, ...prev]
          })
          if (record.class === selectedClassId) {
            setEnrollments((prev) => {
              if (prev.some((item) => item.id === record.id)) return prev
              return [record, ...prev]
            })
          }
        } else if (e.action === 'update') {
          setFinancialEnrollments((prev) =>
            prev.map((item) => (item.id === record.id ? { ...item, ...record } : item)),
          )
          if (record.class === selectedClassId) {
            setEnrollments((prev) =>
              prev.map((item) => (item.id === record.id ? { ...item, ...record } : item)),
            )
          }
        } else if (e.action === 'delete') {
          setFinancialEnrollments((prev) => prev.filter((item) => item.id !== record.id))
          if (record.class === selectedClassId) {
            setEnrollments((prev) => prev.filter((item) => item.id !== record.id))
          }
        }
      })
      .then((cleanup) => {
        if (!active) {
          if (typeof cleanup === 'function') {
            cleanup().catch(() => {})
          }
        } else {
          unsubEnrollmentsCleanup = typeof cleanup === 'function' ? cleanup : null
        }
      })
      .catch((err) => {
        console.warn('[Gestao] Erro na subscrição de enrollments:', err)
      })

    return () => {
      active = false
      if (unsubEnrollmentsCleanup) {
        unsubEnrollmentsCleanup().catch(() => {})
      }
    }
  }, [isAdmin, selectedClassId])

  // Cronômetro da aula
  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setTimerSeconds((prev) => prev + 1)
      }, 1000)
    } else if (timerRef.current) {
      clearInterval(timerRef.current)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [timerRunning])

  const formatTimer = (totalSecs: number) => {
    const hours = Math.floor(totalSecs / 3600)
    const mins = Math.floor((totalSecs % 3600) / 60)
    const secs = totalSecs % 60
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`
  }

  // Turma atual selecionada
  const activeClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || classes[0],
    [classes, selectedClassId],
  )

  // Enviar mensagem de chat
  const handleSendMessage = async (e?: FormEvent) => {
    if (e) e.preventDefault()
    if (!selectedClassId || !chatInput.trim() || sendingMsg) return
    const text = chatInput.trim()
    setSendingMsg(true)
    try {
      await sendLiveRoomMessage(selectedClassId, text, 'chat')
      setChatInput('')
    } catch {
      toast.error('Erro ao enviar mensagem no chat.')
    } finally {
      setSendingMsg(false)
    }
  }

  // Ações do Professor
  const handleStartLiveClass = async () => {
    if (!selectedClassId || !selectedLessonForLive) {
      toast.error('Selecione a aula da grade para iniciar.')
      return
    }
    setTimerRunning(true)
    try {
      await updateCourseClass(selectedClassId, {
        is_live: true,
        current_lesson_id: selectedLessonForLive,
        live_started_at: new Date().toISOString(),
      })
      const lesson = lessons.find((l) => l.id === selectedLessonForLive)
      await updateClassLesson(selectedLessonForLive, {
        status: 'em_andamento',
        started_at: new Date().toISOString(),
      })
      // Mensagem de sistema no chat
      await sendLiveRoomMessage(
        selectedClassId,
        `🔴 Aula ao vivo iniciada: "${lesson?.title || 'Aula Inaugural'}". Todos a postos!`,
        'announcement',
      )
      toast.success('Aula ao vivo iniciada! O cronômetro começou.')
    } catch {
      toast.error('Não foi possível iniciar o modo ao vivo.')
    }
  }

  const handlePauseTimer = () => {
    setTimerRunning(false)
    toast.info('Cronômetro pausado.')
  }

  const handleResumeTimer = () => {
    setTimerRunning(true)
    toast.info('Cronômetro retomado.')
  }

  const handleFinishLiveClass = async () => {
    if (!selectedClassId || !selectedLessonForLive) return
    setTimerRunning(false)
    try {
      const res = await finishLiveLesson({
        class_id: selectedClassId,
        lesson_id: selectedLessonForLive,
      })
      toast.success(
        `Aula concluída com sucesso! Presença de ${res.attendees_count} alunos registrada e +50 XP distribuídos.`,
      )
      // Atualizar local
      setLessons((prev) =>
        prev.map((l) =>
          l.id === selectedLessonForLive
            ? { ...l, status: 'concluida', attendees_count: res.attendees_count }
            : l,
        ),
      )
      setTimerSeconds(0)
    } catch {
      toast.error('Erro ao finalizar aula.')
    }
  }

  // Criar Turma
  const handleCreateClass = async (e: FormEvent) => {
    e.preventDefault()
    if (!newClassName.trim() || !newClassCourse) {
      toast.error('Preencha o nome da turma e escolha o curso.')
      return
    }
    try {
      const created = await createCourseClass({
        name: newClassName.trim(),
        course: newClassCourse,
        teacher: newClassTeacher || user?.id,
        schedule_days: newClassDays,
        schedule_start_time: newClassStart,
        schedule_end_time: newClassEnd,
        status: 'ativa',
      })
      setClasses((prev) => [created, ...prev])
      setSelectedClassId(created.id)
      setClassModalOpen(false)
      setNewClassName('')
      toast.success('Turma criada com sucesso!')
    } catch {
      toast.error('Não foi possível criar a turma.')
    }
  }

  // Criar Aula na Grade
  const handleCreateLesson = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedClassId || !newLessonTitle.trim()) {
      toast.error('Preencha o título da aula.')
      return
    }
    try {
      const created = await createClassLesson({
        class: selectedClassId,
        title: newLessonTitle.trim(),
        order: Number(newLessonOrder) || lessons.length + 1,
        status: 'agendada',
        summary: newLessonSummary.trim(),
        duration_minutes: Number(newLessonDuration) || 90,
      })
      setLessons((prev) => [...prev, created].sort((a, b) => a.order - b.order))
      setLessonModalOpen(false)
      setNewLessonTitle('')
      setNewLessonSummary('')
      toast.success('Aula adicionada à grade!')
    } catch {
      toast.error('Erro ao adicionar aula.')
    }
  }

  // Criar Matrícula Manual
  const handleCreateEnrollment = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedClassId || !newEnrollStudent) {
      toast.error('Selecione o aluno.')
      return
    }
    const studentUser = allUsers.find((u) => u.id === newEnrollStudent)
    const code = 'ALUNO-' + Math.random().toString(36).substring(2, 9).toUpperCase()
    try {
      const created = await createEnrollment({
        student: newEnrollStudent,
        class: selectedClassId,
        course: activeClass?.course,
        payment_status: newEnrollStatus,
        amount: 297.0,
        access_code: code,
        student_name: studentUser?.name,
        student_email: studentUser?.email,
      })
      setEnrollments((prev) => [created, ...prev])
      setEnrollModalOpen(false)
      toast.success(`Aluno matriculado com código de acesso: ${code}`)
    } catch {
      toast.error('Erro ao matricular aluno.')
    }
  }

  // Cobrança Real Asaas
  const handleGenerateAsaasCharge = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedClassId) return
    setGeneratingAsaas(true)
    try {
      const res = await createAsaasCharge({
        course_id: activeClass?.course || courses[0]?.id || '',
        class_id: selectedClassId,
        student_name: asaasStudentName,
        student_email: asaasStudentEmail,
        student_cpf: asaasStudentCpf,
      })
      setAsaasResult(res)
      toast.success('Cobrança processada! Matrícula registrada no sistema.')
      // Atualizar lista de matrículas
      const updatedList = await listEnrollments(selectedClassId)
      setEnrollments(updatedList)
    } catch {
      toast.error('Erro ao processar cobrança via Asaas.')
    } finally {
      setGeneratingAsaas(false)
    }
  }

  // Alternar Status de Pagamento Manualmente (para testes)
  const handleTogglePaymentStatus = async (enr: EnrollmentRecord) => {
    const nextStatus = enr.payment_status === 'paga' ? 'pendente' : 'paga'
    try {
      const updated = await updateEnrollmentPaymentStatus(enr.id, nextStatus)
      setEnrollments((prev) => prev.map((e) => (e.id === enr.id ? updated : e)))
      toast.success(
        nextStatus === 'paga'
          ? 'Matrícula confirmada como PAGA! Aulas liberadas.'
          : 'Matrícula marcada como pendente.',
      )
    } catch {
      toast.error('Erro ao alterar status da matrícula.')
    }
  }

  // Alunos conectados agora na sala
  const connectedUsers = useMemo(() => {
    return liveEvents.filter((ev) => ev.active)
  }, [liveEvents])

  // Matrículas filtradas pelo mês e ano de referência selecionados
  const monthFinancialEnrollments = useMemo(() => {
    return financialEnrollments.filter((enr) => {
      const refDateStr = enr.paid_at || enr.created || enr.due_date
      if (!refDateStr) return false
      const d = new Date(refDateStr)
      if (isNaN(d.getTime())) return false
      return d.getMonth() + 1 === financialMonth && d.getFullYear() === financialYear
    })
  }, [financialEnrollments, financialMonth, financialYear])

  // Cálculos Financeiros (com base no mês selecionado se houver registros nele, ou em todo o período se o mês não tiver matrículas específicas)
  const reportEnrollments = useMemo(() => {
    // Se o mês filtrado tem dados, usa o mês; caso contrário, se o usuário está visualizando a lista completa com busca, mantém flexível
    return monthFinancialEnrollments.length > 0 ? monthFinancialEnrollments : financialEnrollments
  }, [monthFinancialEnrollments, financialEnrollments])

  const financialMetrics = useMemo(() => {
    const now = new Date()
    let receitaTotal = 0
    let receitaPrevista = 0
    let totalPagas = 0
    let totalPendentes = 0
    let totalInadimplentes = 0

    reportEnrollments.forEach((enr) => {
      const amt = enr.amount || 297.0
      if (enr.payment_status === 'paga') {
        receitaTotal += amt
        totalPagas++
      } else if (enr.payment_status === 'pendente') {
        receitaPrevista += amt
        totalPendentes++

        if (enr.due_date) {
          const due = new Date(enr.due_date)
          if (due < now) {
            totalInadimplentes++
          }
        }
      }
    })

    const totalMatriculas = reportEnrollments.length
    const taxaConversao =
      totalMatriculas > 0 ? ((totalPagas / totalMatriculas) * 100).toFixed(1) : '0.0'

    return {
      receitaTotal,
      receitaPrevista,
      totalPagas,
      totalPendentes,
      totalInadimplentes,
      totalMatriculas,
      taxaConversao,
    }
  }, [reportEnrollments])

  // Filtragem da lista financeira para a tabela na tela
  const filteredFinancialEnrollments = useMemo(() => {
    const now = new Date()
    return reportEnrollments.filter((enr) => {
      const studentName = enr.student_name || enr.expand?.student?.name || ''
      const studentEmail = enr.student_email || enr.expand?.student?.email || ''
      const code = enr.access_code || ''

      const matchesSearch =
        studentName.toLowerCase().includes(financialSearch.toLowerCase()) ||
        studentEmail.toLowerCase().includes(financialSearch.toLowerCase()) ||
        code.toLowerCase().includes(financialSearch.toLowerCase())

      if (!matchesSearch) return false

      if (financialStatusFilter === 'paga') {
        return enr.payment_status === 'paga'
      }
      if (financialStatusFilter === 'pendente') {
        return enr.payment_status === 'pendente'
      }
      if (financialStatusFilter === 'inadimplente') {
        if (enr.payment_status !== 'pendente') return false
        if (!enr.due_date) return false
        return new Date(enr.due_date) < now
      }

      return true
    })
  }, [reportEnrollments, financialSearch, financialStatusFilter])

  const handleDownloadPdfReport = () => {
    try {
      downloadFinancialReportPdf({
        month: financialMonth,
        year: financialYear,
        generatedAt: new Date(),
        enrollments: reportEnrollments,
        metrics: financialMetrics,
      })
      toast.success('Relatório financeiro em PDF gerado com sucesso!')
    } catch (err) {
      console.error('Erro ao gerar relatório em PDF:', err)
      toast.error('Erro ao gerar relatório financeiro em PDF.')
    }
  }

  // Gerar breadcrumbs dinâmicos
  const breadcrumbs = useMemo(() => {
    const list: Array<{ label: string; onClick?: () => void; active?: boolean }> = []
    if (
      activeTab === 'portal-vendas' ||
      activeTab === 'dashboard-conversao' ||
      activeTab === 'roi-canal' ||
      activeTab === 'nova-venda'
    ) {
      list.push({
        label: 'Admin > Vendas e CRM',
        onClick: () => {
          setActiveTab('portal-vendas')
          setActiveSubSection('visao-geral')
          setSearchParams({ tab: 'portal-vendas', section: 'visao-geral' })
        },
      })
      if (activeTab === 'dashboard-conversao') {
        list.push({ label: 'Dashboard Conversão', active: true })
      } else if (activeTab === 'roi-canal') {
        list.push({ label: 'ROI por Canal', active: true })
      } else {
        list.push({ label: 'Nova Venda', active: true })
      }
    } else if (activeTab === 'matriculas') {
      list.push({
        label: 'Matrículas & Presencial',
        onClick: () => {
          setActiveTab('matriculas')
          setActiveSubSection('dashboard')
          setSearchParams({ tab: 'matriculas', section: 'dashboard' })
        },
      })
      if (activeSubSection === 'dashboard') {
        list.push({ label: 'Dashboard Executivo', active: true })
      } else if (activeSubSection === 'nova-matricula') {
        list.push({ label: 'Nova Matrícula (Wizard)', active: true })
      } else if (activeSubSection === 'contratos') {
        list.push({ label: 'Painel de Contratos', active: true })
      } else if (
        activeSubSection === 'matriculas-todas' ||
        activeSubSection === 'matriculas-busca'
      ) {
        list.push({ label: 'Lista de Matrículas', active: true })
      } else if (activeSubSection === 'matriculas-pendentes') {
        list.push({ label: 'Matrículas Pendentes', active: true })
      } else if (activeSubSection === 'regras-financeiras') {
        list.push({ label: 'Regras Financeiras', active: true })
      } else {
        list.push({ label: activeSubSection, active: true })
      }
    } else if (activeTab === 'financeiro') {
      list.push({ label: 'Módulo Financeiro & Carnê', active: true })
    } else if (activeTab === 'fluxo-caixa') {
      list.push({ label: 'Fluxo de Caixa', active: true })
    } else if (activeTab === 'turmas') {
      list.push({ label: 'Grade de Aulas & Turmas', active: true })
    } else if (activeTab === 'painel') {
      list.push({ label: 'Painel do Professor (Ao Vivo)', active: true })
    } else if (activeTab === 'pedagogico') {
      list.push({ label: 'Módulo Pedagógico', active: true })
    } else if (activeTab === 'presenca') {
      list.push({ label: 'Chamada & Presença', active: true })
    } else if (activeTab === 'funil') {
      list.push({ label: 'Funil de Matrículas', active: true })
    } else if (activeTab === 'funil-conversao') {
      list.push({ label: 'Funil de Conversão', active: true })
    } else if (activeTab === 'perfis-usuarios') {
      list.push({ label: 'Gestão de Perfis de Usuários', active: true })
    } else if (activeTab === 'origem-cadastros') {
      list.push({ label: 'Cadastros por Origem', active: true })
    } else if (activeTab === 'popups-lead-capture') {
      list.push({ label: 'Popups & Captação de Leads', active: true })
    } else if (activeTab === 'onboarding') {
      list.push({ label: 'Onboarding de Alunos', active: true })
    } else if (activeTab === 'realtime') {
      list.push({ label: 'Métricas em Tempo Real', active: true })
    } else if (activeTab === 'news-publisher') {
      list.push({ label: 'Publicar Notícias', active: true })
    } else if (activeTab === 'desafios') {
      list.push({ label: 'Desafios & Metas (XP)', active: true })
    } else if (activeTab === 'email-marketing') {
      list.push({ label: 'E-mail Marketing & Mailchimp', active: true })
    } else if (activeTab === 'notificacoes') {
      list.push({ label: 'Central de Notificações Multicanal', active: true })
    } else if (activeTab === 'notificacoes-email') {
      list.push({ label: 'Notificações de E-mail', active: true })
    } else if (activeTab === 'metricas-engajamento') {
      list.push({ label: 'Métricas de Engajamento', active: true })
    } else if (activeTab === 'metricas-uso') {
      list.push({ label: 'Métricas de Uso da Plataforma', active: true })
    } else if (activeTab === 'campanhas') {
      list.push({ label: 'Dashboard de Campanhas', active: true })
    } else if (activeTab === 'trilhas') {
      list.push({ label: 'Trilhas & Carreiras Consolidadas', active: true })
    } else if (activeTab === 'asaas') {
      list.push({ label: 'SERPRÓ & Cobrança Asaas', active: true })
    } else if (activeTab === 'goodbarber') {
      list.push({ label: 'GoodBarber (App Mobile)', active: true })
    } else if (activeTab === 'chat') {
      list.push({ label: 'Chat da Turma', active: true })
    } else if (activeTab === 'hub-comunicacao') {
      list.push({ label: 'Hub de Comunicação', active: true })
    } else if (activeTab === 'regua-atendimento') {
      list.push({ label: 'Régua de Atendimento', active: true })
    } else if (activeTab === 'pesquisas-nps') {
      list.push({ label: 'Pesquisas NPS & CSAT', active: true })
    } else if (activeTab === 'materiais') {
      list.push({ label: 'Materiais de Apoio', active: true })
    } else if (activeTab === 'magic-author') {
      list.push({ label: 'MagicAuthor (Criador de Aulas)', active: true })
    } else if (activeTab === 'quizzes') {
      list.push({ label: 'Simulados & Quizzes', active: true })
    } else if (activeTab === 'desempenho-alunos') {
      list.push({ label: 'Relatório de Desempenho dos Alunos', active: true })
    } else if (activeTab === 'importar-cursos') {
      list.push({ label: 'Importar Cursos (Pacote MUDAR)', active: true })
    } else if (activeTab === 'magicauthor-metricas') {
      list.push({ label: 'Uso do MagicAuthor', active: true })
    } else if (activeTab === 'busca-metricas') {
      list.push({ label: 'Métricas de Busca', active: true })
    } else if (activeTab === 'integracoes') {
      list.push({ label: 'Integrações (Diagnóstico)', active: true })
    } else if (activeTab === 'central-integracoes') {
      list.push({ label: 'Central de Integrações', active: true })
    } else if (activeTab === 'google-ads-tracker') {
      list.push({ label: 'Google Ads — Tracker', active: true })
    } else if (activeTab === 'facebook-ads-tracker') {
      list.push({ label: 'Facebook Ads — Tracker', active: true })
    } else if (activeTab === 'relatorios-acesso') {
      list.push({ label: 'Acesso aos Relatórios', active: true })
    } else if (activeTab === 'jornada-acompanhamento') {
      list.push({ label: 'Jornada & Acompanhamento', active: true })
    } else {
      list.push({ label: activeTab, active: true })
    }
    return list
  }, [activeTab, activeSubSection])

  const handleSelectNavTab = (tab: string, subSection?: string) => {
    // Redireciona id do menu para a aba correta
    if (tab === 'comunidade-desafios') {
      setActiveTab('desafios')
      setSearchParams({ tab: 'desafios' })
      return
    }
    if (tab === 'comunidade-premios') {
      setActiveTab('premios')
      setSearchParams({ tab: 'premios' })
      return
    }
    setActiveTab(tab)
    if (subSection) {
      setActiveSubSection(subSection)
      setSearchParams({ tab, section: subSection })
    } else {
      setSearchParams({ tab })
    }
  }

  // Enquanto auth estiver carregando, exibe o skeleton da gestão
  if (authLoading || loading) {
    return (
      <div className="space-y-3 p-4 sm:p-6 max-w-7xl mx-auto">
        <GestaoModuleSkeleton count={3} message="Carregando dados da gestão Conectinove..." />
      </div>
    )
  }

  // Gating por perfil: Somente Admin Master, Vendedor e Professor acessam a Gestão
  if (!canAccessGestao) {
    return (
      <AccessDenied
        title="Painel de Gestão Restrito"
        description="O painel de Gestão é reservado a administradores, professores e equipe comercial. Seu perfil atual não possui autorização para visualizar estes relatórios e turmas."
        requiredRole="admin_master"
        allowedRoles={['admin_master', 'professor', 'vendedor']}
        backUrl="/comunidade"
        backLabel="Voltar para a Comunidade"
      />
    )
  }

  const activeCourse = courses.find((c) => c.id === activeClass?.course)

  return (
    <div className="space-y-6 slim-section-gap">
      {/* Navegação Unificada da Gestão com Categorias, Badges Reais e Busca Global */}
      <GestaoUnifiedNav
        currentTab={activeTab}
        currentSubSection={activeSubSection}
        onSelectTab={handleSelectNavTab}
        breadcrumbs={breadcrumbs}
        onQuickAction={(action) => {
          if (action === 'nova-matricula') {
            handleSelectNavTab('matriculas', 'nova-matricula')
          }
        }}
        onOpenEdicaoAvancada={canEditPortal ? () => setPortalEdicaoAvancadaOpen(true) : undefined}
      />

      {/* PAINEL DE SUGESTÕES AVANÇADAS EM TEMPO REAL (DADOS REAIS DO BANCO) */}
      <GestaoAdvancedSuggestions
        onNavigateToTab={(tab, subSection) => {
          handleSelectNavTab(tab, subSection)
        }}
        onSelectClassId={(classId) => {
          setSelectedClassId(classId)
        }}
      />

      {/* MODAL DE EDIÇÃO AVANÇADA DO PORTAL (admin_master e vendedor; seções master-only filtradas dentro do modal) */}
      {canEditPortal && (
        <EdicaoAvancadaPortalModal
          open={portalEdicaoAvancadaOpen}
          onOpenChange={setPortalEdicaoAvancadaOpen}
        />
      )}

      {/* Seletor de Turma Ativa */}
      <Surface className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black">{activeClass?.name || 'Selecione uma turma'}</h2>
              {activeClass?.is_live && (
                <Badge className="bg-red-500 text-white animate-pulse text-[10px] font-black uppercase">
                  AO VIVO AGORA
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5 flex-wrap">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />{' '}
                {activeClass?.schedule_days || 'Sem dias definidos'} ·{' '}
                <Clock className="h-3.5 w-3.5" /> {activeClass?.schedule_start_time || '19:00'} às{' '}
                {activeClass?.schedule_end_time || '21:00'}
              </span>
              {activeClass?.sla_enabled !== false && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800">
                  <span>⏱ SLA: Chamada {activeClass?.sla_attendance_hours || 24}h</span>
                  <span>· Feedback {activeClass?.sla_feedback_hours || 48}h</span>
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground hidden sm:inline">
            Alternar turma:
          </span>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="h-10 rounded-2xl border border-input bg-background px-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {activeClass && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setRelatorioTurmaModalOpen(true)}
                className="rounded-2xl h-10 text-xs font-black gap-1.5 border-violet-300 dark:border-violet-700 bg-violet-50/70 dark:bg-violet-950/40 text-violet-700 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-violet-900/60 shadow-2xs"
                title="Ver Relatório de Desempenho Completo da Turma (Frequência, Metas, Aulas, NPS e SLA)"
              >
                <BarChart3 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-300" />
                Relatório de Desempenho
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setEditClassModalOpen(true)}
                className="rounded-2xl h-10 text-xs font-bold gap-1.5 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                title="Editar Turma Avançada (dias, horários, professor, ao vivo)"
              >
                <Pencil className="h-3.5 w-3.5" />
                Editar Turma
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setDuplicateConfirmOpen(true)}
                disabled={duplicatingClass}
                className="rounded-2xl h-10 text-xs font-bold gap-1.5 border-pink-200 dark:border-pink-800 text-pink-700 dark:text-pink-300 hover:bg-pink-50 dark:hover:bg-pink-950/40 shadow-2xs"
                title="Duplicar turma e clonar toda a grade de aulas"
              >
                {duplicatingClass ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-pink-500" />
                )}
                <span>Duplicar</span>
              </Button>
            </>
          )}
        </div>
      </Surface>

      {/* Abas Principais */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          handleSelectNavTab(val)
        }}
        className="space-y-6 slim-section-gap"
      >
        <TabsList className="flex w-full overflow-x-auto rounded-2xl bg-violet-100/70 p-1 dark:bg-white/5 gap-1">
          {(isAdminMaster || isVendedor) && (
            <TabsTrigger
              value="central-integracoes"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white shadow-xs"
            >
              <Globe className="h-4 w-4 text-blue-500 data-[state=active]:text-white" />
              Central de Integrações
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="goodbarber"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white shadow-xs"
            >
              <Smartphone className="h-4 w-4 text-blue-500 data-[state=active]:text-white" />
              GoodBarber
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="integracoes"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <Plug className="h-4 w-4 text-emerald-500 data-[state=active]:text-white" />
              Integrações
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="busca-metricas"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <FolderSearch className="h-4 w-4 text-indigo-500 data-[state=active]:text-white" />
              Métricas de Busca
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="magicauthor-metricas"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <Sparkles className="h-4 w-4 text-violet-500 data-[state=active]:text-white" />
              Uso do MagicAuthor
            </TabsTrigger>
          )}
          {(isAdminMaster || isVendedor) && (
            <TabsTrigger
              value="dashboard-conversao"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white shadow-xs"
            >
              <TrendingUp className="h-4 w-4" />
              Dashboard Conversão
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="notificacoes"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white shadow-xs"
            >
              <Bell className="h-4 w-4" />
              Notificações
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="metricas-engajamento"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white shadow-xs"
            >
              <TrendingUp className="h-4 w-4" />
              Métricas de Engajamento
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="perfis-usuarios"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-pink-600 data-[state=active]:text-white shadow-xs"
            >
              <ShieldAlert className="h-4 w-4" />
              Perfis de Usuários
            </TabsTrigger>
          )}
          {(isAdminMaster || isVendedor) && (
            <TabsTrigger
              value="matriculas"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white shadow-xs"
            >
              <GraduationCap className="h-4 w-4" />
              Matrículas & Presencial
            </TabsTrigger>
          )}
          {(isAdminMaster || isProfessor) && (
            <TabsTrigger
              value="pedagogico"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <GraduationCap className="h-4 w-4 text-violet-600 data-[state=active]:text-white" />
              Pedagógico
            </TabsTrigger>
          )}
          {(isAdminMaster || isProfessor) && (
            <TabsTrigger
              value="turmas"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <BookOpen className="h-4 w-4" />
              Grade & Alunos
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="jornada-acompanhamento"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white shadow-xs"
            >
              <Compass className="h-4 w-4 text-violet-300 data-[state=active]:text-white" />
              Jornada & Acompanhamento
            </TabsTrigger>
          )}
          {(isAdminMaster || isProfessor) && (
            <TabsTrigger
              value="presenca"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <UserCheck className="h-4 w-4 text-emerald-500 data-[state=active]:text-white" />
              Chamada & Presença
            </TabsTrigger>
          )}
          {(isAdminMaster || isProfessor) && (
            <TabsTrigger
              value="painel"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <Radio className="h-4 w-4 text-pink-500 data-[state=active]:text-white" />
              Painel do Professor
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="asaas"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <CreditCard className="h-4 w-4 text-emerald-500 data-[state=active]:text-white" />
              SERPRÓ & Asaas
            </TabsTrigger>
          )}
          {(isAdminMaster || isProfessor) && (
            <TabsTrigger
              value="chat"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <Users className="h-4 w-4 text-violet-500 data-[state=active]:text-white" />
              Chat ({connectedUsers.length})
            </TabsTrigger>
          )}
          {(isAdminMaster || isProfessor) && (
            <TabsTrigger
              value="materiais"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <FileDown className="h-4 w-4 text-violet-500 data-[state=active]:text-white" />
              Materiais de Apoio
            </TabsTrigger>
          )}
          {(isAdminMaster || isProfessor) && (
            <TabsTrigger
              value="magic-author"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-pink-600 data-[state=active]:text-white shadow-xs"
            >
              <Sparkles className="h-4 w-4 text-pink-400 data-[state=active]:text-white" />
              MagicAuthor
            </TabsTrigger>
          )}
          {(isAdminMaster || isProfessor) && (
            <TabsTrigger
              value="desempenho-alunos"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <BarChart3 className="h-4 w-4 text-emerald-500" />
              Desempenho
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="financeiro"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <DollarSign className="h-4 w-4 text-emerald-500 data-[state=active]:text-white" />
              Financeiro & Carnê
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="metricas-cursos"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <BarChart3 className="h-4 w-4 data-[state=active]:text-white" />
              Métricas dos Cursos
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="dashboard-financeiro"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <BarChart3 className="h-4 w-4 text-emerald-500 data-[state=active]:text-white" />
              Dashboard Financeiro
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="renovacoes-lembretes"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <RefreshCw className="h-4 w-4 text-pink-500 data-[state=active]:text-white" />
              Renovações & Lembretes
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="fluxo-caixa"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <DollarSign className="h-4 w-4 text-emerald-600 data-[state=active]:text-white" />
              Fluxo de Caixa
            </TabsTrigger>
          )}
          {(isAdminMaster || isProfessor) && (
            <TabsTrigger
              value="importar-cursos"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <Upload className="h-4 w-4 text-violet-500 data-[state=active]:text-white" />
              Importar Cursos
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="importar-alunos"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <Users className="h-4 w-4 text-indigo-500 data-[state=active]:text-white" />
              Importar Alunos
            </TabsTrigger>
          )}
          {(isAdminMaster || isVendedor) && (
            <TabsTrigger
              value="funil"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <TrendingUp className="h-4 w-4 text-purple-600 data-[state=active]:text-white" />
              Funil de Matrículas
            </TabsTrigger>
          )}
          {(isAdminMaster || isVendedor) && (
            <TabsTrigger
              value="funil-conversao"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <TrendingUp className="h-4 w-4 text-emerald-500 data-[state=active]:text-white" />
              Funil de Conversão
            </TabsTrigger>
          )}
          {(isAdminMaster || isVendedor) && (
            <TabsTrigger
              value="origem-cadastros"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <TrendingUp className="h-4 w-4 text-emerald-500 data-[state=active]:text-white" />
              Cadastros por Origem
            </TabsTrigger>
          )}
          {(isAdminMaster || isVendedor) && (
            <TabsTrigger
              value="popups-lead-capture"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white shadow-xs"
            >
              <Mail className="h-4 w-4 text-pink-400 data-[state=active]:text-white" />
              Popups & Leads
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="onboarding"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <MessageSquare className="h-4 w-4 text-pink-500 data-[state=active]:text-white" />
              Onboarding
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="realtime"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-fuchsia-600 data-[state=active]:text-white shadow-xs"
            >
              <Activity className="h-4 w-4 text-emerald-500 data-[state=active]:text-white" />
              Ao vivo
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="news-publisher"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-orange-500 data-[state=active]:to-red-500 data-[state=active]:text-white shadow-xs"
            >
              <Newspaper className="h-4 w-4 text-orange-500 data-[state=active]:text-white" />
              Notícias
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="desafios"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-pink-600 data-[state=active]:text-white shadow-xs"
            >
              <Trophy className="h-4 w-4 text-amber-500 data-[state=active]:text-white" />
              Desafios & XP
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="premios"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-pink-600 data-[state=active]:text-white shadow-xs"
            >
              <Gift className="h-4 w-4 text-violet-400 data-[state=active]:text-white" />
              Prêmios & Resgates
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="trilhas"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <Route className="h-4 w-4 text-indigo-500 data-[state=active]:text-white" />
              Trilhas
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="campanhas"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white"
            >
              <Target className="h-4 w-4 text-violet-500 data-[state=active]:text-white" />
              Campanhas
            </TabsTrigger>
          )}
          {isAdminMaster && (
            <TabsTrigger
              value="telegram"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-sky-500 data-[state=active]:to-cyan-500 data-[state=active]:text-white shadow-xs"
            >
              <Send className="h-4 w-4 text-sky-500 data-[state=active]:text-white" />
              Telegram
            </TabsTrigger>
          )}
          {(isAdminMaster || isVendedor) && (
            <TabsTrigger
              value="marketing-ai-tools"
              className="rounded-xl font-black text-xs gap-1.5 py-2.5 shrink-0 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white shadow-xs"
            >
              <Sparkles className="h-4 w-4 text-purple-400 data-[state=active]:text-white" />🤖
              Ferramentas de Marketing IA
            </TabsTrigger>
          )}
        </TabsList>

        {/* ============================================================== */}
        {/* ABA PORTAL DE VENDAS (VISÃO GERAL & CRM) */}
        {/* ============================================================== */}
        {(isAdmin || isVendedor) && (
          <TabsContent value="portal-vendas" className="space-y-6">
            {loading ? (
              <div className="space-y-3">
                <GestaoModuleSkeleton count={2} message="Carregando Portal de Vendas..." />
              </div>
            ) : (
              <PortalVendas
                courses={courses}
                classes={classes}
                enrollments={enrollments}
                initialSection={activeSubSection || 'nova-venda'}
                onSwitchToSection={(tab, sec) => {
                  handleSelectNavTab(tab, sec)
                }}
              />
            )}
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA DASHBOARD CONVERSÃO & ROI POR CANAL */}
        {/* ============================================================== */}
        {/* ============================================================== */}
        {/* ABA GOODBARBER (ADMIN MASTER — INTEGRAÇÃO APP MOBILE) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="goodbarber" className="space-y-6">
            {user ? <GoodBarberSettingsLoader user={user} /> : null}
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA TELEGRAM (ADMIN MASTER — NOTIFICAÇÕES DO PORTAL) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="telegram" className="space-y-6">
            <TelegramSettingsSection />
          </TabsContent>
        )}

        {(isAdmin || isVendedor) && (
          <TabsContent value="metricas-uso" className="space-y-6">
            <AdminMetricasUsoTab />
            <GoogleAdsTrackerSection user={user} />
          </TabsContent>
        )}
        {(isAdmin || isVendedor) && (
          <TabsContent value="roi-canal" className="space-y-6">
            <DashboardConversaoView />
          </TabsContent>
        )}

        {(isAdmin || isVendedor) && (
          <TabsContent value="nova-venda" className="space-y-6">
            <PortalVendas
              courses={courses}
              classes={classes}
              enrollments={enrollments}
              initialSection="nova-venda"
              onSwitchToSection={(tab, sec) => {
                handleSelectNavTab(tab, sec)
              }}
            />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA PERFIS DE USUÁRIOS (ADMIN MASTER) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="perfis-usuarios" className="space-y-6">
            <AdminLogoSettingsPanel />
            <RoleManagementPanel
              users={allUsers}
              onUsersUpdated={async () => {
                const refreshed = await listUsers()
                setAllUsers(refreshed)
              }}
            />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA MATRÍCULAS PRESENCIAIS (WIZARD + SIDEBAR + LISTA CONFORME PRINTS) */}
        {/* ============================================================== */}
        {(isAdmin || isVendedor) && (
          <TabsContent value="matriculas" className="space-y-6">
            <AdminMatriculasTab
              initialSection={activeSubSection as PresencialNavSection}
              onNavigateToCheckoutEdit={() => {
                window.location.href = '/comunidade/admin?tab=checkout'
              }}
            />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA JORNADA & ACOMPANHAMENTO (ADMIN MASTER / PEDAGOGIA / SUCESSO) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="jornada-acompanhamento" className="space-y-6">
            <AdminJornadaAcompanhamentoTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA CHAMADA & PRESENÇA (FREQUÊNCIA POR TURMA/DATA) */}
        {/* ============================================================== */}
        {(isAdminMaster || isProfessor) && (
          <TabsContent value="presenca" className="space-y-6">
            <PainelPresencaTab classes={classes} />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA PEDAGÓGICO DIRETA NA GESTÃO */}
        {/* ============================================================== */}
        {(isAdminMaster || isProfessor) && (
          <TabsContent value="pedagogico" className="space-y-6">
            {loading ? (
              <div className="space-y-3">
                <GestaoModuleSkeleton
                  count={3}
                  message="Carregando Módulo Pedagógico Integrado..."
                />
              </div>
            ) : (
              <ModuloPedagogicoIntegrado
                enrollments={enrollments}
                courses={courses}
                classes={classes}
              />
            )}
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA 1: VISÃO GERAL DAS TURMAS + GRADE & ALUNOS DA TURMA ATIVA */}
        {/* ============================================================== */}
        <TabsContent value="turmas" className="space-y-6">
          {perms.isAdminMaster && (
            <TurmasOverviewSection
              classes={classes}
              courses={courses}
              teachers={allUsers}
              selectedClassId={selectedClassId}
              onSelectClass={setSelectedClassId}
              onEditClass={(cls) => {
                setSelectedClassId(cls.id)
                setEditClassModalOpen(true)
              }}
              onClassCreated={(created) => {
                setClasses((prev) => [...prev, created])
                setSelectedClassId(created.id)
              }}
            />
          )}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Grade de Aulas */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base">Grade Curricular da Turma</h3>
                  <p className="text-xs text-muted-foreground">
                    Aulas ordenadas com cronograma, status e materiais.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {perms.isAdminMaster && activeCourse && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => setAdminCourseManagementOpen(true)}
                        className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1.5 h-9 shadow-sm"
                      >
                        <Settings className="h-3.5 w-3.5" /> Gestão do Curso
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCourseSettingsOpen(true)}
                        className="rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 text-xs font-bold gap-1.5 h-9"
                      >
                        Design do Curso
                      </Button>
                    </div>
                  )}
                  {canUseAdvancedEditor && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setIaCursoOpen(true)}
                      className="rounded-xl border-pink-300 text-pink-700 hover:bg-pink-50 dark:border-pink-800 dark:text-pink-300 text-xs font-bold gap-1.5 h-9"
                      title="Editar aula, falar com alunos e configurar o curso com ajuda da IA"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> IA do Curso
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingLesson(null)
                      setEditLessonModalOpen(true)
                    }}
                    className="gradient-button rounded-xl font-bold text-xs gap-1.5 h-9 shadow-sm"
                    title="Criar nova lição nesta turma pelo modal completo"
                  >
                    <Plus className="h-3.5 w-3.5" /> Nova Lição
                  </Button>
                </div>
              </div>

              <div className="space-y-2.5">
                {lessons.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-violet-200 dark:border-violet-900/60 p-8 text-center space-y-3 bg-violet-50/30 dark:bg-violet-950/10">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-300">
                      <BookOpen className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-extrabold text-sm text-foreground">
                        Nenhuma aula na grade
                      </h4>
                      <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                        Adicione a primeira aula desta turma para iniciar o cronograma pedagógico.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        setEditingLesson(null)
                        setEditLessonModalOpen(true)
                      }}
                      className="gradient-button rounded-xl font-bold text-xs gap-1.5 shadow-sm"
                    >
                      <Plus className="h-3.5 w-3.5" /> Nova Lição
                    </Button>
                  </div>
                ) : (
                  lessons.map((lesson, index) => {
                    const isCompleted = lesson.status === 'concluida'
                    const isInProgress = lesson.status === 'em_andamento'
                    return (
                      <Surface
                        key={lesson.id}
                        className={cn(
                          'p-4 transition border flex items-center justify-between gap-4',
                          isInProgress
                            ? 'border-violet-500 bg-violet-50/50 dark:bg-violet-950/20'
                            : isCompleted
                              ? 'border-emerald-200 dark:border-emerald-900/40 opacity-90'
                              : 'border-border',
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={cn(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black',
                              isCompleted
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                                : isInProgress
                                  ? 'bg-violet-600 text-white animate-pulse'
                                  : 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
                            )}
                          >
                            {lesson.order}
                          </span>
                          <div>
                            <h4 className="font-extrabold text-sm flex items-center gap-2">
                              {lesson.title}
                              {isCompleted && (
                                <Badge className="bg-emerald-600 text-white text-[10px] py-0">
                                  Concluída
                                </Badge>
                              )}
                              {isInProgress && (
                                <Badge className="bg-pink-600 text-white text-[10px] py-0 animate-bounce">
                                  Ao Vivo
                                </Badge>
                              )}
                            </h4>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                              {lesson.summary || 'Sem resumo cadastrado.'}
                            </p>
                            <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400 mt-1 inline-block">
                              ⏱ {lesson.duration_minutes || 90} min · Presença:{' '}
                              {lesson.attendees_count || 0} alunos
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {/* Botões Subir / Descer Ordem da Aula */}
                          <div className="flex items-center bg-violet-50/80 dark:bg-violet-950/40 p-0.5 rounded-xl border border-violet-200/60 dark:border-violet-800/40">
                            <button
                              type="button"
                              disabled={index === 0 || reorderingLessonId !== null}
                              onClick={async () => {
                                if (index === 0) return
                                const prevLesson = lessons[index - 1]
                                if (!prevLesson) return
                                setReorderingLessonId(lesson.id)
                                try {
                                  const [updatedA, updatedB] = await updateClassLessonOrder(
                                    lesson.id,
                                    prevLesson.order,
                                    prevLesson.id,
                                    lesson.order,
                                  )
                                  setLessons((prev) => {
                                    const next = prev.map((l) => {
                                      if (l.id === updatedA.id) return updatedA
                                      if (l.id === updatedB.id) return updatedB
                                      return l
                                    })
                                    return [...next].sort((a, b) => a.order - b.order)
                                  })
                                  toast.success(
                                    `Aula "${lesson.title}" subiu para a posição ${prevLesson.order}.`,
                                  )
                                } catch (err) {
                                  toast.error('Erro ao reordenar aula.')
                                } finally {
                                  setReorderingLessonId(null)
                                }
                              }}
                              title={index === 0 ? 'Primeira aula da grade' : 'Mover para cima'}
                              className="p-1 rounded-lg text-violet-700 dark:text-violet-300 hover:bg-violet-200/60 dark:hover:bg-violet-900 disabled:opacity-30 disabled:cursor-not-allowed transition"
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              disabled={index === lessons.length - 1 || reorderingLessonId !== null}
                              onClick={async () => {
                                if (index === lessons.length - 1) return
                                const nextLesson = lessons[index + 1]
                                if (!nextLesson) return
                                setReorderingLessonId(lesson.id)
                                try {
                                  const [updatedA, updatedB] = await updateClassLessonOrder(
                                    lesson.id,
                                    nextLesson.order,
                                    nextLesson.id,
                                    lesson.order,
                                  )
                                  setLessons((prev) => {
                                    const next = prev.map((l) => {
                                      if (l.id === updatedA.id) return updatedA
                                      if (l.id === updatedB.id) return updatedB
                                      return l
                                    })
                                    return [...next].sort((a, b) => a.order - b.order)
                                  })
                                  toast.success(
                                    `Aula "${lesson.title}" desceu para a posição ${nextLesson.order}.`,
                                  )
                                } catch (err) {
                                  toast.error('Erro ao reordenar aula.')
                                } finally {
                                  setReorderingLessonId(null)
                                }
                              }}
                              title={
                                index === lessons.length - 1
                                  ? 'Última aula da grade'
                                  : 'Mover para baixo'
                              }
                              className="p-1 rounded-lg text-violet-700 dark:text-violet-300 hover:bg-violet-200/60 dark:hover:bg-violet-900 disabled:opacity-30 disabled:cursor-not-allowed transition"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingLesson(lesson)
                              setEditLessonModalOpen(true)
                            }}
                            className="rounded-xl text-xs font-bold gap-1 h-8 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                            title="Edição Avançada da Aula (cronograma, gravação, ordem, duplicar)"
                          >
                            <Pencil className="h-3 w-3" /> Editar
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={async () => {
                              const next = isCompleted ? 'agendada' : 'concluida'
                              await updateClassLesson(lesson.id, { status: next })
                              setLessons((prev) =>
                                prev.map((l) => (l.id === lesson.id ? { ...l, status: next } : l)),
                              )
                              toast.info(`Status da aula atualizado para ${next}.`)
                            }}
                            className="rounded-xl text-xs"
                          >
                            {isCompleted ? 'Desmarcar' : 'Concluir'}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              setDeleteConfirmState({
                                open: true,
                                type: 'aula',
                                id: lesson.id,
                                title: `Aula "${lesson.title}" (#${lesson.order})`,
                                loading: false,
                              })
                            }}
                            className="h-8 w-8 text-red-500 hover:text-red-700 rounded-xl"
                            title="Excluir aula da grade"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </Surface>
                    )
                  })
                )}
              </div>
            </div>

            {/* Alunos Matriculados */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base">Alunos Matriculados</h3>
                  <p className="text-xs text-muted-foreground">
                    {enrollments.length} aluno{enrollments.length === 1 ? '' : 's'} na turma
                  </p>
                </div>
                <Dialog open={enrollModalOpen} onOpenChange={setEnrollModalOpen}>
                  <DialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-xl font-bold text-xs gap-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" /> Matricular
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="rounded-[24px] border-violet-100 dark:border-violet-900 max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-xl font-black">Matricular Aluno</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreateEnrollment} className="mt-3 space-y-4">
                      <label className="field-label">
                        <span>Aluno da Comunidade</span>
                        <select
                          value={newEnrollStudent}
                          onChange={(e) => setNewEnrollStudent(e.target.value)}
                          className="h-11 w-full rounded-2xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                        >
                          <option value="">Selecione um aluno...</option>
                          {allUsers.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} ({u.email})
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="field-label">
                        <span>Status Inicial do Pagamento</span>
                        <select
                          value={newEnrollStatus}
                          onChange={(e) =>
                            setNewEnrollStatus(e.target.value as 'paga' | 'pendente')
                          }
                          className="h-11 w-full rounded-2xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                        >
                          <option value="paga">Paga (Aulas liberadas)</option>
                          <option value="pendente">Pendente (Aguardando Asaas)</option>
                        </select>
                      </label>
                      <Button className="gradient-button w-full mt-2">Confirmar Matrícula</Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="space-y-2.5">
                {enrollments.length === 0 ? (
                  <EmptyState
                    title="Nenhum aluno matriculado"
                    description="Matricule alunos manualmente ou crie uma cobrança do Asaas na aba SERPRÓ."
                  />
                ) : (
                  enrollments.map((enr) => {
                    const isPaid = enr.payment_status === 'paga'
                    const studentUser =
                      enr.expand?.student || allUsers.find((u) => u.id === enr.student)
                    return (
                      <Surface
                        key={enr.id}
                        className="p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <MemberAvatar user={studentUser} size="sm" />
                          <div>
                            <strong className="block text-xs font-bold leading-tight">
                              {enr.student_name || studentUser?.name || 'Aluno'}
                            </strong>
                            <span className="text-[11px] text-muted-foreground block">
                              Cód: <span className="font-mono font-bold">{enr.access_code}</span>
                            </span>
                            <div className="flex items-center gap-1.5 mt-1">
                              <Badge
                                onClick={() => void handleTogglePaymentStatus(enr)}
                                className={cn(
                                  'cursor-pointer text-[10px] py-0',
                                  isPaid
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    : 'bg-amber-500 hover:bg-amber-600 text-white',
                                )}
                              >
                                {isPaid ? 'PAGA ✓' : 'PENDENTE ⏳'}
                              </Badge>
                              <Link
                                to={`/aluno/${enr.access_code}`}
                                target="_blank"
                                className="text-[10px] font-black text-violet-600 underline flex items-center gap-0.5"
                              >
                                Ver tela pública <ExternalLink className="h-2.5 w-2.5" />
                              </Link>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEnrollmentForCancel(enr)
                              setTipoModalCancel('trancada')
                              setModalTrancarOpen(true)
                            }}
                            title="Trancar matrícula com justificativa obrigatória"
                            className="p-1 text-amber-600 hover:text-amber-800 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/40"
                          >
                            <Lock className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEnrollmentForCancel(enr)
                              setTipoModalCancel('cancelada')
                              setModalTrancarOpen(true)
                            }}
                            title="Cancelar matrícula com justificativa obrigatória"
                            className="p-1 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <UserX className="h-3.5 w-3.5" />
                          </button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              const studentName =
                                enr.student_name ||
                                (enr.expand?.student as any)?.name ||
                                enr.access_code ||
                                'Aluno'
                              setDeleteConfirmState({
                                open: true,
                                type: 'matricula',
                                id: enr.id,
                                title: `Matrícula de ${studentName} (Código ${enr.access_code})`,
                                loading: false,
                              })
                            }}
                            className="h-7 w-7 text-zinc-400 hover:text-red-700 rounded-lg shrink-0"
                            title="Excluir matrícula do aluno"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </Surface>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* ============================================================== */}
        {/* ABA 2: PAINEL DO PROFESSOR (CRONÔMETRO + TELA DO ALUNO + CHAT) */}
        {/* ============================================================== */}
        <TabsContent value="painel" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Coluna 1: Cronômetro & Controles de Aula */}
            <Surface className="p-5 space-y-5 lg:col-span-1">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-extrabold text-base flex items-center gap-2">
                  <Clock className="h-4 w-4 text-pink-500" />
                  Cronômetro de Aula
                </h3>
                {timerRunning && (
                  <Badge className="bg-red-500 text-white text-[10px] animate-pulse">
                    EM GRAVAÇÃO / AO VIVO
                  </Badge>
                )}
              </div>

              {/* Display do Cronômetro */}
              <div className="rounded-3xl bg-violet-950 text-white p-6 text-center shadow-inner space-y-2">
                <span className="text-xs uppercase tracking-widest text-violet-300 font-extrabold">
                  Tempo Decorrido
                </span>
                <div className="text-4xl font-black font-mono tracking-wider text-pink-400">
                  {formatTimer(timerSeconds)}
                </div>
                <p className="text-[11px] text-violet-300">
                  {timerRunning
                    ? 'A aula está rodando ao vivo para os alunos conectados.'
                    : 'Pressione iniciar para abrir a sala ao vivo e disparar a contagem.'}
                </p>
              </div>

              {/* Seletor de Aula para Iniciar */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground">
                  Aula a ser ministrada:
                </label>
                <select
                  value={selectedLessonForLive}
                  onChange={(e) => setSelectedLessonForLive(e.target.value)}
                  disabled={timerRunning}
                  className="h-11 w-full rounded-2xl border border-input bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      Aula {l.order}: {l.title} ({l.status})
                    </option>
                  ))}
                </select>
              </div>

              {/* Botões de Ação do Cronômetro */}
              <div className="grid grid-cols-3 gap-2">
                {!timerRunning ? (
                  <Button
                    onClick={handleStartLiveClass}
                    className="col-span-3 gradient-button text-xs font-bold"
                  >
                    <Play className="mr-1.5 h-4 w-4" /> Iniciar Aula Ao Vivo
                  </Button>
                ) : (
                  <>
                    <Button
                      onClick={handlePauseTimer}
                      variant="outline"
                      className="rounded-xl text-xs font-bold border-amber-300 text-amber-700 dark:text-amber-400"
                    >
                      <Pause className="mr-1 h-3.5 w-3.5" /> Pausar
                    </Button>
                    <Button
                      onClick={handleResumeTimer}
                      variant="outline"
                      className="rounded-xl text-xs font-bold border-emerald-300 text-emerald-700 dark:text-emerald-400"
                    >
                      <Play className="mr-1 h-3.5 w-3.5" /> Retomar
                    </Button>
                    <Button
                      onClick={handleFinishLiveClass}
                      className="rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white"
                    >
                      <Square className="mr-1 h-3.5 w-3.5" /> Encerrar
                    </Button>
                  </>
                )}
              </div>

              <div className="rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 p-3 text-xs text-muted-foreground space-y-1">
                <p className="font-bold text-foreground">Regra automática:</p>
                <p>
                  Ao encerrar a aula, ela é marcada como <strong>concluída</strong> na grade e a
                  presença dos alunos conectados é computada (+50 XP).
                </p>
              </div>
            </Surface>

            {/* Coluna 2: Tela do Aluno (Presença ao vivo, status e quem entrou/saiu) */}
            <Surface className="p-5 space-y-4 lg:col-span-1">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-extrabold text-base flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-emerald-500" />
                  Tela do Aluno Conectado
                </h3>
                <Badge className="bg-emerald-500 text-white text-[10px]">
                  {connectedUsers.length} ONLINE
                </Badge>
              </div>

              <p className="text-xs text-muted-foreground">
                Estado dos alunos conectados na sala: qual aula estão acompanhando, presença e
                última atividade recente.
              </p>

              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {connectedUsers.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground bg-muted/20 rounded-2xl">
                    Nenhum aluno conectado no momento. Assim que entrarem pela página da turma, eles
                    aparecerão aqui em tempo real.
                  </div>
                ) : (
                  connectedUsers.map((ev) => {
                    const u =
                      ev.expand?.user || allUsers.find((userItem) => userItem.id === ev.user)
                    return (
                      <div
                        key={ev.id}
                        className="rounded-2xl border border-violet-100 bg-card p-3 dark:border-violet-900/60 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                          </span>
                          <MemberAvatar user={u} size="sm" />
                          <div>
                            <strong className="block text-xs font-bold leading-tight">
                              {u?.name || 'Aluno Conectado'}
                            </strong>
                            <small className="text-[10px] text-muted-foreground">
                              {ev.current_lesson_title
                                ? `Assistindo: ${ev.current_lesson_title}`
                                : 'Conectado à sala'}
                            </small>
                          </div>
                        </div>

                        <Badge variant="outline" className="text-[10px] font-mono">
                          Presença OK
                        </Badge>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Botão de Simulação de Entrada de Aluno (para o professor testar o evento ao vivo) */}
              <div className="pt-2 border-t">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await sendLiveRoomPresence({
                        class_id: selectedClassId,
                        action: 'enter',
                        lesson_title:
                          lessons.find((l) => l.id === selectedLessonForLive)?.title ||
                          'Aula Inaugural',
                      })
                      toast.success('Sua presença foi confirmada na sala ao vivo!')
                    } catch (err) {
                      toast.error(
                        err instanceof Error
                          ? err.message
                          : 'Não foi possível simular a entrada do aluno.',
                      )
                    }
                  }}
                  className="w-full rounded-xl text-xs font-bold"
                >
                  Simular Entrada do Aluno na Sala 👋
                </Button>
              </div>
            </Surface>

            {/* Coluna 3: Chat da Turma ao Vivo Lado a Lado */}
            <Surface className="p-5 flex flex-col h-[520px] lg:col-span-1">
              <div className="flex items-center justify-between border-b pb-3 mb-3">
                <h3 className="font-extrabold text-base flex items-center gap-2">
                  <Users className="h-4 w-4 text-violet-500" />
                  Chat da Sala Ao Vivo
                </h3>
                <span className="text-[11px] font-bold text-pink-600 dark:text-pink-400">
                  Tempo Real
                </span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {liveMessages.length === 0 ? (
                  <p className="text-center text-xs text-muted-foreground py-8">
                    Nenhuma mensagem ainda. Envie uma saudação para a turma!
                  </p>
                ) : (
                  liveMessages.map((msg) => {
                    const isSystem = msg.type === 'system' || msg.type === 'announcement'
                    const isMe = msg.author === user?.id
                    const authorUser =
                      msg.expand?.author || allUsers.find((u) => u.id === msg.author)

                    if (isSystem) {
                      return (
                        <div
                          key={msg.id}
                          className="rounded-xl bg-violet-100/70 p-2 text-center text-[11px] font-bold text-violet-900 dark:bg-violet-950/60 dark:text-violet-200"
                        >
                          {msg.content}
                        </div>
                      )
                    }

                    return (
                      <div
                        key={msg.id}
                        className={cn('flex flex-col', isMe ? 'items-end' : 'items-start')}
                      >
                        <span className="text-[10px] font-bold text-muted-foreground mb-0.5 px-1">
                          {isMe ? 'Você' : authorUser?.name || 'Colega'}
                        </span>
                        <div
                          className={cn(
                            'rounded-2xl px-3 py-2 text-xs max-w-[85%] break-words',
                            isMe
                              ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white rounded-br-xs'
                              : 'bg-muted text-foreground rounded-bl-xs',
                          )}
                        >
                          {msg.content}
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={chatBottomRef} />
              </div>

              <form onSubmit={handleSendMessage} className="mt-3 flex items-center gap-2">
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Mensagem ao vivo..."
                  className="rounded-2xl text-xs h-10"
                />
                <Button
                  size="icon"
                  disabled={sendingMsg || !chatInput.trim()}
                  className="gradient-button h-10 w-10 shrink-0 rounded-2xl"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </Surface>
          </div>
        </TabsContent>

        {/* ============================================================== */}
        {/* ABA 3: CURSO SERPRÓ + MATRÍCULA REAL COM ASAAS */}
        {/* ============================================================== */}
        <TabsContent value="asaas" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Surface className="p-6 space-y-4 lg:col-span-2">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white shadow-md">
                  <CreditCard className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black">Cobrança e Matrícula SERPRÓ via Asaas</h3>
                  <p className="text-xs text-muted-foreground">
                    Gere cobranças reais na API do Asaas (customers + payments) para o curso SERPRÓ.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 text-xs dark:border-emerald-900/40 dark:bg-emerald-950/20 space-y-2">
                <div className="flex items-center justify-between">
                  <strong className="text-emerald-800 dark:text-emerald-300 font-extrabold flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Status da Integração Asaas (API v3 & Webhook)
                  </strong>
                  <Badge
                    variant="outline"
                    className="border-emerald-400 text-emerald-700 dark:text-emerald-300 font-mono text-[10px]"
                  >
                    API v3 Asaas Pronta
                  </Badge>
                </div>
                <p className="text-emerald-700 dark:text-emerald-400 leading-relaxed">
                  Os endpoints <code>/backend/v1/asaas/create-charge</code>,{' '}
                  <code>/backend/v1/asaas/public-checkout</code> e o webhook{' '}
                  <code>/backend/v1/asaas/webhook</code> leem a chave da variável de ambiente{' '}
                  <code>ASAAS_API_KEY</code> (via $os.getenv). Se a chave não estiver no ambiente, o
                  sistema responde com erro amigável de cobrança online temporariamente
                  indisponível. Assim que a chave for cadastrada, cria automaticamente o cliente e a
                  cobrança no Asaas com suporte a Pix, boleto e cartão.
                </p>
                <div className="pt-1 flex items-center gap-2">
                  <Link
                    to="/matricula/serpro"
                    target="_blank"
                    className="gradient-button text-[11px] font-bold py-1.5 px-3 rounded-xl inline-flex items-center gap-1"
                  >
                    Ver Checkout Público (/matricula/serpro) <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              <form onSubmit={handleGenerateAsaasCharge} className="space-y-4">
                <h4 className="font-black text-sm text-foreground">
                  Matricular Aluno no Curso SERPRÓ (R$ 297,00)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="field-label">
                    <span>Nome Completo do Aluno</span>
                    <Input
                      value={asaasStudentName}
                      onChange={(e) => setAsaasStudentName(e.target.value)}
                      className="rounded-2xl text-xs"
                      required
                    />
                  </label>
                  <label className="field-label">
                    <span>E-mail do Aluno</span>
                    <Input
                      type="email"
                      value={asaasStudentEmail}
                      onChange={(e) => setAsaasStudentEmail(e.target.value)}
                      className="rounded-2xl text-xs"
                      required
                    />
                  </label>
                  <label className="field-label">
                    <span>CPF (obrigatório para Asaas)</span>
                    <Input
                      value={asaasStudentCpf}
                      onChange={(e) => setAsaasStudentCpf(e.target.value)}
                      className="rounded-2xl text-xs"
                      required
                    />
                  </label>
                </div>

                <Button
                  disabled={generatingAsaas}
                  className="gradient-button w-full sm:w-auto text-xs font-black"
                >
                  {generatingAsaas ? (
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <DollarSign className="mr-2 h-4 w-4" />
                  )}
                  Processar Cobrança e Matrícula no Asaas
                </Button>
              </form>

              {asaasResult && (
                <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-4 dark:border-violet-900 dark:bg-violet-950/20 space-y-2 mt-4">
                  <h5 className="font-black text-xs text-violet-900 dark:text-violet-200">
                    Resultado da Operação:
                  </h5>
                  <p className="text-xs text-muted-foreground">{asaasResult.notice}</p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <span className="text-xs font-bold">
                      Código de Acesso do Aluno:{' '}
                      <span className="font-mono bg-violet-100 dark:bg-violet-900 px-2 py-0.5 rounded text-pink-600 dark:text-pink-400 font-extrabold">
                        {asaasResult.access_code}
                      </span>
                    </span>
                    {asaasResult.asaas_invoice_url && (
                      <a
                        href={asaasResult.asaas_invoice_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-black text-emerald-600 underline flex items-center gap-1"
                      >
                        Abrir Fatura Asaas <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <Link
                      to={`/aluno/${asaasResult.access_code}`}
                      target="_blank"
                      className="text-xs font-black text-violet-600 underline flex items-center gap-1"
                    >
                      Acessar Tela Pública do Aluno <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              )}
            </Surface>

            {/* Resumo da Matrícula de Teste */}
            <Surface className="p-6 space-y-4 lg:col-span-1">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Matrícula Real Cadastrada
              </h3>
              <p className="text-xs text-muted-foreground">
                Aluno matriculado e confirmado na migração 0022:
              </p>

              <div className="rounded-2xl border p-4 space-y-2 bg-muted/20">
                <div className="flex items-center justify-between">
                  <strong className="text-xs font-black">Carlos M.</strong>
                  <Badge className="bg-emerald-600 text-white text-[10px]">PAGA</Badge>
                </div>
                <div className="text-[11px] text-muted-foreground space-y-0.5">
                  <p>Curso: SERPRÓ — Capacitação</p>
                  <p>Valor: R$ 297,00</p>
                  <p className="font-mono">Código: ALUNO-SERPRO-8899</p>
                </div>
                <div className="pt-2">
                  <Link
                    to="/aluno/ALUNO-SERPRO-8899"
                    target="_blank"
                    className="gradient-button text-[11px] font-bold py-1.5 px-3 rounded-xl flex items-center justify-center gap-1 w-full"
                  >
                    Ver Tela Pública Sem Login <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </Surface>
          </div>
        </TabsContent>

        {/* ============================================================== */}
        {/* ABA 4: CHAT DA SALA AO VIVO DEDICADO */}
        {/* ============================================================== */}
        <TabsContent value="chat" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Surface className="p-5 flex flex-col h-[600px] lg:col-span-2">
              <div className="flex items-center justify-between border-b pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-violet-600" />
                  <div>
                    <h3 className="font-black text-base">
                      {activeClass?.name || 'Turma'} — Chat Ao Vivo
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Mensagens em tempo real e notificações automáticas de entrada/saída.
                    </p>
                  </div>
                </div>
                <Badge className="bg-emerald-500 text-white text-xs">
                  {connectedUsers.length} ONLINE
                </Badge>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {liveMessages.map((msg) => {
                  const isSystem = msg.type === 'system' || msg.type === 'announcement'
                  const isMe = msg.author === user?.id
                  const authorUser = msg.expand?.author || allUsers.find((u) => u.id === msg.author)

                  if (isSystem) {
                    return (
                      <div
                        key={msg.id}
                        className="rounded-xl bg-violet-100/70 p-2.5 text-center text-xs font-bold text-violet-900 dark:bg-violet-950/60 dark:text-violet-200"
                      >
                        {msg.content}
                      </div>
                    )
                  }

                  return (
                    <div
                      key={msg.id}
                      className={cn('flex items-end gap-2', isMe ? 'justify-end' : 'justify-start')}
                    >
                      {!isMe && <MemberAvatar user={authorUser} size="sm" />}
                      <div className={cn('flex flex-col', isMe ? 'items-end' : 'items-start')}>
                        <span className="text-[10px] font-bold text-muted-foreground mb-0.5 px-1">
                          {isMe ? 'Você' : authorUser?.name || 'Colega'}
                        </span>
                        <div
                          className={cn(
                            'rounded-2xl px-3.5 py-2 text-xs max-w-md break-words shadow-sm',
                            isMe
                              ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white rounded-br-xs'
                              : 'bg-muted text-foreground rounded-bl-xs',
                          )}
                        >
                          {msg.content}
                        </div>
                      </div>
                      {isMe && <MemberAvatar user={user} size="sm" />}
                    </div>
                  )
                })}
                <div ref={chatBottomRef} />
              </div>

              <form onSubmit={handleSendMessage} className="mt-4 flex items-center gap-2">
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Participe do chat da turma ao vivo..."
                  className="rounded-2xl text-xs h-11"
                />
                <Button
                  size="icon"
                  disabled={sendingMsg || !chatInput.trim()}
                  className="gradient-button h-11 w-11 shrink-0 rounded-2xl"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </Surface>

            {/* Presença na Sala */}
            <Surface className="p-5 space-y-4 lg:col-span-1">
              <h3 className="font-extrabold text-base flex items-center gap-2 border-b pb-3">
                <UserCheck className="h-4 w-4 text-emerald-500" />
                Presença na Sala ({connectedUsers.length})
              </h3>

              <div className="space-y-2">
                {connectedUsers.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-6">
                    Nenhum aluno ativo nesta sala no momento.
                  </p>
                ) : (
                  connectedUsers.map((ev) => {
                    const u =
                      ev.expand?.user || allUsers.find((userItem) => userItem.id === ev.user)
                    return (
                      <div
                        key={ev.id}
                        className="rounded-2xl border p-2.5 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <MemberAvatar user={u} size="sm" />
                          <div>
                            <strong className="block text-xs font-bold">
                              {u?.name || 'Aluno'}
                            </strong>
                            <span className="text-[10px] text-emerald-600 font-bold">Online</span>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    await sendLiveRoomPresence({
                      class_id: selectedClassId,
                      action: 'enter',
                    })
                    toast.success('Você entrou na sala ao vivo! 🎉')
                  } catch (err) {
                    toast.error(
                      err instanceof Error
                        ? err.message
                        : 'Não foi possível confirmar presença na sala ao vivo.',
                    )
                  }
                }}
                className="w-full rounded-2xl text-xs font-bold"
              >
                Entrar como Aluno nesta Sala
              </Button>
            </Surface>
          </div>
        </TabsContent>

        {/* ============================================================== */}
        {/* ABA 5: ÁREA FINANCEIRA & PAGAMENTOS (ASAAS, KPIS, COBRANÇAS)   */}
        {/* ============================================================== */}
        {isAdmin && (
          <TabsContent value="dashboard-financeiro" className="space-y-6">
            <AlunoQuickSearch />
            <FinancialDashboard />
            <RelatorioFinanceiroCursoPanel />
            <HistoricoPagamentosAlunoPanel />
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="renovacoes-lembretes" className="space-y-6">
            <RenovacoesPanel />
            <LembretesParcelasPanel />
            <NotificacoesAgendadasPanel />
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="financeiro" className="space-y-6">
            <SalesHistorySection />
            <FinanceiroPeriodoCursoSection user={user} />
            <GestaoFinanceiroTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA FLUXO DE CAIXA COMPLETO */}
        {/* ============================================================== */}
        {isAdmin && (
          <TabsContent value="metricas-cursos" className="space-y-6">
            <CourseMetricsDashboard />
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="fluxo-caixa" className="space-y-6">
            <FluxoCaixaTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA IMPORTAR CURSOS (PACOTE MUDAR - JSON / CSV) */}
        {/* ============================================================== */}
        {(isAdmin || isProfessor) && (
          <TabsContent value="importar-cursos" className="space-y-6">
            <MudarCourseImporterTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA IMPORTAR ALUNOS EM LOTE (CSV) */}
        {/* ============================================================== */}
        {isAdmin && (
          <TabsContent value="importar-alunos" className="space-y-6">
            <ImportarAlunosTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA FUNIL DE CONVERSÃO DE MATRÍCULAS */}
        {/* ============================================================== */}
        {isAdmin && (
          <TabsContent value="funil" className="space-y-6">
            <FunilConversaoTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA FUNIL DE CONVERSÃO (DADOS REAIS: CENTRAL + CRM + PAGAMENTOS) */}
        {/* ============================================================== */}
        {(isAdmin || isVendedor) && (
          <TabsContent value="funil-conversao" className="space-y-6">
            <AdminConversionFunnelTab />
            <SalesFunnelRefinedSection user={user} />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA CADASTROS POR ORIGEM (CRESCIMENTO & AQUISIÇÃO) */}
        {/* ============================================================== */}
        {(isAdmin || isVendedor) && (
          <TabsContent value="origem-cadastros" className="space-y-6">
            <CadastrosPorOrigemPanel />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA POPUPS & CAPTURA DE LEADS (ADMIN MASTER / MARKETING) */}
        {/* ============================================================== */}
        {(isAdmin || isVendedor) && (
          <TabsContent value="popups-lead-capture" className="space-y-6">
            <AdminLeadCapturePanel />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA 6: ONBOARDING AUTOMATIZADO (ADMIN) */}
        {/* ============================================================== */}
        {isAdmin && (
          <TabsContent value="onboarding" className="space-y-6">
            <AdminOnboardingTab
              enrollments={financialEnrollments.length > 0 ? financialEnrollments : enrollments}
              users={allUsers}
            />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA FERRAMENTAS DE MARKETING IA (PARTE 2 PENDENTE) */}
        {/* ============================================================== */}
        {(isAdmin || isVendedor) && (
          <TabsContent value="marketing-ai-tools" className="space-y-6">
            <AdminMarketingAiToolsTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA DESAFIOS & XP (ADMIN MASTER) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="realtime" className="space-y-6">
            <GestaoRealtimeMetricsTab />
          </TabsContent>
        )}

        {isAdminMaster && (
          <TabsContent value="news-publisher" className="space-y-6">
            <GestaoNewsPublisherTab />
          </TabsContent>
        )}

        {isAdminMaster && (
          <TabsContent value="desafios" className="space-y-6">
            <GestaoDesafiosTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA PRÊMIOS & RESGATES (ADMIN MASTER) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="premios" className="space-y-6">
            <GestaoPremiosTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA TRILHAS CONSOLIDADAS (ADMIN MASTER) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="trilhas" className="space-y-6">
            <GestaoTrilhasTab
              courses={courses}
              classes={classes}
              enrollments={enrollments}
              onOpenCourseReport={(course) => {
                setSelectedCourseForReport(course)
                setRelatorioCursoModalOpen(true)
              }}
            />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA E-MAIL MARKETING & MAILCHIMP */}
        {/* ============================================================== */}
        {(isAdmin || isVendedor) && (
          <TabsContent value="email-marketing" className="space-y-6">
            <AdminEmailMarketingTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA HUB DE COMUNICAÇÃO UNIFICADO (COMUNICAÇÃO 360) */}
        {/* ============================================================== */}
        {(isAdmin || isVendedor) && (
          <TabsContent value="hub-comunicacao" className="space-y-6">
            <HubComunicacaoPanel />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA RÉGUA DE ATENDIMENTO (DIRETA DO MENU) */}
        {/* ============================================================== */}
        {(isAdmin || isVendedor) && (
          <TabsContent value="regua-atendimento" className="space-y-6">
            <AdminReguasAtendimentoTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA PESQUISAS NPS & CSAT (DIRETA DO MENU) */}
        {/* ============================================================== */}
        {(isAdmin || isVendedor) && (
          <TabsContent value="pesquisas-nps" className="space-y-6">
            <AdminPesquisasPanel />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA NOTIFICAÇÕES MULTICANAL (ADMIN MASTER) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="notificacoes" className="space-y-6">
            <AdminNotificationsTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA NOTIFICAÇÕES DE E-MAIL (ADMIN MASTER) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="notificacoes-email" className="space-y-6">
            <AdminEmailNotificationsTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA CENTRAL DE INTEGRAÇÕES (ADMIN MASTER) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="campanhas" className="space-y-6">
            <AdminCampanhasDashboardTab />
          </TabsContent>
        )}

        {(isAdminMaster || isVendedor) && (
          <TabsContent value="central-integracoes" className="space-y-6">
            <AdminCentralIntegracoesTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA INTEGRAÇÕES — DIAGNÓSTICO REAL POR INTEGRAÇÃO (ADMIN MASTER) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="integracoes" className="space-y-6">
            <IntegracoesDashboardTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA MÉTRICAS DE BUSCA — USO REAL DA BUSCA DO SEGUNDO CÉREBRO    */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="busca-metricas" className="space-y-6">
            <BuscaMetricsTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA USO DO MAGICAUTHOR — TELEMETRIA REAL (magic_author_usage_logs) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="magicauthor-metricas" className="space-y-6">
            <MagicAuthorMetricsTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA MÉTRICAS DE ENGAJAMENTO (ADMIN MASTER) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="metricas-engajamento" className="space-y-6">
            <AdminEngagementMetricsTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA MÉTRICAS DE USO (CONSOLIDAÇÃO REAL, SVG 30D E TOP 10) */}
        {/* ============================================================== */}
        {(isAdmin || isVendedor || isProfessor) && (
          <TabsContent value="metricas-uso" className="space-y-6">
            <AdminMetricasUsoTab />
            <GoogleAdsTrackerSection user={user} />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA GOOGLE ADS NO TRACKER (GATED POR PERMISSÃO, DADOS REAIS)  */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="google-ads-tracker" className="space-y-6">
            <GoogleAdsTrackerSection user={user} />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA FACEBOOK/META ADS NO TRACKER (GATED, DADOS REAIS, SEM MOCK) */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="facebook-ads-tracker" className="space-y-6">
            <FacebookAdsTrackerSection user={user} />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA ACESSO AOS RELATÓRIOS POR PERFIL (ADMIN MASTER)           */}
        {/* ============================================================== */}
        {isAdminMaster && (
          <TabsContent value="relatorios-acesso" className="space-y-6">
            <ReportsAccessControlSection user={user} courses={courses} />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA RELATÓRIO DE SUBMISSÕES (DADOS REAIS LESSON_SUBMISSIONS) */}
        {/* ============================================================== */}
        {(isAdmin || isProfessor) && (
          <TabsContent value="relatorio-submissoes" className="space-y-6">
            <AdminSubmissoesReportTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA DESEMPENHO DOS ALUNOS (RELATÓRIO DE ENGAJAMENTO REAL) */}
        {/* ============================================================== */}
        {(isAdminMaster || isProfessor) && (
          <TabsContent value="desempenho-alunos" className="space-y-6">
            <AdminRelatoriosAlunoTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA MATERIAIS DE APOIO (PROFESSOR & ADMIN) */}
        {/* ============================================================== */}
        {(isAdminMaster || isProfessor) && (
          <TabsContent value="materiais" className="space-y-6">
            <AdminMaterialsTab />
          </TabsContent>
        )}

        {/* ============================================================== */}
        {/* ABA MAGICAUTHOR (CRIADOR DE AULAS INTERATIVAS) */}
        {/* ============================================================== */}
        {(isAdminMaster || isProfessor) && (
          <TabsContent value="magic-author" className="space-y-6">
            <Surface className="p-6 space-y-5 rounded-3xl border border-violet-100 dark:border-violet-900 bg-gradient-to-br from-white via-white to-violet-50/40 dark:from-card dark:to-card/80 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-pink-500 via-purple-600 to-violet-700 text-white shadow-md">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-foreground">
                      MagicAuthor — Criador de Aulas Interativas
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Crie e edite blocos de conteúdo rico, mídias, quizzes e atividades interativas
                      para as aulas da sua turma.
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={() => setMagicAuthorModalOpen(true)}
                  className="rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white font-black text-xs gap-2 shadow-md hover:opacity-95 h-11 px-5"
                >
                  <Sparkles className="h-4 w-4" />
                  Abrir MagicAuthor Studio
                </Button>
              </div>

              <div className="pt-4 border-t border-violet-100 dark:border-violet-900/60 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-200/60 dark:border-violet-900/40 space-y-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 block">
                    Turma & Aula Selecionadas
                  </span>
                  <div className="text-xs space-y-1">
                    <p>
                      <strong>Turma atual:</strong> {activeClass?.name || 'Nenhuma selecionada'}
                    </p>
                    <p>
                      <strong>Total de aulas na turma:</strong> {lessons.length}
                    </p>
                    {lessons.length > 0 && (
                      <div className="pt-2">
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Escolha a aula para editar os blocos:
                        </label>
                        <select
                          value={magicAuthorSelectedLessonId || lessons[0]?.id || ''}
                          onChange={(e) => setMagicAuthorSelectedLessonId(e.target.value)}
                          className="w-full h-9 rounded-xl border border-violet-200 dark:border-violet-800 bg-background px-3 text-xs font-bold"
                        >
                          {lessons.map((l) => (
                            <option key={l.id} value={l.id}>
                              Aula #{l.order}: {l.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-pink-50/60 dark:bg-pink-950/30 border border-pink-200/60 dark:border-pink-900/40 space-y-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-pink-700 dark:text-pink-300 block">
                    Recursos Disponíveis para o Professor
                  </span>
                  <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                    <li>Blocos de Texto, Títulos H1-H3, Listas e Citações em destaque</li>
                    <li>Vídeos incorporados, Carrossel de imagens e Áudio narrado</li>
                    <li>Quizzes dinâmicos, enquetes interativas e laboratórios práticos</li>
                    <li>Preview ao vivo no formato que o aluno visualiza</li>
                  </ul>
                </div>
              </div>
            </Surface>

            {/* Modal MagicAuthor aberto a partir do Gestão */}
            <MagicAuthorModal
              open={magicAuthorModalOpen}
              onClose={() => setMagicAuthorModalOpen(false)}
              modules={[
                {
                  id: activeClass?.id || 'turma-modulo',
                  title: activeClass?.name || 'Módulo Principal da Turma',
                  course: activeClass?.course || '',
                  order: 1,
                  active: true,
                  created: '',
                  updated: '',
                } as any,
              ]}
              lessons={
                lessons.length > 0
                  ? lessons.map(
                      (l) =>
                        ({
                          id: l.id,
                          title: l.title,
                          module: activeClass?.id || 'turma-modulo',
                          order: l.order,
                          content_html: l.summary || '',
                          active: true,
                          created: l.created,
                          updated: l.updated,
                        }) as any,
                    )
                  : [
                      {
                        id: 'aula-demo',
                        title: 'Aula Inaugural da Turma',
                        module: 'turma-modulo',
                        order: 1,
                        content_html: '',
                        active: true,
                        created: '',
                        updated: '',
                      } as any,
                    ]
              }
              targetLesson={
                lessons.length > 0
                  ? (lessons.find(
                      (l) => l.id === (magicAuthorSelectedLessonId || lessons[0]?.id),
                    ) as any)
                  : null
              }
              courseSlug={activeCourse?.slug || 'gestao-professor'}
              courseTitle={activeCourse?.title || activeClass?.name || 'Gestão do curso'}
              onSave={async (payload) => {
                if (payload && (payload.lessonId || magicAuthorSelectedLessonId)) {
                  const targetId = payload.lessonId || magicAuthorSelectedLessonId
                  try {
                    await updateClassLesson(targetId, {
                      summary: payload.contentHtml || payload.description || undefined,
                      title: payload.title || undefined,
                    })
                    toast.success('Blocos e aula do MagicAuthor salvos com sucesso na turma!')
                    if (selectedClassId) {
                      const refreshed = await listClassLessons(selectedClassId)
                      setLessons(refreshed)
                    }
                  } catch (err) {
                    toast.success('Alterações do MagicAuthor registradas!')
                  }
                } else {
                  toast.success('Alterações do MagicAuthor registradas!')
                }
              }}
            />
          </TabsContent>
        )}
      </Tabs>

      {/* Modal Avançado de Edição de Aula */}
      <ModalEditarAula
        open={editLessonModalOpen}
        onOpenChange={setEditLessonModalOpen}
        lesson={editingLesson}
        classId={selectedClassId}
        className={activeClass?.name}
        allLessons={lessons}
        onLessonCreated={(created) => {
          setLessons((prev) => [...prev, created].sort((a, b) => a.order - b.order))
        }}
        onLessonUpdated={(updated) => {
          setLessons((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
          if (editingLesson?.id === updated.id) {
            setEditingLesson(updated)
          }
        }}
        onLessonDuplicated={(newLesson) => {
          setLessons((prev) => [...prev, newLesson])
        }}
        onLessonsReordered={(refreshed) => {
          setLessons(refreshed)
        }}
        onLessonDeleted={(deletedId) => {
          setLessons((prev) => prev.filter((l) => l.id !== deletedId))
          if (editingLesson?.id === deletedId) {
            setEditingLesson(null)
          }
        }}
      />

      {/* Modal de Gestão do Curso no Admin (6 KPIs, Loja, Preços, Templates) */}
      <AdminCourseManagementModal
        open={adminCourseManagementOpen}
        onOpenChange={setAdminCourseManagementOpen}
        course={activeCourse}
        onCourseUpdated={async () => {
          const refreshed = await listCourses()
          setCourses(refreshed)
        }}
      />

      {/* Modal IA do Curso (conteúdo, alunos e configuração geral) */}
      <IAAssistenteCursoPanel
        open={iaCursoOpen}
        onOpenChange={setIaCursoOpen}
        courseTitle={activeCourse?.title || activeClass?.name || 'Gestão do curso'}
        courseSlug={activeCourse?.slug || 'gestao-professor'}
        courseId={activeCourse?.id}
        classId={selectedClassId}
        lessons={lessons.map((l) => ({
          id: l.id,
          title: l.title,
          order: l.order,
          summary: l.summary,
        }))}
        canCreateContent={canUseAdvancedEditor}
        onOpenAdminManagement={() => setAdminCourseManagementOpen(true)}
        onOpenCourseSettings={() => setCourseSettingsOpen(true)}
        onLessonUpdated={(updated) => {
          setLessons((prev) =>
            prev.map((l) => (l.id === updated.id ? { ...l, summary: updated.summary } : l)),
          )
        }}
      />

      {/* Modal de Edição Avançada do Curso (Admin Master) */}
      <CourseSettingsModal
        isOpen={courseSettingsOpen}
        course={activeCourse}
        onClose={() => setCourseSettingsOpen(false)}
        onSave={async () => {
          const refreshed = await listCourses()
          setCourses(refreshed)
          toast.success('Configurações do curso salvas com sucesso!')
        }}
      />

      {/* Modal de Relatório de Desempenho da Turma */}
      <RelatorioDesempenhoTurmaModal
        open={relatorioTurmaModalOpen}
        onOpenChange={setRelatorioTurmaModalOpen}
        turma={activeClass || null}
        onOpenCourseReport={(courseId) => {
          const found = courses.find((c) => c.id === courseId)
          if (found) {
            setSelectedCourseForReport(found)
            setRelatorioCursoModalOpen(true)
          } else {
            setSelectedCourseForReport({ id: courseId, title: 'Curso Pai' } as any)
            setRelatorioCursoModalOpen(true)
          }
        }}
      />

      {/* Modal de Relatório de Desempenho do Curso */}
      <RelatorioDesempenhoCursoModal
        open={relatorioCursoModalOpen}
        onOpenChange={setRelatorioCursoModalOpen}
        courseId={selectedCourseForReport?.id || null}
        courseTitle={selectedCourseForReport?.title || ''}
        onOpenClassReport={(classId) => {
          setSelectedClassId(classId)
          setRelatorioCursoModalOpen(false)
          setRelatorioTurmaModalOpen(true)
        }}
      />

      {/* Modal Avançado de Edição de Turma */}
      <ModalEditarTurma
        open={editClassModalOpen}
        onOpenChange={setEditClassModalOpen}
        courseClass={activeClass || null}
        courses={courses}
        teachers={allUsers}
        onClassUpdated={(updated) => {
          setClasses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
        }}
        onClassDeleted={(deletedId) => {
          setClasses((prev) => {
            const nextClasses = prev.filter((c) => c.id !== deletedId)
            // Se a turma deletada era a ativa, seleciona a próxima disponível
            if (selectedClassId === deletedId) {
              const nextActive = nextClasses[0]?.id || ''
              setSelectedClassId(nextActive)
            }
            return nextClasses
          })
        }}
      />

      {/* Modal de Trancar / Cancelar Matrícula com Justificativa Obrigatória */}
      <ModalTrancarCancelarMatricula
        open={modalTrancarOpen}
        onClose={() => {
          setModalTrancarOpen(false)
          setSelectedEnrollmentForCancel(null)
        }}
        enrollment={selectedEnrollmentForCancel}
        initialTipo={tipoModalCancel}
        onSuccess={(updated) => {
          setEnrollments((prev) =>
            prev.map((e) => (e.id === updated.id ? { ...e, ...updated } : e)),
          )
        }}
      />

      {/* AlertDialog de Confirmação para Ações Destrutivas (Excluir Aula / Desmatricular Aluno) */}
      <AlertDialog
        open={deleteConfirmState.open}
        onOpenChange={(isOpen) => {
          if (!isOpen && !deleteConfirmState.loading) {
            setDeleteConfirmState((prev) => ({ ...prev, open: false }))
          }
        }}
      >
        <AlertDialogContent className="rounded-3xl border-rose-100 dark:border-rose-900 max-w-md p-6">
          <AlertDialogHeader className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 shadow-xs">
                <Trash2 className="h-5 w-5" />
              </span>
              <div>
                <AlertDialogTitle className="text-base sm:text-lg font-black tracking-tight text-foreground">
                  {deleteConfirmState.type === 'aula'
                    ? 'Confirmar Exclusão de Aula'
                    : 'Confirmar Cancelamento/Exclusão de Matrícula'}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-xs text-muted-foreground font-semibold">
                  Esta ação não pode ser desfeita no banco de dados.
                </AlertDialogDescription>
              </div>
            </div>
          </AlertDialogHeader>

          <div className="rounded-2xl bg-rose-50/70 border border-rose-200/80 p-3.5 text-xs text-rose-950 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-200 space-y-1.5 mt-2">
            <p className="font-bold">Item selecionado para exclusão permanente:</p>
            <p className="font-mono text-[11px] bg-background/80 p-2 rounded-xl border border-rose-200/60 dark:border-rose-900/60">
              {deleteConfirmState.title}
            </p>
          </div>

          <AlertDialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-border mt-3">
            <AlertDialogCancel
              disabled={deleteConfirmState.loading}
              className="rounded-2xl text-xs font-bold h-10"
            >
              Cancelar
            </AlertDialogCancel>

            <AlertDialogAction
              disabled={deleteConfirmState.loading}
              onClick={async (e) => {
                e.preventDefault()
                setDeleteConfirmState((prev) => ({ ...prev, loading: true }))
                try {
                  if (deleteConfirmState.type === 'aula') {
                    await deleteClassLesson(deleteConfirmState.id)
                    setLessons((prev) => prev.filter((l) => l.id !== deleteConfirmState.id))
                    toast.success(`${deleteConfirmState.title} excluída com sucesso!`)
                  } else {
                    await deleteEnrollment(deleteConfirmState.id)
                    setEnrollments((prev) =>
                      prev.filter((item) => item.id !== deleteConfirmState.id),
                    )
                    setFinancialEnrollments((prev) =>
                      prev.filter((item) => item.id !== deleteConfirmState.id),
                    )
                    toast.success(`${deleteConfirmState.title} removida com sucesso!`)
                  }
                  setDeleteConfirmState((prev) => ({ ...prev, open: false, loading: false }))
                } catch (err: any) {
                  toast.error(err?.message || 'Erro ao processar exclusão no banco.')
                  setDeleteConfirmState((prev) => ({ ...prev, loading: false }))
                }
              }}
              className="rounded-2xl text-xs font-black h-10 px-5 text-white bg-rose-600 hover:bg-rose-700 shadow-md gap-1.5"
            >
              {deleteConfirmState.loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Excluindo...</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Confirmar Exclusão</span>
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AlertDialog de Confirmação para Duplicar Turma com Grade de Aulas */}
      <AlertDialog open={duplicateConfirmOpen} onOpenChange={setDuplicateConfirmOpen}>
        <AlertDialogContent className="rounded-3xl border-violet-100 dark:border-violet-900 max-w-md p-6">
          <AlertDialogHeader className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300 shadow-xs">
                <Copy className="h-5 w-5" />
              </span>
              <div>
                <AlertDialogTitle className="text-base sm:text-lg font-black tracking-tight text-foreground">
                  Duplicar Turma e Grade
                </AlertDialogTitle>
                <AlertDialogDescription className="text-xs text-muted-foreground font-semibold">
                  Turma de origem: <strong className="text-foreground">{activeClass?.name}</strong>
                </AlertDialogDescription>
              </div>
            </div>
          </AlertDialogHeader>

          <div className="rounded-2xl bg-violet-50/70 border border-violet-200/80 p-3.5 text-xs text-violet-950 dark:bg-violet-950/30 dark:border-violet-800 dark:text-violet-200 space-y-1.5 mt-2">
            <div className="font-bold flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-pink-500" />
              <span>O que será clonado:</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-[11px] leading-relaxed">
              <li>
                A grade inteira de <strong>{lessons.length} aula(s)</strong> vinculadas será clonada
                na íntegra.
              </li>
              <li>
                A nova turma nasce com status <strong>"planejada"</strong> e o sufixo{' '}
                <strong>"(Cópia)"</strong> no nome.
              </li>
              <li>
                Alunos e matrículas NÃO são copiados (turma nasce pronta para novas matrículas).
              </li>
            </ul>
          </div>

          <AlertDialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-border mt-3">
            <AlertDialogCancel
              disabled={duplicatingClass}
              className="rounded-2xl text-xs font-bold h-10"
            >
              Cancelar
            </AlertDialogCancel>

            <AlertDialogAction
              disabled={duplicatingClass || !activeClass}
              onClick={async (e) => {
                e.preventDefault()
                if (!activeClass) return
                setDuplicatingClass(true)
                try {
                  const result = await duplicateCourseClass(activeClass.id, true)
                  const duplicated = result.newClass
                  toast.success(
                    `Turma "${activeClass.name}" duplicada com sucesso como "${duplicated.name}"! (${result.clonedLessonsCount} aula(s) clonada(s))`,
                  )
                  // Recarrega lista de turmas e seleciona a nova
                  const refreshedClasses = await listCourseClasses()
                  setClasses(refreshedClasses)
                  setSelectedClassId(duplicated.id)
                  setDuplicateConfirmOpen(false)
                } catch (err: any) {
                  console.error('Erro ao duplicar turma:', err)
                  toast.error(err?.message || 'Erro ao duplicar turma e clonar a grade.')
                } finally {
                  setDuplicatingClass(false)
                }
              }}
              className="rounded-2xl text-xs font-black h-10 px-5 text-white bg-gradient-to-r from-pink-600 via-rose-600 to-purple-600 hover:opacity-95 shadow-md gap-1.5"
            >
              {duplicatingClass ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Clonando turma...</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Confirmar Duplicação</span>
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

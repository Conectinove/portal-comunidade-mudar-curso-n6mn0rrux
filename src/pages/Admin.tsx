import { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileDown,
  Flame,
  Gift,
  GraduationCap,
  HelpCircle,
  MessageSquare,
  MessageSquareText,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  CreditCard,
  Target,
  Trash2,
  TrendingDown,
  UserCheck,
  UserX,
  Users,
  XCircle,
  Zap,
  Mail,
  MessageCircle,
  Send,
  Rocket,
  LayoutTemplate,
  Layers,
  Trophy,
  Compass,
  Star,
  Globe,
  LayoutGrid,
  TrendingUp,
  Bot,
  Bell,
} from 'lucide-react'
import { Suspense } from 'react'
import { Loader2 } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { lazyWithRetry } from '@/lib/lazyWithRetry'
import { AdminUnifiedDashboardTab } from '@/components/admin/AdminUnifiedDashboardTab'
import { AccessDenied } from '@/components/common/AccessDenied'

// Lazy loading das abas e modais pesados do Admin (com fallback Suspense e retry em erro de chunk)
const AdminMarketingSeoDashboard = lazyWithRetry(() =>
  import('@/components/admin/AdminMarketingSeoDashboard').then((m) => ({
    default: m.AdminMarketingSeoDashboard,
  })),
)
const CareerSeoSettings = lazyWithRetry(() =>
  import('@/components/admin/CareerSeoSettings').then((m) => ({ default: m.CareerSeoSettings })),
)
const AdminEmailMarketingTab = lazyWithRetry(() =>
  import('@/components/admin/AdminEmailMarketingTab').then((m) => ({
    default: m.AdminEmailMarketingTab,
  })),
)
const AdminSubscribersDashboard = lazyWithRetry(() =>
  import('@/components/admin/AdminSubscribersDashboard').then((m) => ({
    default: m.AdminSubscribersDashboard,
  })),
)
const AdminMatriculasTab = lazyWithRetry(() =>
  import('@/components/admin/matriculas/AdminMatriculasTab').then((m) => ({
    default: m.AdminMatriculasTab,
  })),
)
const HubComunicacaoPanel = lazyWithRetry(() => import('@/components/admin/HubComunicacaoPanel'))
const AdminCustomPagesTab = lazyWithRetry(() => import('@/components/admin/AdminCustomPagesTab'))
const AdminLinksCentralTab = lazyWithRetry(() => import('@/components/admin/AdminLinksCentralTab'))
const AdminReguasAtendimentoTab = lazyWithRetry(
  () => import('@/components/admin/AdminReguasAtendimentoTab'),
)
const AdminHomePageTab = lazyWithRetry(() => import('@/components/admin/AdminHomePageTab'))
const CareerPerformanceTab = lazyWithRetry(() =>
  import('@/components/admin/CareerPerformanceTab').then((m) => ({
    default: m.CareerPerformanceTab,
  })),
)
const AdminLeadsByChannelTab = lazyWithRetry(() =>
  import('@/components/admin/AdminLeadsByChannelTab').then((m) => ({
    default: m.AdminLeadsByChannelTab,
  })),
)
const AdminSalesReportTab = lazyWithRetry(() =>
  import('@/components/admin/AdminSalesReportTab').then((m) => ({
    default: m.AdminSalesReportTab,
  })),
)
const AdminSalesFunnelTab = lazyWithRetry(() =>
  import('@/components/admin/AdminSalesFunnelTab').then((m) => ({
    default: m.AdminSalesFunnelTab,
  })),
)
const CrmIntegrationCard = lazyWithRetry(() =>
  import('@/components/admin/CrmIntegrationCard').then((m) => ({ default: m.CrmIntegrationCard })),
)
const AdminB2CFunnelTab = lazyWithRetry(() =>
  import('@/components/admin/AdminB2CFunnelTab').then((m) => ({ default: m.AdminB2CFunnelTab })),
)
const AdminCrmTab = lazyWithRetry(() =>
  import('@/components/admin/AdminCrmTab').then((m) => ({ default: m.AdminCrmTab })),
)
const AdminPerformanceAlertsSection = lazyWithRetry(() =>
  import('@/components/admin/AdminPerformanceAlertsSection').then((m) => ({
    default: m.AdminPerformanceAlertsSection,
  })),
)
const AdminNotificationsTab = lazyWithRetry(() =>
  import('@/components/admin/AdminNotificationsTab').then((m) => ({
    default: m.AdminNotificationsTab,
  })),
)
const AdminEvasaoReportTab = lazyWithRetry(() =>
  import('@/components/admin/AdminEvasaoReportTab').then((m) => ({
    default: m.AdminEvasaoReportTab,
  })),
)
const AdminDesafiosTab = lazyWithRetry(() =>
  import('@/components/admin/AdminDesafiosTab').then((m) => ({
    default: m.AdminDesafiosTab,
  })),
)
const AdminRelatoriosAlunoTab = lazyWithRetry(() =>
  import('@/components/admin/AdminRelatoriosAlunoTab').then((m) => ({
    default: m.AdminRelatoriosAlunoTab,
  })),
)
const AdminSalesGoalsTab = lazyWithRetry(() =>
  import('@/components/admin/AdminSalesGoalsTab').then((m) => ({ default: m.AdminSalesGoalsTab })),
)
const AdminEngagementMetricsTab = lazyWithRetry(() =>
  import('@/components/admin/AdminEngagementMetricsTab').then((m) => ({
    default: m.AdminEngagementMetricsTab,
  })),
)
const AdminFluxoAlunosTab = lazyWithRetry(() =>
  import('@/components/admin/AdminFluxoAlunosTab').then((m) => ({
    default: m.AdminFluxoAlunosTab,
  })),
)
const AdminChatbotReportTab = lazyWithRetry(() =>
  import('@/components/admin/AdminChatbotReportTab').then((m) => ({
    default: m.AdminChatbotReportTab,
  })),
)
const AdminActiveStudentsTab = lazyWithRetry(() =>
  import('@/components/admin/AdminActiveStudentsTab').then((m) => ({
    default: m.AdminActiveStudentsTab,
  })),
)
const AdminCohortReportTab = lazyWithRetry(() =>
  import('@/components/admin/AdminCohortReportTab').then((m) => ({
    default: m.AdminCohortReportTab,
  })),
)
const AdminCourseFeedbackTab = lazyWithRetry(() =>
  import('@/components/admin/AdminCourseFeedbackTab').then((m) => ({
    default: m.AdminCourseFeedbackTab,
  })),
)
const AdminReviewsModerationTab = lazyWithRetry(() =>
  import('@/components/admin/AdminReviewsModerationTab').then((m) => ({
    default: m.AdminReviewsModerationTab,
  })),
)
const AdminPageCommentsModerationSection = lazyWithRetry(() =>
  import('@/components/admin/AdminPageCommentsModerationSection').then((m) => ({
    default: m.AdminPageCommentsModerationSection,
  })),
)
const AdminLandingPagesTab = lazyWithRetry(() =>
  import('@/components/admin/AdminLandingPagesTab').then((m) => ({
    default: m.AdminLandingPagesTab,
  })),
)
const AdminCheckoutTab = lazyWithRetry(() =>
  import('@/components/admin/AdminCheckoutTab').then((m) => ({ default: m.AdminCheckoutTab })),
)
const AdminDivulgacaoKitTab = lazyWithRetry(() =>
  import('@/components/admin/AdminDivulgacaoKitTab').then((m) => ({
    default: m.AdminDivulgacaoKitTab,
  })),
)
const AdminLeadCapturePanel = lazyWithRetry(() =>
  import('@/components/admin/AdminLeadCapturePanel').then((m) => ({
    default: m.AdminLeadCapturePanel,
  })),
)
const AdminCommunityContentTab = lazyWithRetry(() =>
  import('@/components/admin/AdminCommunityContentTab').then((m) => ({
    default: m.AdminCommunityContentTab,
  })),
)

const AdminPostMetricsTab = lazyWithRetry(() =>
  import('@/components/admin/AdminPostMetricsTab').then((m) => ({
    default: m.AdminPostMetricsTab,
  })),
)
const CommunityHealthTab = lazyWithRetry(() =>
  import('@/components/admin/CommunityHealthTab').then((m) => ({ default: m.CommunityHealthTab })),
)
const AdminGamificationTab = lazyWithRetry(() =>
  import('@/components/admin/AdminGamificationTab').then((m) => ({
    default: m.AdminGamificationTab,
  })),
)
const AdminGamificacaoTab = lazyWithRetry(() =>
  import('@/components/admin/AdminGamificacaoTab').then((m) => ({
    default: m.AdminGamificacaoTab,
  })),
)
const RoleManagementPanel = lazyWithRetry(() =>
  import('@/components/admin/RoleManagementPanel').then((m) => ({
    default: m.RoleManagementPanel,
  })),
)
const AdminMaterialsTab = lazyWithRetry(() =>
  import('@/components/admin/AdminMaterialsTab').then((m) => ({ default: m.AdminMaterialsTab })),
)
const SuriIntegrationSettingsPanel = lazyWithRetry(() =>
  import('@/components/admin/SuriIntegrationSettingsPanel').then((m) => ({
    default: m.SuriIntegrationSettingsPanel,
  })),
)
const QuizQuestionsModal = lazyWithRetry(() =>
  import('@/components/admin/QuizQuestionsModal').then((m) => ({ default: m.QuizQuestionsModal })),
)

function AdminTabFallback({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-violet-100 bg-white/50 dark:border-violet-900/40 dark:bg-card/40">
      <Loader2 className="w-6 h-6 animate-spin text-violet-600 mb-2" />
      <span className="text-xs font-bold text-muted-foreground">
        Carregando {label || 'módulo'}…
      </span>
    </div>
  )
}
import { RoleBadge } from '@/components/common/RoleBadge'
import { getUserPermissions } from '@/lib/roles'
import { getNurtureStatus } from '@/services/community'
import type { NurtureStatusResponse } from '@/types/community'
import { Navigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import {
  createReward,
  deleteReward,
  getAppSetting,
  listClassroomLessons,
  listEvents,
  listMembers,
  listPendingPosts,
  listRedemptions,
  listRewards,
  listUsers,
  moderatePost,
  listQuizzes,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  duplicateQuizAsWeeklyChallenge,
  getQuizAdminStats,
  setAppSetting,
  updateRedemptionStatus,
  updateReward,
  updateUserRoleAndStatus,
  getQuizSchedule,
  saveQuizSchedule,
  triggerPublishWeeklyChallengeNow,
  getWhatsAppStatus,
  sendWhatsAppTest,
  getAsaasStatus,
} from '@/services/community'
import type {
  PostRecord,
  RedemptionRecord,
  RewardRecord,
  UserRecord,
  QuizRecord,
  QuizTrack,
  QuizAdminStats,
  QuizScheduleRecord,
  WhatsAppStatusResponse,
  AsaasStatusResponse,
} from '@/types/community'

export default function Admin() {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isAdmin = perms.isAdminMaster
  const isProfessor = perms.isProfessor
  const [searchParams, setSearchParams] = useSearchParams()
  const currentPath = window.location.pathname
  const isMarketingSeoDirectRoute = currentPath.startsWith('/admin/marketing-seo')
  const defaultTab = isMarketingSeoDirectRoute ? 'marketing-seo' : 'matriculas'
  const initialTab = searchParams.get('tab') || defaultTab
  const [activeTab, setActiveTab] = useState<string>(initialTab)

  const handleTabChange = (nextTab: string) => {
    setActiveTab(nextTab)
    const newParams: Record<string, string> = { tab: nextTab }
    const sub = searchParams.get('subtab')
    if (sub && nextTab === 'marketing-seo') newParams.subtab = sub
    setSearchParams(newParams, { replace: true })
  }

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab')
    if (tabFromUrl && tabFromUrl !== activeTab) {
      setActiveTab(tabFromUrl)
    } else if (isMarketingSeoDirectRoute && activeTab !== 'marketing-seo') {
      setActiveTab('marketing-seo')
    }
  }, [searchParams, activeTab, isMarketingSeoDirectRoute])

  // Métricas
  const [loadingStats, setLoadingStats] = useState(true)
  const [stats, setStats] = useState({
    membersCount: 0,
    postsCount: 0,
    eventsCount: 0,
    lessonsCount: 0,
    pendingRedemptionsCount: 0,
    pendingPostsCount: 0,
    quizzesCount: 0,
  })

  // Simulados & Quizzes
  const [quizzes, setQuizzes] = useState<QuizRecord[]>([])
  const [loadingQuizzes, setLoadingQuizzes] = useState(false)
  const [quizModalOpen, setQuizModalOpen] = useState(false)
  const [editingQuiz, setEditingQuiz] = useState<QuizRecord | null>(null)
  const [questionsQuiz, setQuestionsQuiz] = useState<QuizRecord | null>(null)
  const [quizQuestionsModalOpen, setQuizQuestionsModalOpen] = useState(false)
  const [savingQuiz, setSavingQuiz] = useState(false)
  const [quizStats, setQuizStats] = useState<QuizAdminStats | null>(null)
  const [loadingQuizStats, setLoadingQuizStats] = useState(false)

  // Agendamento Recorrente de Desafio Semanal (toda segunda-feira)
  const [quizSchedule, setQuizSchedule] = useState<QuizScheduleRecord | null>(null)
  const [scheduleActive, setScheduleActive] = useState(false)
  const [scheduledQuizId, setScheduledQuizId] = useState<string>('')
  const [scheduleHourBrt, setScheduleHourBrt] = useState<string>('08:00')
  const [scheduleBonusXp, setScheduleBonusXp] = useState<number>(50)
  const [savingSchedule, setSavingSchedule] = useState(false)
  const [publishingNow, setPublishingNow] = useState(false)
  const [duplicatingQuizId, setDuplicatingQuizId] = useState<string | null>(null)
  const [quizForm, setQuizForm] = useState<{
    title: string
    description: string
    track: QuizTrack
    difficulty: 'Iniciante' | 'Intermediário' | 'Avançado'
    duration_minutes: number
    xp_per_question: number
    bonus_perfect_xp: number
    published: boolean
    is_weekly_challenge: boolean
    challenge_starts_at: string
    challenge_ends_at: string
    challenge_bonus_xp: number
  }>({
    title: '',
    description: '',
    track: 'Geral',
    difficulty: 'Intermediário',
    duration_minutes: 20,
    xp_per_question: 10,
    bonus_perfect_xp: 25,
    published: true,
    is_weekly_challenge: false,
    challenge_starts_at: '',
    challenge_ends_at: '',
    challenge_bonus_xp: 50,
  })

  // Moderação de Posts
  const [pendingPosts, setPendingPosts] = useState<PostRecord[]>([])
  const [loadingPosts, setLoadingPosts] = useState(false)
  const [moderatingId, setModeratingId] = useState<string | null>(null)
  const [moderateBeforePublish, setModerateBeforePublish] = useState(false)
  const [savingSetting, setSavingSetting] = useState(false)

  // Recompensas
  const [rewards, setRewards] = useState<RewardRecord[]>([])
  const [redemptions, setRedemptions] = useState<RedemptionRecord[]>([])
  const [loadingRewards, setLoadingRewards] = useState(false)
  const [rewardModalOpen, setRewardModalOpen] = useState(false)
  const [editingReward, setEditingReward] = useState<RewardRecord | null>(null)
  const [rewardForm, setRewardForm] = useState({
    name: '',
    description: '',
    xp_cost: 300,
    icon: '🎁',
    stock: 50,
    active: true,
  })
  const [savingReward, setSavingReward] = useState(false)

  // WhatsApp / WATI
  const [whatsappStatus, setWhatsappStatus] = useState<WhatsAppStatusResponse | null>(null)
  const [loadingWhatsapp, setLoadingWhatsapp] = useState(false)
  const [testPhone, setTestPhone] = useState('(69) 99268-0811')
  const [testMessage, setTestMessage] = useState('')
  const [sendingTestWa, setSendingTestWa] = useState(false)
  const [lastTestResult, setLastTestResult] = useState<{
    success: boolean
    message: string
  } | null>(null)

  // Campanha SERPRÓ
  const [campaignStatus, setCampaignStatus] = useState<
    import('@/services/community').SerproCampaignStatus | null
  >(null)
  const [loadingCampaign, setLoadingCampaign] = useState(false)
  const [dispatchingCampaign, setDispatchingCampaign] = useState(false)
  const [sendingWaBroadcast, setSendingWaBroadcast] = useState(false)

  // Asaas (Cobranças e Pagamentos)
  const [asaasStatus, setAsaasStatus] = useState<AsaasStatusResponse | null>(null)
  const [loadingAsaas, setLoadingAsaas] = useState(false)

  // Gerenciamento de Simulados & Quizzes
  const openNewQuizModal = () => {
    setEditingQuiz(null)
    const now = new Date()
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    setQuizForm({
      title: '',
      description: '',
      track: 'Geral',
      difficulty: 'Intermediário',
      duration_minutes: 20,
      xp_per_question: 10,
      bonus_perfect_xp: 25,
      published: true,
      is_weekly_challenge: false,
      challenge_starts_at: now.toISOString().slice(0, 16),
      challenge_ends_at: nextWeek.toISOString().slice(0, 16),
      challenge_bonus_xp: 50,
    })
    setQuizModalOpen(true)
  }

  const openEditQuizModal = (quiz: QuizRecord) => {
    setEditingQuiz(quiz)
    const now = new Date()
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    setQuizForm({
      title: quiz.title,
      description: quiz.description || '',
      track: quiz.track || 'Geral',
      difficulty: quiz.difficulty || 'Intermediário',
      duration_minutes: quiz.duration_minutes || 20,
      xp_per_question: quiz.xp_per_question || 10,
      bonus_perfect_xp: quiz.bonus_perfect_xp || 25,
      published: Boolean(quiz.published),
      is_weekly_challenge: Boolean(quiz.is_weekly_challenge),
      challenge_starts_at: quiz.challenge_starts_at
        ? new Date(quiz.challenge_starts_at).toISOString().slice(0, 16)
        : now.toISOString().slice(0, 16),
      challenge_ends_at: quiz.challenge_ends_at
        ? new Date(quiz.challenge_ends_at).toISOString().slice(0, 16)
        : nextWeek.toISOString().slice(0, 16),
      challenge_bonus_xp: quiz.challenge_bonus_xp || 50,
    })
    setQuizModalOpen(true)
  }

  const handleSaveQuiz = async () => {
    if (!quizForm.title.trim()) {
      toast.error('O título do simulado é obrigatório.')
      return
    }
    setSavingQuiz(true)
    try {
      const payload = {
        ...quizForm,
        challenge_starts_at:
          quizForm.is_weekly_challenge && quizForm.challenge_starts_at
            ? new Date(quizForm.challenge_starts_at).toISOString()
            : undefined,
        challenge_ends_at:
          quizForm.is_weekly_challenge && quizForm.challenge_ends_at
            ? new Date(quizForm.challenge_ends_at).toISOString()
            : undefined,
      }

      if (editingQuiz) {
        const updated = await updateQuiz(editingQuiz.id, payload)
        setQuizzes((prev) => prev.map((q) => (q.id === updated.id ? updated : q)))
        toast.success(
          quizForm.is_weekly_challenge
            ? 'Simulado atualizado como Desafio Semanal!'
            : 'Simulado atualizado com sucesso!',
        )
      } else {
        const created = await createQuiz(payload)
        setQuizzes((prev) => [created, ...prev])
        setStats((prev) => ({ ...prev, quizzesCount: prev.quizzesCount + 1 }))
        toast.success(
          quizForm.is_weekly_challenge
            ? 'Desafio da Semana publicado com sucesso!'
            : 'Simulado criado com sucesso! Agora você pode adicionar as questões.',
        )
      }
      setQuizModalOpen(false)
      void loadOverview()
    } catch {
      toast.error('Não foi possível salvar o simulado.')
    } finally {
      setSavingQuiz(false)
    }
  }

  const handleDeleteQuiz = async (quizId: string) => {
    if (!confirm('Tem certeza que deseja excluir este simulado e todas as suas questões?')) return
    try {
      await deleteQuiz(quizId)
      setQuizzes((prev) => prev.filter((q) => q.id !== quizId))
      setStats((prev) => ({ ...prev, quizzesCount: Math.max(0, prev.quizzesCount - 1) }))
      toast.success('Simulado excluído.')
    } catch {
      toast.error('Erro ao excluir o simulado.')
    }
  }

  const openManageQuestions = (quiz: QuizRecord) => {
    setQuestionsQuiz(quiz)
    setQuizQuestionsModalOpen(true)
  }

  // Duplicar simulado anterior como novo desafio com 1 clique
  const handleDuplicateAsChallenge = async (quiz: QuizRecord) => {
    const defaultBonus = scheduleBonusXp || quiz.challenge_bonus_xp || 50
    if (
      !confirm(
        `Deseja duplicar o simulado "${quiz.title}" como um NOVO Desafio Semanal com ${defaultBonus} XP de bônus e janela de 7 dias?\n\nEle será publicado imediatamente com todas as questões e os membros serão notificados!`,
      )
    ) {
      return
    }

    setDuplicatingQuizId(quiz.id)
    try {
      const result = await duplicateQuizAsWeeklyChallenge(quiz.id, {
        bonusXp: defaultBonus,
        durationDays: 7,
      })
      setQuizzes((prev) => [result.newQuiz, ...prev])
      setStats((prev) => ({ ...prev, quizzesCount: prev.quizzesCount + 1 }))
      toast.success(
        `🎉 Desafio Semanal criado com sucesso! ${result.questionsCount} questões copiadas e ativas por 7 dias.`,
      )
      void loadOverview()
    } catch {
      toast.error('Erro ao duplicar simulado como novo desafio.')
    } finally {
      setDuplicatingQuizId(null)
    }
  }

  // Salvar configuração de agendamento automático do desafio semanal
  const handleSaveSchedule = async (newActiveState?: boolean) => {
    if (!scheduledQuizId) {
      toast.error('Selecione um simulado para o agendamento.')
      return
    }

    setSavingSchedule(true)
    try {
      const activeToSave = newActiveState !== undefined ? newActiveState : scheduleActive
      // Converter BRT para UTC (BRT = UTC - 3, logo UTC = BRT + 3)
      const brtParts = scheduleHourBrt.split(':')
      const brtHour = parseInt(brtParts[0], 10) || 8
      const utcHour = (brtHour + 3) % 24
      const timeUtc = `${String(utcHour).padStart(2, '0')}:${brtParts[1] || '00'}`

      const updated = await saveQuizSchedule({
        quiz: scheduledQuizId,
        active: activeToSave,
        day_of_week: 1, // Segunda-feira
        time_utc: timeUtc,
        bonus_xp: scheduleBonusXp,
        duration_days: 7,
      })

      setQuizSchedule(updated)
      setScheduleActive(activeToSave)
      toast.success(
        activeToSave
          ? `Agendamento ativado! Toda segunda-feira às ${scheduleHourBrt} o simulado será publicado como Desafio Semanal.`
          : 'Agendamento automático desativado.',
      )
    } catch {
      toast.error('Não foi possível salvar o agendamento do desafio.')
    } finally {
      setSavingSchedule(false)
    }
  }

  // Publicar o desafio agora com base no simulado escolhido
  const handlePublishChallengeNow = async () => {
    if (!scheduledQuizId) {
      toast.error('Selecione um simulado.')
      return
    }

    setPublishingNow(true)
    try {
      const updatedQuiz = await triggerPublishWeeklyChallengeNow(scheduledQuizId, scheduleBonusXp)
      setQuizzes((prev) => prev.map((q) => (q.id === updatedQuiz.id ? updatedQuiz : q)))
      toast.success('🔥 Desafio Semanal publicado com sucesso para toda a comunidade!')
      void loadOverview()
    } catch {
      toast.error('Erro ao publicar o desafio semanal imediatamente.')
    } finally {
      setPublishingNow(false)
    }
  }

  // Membros
  const [members, setMembers] = useState<UserRecord[]>([])
  const [memberSearch, setMemberSearch] = useState('')
  const [loadingMembers, setLoadingMembers] = useState(false)
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null)

  // Carregar status do WhatsApp
  const loadWhatsAppInfo = async () => {
    setLoadingWhatsapp(true)
    try {
      const status = await getWhatsAppStatus()
      setWhatsappStatus(status)
      if (!testPhone && user?.phone) {
        setTestPhone(user.phone)
      }
    } catch {
      // Falha resiliente
    } finally {
      setLoadingWhatsapp(false)
    }
  }

  // Carregar status do Asaas
  const loadAsaasInfo = async () => {
    setLoadingAsaas(true)
    try {
      const status = await getAsaasStatus()
      setAsaasStatus(status)
    } catch {
      // Falha resiliente
    } finally {
      setLoadingAsaas(false)
    }
  }

  // Carregar status de Nutrição (Carrinho Abandonado) e Campanha SERPRÓ
  const [nurtureStatus, setNurtureStatus] = useState<NurtureStatusResponse | null>(null)
  const [loadingNurture, setLoadingNurture] = useState(false)

  const loadNurtureInfo = async () => {
    setLoadingNurture(true)
    try {
      const data = await getNurtureStatus()
      setNurtureStatus(data)
    } catch (err) {
      console.warn('Falha ao carregar métricas de nutrição:', err)
    } finally {
      setLoadingNurture(false)
    }
  }

  // Carregar status da Campanha SERPRÓ
  const loadCampaignInfo = async () => {
    setLoadingCampaign(true)
    try {
      const { getSerproCampaignStatus } = await import('@/services/community')
      const status = await getSerproCampaignStatus()
      setCampaignStatus(status)
    } catch {
      // Falha resiliente
    } finally {
      setLoadingCampaign(false)
    }
  }

  const handleDispatchCampaign = async () => {
    if (
      !confirm(
        'Deseja disparar agora a campanha de e-mail do SERPRÓ para toda a base ativa de membros que ainda não se matricularam?',
      )
    ) {
      return
    }

    setDispatchingCampaign(true)
    try {
      const { dispatchSerproCampaign } = await import('@/services/community')
      const res = await dispatchSerproCampaign()
      toast.success(
        `Campanha disparada! ${res.results.sent} e-mails enviados com sucesso (${res.results.failed} falhas, ${res.results.skipped_already_sent} já haviam recebido).`,
      )
      void loadCampaignInfo()
    } catch {
      toast.error('Erro ao disparar campanha de e-mail.')
    } finally {
      setDispatchingCampaign(false)
    }
  }

  const handleSendDonnaWaBroadcast = async () => {
    if (
      !confirm(
        'Deseja disparar agora a mensagem de divulgação oficial da Donna Simpática para o WhatsApp do Ronaldo (+5569992680811)?',
      )
    ) {
      return
    }

    setSendingWaBroadcast(true)
    try {
      const { sendSerproWhatsAppBroadcast } = await import('@/services/community')
      const res = await sendSerproWhatsAppBroadcast()
      if (res.success) {
        toast.success(`WhatsApp de divulgação entregue à WATI com sucesso para ${res.recipient}!`)
      } else {
        toast.error('A API WATI retornou recusa no envio da mensagem.')
      }
    } catch {
      toast.error('Falha de conexão ao disparar WhatsApp de divulgação.')
    } finally {
      setSendingWaBroadcast(false)
    }
  }

  const handleSendWaTest = async () => {
    const rawDigits = testPhone.replace(/\D/g, '')
    if (!rawDigits || rawDigits.length < 10) {
      toast.error('Informe um número de celular válido com DDD para o teste.')
      return
    }

    setSendingTestWa(true)
    setLastTestResult(null)
    try {
      const res = await sendWhatsAppTest({
        phone: testPhone,
        message: testMessage.trim() || undefined,
      })
      if (res.success) {
        toast.success('Mensagem de teste WhatsApp enviada com sucesso pela WATI! 🚀')
        setLastTestResult({
          success: true,
          message: `Mensagem enviada com sucesso para +${res.phone || testPhone} (status ${res.status_code || 200}).`,
        })
      } else {
        toast.error(`Falha no envio da mensagem: ${res.error || 'Erro retornado pela API WATI'}`)
        setLastTestResult({
          success: false,
          message: res.error || 'A API WATI retornou erro ou status de recusa.',
        })
      }
    } catch (err) {
      toast.error('Erro de conexão ao enviar teste de WhatsApp.')
      setLastTestResult({
        success: false,
        message: 'Erro de conexão ou servidor WATI inacessível.',
      })
    } finally {
      setSendingTestWa(false)
    }
  }

  // Carregar visão geral
  const loadOverview = async () => {
    setLoadingStats(true)
    setLoadingQuizStats(true)
    try {
      void loadWhatsAppInfo()
      void loadAsaasInfo()
      void loadCampaignInfo()
      void loadNurtureInfo()
      const [
        allUsers,
        pendingP,
        evs,
        lessons,
        redemps,
        modSetting,
        allQuizzes,
        quizStatsData,
        scheduleData,
      ] = await Promise.all([
        listUsers(),
        listPendingPosts(),
        listEvents(),
        listClassroomLessons(true),
        listRedemptions(),
        getAppSetting('moderate_posts'),
        listQuizzes(true),
        getQuizAdminStats().catch(() => null),
        getQuizSchedule().catch(() => null),
      ])
      const pendingRedemptions = redemps.filter((r) => r.status !== 'concluido')
      setStats({
        membersCount: allUsers.length,
        postsCount: 50,
        eventsCount: evs.length,
        lessonsCount: lessons.filter((l) => l.published).length,
        pendingRedemptionsCount: pendingRedemptions.length,
        pendingPostsCount: pendingP.length,
        quizzesCount: allQuizzes.length,
      })
      setPendingPosts(pendingP)
      setModerateBeforePublish(modSetting)
      setQuizzes(allQuizzes)
      setQuizStats(quizStatsData)
      if (scheduleData) {
        setQuizSchedule(scheduleData)
        setScheduleActive(Boolean(scheduleData.active))
        setScheduledQuizId(scheduleData.quiz || allQuizzes[0]?.id || '')
        // Converter time_utc para BRT (ex: 11:00 UTC = 08:00 BRT)
        const utcParts = (scheduleData.time_utc || '11:00').split(':')
        const utcHour = parseInt(utcParts[0], 10) || 11
        const brtHour = (utcHour - 3 + 24) % 24
        setScheduleHourBrt(`${String(brtHour).padStart(2, '0')}:${utcParts[1] || '00'}`)
        setScheduleBonusXp(scheduleData.bonus_xp || 50)
      } else if (allQuizzes.length > 0) {
        setScheduledQuizId(allQuizzes[0].id)
      }
      setRewards(await listRewards(true))
      setRedemptions(redemps)
      setMembers(allUsers)
    } catch {
      toast.error('Erro ao carregar dados do painel administrativo.')
    } finally {
      setLoadingStats(false)
      setLoadingQuizStats(false)
    }
  }

  useEffect(() => {
    if (isAdmin || (isProfessor && (activeTab === 'quizzes' || activeTab === 'materials'))) {
      void loadOverview()
    }
  }, [isAdmin, isProfessor, activeTab])

  // Flexibilização apenas para Professor acessar 'quizzes' ou 'materials'
  const canAccessTab =
    isAdmin || (isProfessor && (activeTab === 'quizzes' || activeTab === 'materials'))

  // Se não tiver permissão para a aba atual, exibe tela de Acesso Restrito
  if (!canAccessTab) {
    return (
      <AccessDenied
        title="Painel de Administração Restrito"
        description="Esta área de administração geral é exclusiva para o perfil Admin Master do portal Comunidade MudarCurso."
        requiredRole="admin_master"
        allowedRoles={['admin_master']}
        backUrl="/comunidade"
        backLabel="Voltar para a Comunidade"
      />
    )
  }

  // Alterar toggle de moderação
  const handleToggleModeration = async (checked: boolean) => {
    setSavingSetting(true)
    try {
      await setAppSetting('moderate_posts', checked)
      setModerateBeforePublish(checked)
      toast.success(
        checked
          ? 'Moderação ativada: novos posts precisarão de aprovação antes de aparecer no feed.'
          : 'Moderação flexibilizada: novos posts serão publicados diretamente.',
      )
    } catch {
      toast.error('Falha ao atualizar configuração de moderação.')
    } finally {
      setSavingSetting(false)
    }
  }

  // Aprovar ou reprovar post
  const handleModeratePost = async (postId: string, status: 'publicado' | 'reprovado') => {
    setModeratingId(postId)
    try {
      await moderatePost(postId, status)
      setPendingPosts((prev) => prev.filter((p) => p.id !== postId))
      setStats((prev) => ({
        ...prev,
        pendingPostsCount: Math.max(0, prev.pendingPostsCount - 1),
      }))
      toast.success(
        status === 'publicado'
          ? 'Publicação aprovada e visível no feed! 🚀'
          : 'Publicação reprovada.',
      )
    } catch {
      toast.error('Não foi possível moderar este post.')
    } finally {
      setModeratingId(null)
    }
  }

  // Abrir modal de criação/edição de recompensa
  const openNewRewardModal = () => {
    setEditingReward(null)
    setRewardForm({
      name: '',
      description: '',
      xp_cost: 300,
      icon: '🎁',
      stock: 50,
      active: true,
    })
    setRewardModalOpen(true)
  }

  const openEditRewardModal = (reward: RewardRecord) => {
    setEditingReward(reward)
    setRewardForm({
      name: reward.name,
      description: reward.description || '',
      xp_cost: reward.xp_cost,
      icon: reward.icon || '🎁',
      stock: reward.stock ?? 100,
      active: reward.active ?? true,
    })
    setRewardModalOpen(true)
  }

  const handleSaveReward = async () => {
    if (!rewardForm.name.trim()) {
      toast.error('Nome da recompensa é obrigatório.')
      return
    }
    setSavingReward(true)
    try {
      if (editingReward) {
        const updated = await updateReward(editingReward.id, rewardForm)
        setRewards((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
        toast.success('Recompensa atualizada com sucesso!')
      } else {
        const created = await createReward(rewardForm)
        setRewards((prev) => [...prev, created])
        toast.success('Nova recompensa cadastrada!')
      }
      setRewardModalOpen(false)
    } catch {
      toast.error('Não foi possível salvar a recompensa.')
    } finally {
      setSavingReward(false)
    }
  }

  const handleDeleteReward = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta recompensa?')) return
    try {
      await deleteReward(id)
      setRewards((prev) => prev.filter((r) => r.id !== id))
      toast.success('Recompensa excluída.')
    } catch {
      toast.error('Não foi possível excluir a recompensa.')
    }
  }

  const handleToggleRedemption = async (
    redemption: RedemptionRecord,
    newStatus: 'pendente' | 'concluido',
  ) => {
    try {
      const updated = await updateRedemptionStatus(redemption.id, newStatus)
      setRedemptions((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
      setStats((prev) => ({
        ...prev,
        pendingRedemptionsCount:
          newStatus === 'concluido'
            ? Math.max(0, prev.pendingRedemptionsCount - 1)
            : prev.pendingRedemptionsCount + 1,
      }))
      toast.success(
        newStatus === 'concluido'
          ? 'Resgate marcado como concluído/entregue! 📦'
          : 'Resgate revertido para pendente.',
      )
    } catch {
      toast.error('Não foi possível alterar status do resgate.')
    }
  }

  // Gerenciamento de Membros
  const handleToggleRole = async (targetUser: UserRecord) => {
    const nextRole = targetUser.role === 'admin' ? 'member' : 'admin'
    if (targetUser.id === user?.id && nextRole === 'member') {
      if (
        !confirm('Atenção: você está removendo seu próprio papel de administrador. Tem certeza?')
      ) {
        return
      }
    }
    setBusyMemberId(targetUser.id)
    try {
      const updated = await updateUserRoleAndStatus(targetUser.id, { role: nextRole })
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
      toast.success(
        `Papel de ${targetUser.name} alterado para ${nextRole === 'admin' ? 'Administrador' : 'Membro standard'}.`,
      )
    } catch {
      toast.error('Não foi possível atualizar o papel do usuário.')
    } finally {
      setBusyMemberId(null)
    }
  }

  // Frente 1 — Promover/rebaixar para 'estudante_premium' via endpoint admin-only
  const handleTogglePremium = async (targetUser: UserRecord) => {
    setBusyMemberId(targetUser.id)
    try {
      const res = await pb.send<{ role: string; is_premium: boolean }>(
        '/backend/v1/admin/users/premium-toggle',
        {
          method: 'POST',
          body: { user_id: targetUser.id },
        },
      )
      setMembers((prev) => prev.map((m) => (m.id === targetUser.id ? { ...m, role: res.role } : m)))
      toast.success(
        res.is_premium
          ? `${targetUser.name} agora é Estudante Premium 👑`
          : `Premium removido de ${targetUser.name}.`,
      )
    } catch (err: any) {
      toast.error(
        err?.response?.message || 'Não foi possível atualizar o status Premium do usuário.',
      )
    } finally {
      setBusyMemberId(null)
    }
  }

  const handleToggleDisable = async (targetUser: UserRecord) => {
    if (targetUser.id === user?.id) {
      toast.error('Você não pode desativar sua própria conta de administrador.')
      return
    }
    const nextDisabled = !targetUser.disabled
    setBusyMemberId(targetUser.id)
    try {
      const updated = await updateUserRoleAndStatus(targetUser.id, { disabled: nextDisabled })
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
      toast.success(
        nextDisabled
          ? `Conta de ${targetUser.name} foi desativada.`
          : `Conta de ${targetUser.name} foi reativada.`,
      )
    } catch {
      toast.error('Não foi possível alterar status da conta.')
    } finally {
      setBusyMemberId(null)
    }
  }

  const filteredMembers = members.filter((m) => {
    if (!memberSearch.trim()) return true
    const term = memberSearch.toLowerCase()
    return (
      (m.name || '').toLowerCase().includes(term) || (m.email || '').toLowerCase().includes(term)
    )
  })

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="PAINEL EXCLUSIVO ADMIN"
        title="Administração da Comunidade"
        description="Gestão de moderação de publicações, catálogo de recompensas e resgates, permissões de membros e configurações operacionais."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadOverview()}
              disabled={loadingStats}
              className="rounded-full text-xs font-bold"
            >
              <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', loadingStats && 'animate-spin')} />
              Atualizar dados
            </Button>
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-800 dark:bg-violet-900/60 dark:text-violet-200">
              <ShieldCheck className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              Admin: {user.name}
            </span>
          </div>
        }
      />

      {/* Grid de Métricas Principais */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Surface className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-extrabold uppercase tracking-wider">Simulados</span>
            <Zap className="h-4 w-4 text-violet-500" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-violet-600 dark:text-violet-400">
              {stats.quizzesCount}
            </span>
            <span className="block text-[11px] font-bold text-muted-foreground">
              Cadastrados no portal
            </span>
          </div>
        </Surface>
        <Surface className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-extrabold uppercase tracking-wider">Membros</span>
            <Users className="h-4 w-4 text-violet-500" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black">{stats.membersCount}</span>
            <span className="block text-[11px] font-bold text-muted-foreground">
              Cadastrados no portal
            </span>
          </div>
        </Surface>

        <Surface className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-extrabold uppercase tracking-wider">
              Aulas Publicadas
            </span>
            <GraduationCap className="h-4 w-4 text-pink-500" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-pink-600 dark:text-pink-400">
              {stats.lessonsCount}
            </span>
            <span className="block text-[11px] font-bold text-muted-foreground">
              Na Sala de Aula
            </span>
          </div>
        </Surface>

        <Surface className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-extrabold uppercase tracking-wider">Eventos</span>
            <CalendarDays className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
              {stats.eventsCount}
            </span>
            <span className="block text-[11px] font-bold text-muted-foreground">
              Lives e workshops
            </span>
          </div>
        </Surface>

        <Surface
          className={cn(
            'p-4 flex flex-col justify-between',
            stats.pendingPostsCount > 0 &&
              'border-amber-300 bg-amber-50/40 dark:border-amber-800 dark:bg-amber-950/20',
          )}
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-extrabold uppercase tracking-wider">Posts Pendentes</span>
            <MessageSquareText className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
              {stats.pendingPostsCount}
            </span>
            <span className="block text-[11px] font-bold text-muted-foreground">
              Aguardando aprovação
            </span>
          </div>
        </Surface>

        <Surface
          className={cn(
            'p-4 flex flex-col justify-between',
            stats.pendingRedemptionsCount > 0 &&
              'border-violet-300 bg-violet-50/40 dark:border-violet-800 dark:bg-violet-950/20',
          )}
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-extrabold uppercase tracking-wider">
              Resgates Pendentes
            </span>
            <Gift className="h-4 w-4 text-violet-500" />
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-violet-600 dark:text-violet-400">
              {stats.pendingRedemptionsCount}
            </span>
            <span className="block text-[11px] font-bold text-muted-foreground">
              Recompensas para entregar
            </span>
          </div>
        </Surface>
      </div>

      {/* Tabs Principais */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="h-11 rounded-2xl bg-violet-100/70 p-1 dark:bg-white/5 overflow-x-auto max-w-full">
          {isAdmin && (
            <TabsTrigger
              value="dashboard"
              className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white data-[state=active]:from-violet-700 data-[state=active]:to-indigo-700 data-[state=active]:text-white shadow-xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Painel Geral
              <Badge className="bg-amber-400 text-purple-950 font-black text-[9px] px-1 py-0 uppercase">
                Master
              </Badge>
            </TabsTrigger>
          )}
          <TabsTrigger
            value="email-marketing"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white data-[state=active]:from-violet-700 data-[state=active]:to-pink-700 data-[state=active]:text-white shadow-xs"
          >
            <Mail className="h-3.5 w-3.5 text-white" />
            E-mail Marketing
          </TabsTrigger>
          <TabsTrigger
            value="subscribers"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white data-[state=active]:bg-violet-700 data-[state=active]:text-white shadow-xs"
          >
            <Users className="h-3.5 w-3.5 text-white" />
            Assinantes da Newsletter
          </TabsTrigger>
          <TabsTrigger
            value="matriculas"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600 to-purple-600 text-white data-[state=active]:bg-violet-700 data-[state=active]:text-white shadow-xs"
          >
            <GraduationCap className="h-3.5 w-3.5 text-white" />
            Matrículas Presenciais
            <span className="h-2 w-2 rounded-full bg-red-400 animate-pulse ml-0.5" />
          </TabsTrigger>
          <TabsTrigger
            value="community-content"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600/10 via-purple-600/10 to-indigo-600/10 text-violet-700 dark:text-violet-300 data-[state=active]:from-violet-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white shadow-xs"
          >
            <Layers className="h-3.5 w-3.5" />
            Conteúdo da Comunidade
          </TabsTrigger>
          <TabsTrigger
            value="metricas-posts"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-pink-600/15 via-violet-600/15 to-indigo-600/15 text-pink-700 dark:text-pink-300 data-[state=active]:from-pink-600 data-[state=active]:to-violet-600 data-[state=active]:text-white shadow-xs"
          >
            <BarChart3 className="h-3.5 w-3.5 text-pink-600" />
            Métricas de Posts
          </TabsTrigger>
          <TabsTrigger value="health" className="rounded-xl font-black text-xs gap-1.5">
            <Activity className="h-3.5 w-3.5 text-pink-500" />
            Saúde da Comunidade
          </TabsTrigger>
          <TabsTrigger value="posts" className="rounded-xl font-black text-xs gap-1.5">
            <MessageSquareText className="h-3.5 w-3.5" />
            Moderar Posts
            {pendingPosts.length > 0 && (
              <span className="ml-1 rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] text-white">
                {pendingPosts.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="quizzes" className="rounded-xl font-black text-xs gap-1.5">
            <Zap className="h-3.5 w-3.5" />
            Simulados & Quizzes ({quizzes.length})
          </TabsTrigger>
          <TabsTrigger value="rewards" className="rounded-xl font-black text-xs gap-1.5">
            <Gift className="h-3.5 w-3.5" />
            Recompensas & Resgates
            {stats.pendingRedemptionsCount > 0 && (
              <span className="ml-1 rounded-full bg-violet-500 px-1.5 py-0.2 text-[10px] text-white">
                {stats.pendingRedemptionsCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="materials" className="rounded-xl font-black text-xs gap-1.5">
            <FileDown className="h-3.5 w-3.5" />
            Materiais de Apoio
          </TabsTrigger>
          <TabsTrigger
            value="hub-comunicacao"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-purple-600/10 to-indigo-600/10 text-purple-700 dark:text-purple-300"
          >
            <MessageSquare className="h-3.5 w-3.5 text-purple-600" />
            Hub de Comunicação
          </TabsTrigger>
          <TabsTrigger
            value="regua-atendimento"
            className="rounded-xl font-black text-xs gap-1.5 text-purple-700 dark:text-purple-300"
          >
            <Layers className="h-3.5 w-3.5 text-purple-600" />
            Régua de Atendimento
          </TabsTrigger>
          <TabsTrigger
            value="custom-pages"
            className="rounded-xl font-black text-xs gap-1.5 text-violet-700 dark:text-violet-300 bg-violet-50/50"
          >
            <Globe className="h-3.5 w-3.5 text-violet-600" />
            Páginas Personalizadas
          </TabsTrigger>
          <TabsTrigger
            value="central-gerenciamento"
            className="rounded-xl font-black text-xs gap-1.5 text-violet-700 dark:text-violet-300 bg-violet-50/50"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-violet-600" />
            Central de Gerenciamento
          </TabsTrigger>
          <TabsTrigger
            value="home-page"
            className="rounded-xl font-black text-xs gap-1.5 text-violet-700 dark:text-violet-300 bg-violet-50/50"
          >
            <span>🏠</span>
            Home Page
          </TabsTrigger>
          <TabsTrigger
            value="carreiras"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-pink-500/15 to-violet-600/15 text-pink-700 dark:text-pink-300 data-[state=active]:from-pink-600 data-[state=active]:to-violet-600 data-[state=active]:text-white shadow-xs"
          >
            <Compass className="h-3.5 w-3.5 text-pink-500" />
            Carreiras
          </TabsTrigger>
          <TabsTrigger
            value="leads-canal"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600/15 to-purple-600/15 text-violet-700 dark:text-violet-300 data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white shadow-xs"
          >
            <Globe className="h-3.5 w-3.5 text-violet-600" />
            Leads por Canal
          </TabsTrigger>
          <TabsTrigger
            value="relatorio-vendas"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-emerald-600/20 via-teal-600/15 to-violet-600/15 text-emerald-800 dark:text-emerald-300 data-[state=active]:from-emerald-600 data-[state=active]:to-teal-600 data-[state=active]:text-white shadow-xs"
          >
            <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
            Relatório de Vendas
          </TabsTrigger>
          <TabsTrigger
            value="funil-vendas"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-emerald-600/15 to-violet-600/15 text-emerald-700 dark:text-emerald-300 data-[state=active]:from-emerald-600 data-[state=active]:to-violet-600 data-[state=active]:text-white shadow-xs"
          >
            <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
            Funil de Vendas (Posts)
          </TabsTrigger>
          <TabsTrigger
            value="funil-b2c"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-pink-600/15 to-violet-600/15 text-pink-700 dark:text-pink-300 data-[state=active]:from-pink-600 data-[state=active]:to-violet-600 data-[state=active]:text-white shadow-xs"
          >
            <TrendingUp className="h-3.5 w-3.5 text-pink-500" />
            Funil de Vendas B2C
          </TabsTrigger>
          <TabsTrigger
            value="crm"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-emerald-600/20 via-teal-600/20 to-violet-600/20 text-emerald-800 dark:text-emerald-300 data-[state=active]:from-emerald-600 data-[state=active]:to-teal-600 data-[state=active]:text-white shadow-xs"
          >
            <Target className="h-3.5 w-3.5 text-emerald-600" />
            CRM & Pipeline
            <Badge className="bg-emerald-500 text-white font-black text-[9px] px-1 py-0 uppercase">
              Novo
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="crm-integracoes"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600/15 to-indigo-600/15 text-violet-700 dark:text-violet-300 data-[state=active]:from-violet-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white shadow-xs"
          >
            <Globe className="h-3.5 w-3.5 text-violet-600" />
            Integração CRM
          </TabsTrigger>
          <TabsTrigger
            value="notificacoes"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-purple-600/15 to-pink-600/15 text-purple-700 dark:text-purple-300 data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white shadow-xs"
          >
            <Bell className="h-3.5 w-3.5 text-purple-600" />
            Notificações
          </TabsTrigger>
          <TabsTrigger
            value="metricas-engajamento"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600/15 to-fuchsia-600/15 text-violet-700 dark:text-violet-300 data-[state=active]:from-violet-600 data-[state=active]:to-fuchsia-600 data-[state=active]:text-white shadow-xs"
          >
            <TrendingUp className="h-3.5 w-3.5 text-violet-600" />
            Métricas de Engajamento
          </TabsTrigger>
          <TabsTrigger
            value="chatbot-analytics"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-indigo-600/15 to-purple-600/15 text-indigo-700 dark:text-indigo-300 data-[state=active]:from-indigo-600 data-[state=active]:to-purple-600 data-[state=active]:text-white shadow-xs"
          >
            <Bot className="h-3.5 w-3.5 text-indigo-600" />
            Performance do Chatbot
          </TabsTrigger>
          <TabsTrigger
            value="fluxo-alunos"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600/20 via-purple-600/20 to-pink-600/20 text-violet-800 dark:text-violet-200 data-[state=active]:from-violet-600 data-[state=active]:to-purple-600 data-[state=active]:text-white shadow-xs"
          >
            <GraduationCap className="h-3.5 w-3.5 text-violet-600" />
            Fluxo de Alunos (9 Etapas)
          </TabsTrigger>
          <TabsTrigger
            value="alunos-ativos"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-indigo-600/15 via-violet-600/15 to-pink-600/15 text-indigo-700 dark:text-indigo-300 data-[state=active]:from-indigo-600 data-[state=active]:to-pink-600 data-[state=active]:text-white shadow-xs"
          >
            <GraduationCap className="h-3.5 w-3.5 text-indigo-600" />
            Alunos Ativos
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger
              value="desafios"
              className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-amber-500/20 via-violet-600/20 to-pink-600/20 text-amber-800 dark:text-amber-300 data-[state=active]:from-amber-600 data-[state=active]:to-violet-600 data-[state=active]:text-white shadow-xs"
            >
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              Desafios
              <Badge className="bg-amber-400 text-stone-900 font-black text-[9px] px-1 py-0 uppercase">
                Master
              </Badge>
            </TabsTrigger>
          )}
          {(isAdmin || user?.role === 'vendedor') && (
            <TabsTrigger
              value="relatorios-aluno"
              className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-emerald-600/20 via-teal-600/20 to-indigo-600/20 text-emerald-800 dark:text-emerald-300 data-[state=active]:from-emerald-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white shadow-xs"
            >
              <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
              Relatórios de Aluno
            </TabsTrigger>
          )}
          {isAdmin && (
            <TabsTrigger
              value="evasao-report"
              className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-rose-600/20 via-pink-600/15 to-violet-600/15 text-rose-800 dark:text-rose-300 data-[state=active]:from-rose-600 data-[state=active]:to-pink-600 data-[state=active]:text-white shadow-xs"
            >
              <TrendingDown className="h-3.5 w-3.5 text-rose-600" />
              Relatório de Evasão
              <Badge className="bg-rose-500 text-white font-black text-[9px] px-1 py-0 uppercase">
                Master
              </Badge>
            </TabsTrigger>
          )}
          <TabsTrigger
            value="metas-vendas"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-emerald-600/15 via-teal-600/15 to-purple-600/15 text-emerald-800 dark:text-emerald-300 data-[state=active]:from-emerald-600 data-[state=active]:to-purple-600 data-[state=active]:text-white shadow-xs"
          >
            <Target className="h-3.5 w-3.5 text-emerald-600" />
            Metas de Vendas
          </TabsTrigger>
          <TabsTrigger
            value="cohort-report"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600/20 via-purple-600/20 to-indigo-600/20 text-violet-800 dark:text-violet-200 data-[state=active]:from-violet-700 data-[state=active]:to-indigo-700 data-[state=active]:text-white shadow-xs"
          >
            <BarChart3 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-300" />
            Relatório de Coorte
            <Badge className="bg-amber-400 text-purple-950 font-black text-[9px] px-1 py-0 uppercase">
              Master
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="feedback-cursos"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-amber-500/15 to-violet-600/15 text-amber-800 dark:text-amber-300 data-[state=active]:from-amber-600 data-[state=active]:to-violet-600 data-[state=active]:text-white shadow-xs"
          >
            <Star className="h-3.5 w-3.5 text-amber-500" />
            Feedback de Cursos
          </TabsTrigger>
          <TabsTrigger
            value="reviews-moderation"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-rose-500/15 to-red-600/15 text-rose-800 dark:text-rose-300 data-[state=active]:from-rose-600 data-[state=active]:to-red-600 data-[state=active]:text-white shadow-xs"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-rose-500" />
            Moderação de Avaliações
            <Badge className="bg-amber-400 text-purple-950 font-black text-[9px] px-1 py-0 uppercase">
              Master
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="page-comments-moderation"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-rose-500/15 to-violet-600/15 text-rose-800 dark:text-rose-300 data-[state=active]:from-rose-600 data-[state=active]:to-violet-600 data-[state=active]:text-white shadow-xs"
          >
            <MessageSquareText className="h-3.5 w-3.5 text-rose-500" />
            Moderação de Comentários de Páginas
            <Badge className="bg-amber-400 text-purple-950 font-black text-[9px] px-1 py-0 uppercase">
              Master
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="marketing-seo"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600/15 via-purple-600/15 to-pink-600/15 text-violet-700 dark:text-pink-300 data-[state=active]:from-violet-600 data-[state=active]:to-pink-600 data-[state=active]:text-white shadow-xs"
          >
            <Rocket className="h-3.5 w-3.5" />
            Marketing & SEO
          </TabsTrigger>
          <TabsTrigger
            value="landing-pages"
            className="rounded-xl font-black text-xs gap-1.5 text-violet-700 dark:text-violet-300"
          >
            <Rocket className="h-3.5 w-3.5" />
            Páginas que Vendem
          </TabsTrigger>
          <TabsTrigger
            value="checkout"
            className="rounded-xl font-black text-xs gap-1.5 text-violet-700 dark:text-violet-300"
          >
            <CreditCard className="h-3.5 w-3.5" />
            Checkout & Landing Page
          </TabsTrigger>{' '}
          <TabsTrigger
            value="divulgacao"
            className="rounded-xl font-black text-xs gap-1.5 text-pink-600 dark:text-pink-400"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Kit de Divulgação
          </TabsTrigger>
          <TabsTrigger
            value="popups-lead-capture"
            className="rounded-xl font-black text-xs gap-1.5 text-fuchsia-600 dark:text-fuchsia-400"
          >
            <LayoutTemplate className="h-3.5 w-3.5" />
            Popups & Captura de Leads
          </TabsTrigger>
          <TabsTrigger
            value="roles"
            className="rounded-xl font-black text-xs gap-1.5 bg-gradient-to-r from-violet-600/10 to-pink-600/10 data-[state=active]:from-violet-600 data-[state=active]:to-pink-600 data-[state=active]:text-white"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Perfis & Papéis
          </TabsTrigger>
          <TabsTrigger
            value="gamificacao"
            className="rounded-xl font-black text-xs gap-1.5 text-amber-600 dark:text-amber-400"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            Gamificação & XP
          </TabsTrigger>
          <TabsTrigger value="members" className="rounded-xl font-black text-xs gap-1.5">
            <Users className="h-3.5 w-3.5" />
            Gerenciar Membros ({members.length})
          </TabsTrigger>
          <TabsTrigger
            value="suri"
            className="rounded-xl font-black text-xs gap-1.5 text-emerald-700 dark:text-emerald-300"
          >
            <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
            Suri AI (WhatsApp)
          </TabsTrigger>
          <TabsTrigger value="settings" className="rounded-xl font-black text-xs gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Configurações do Admin
          </TabsTrigger>
        </TabsList>

        {/* TAB: PAINEL GERAL (DASHBOARD UNIFICADO EXCLUSIVO ADMIN MASTER) */}
        {isAdmin && (
          <TabsContent value="dashboard" className="space-y-4">
            <AdminUnifiedDashboardTab onNavigateTab={(tab) => handleTabChange(tab)} />
          </TabsContent>
        )}

        {/* TAB: MARKETING & SEO (PAINEL 360 COM 18 ABAS, DIAGNÓSTICO E EDIÇÃO AVANÇADA) */}
        <TabsContent value="marketing-seo" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Marketing & SEO" />}>
            <AdminMarketingSeoDashboard
              initialSubTab={searchParams.get('subtab') || searchParams.get('tab_mkt') || 'seo'}
              onSubTabChange={(slug) => {
                const currentTab = searchParams.get('tab') || 'marketing-seo'
                setSearchParams({ tab: currentTab, subtab: slug }, { replace: true })
              }}
            />

            {/* Seção Exclusiva de SEO das Novas Páginas de Carreiras */}
            <div className="mt-8 pt-8 border-t border-violet-100 dark:border-violet-900">
              <CareerSeoSettings />
            </div>
          </Suspense>
        </TabsContent>

        {/* TAB: E-MAIL MARKETING OFICIAL (DISPARO REAL & CAMPANHAS) */}
        <TabsContent value="email-marketing" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="E-mail Marketing" />}>
            <AdminEmailMarketingTab />
          </Suspense>
        </TabsContent>

        {/* TAB: ASSINANTES DA NEWSLETTER (CENTRAL & BROADCAST) */}
        <TabsContent value="subscribers" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Assinantes" />}>
            <AdminSubscribersDashboard />
          </Suspense>
        </TabsContent>

        {/* TAB: MATRÍCULAS PRESENCIAIS (WIZARD + SIDEBAR + LISTA CONFORME PRINTS) */}
        <TabsContent value="matriculas" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Matrículas" />}>
            <AdminMatriculasTab onNavigateToCheckoutEdit={() => setActiveTab('checkout')} />
          </Suspense>
        </TabsContent>

        {/* TAB: PÁGINAS PERSONALIZADAS (CRIAR / EDITAR / PUBLICAR — MESMO MOTOR DO HUB /PORTAIS) */}
        <TabsContent value="custom-pages" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Páginas Personalizadas" />}>
            <AdminCustomPagesTab />
          </Suspense>
        </TabsContent>

        {/* TAB: CENTRAL DE GERENCIAMENTO (MAPA DE TODAS AS PÁGINAS & LINKS DO PORTAL) */}
        <TabsContent value="central-gerenciamento" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Central de Gerenciamento" />}>
            <AdminLinksCentralTab onNavigateTab={setActiveTab} />
          </Suspense>
        </TabsContent>

        {/* TAB: HUB DE COMUNICAÇÃO 360 */}
        <TabsContent value="hub-comunicacao" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Hub de Comunicação" />}>
            <HubComunicacaoPanel />
          </Suspense>
        </TabsContent>

        {/* TAB: RÉGUA DE ATENDIMENTO AUTOMATIZADA */}
        <TabsContent value="regua-atendimento" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Régua de Atendimento" />}>
            <AdminReguasAtendimentoTab />
          </Suspense>
        </TabsContent>

        {/* TAB: GERENCIADOR DA HOME PAGE OFICIAL MUDARCURSO */}
        <TabsContent value="home-page" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Home Page" />}>
            <AdminHomePageTab />
          </Suspense>
        </TabsContent>

        {/* TAB: RELATÓRIO DE DESEMPENHO DE CARREIRAS (LANDING, EXPLORAR & LEADS) */}
        <TabsContent value="carreiras" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Carreiras" />}>
            <CareerPerformanceTab />
          </Suspense>
        </TabsContent>

        {/* TAB: RELATÓRIO DE LEADS POR CANAL DE ORIGEM */}
        <TabsContent value="leads-canal" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Leads por Canal" />}>
            <AdminLeadsByChannelTab />
          </Suspense>
        </TabsContent>

        {/* TAB: RELATÓRIO EXECUTIVO DE VENDAS (ASAAS, CENTRAL E CURSOS) */}
        <TabsContent value="relatorio-vendas" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Relatório de Vendas" />}>
            <AdminSalesReportTab />
          </Suspense>
        </TabsContent>

        {/* TAB: FUNIL DE VENDAS DA CENTRAL & ASAAS */}
        <TabsContent value="funil-vendas" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Funil de Vendas" />}>
            <AdminSalesFunnelTab />
            <div className="mt-8 pt-8 border-t border-violet-100 dark:border-violet-900">
              <CrmIntegrationCard />
            </div>
          </Suspense>
        </TabsContent>

        {/* TAB: FUNIL DE VENDAS B2C DEDICADO */}
        <TabsContent value="funil-b2c" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Funil B2C" />}>
            <AdminB2CFunnelTab />
          </Suspense>
        </TabsContent>

        {/* TAB: CRM OPERACIONAL & PIPELINE DE VENDAS */}
        <TabsContent value="crm" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="CRM & Pipeline" />}>
            <AdminCrmTab />
          </Suspense>
        </TabsContent>

        {/* TAB: INTEGRAÇÃO CRM EXTERNO */}
        <TabsContent value="crm-integracoes" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Integrações CRM" />}>
            <CrmIntegrationCard />
          </Suspense>
        </TabsContent>

        {/* TAB: NOTIFICAÇÕES MULTICANAL & ALERTAS DE DESEMPENHO */}
        <TabsContent value="notificacoes" className="space-y-6">
          <Suspense fallback={<AdminTabFallback label="Notificações & Alertas" />}>
            <AdminPerformanceAlertsSection />
            <div className="pt-6 border-t">
              <AdminNotificationsTab />
            </div>
          </Suspense>
        </TabsContent>

        {/* TAB: DESAFIOS DA COMUNIDADE (EXCLUSIVO ADMIN MASTER - FRENTE 1) */}
        {isAdmin && (
          <TabsContent value="desafios" className="space-y-4">
            <Suspense fallback={<AdminTabFallback label="Desafios" />}>
              <AdminDesafiosTab />
            </Suspense>
          </TabsContent>
        )}

        {/* TAB: RELATÓRIOS DE ENGAJAMENTO DO ALUNO (ADMIN MASTER & VENDEDOR - FRENTE 2) */}
        {(isAdmin || user?.role === 'vendedor') && (
          <TabsContent value="relatorios-aluno" className="space-y-4">
            <Suspense fallback={<AdminTabFallback label="Relatórios de Aluno" />}>
              <AdminRelatoriosAlunoTab />
            </Suspense>
          </TabsContent>
        )}

        {/* TAB: RELATÓRIO DE EVASÃO DE ALUNOS (EXCLUSIVO ADMIN MASTER) */}
        {isAdmin && (
          <TabsContent value="evasao-report" className="space-y-4">
            <Suspense fallback={<AdminTabFallback label="Relatório de Evasão" />}>
              <AdminEvasaoReportTab userRole={user?.role} />
            </Suspense>
          </TabsContent>
        )}

        {/* TAB: METAS DE VENDAS & FATURAMENTO */}
        <TabsContent value="metas-vendas" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Metas de Vendas" />}>
            <AdminSalesGoalsTab userRole={user?.role} />
          </Suspense>
        </TabsContent>

        {/* TAB: MÉTRICAS DE ENGAJAMENTO (FRENTE 1) */}
        <TabsContent value="metricas-engajamento" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Métricas de Engajamento" />}>
            <AdminEngagementMetricsTab />
          </Suspense>
        </TabsContent>

        {/* TAB: FLUXO DE ALUNOS (9 ETAPAS COM TEMPO MÉDIO E REENGAJAMENTO VIA DONNA) */}
        <TabsContent value="fluxo-alunos" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Fluxo de Alunos" />}>
            <AdminFluxoAlunosTab />
          </Suspense>
        </TabsContent>

        {/* TAB: RELATÓRIO DE PERFORMANCE DO CHATBOT */}
        <TabsContent value="chatbot-analytics" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Analytics do Chatbot" />}>
            <AdminChatbotReportTab />
          </Suspense>
        </TabsContent>

        {/* TAB: RELATÓRIO DE ALUNOS ATIVOS AVANÇADO (FRENTE 4) */}
        <TabsContent value="alunos-ativos" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Alunos Ativos" />}>
            <AdminActiveStudentsTab />
          </Suspense>
        </TabsContent>

        {/* TAB: RELATÓRIO DE RETENÇÃO POR COORTE (FRENTE 4 - EXCLUSIVO MASTER) */}
        <TabsContent value="cohort-report" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Relatório de Coortes" />}>
            <AdminCohortReportTab />
          </Suspense>
        </TabsContent>

        {/* TAB: FEEDBACK E AVALIAÇÕES DE CURSOS (ALUNOS & ALERTAS) */}
        <TabsContent value="feedback-cursos" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Feedback dos Cursos" />}>
            <AdminCourseFeedbackTab />
          </Suspense>
        </TabsContent>

        {/* TAB: MODERAÇÃO DE AVALIAÇÕES DE CURSOS (COURSE_REVIEWS — EXCLUSIVO MASTER) */}
        <TabsContent value="reviews-moderation" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Moderação de Avaliações" />}>
            <AdminReviewsModerationTab />
          </Suspense>
        </TabsContent>

        {/* TAB: MODERAÇÃO DE COMENTÁRIOS DE PÁGINAS IMPORTADAS (PAGE_COMMENTS — EXCLUSIVO MASTER) */}
        <TabsContent value="page-comments-moderation" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Moderação de Comentários de Páginas" />}>
            <AdminPageCommentsModerationSection />
          </Suspense>
        </TabsContent>

        {/* TAB: PÁGINAS QUE VENDEM (SISTEMA AVANÇADO DE LANDING PAGES) */}
        <TabsContent value="landing-pages" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Landing Pages" />}>
            <AdminLandingPagesTab />
          </Suspense>
        </TabsContent>

        {/* TAB: CHECKOUT PERSONALIZADO & EDITÁVEL */}
        <TabsContent value="checkout" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Checkout" />}>
            <AdminCheckoutTab />
          </Suspense>
        </TabsContent>

        {/* TAB: KIT DE DIVULGAÇÃO SERPRÓ */}
        <TabsContent value="divulgacao" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Kit de Divulgação" />}>
            <AdminDivulgacaoKitTab />
          </Suspense>
        </TabsContent>

        {/* TAB: POPUPS & CAPTURA DE LEADS (NEWSLETTER + EXIT INTENT) */}
        <TabsContent value="popups-lead-capture" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Captura de Leads" />}>
            <AdminLeadCapturePanel />
          </Suspense>
        </TabsContent>

        {/* TAB: CONTEÚDO DA COMUNIDADE (CENTRAL EDITORIAL + FEED UNIFICADOS) */}
        <TabsContent value="community-content" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Conteúdo da Comunidade" />}>
            <AdminCommunityContentTab />
          </Suspense>
        </TabsContent>

        {/* TAB: MÉTRICAS DE POSTS (CENTRAL + FEED) */}
        <TabsContent value="metricas-posts" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Métricas de Posts" />}>
            <AdminPostMetricsTab />
          </Suspense>
        </TabsContent>

        {/* TAB: SAÚDE DA COMUNIDADE */}
        <TabsContent value="health" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Saúde da Comunidade" />}>
            <CommunityHealthTab />
          </Suspense>
        </TabsContent>

        {/* TAB: SISTEMA DE GAMIFICAÇÃO & XP */}
        <TabsContent value="gamificacao" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Gamificação" />}>
            <AdminGamificationTab />
            <div className="mt-8 pt-8 border-t border-violet-100 dark:border-violet-900">
              <AdminGamificacaoTab />
            </div>
          </Suspense>
        </TabsContent>

        {/* TAB: GERENCIAMENTO DE PERFIS E PAPÉIS */}
        <TabsContent value="roles" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Perfis e Permissões" />}>
            <RoleManagementPanel
              users={members}
              onUsersUpdated={async () => {
                const refreshed = await listUsers()
                setMembers(refreshed)
              }}
            />
          </Suspense>
        </TabsContent>

        {/* TAB 1: MODERAÇÃO DE POSTS */}
        <TabsContent value="posts" className="space-y-4">
          <Surface className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-violet-50/50 to-pink-50/40 dark:from-violet-950/20 dark:to-pink-950/10">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500 text-white">
                <Sliders className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-black text-sm">Moderar posts antes de publicar</h4>
                <p className="text-xs text-muted-foreground">
                  Quando ligado, publicações de membros comuns entram como "pendente" e só aparecem
                  no Feed após aprovação.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-muted-foreground">
                {moderateBeforePublish ? 'Ativada' : 'Desativada'}
              </span>
              <Switch
                checked={moderateBeforePublish}
                disabled={savingSetting}
                onCheckedChange={handleToggleModeration}
              />
            </div>
          </Surface>

          {pendingPosts.length === 0 ? (
            <Surface className="p-10 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-base font-black">Nenhum post pendente de moderação!</h3>
              <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
                Todas as publicações estão aprovadas e em conformidade. Quando surgirem novas
                publicações pendentes, elas aparecerão listadas aqui para análise.
              </p>
            </Surface>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">
                  Fila de moderação ({pendingPosts.length})
                </span>
              </div>
              {pendingPosts.map((post) => (
                <Surface key={post.id} className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <MemberAvatar user={post.expand?.author} size="sm" />
                      <div>
                        <strong className="block text-xs font-black">
                          {post.expand?.author?.name || 'Membro'}
                        </strong>
                        <span className="text-[11px] text-muted-foreground">
                          {new Date(post.created).toLocaleString('pt-BR')}
                        </span>
                      </div>
                    </div>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                      Pendente de Aprovação
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-foreground whitespace-pre-wrap rounded-xl bg-violet-50/40 p-3 dark:bg-white/[0.02]">
                    {post.content}
                  </p>

                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-violet-100 pt-3 dark:border-violet-900/50">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={moderatingId === post.id}
                      onClick={() => handleModeratePost(post.id, 'reprovado')}
                      className="rounded-full text-xs font-bold text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400"
                    >
                      <XCircle className="mr-1.5 h-3.5 w-3.5" />
                      Reprovar
                    </Button>
                    <Button
                      size="sm"
                      disabled={moderatingId === post.id}
                      onClick={() => handleModeratePost(post.id, 'publicado')}
                      className="gradient-button rounded-full text-xs font-black px-4 shadow-sm"
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      Aprovar Publicação
                    </Button>
                  </div>
                </Surface>
              ))}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: SIMULADOS & QUIZZES */}
        <TabsContent value="quizzes" className="space-y-6">
          {/* BLOCO DE ESTATÍSTICAS DE SIMULADOS */}
          <div className="space-y-4 rounded-3xl bg-gradient-to-br from-violet-50/70 via-purple-50/40 to-pink-50/60 p-5 border border-violet-100 dark:from-violet-950/20 dark:via-purple-950/10 dark:to-pink-950/20 dark:border-violet-900/40">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-violet-100/80 pb-3 dark:border-violet-900/40">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 p-2 text-white shadow-sm">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-foreground">
                    Estatísticas de Desempenho dos Simulados
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Média de aproveitamento por trilha e diagnóstico das questões com maior taxa de
                    erro.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-violet-700 shadow-sm border border-violet-100 dark:bg-card dark:text-violet-300 dark:border-violet-900">
                  🎯 {quizStats?.totalAttempts || 0} tentativas registradas
                </span>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-pink-700 shadow-sm border border-pink-100 dark:bg-card dark:text-pink-300 dark:border-pink-900">
                  ⚡ Média geral: {quizStats?.overallAveragePercent || 0}%
                </span>
              </div>
            </div>

            {loadingQuizStats ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                <RefreshCw className="mx-auto h-5 w-5 animate-spin text-violet-600 mb-2" />
                Processando estatísticas de tentativas e questões…
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {/* 1. Média de acertos por trilha */}
                <Surface className="p-4 bg-white/90 dark:bg-card/90 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                      <Target className="h-4 w-4" /> Média de Acertos por Trilha
                    </h4>
                    <span className="text-[11px] font-bold text-muted-foreground">
                      % de aproveitamento
                    </span>
                  </div>

                  <div className="space-y-3">
                    {quizStats?.trackStats.map((item) => (
                      <div key={item.track} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-foreground">{item.track}</span>
                          <span className="text-violet-700 dark:text-violet-300">
                            {item.averageScorePercent}%
                            <span className="text-[10px] text-muted-foreground font-medium ml-1.5">
                              ({item.totalAttempts}{' '}
                              {item.totalAttempts === 1 ? 'tentativa' : 'tentativas'})
                            </span>
                          </span>
                        </div>
                        <Progress
                          value={item.averageScorePercent}
                          className="h-2 bg-violet-100 dark:bg-violet-950/60"
                        />
                      </div>
                    ))}
                  </div>
                </Surface>

                {/* 2. Questões mais erradas */}
                <Surface className="p-4 bg-white/90 dark:bg-card/90 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                        <TrendingDown className="h-4 w-4" /> Questões Mais Erradas (Top 10)
                      </h4>
                      <span className="text-[11px] font-bold text-muted-foreground">
                        Taxa de Erro
                      </span>
                    </div>

                    {!quizStats || quizStats.hardestQuestions.length === 0 ? (
                      <div className="py-8 text-center text-xs text-muted-foreground">
                        <HelpCircle className="mx-auto h-6 w-6 text-muted-foreground/60 mb-1" />
                        Nenhum dado de erro coletado ainda. Conforme os membros responderem aos
                        simulados, o ranking aparecerá aqui.
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                        {quizStats.hardestQuestions.map((q, idx) => (
                          <div
                            key={q.questionId}
                            className="rounded-xl border border-rose-100 bg-rose-50/30 p-2.5 text-xs transition hover:bg-rose-50/70 dark:border-rose-950/40 dark:bg-rose-950/10"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="rounded-md bg-rose-600 text-white font-black text-[10px] px-1.5 py-0.5">
                                  #{idx + 1}
                                </span>
                                <span className="rounded-full bg-violet-100 px-2 py-0.2 text-[9px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                                  {q.track}
                                </span>
                                <span className="text-[10px] text-muted-foreground font-medium truncate max-w-[140px]">
                                  {q.quizTitle}
                                </span>
                              </div>
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 shrink-0">
                                {q.errorRate}% erro ({q.timesWrong}/{q.timesAnswered})
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs font-semibold text-foreground line-clamp-2">
                              {q.statement}
                            </p>
                            <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t border-rose-100/60 dark:border-rose-950/40">
                              <span>
                                Gabarito correto:{' '}
                                <strong>Opção {q.correctOption?.toUpperCase()}</strong>
                              </span>
                              <span>
                                {q.timesAnswered} {q.timesAnswered === 1 ? 'resposta' : 'respostas'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </Surface>
              </div>
            )}
          </div>

          {/* CONTROLE DE AGENDAMENTO AUTOMÁTICO DO DESAFIO SEMANAL (TODA SEGUNDA-FEIRA) */}
          <Surface className="overflow-hidden p-5 sm:p-6 border-2 border-amber-300/80 bg-gradient-to-br from-amber-500/10 via-pink-500/5 to-violet-500/5 shadow-md dark:border-amber-500/40 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-200/60 pb-3 dark:border-amber-900/40">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-pink-500 text-white shadow-md">
                  <Flame className="h-6 w-6" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      Automação Recorrente
                    </span>
                    <span className="text-xs text-muted-foreground font-bold">
                      PocketBase Cron (`weekly-challenge-scheduler`)
                    </span>
                  </div>
                  <h3 className="text-base font-black text-foreground mt-0.5">
                    Publicação Automática de Desafio Semanal (Toda Segunda-feira)
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={scheduleActive}
                    disabled={savingSchedule}
                    onCheckedChange={(checked) => {
                      setScheduleActive(checked)
                      void handleSaveSchedule(checked)
                    }}
                  />
                  <span className="text-xs font-bold">
                    {scheduleActive ? 'Agendamento Ativo' : 'Desativado'}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Toda <strong>segunda-feira</strong> no horário agendado, o sistema PocketBase
              automaticamente transforma o simulado selecionado em{' '}
              <strong>Desafio da Semana</strong> por 7 dias, dispara notificações in-app e envia
              e-mails informativos aos membros (remetente: nao-responda@mudarcurso.com.br).
            </p>

            <div className="grid gap-4 sm:grid-cols-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Simulado Escolhido para o Desafio:
                </label>
                <select
                  value={scheduledQuizId}
                  onChange={(e) => setScheduledQuizId(e.target.value)}
                  className="w-full rounded-2xl border border-violet-200 bg-background px-3 py-2 text-xs font-bold text-foreground shadow-xs dark:border-white/10"
                >
                  <option value="">Selecione um simulado...</option>
                  {quizzes.map((q) => (
                    <option key={q.id} value={q.id}>
                      [{q.track}] {q.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Horário de Disparo (Segunda-feira, Horário de Brasília):
                </label>
                <Input
                  type="time"
                  value={scheduleHourBrt}
                  onChange={(e) => setScheduleHourBrt(e.target.value)}
                  className="rounded-2xl text-xs h-9 font-bold"
                />
                <span className="text-[10px] text-muted-foreground font-medium mt-1 block">
                  Padrão recomendado: 08:00 BRT (11:00 UTC)
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Bônus Extra de XP por Participação:
                </label>
                <Input
                  type="number"
                  min="0"
                  max="500"
                  value={scheduleBonusXp}
                  onChange={(e) => setScheduleBonusXp(Number(e.target.value))}
                  className="rounded-2xl text-xs h-9 font-bold"
                />
                <span className="text-[10px] text-muted-foreground font-medium mt-1 block">
                  XP concedido aos membros que concluírem o desafio (+50 XP)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-amber-200/60 dark:border-amber-900/40">
              <div className="text-[11px] text-muted-foreground">
                {quizSchedule?.last_published_at ? (
                  <span>
                    Última publicação automática:{' '}
                    <strong>
                      {new Date(quizSchedule.last_published_at).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </strong>
                  </span>
                ) : (
                  <span>Nenhuma publicação automática realizada ainda.</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={publishingNow || !scheduledQuizId}
                  onClick={handlePublishChallengeNow}
                  className="rounded-full text-xs font-bold border-amber-300 text-amber-800 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-200"
                  title="Publica imediatamente para teste ou lançamento manual"
                >
                  <Flame className="mr-1 h-3.5 w-3.5 text-amber-600" />
                  {publishingNow ? 'Publicando...' : 'Publicar Agora (Manual)'}
                </Button>

                <Button
                  size="sm"
                  disabled={savingSchedule}
                  onClick={() => handleSaveSchedule()}
                  className="gradient-button rounded-full px-5 text-xs font-black shadow-sm"
                >
                  {savingSchedule ? 'Salvando...' : 'Salvar Configuração'}
                </Button>
              </div>
            </div>
          </Surface>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <div>
              <h3 className="text-base font-black">Simulados & Quizzes Cadastrados</h3>
              <p className="text-xs text-muted-foreground">
                Crie simulados, marque o <strong>Desafio da Semana</strong> com contagem regressiva
                e cadastre as questões.
              </p>
            </div>
            <Button
              onClick={openNewQuizModal}
              className="gradient-button rounded-full text-xs font-black shadow-sm"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Novo Simulado
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quizzes.map((quiz) => {
              const isChallenge = Boolean(quiz.is_weekly_challenge)
              const hasActiveDates = Boolean(quiz.challenge_ends_at)
              const isEnded = hasActiveDates && new Date(quiz.challenge_ends_at!) < new Date()

              return (
                <Surface
                  key={quiz.id}
                  className={cn(
                    'p-4 flex flex-col justify-between border-violet-100 hover:border-violet-300 transition dark:border-white/5 relative overflow-hidden',
                    !quiz.published && 'opacity-70 border-dashed',
                    isChallenge &&
                      'border-amber-300 shadow-md ring-1 ring-amber-400/40 bg-gradient-to-b from-amber-50/20 to-transparent dark:border-amber-600/40',
                  )}
                >
                  {isChallenge && (
                    <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-pink-500 text-white text-[9px] font-black uppercase px-3 py-0.5 rounded-bl-xl shadow-xs flex items-center gap-1">
                      <Flame className="h-3 w-3 fill-current" />
                      Desafio da Semana
                    </div>
                  )}
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                          {quiz.track}
                        </span>
                        {isChallenge && (
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[9px] font-black',
                              isEnded
                                ? 'bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-zinc-400'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
                            )}
                          >
                            {isEnded ? 'Desafio Expirado' : 'Desafio Ativo'}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-black',
                            quiz.published
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
                          )}
                        >
                          {quiz.published ? 'Publicado' : 'Rascunho'}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditQuizModal(quiz)}
                          className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-violet-600"
                          title="Editar simulado"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteQuiz(quiz.id)}
                          className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-rose-600"
                          title="Excluir simulado"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <h4 className="mt-2 text-sm font-black text-foreground">{quiz.title}</h4>
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                      {quiz.description || 'Sem descrição informada.'}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="rounded-md bg-violet-50 px-2 py-0.5 font-bold dark:bg-white/5">
                        ⏱ {quiz.duration_minutes || 20} min
                      </span>
                      <span className="rounded-md bg-pink-50 px-2 py-0.5 font-bold text-pink-700 dark:bg-pink-950/40 dark:text-pink-300">
                        🎯 {quiz.difficulty || 'Intermediário'}
                      </span>
                      <span className="rounded-md bg-violet-50 px-2 py-0.5 font-bold text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
                        +{quiz.xp_per_question || 10} XP/q
                      </span>
                      {isChallenge && (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 font-black text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                          ⚡ +{quiz.challenge_bonus_xp || 50} XP Desafio
                        </span>
                      )}
                    </div>

                    {isChallenge && quiz.challenge_ends_at && (
                      <div className="mt-2 text-[10px] text-amber-700 dark:text-amber-300 font-bold flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Até:{' '}
                        {new Date(quiz.challenge_ends_at).toLocaleString('pt-BR', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </div>
                    )}
                  </div>
                  <div className="mt-4 pt-3 border-t border-violet-100 dark:border-violet-900/50 flex flex-wrap items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDuplicateAsChallenge(quiz)}
                      disabled={duplicatingQuizId === quiz.id}
                      className="h-7 rounded-full text-xs font-black border-amber-200 text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300"
                      title="Duplica as questões e publica como novo desafio semanal de 7 dias"
                    >
                      <Copy className="mr-1 h-3 w-3 text-amber-500" />
                      {duplicatingQuizId === quiz.id ? 'Duplicando…' : 'Duplicar como Desafio'}
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openManageQuestions(quiz)}
                      className="h-7 rounded-full text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
                    >
                      <BookOpen className="mr-1.5 h-3 w-3 text-violet-600" />
                      Questões
                    </Button>
                  </div>{' '}
                </Surface>
              )
            })}
          </div>
        </TabsContent>

        {/* TAB 3: RECOMPENSAS E RESGATES */}
        <TabsContent value="rewards" className="space-y-6">
          {/* Seção Catálogo */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">Catálogo de Recompensas</h3>
                <p className="text-xs text-muted-foreground">
                  Crie, edite e pause itens resgatáveis por XP na loja da comunidade.
                </p>
              </div>
              <Button
                onClick={openNewRewardModal}
                className="gradient-button rounded-full text-xs font-black shadow-sm"
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Nova Recompensa
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rewards.map((r) => (
                <Surface
                  key={r.id}
                  className={cn(
                    'p-4 flex flex-col justify-between',
                    !r.active && 'opacity-60 border-dashed',
                  )}
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <span className="text-2xl">{r.icon}</span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-black',
                            r.active
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
                          )}
                        >
                          {r.active ? 'Ativo' : 'Inativo'}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditRewardModal(r)}
                          className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-violet-600"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteReward(r.id)}
                          className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <h4 className="mt-2 text-sm font-black">{r.name}</h4>
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                      {r.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-violet-100 pt-3 text-xs dark:border-violet-900/50">
                    <span className="font-extrabold text-violet-600 dark:text-violet-400">
                      {r.xp_cost} XP
                    </span>
                    <span className="text-muted-foreground font-bold">
                      Estoque: {r.stock ?? 'Ilimitado'}
                    </span>
                  </div>
                </Surface>
              ))}
            </div>
          </div>

          {/* Seção Resgates */}
          <div className="space-y-3 pt-4 border-t border-violet-100 dark:border-violet-900">
            <div>
              <h3 className="text-base font-black">Histórico e Gestão de Resgates</h3>
              <p className="text-xs text-muted-foreground">
                Acompanhe os pedidos de resgate feitos pelos alunos e marque como concluídos após
                entrega.
              </p>
            </div>

            {redemptions.length === 0 ? (
              <Surface className="p-8 text-center">
                <Package className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-xs font-bold text-muted-foreground">
                  Nenhum resgate registrado ainda.
                </p>
              </Surface>
            ) : (
              <Surface className="overflow-hidden p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-violet-100 bg-violet-50/50 font-black text-muted-foreground dark:border-violet-900 dark:bg-white/[0.02]">
                      <tr>
                        <th className="p-3">Membro</th>
                        <th className="p-3">Recompensa</th>
                        <th className="p-3">Data</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-violet-100 dark:divide-violet-900/40">
                      {redemptions.map((red) => {
                        const isDone = red.status === 'concluido'
                        return (
                          <tr
                            key={red.id}
                            className="hover:bg-violet-50/30 dark:hover:bg-white/[0.01]"
                          >
                            <td className="p-3">
                              <div className="flex items-center gap-2">
                                <MemberAvatar user={red.expand?.user} size="sm" />
                                <div>
                                  <strong className="block">
                                    {red.expand?.user?.name || 'Membro'}
                                  </strong>
                                  <span className="text-[10px] text-muted-foreground">
                                    {red.expand?.user?.email || ''}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="p-3">
                              <span className="font-extrabold flex items-center gap-1.5">
                                <span>{red.expand?.reward?.icon || '🎁'}</span>
                                {red.expand?.reward?.name || 'Item'}
                              </span>
                            </td>
                            <td className="p-3 text-muted-foreground">
                              {new Date(red.created).toLocaleDateString('pt-BR')}
                            </td>
                            <td className="p-3">
                              <span
                                className={cn(
                                  'rounded-full px-2.5 py-0.5 text-[10px] font-black',
                                  isDone
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                    : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
                                )}
                              >
                                {isDone ? 'Entregue / Concluído' : 'Pendente de Entrega'}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              <Button
                                size="sm"
                                variant={isDone ? 'ghost' : 'outline'}
                                onClick={() =>
                                  handleToggleRedemption(red, isDone ? 'pendente' : 'concluido')
                                }
                                className="h-7 rounded-full text-xs font-bold"
                              >
                                {isDone ? 'Marcar Pendente' : 'Marcar Entregue'}
                              </Button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </Surface>
            )}
          </div>
        </TabsContent>

        {/* TAB 3: GERENCIAR MEMBROS */}
        <TabsContent value="members" className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black">Diretório de Membros</h3>
              <p className="text-xs text-muted-foreground">
                Pesquise alunos, gerencie permissões de administrador e status de contas.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Buscar por nome ou e-mail…"
                className="pl-9 rounded-full text-xs h-9"
              />
            </div>
          </div>

          <Surface className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-violet-100 bg-violet-50/50 font-black text-muted-foreground dark:border-violet-900 dark:bg-white/[0.02]">
                  <tr>
                    <th className="p-3">Membro</th>
                    <th className="p-3">Papel</th>
                    <th className="p-3">Nível / XP</th>
                    <th className="p-3">Ofensiva</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-violet-100 dark:divide-violet-900/40">
                  {filteredMembers.map((m) => {
                    const isMaster = m.role === 'admin_master' || m.role === 'admin'
                    const isMDisabled = Boolean(m.disabled)
                    const isBusy = busyMemberId === m.id

                    return (
                      <tr
                        key={m.id}
                        className={cn(
                          'hover:bg-violet-50/30 dark:hover:bg-white/[0.01]',
                          isMDisabled && 'opacity-50 bg-rose-50/20',
                        )}
                      >
                        <td className="p-3">
                          <div className="flex items-center gap-2.5">
                            <MemberAvatar user={m} size="sm" />
                            <div>
                              <strong className="block font-black">{m.name}</strong>
                              <span className="text-[10px] text-muted-foreground">
                                {m.email || 'Sem e-mail'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <RoleBadge user={m} size="sm" />
                        </td>
                        <td className="p-3">
                          <span className="font-extrabold text-violet-600 dark:text-violet-400">
                            Nv {m.level || 1} · {m.xp_total || 0} XP
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-bold text-amber-600 dark:text-amber-400">
                            🔥 {m.streak || 1}d
                          </span>
                        </td>
                        <td className="p-3">
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[10px] font-bold',
                              isMDisabled
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
                            )}
                          >
                            {isMDisabled ? 'Desativado' : 'Ativo'}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {/* Frente 1 — Tornar/Remover Premium (endpoint admin-only) */}
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isBusy || m.id === user.id}
                              onClick={() => handleTogglePremium(m)}
                              className={cn(
                                'h-7 rounded-full text-[11px] font-bold',
                                m.role === 'estudante_premium'
                                  ? 'text-amber-700 hover:bg-amber-50 dark:text-amber-400'
                                  : 'text-violet-600 hover:bg-violet-50 dark:text-violet-400',
                              )}
                              title={
                                m.role === 'estudante_premium'
                                  ? 'Remover Premium'
                                  : 'Tornar Premium'
                              }
                            >
                              {m.role === 'estudante_premium'
                                ? 'Remover Premium'
                                : '👑 Tornar Premium'}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isBusy || m.id === user.id || isMaster}
                              onClick={() => handleToggleDisable(m)}
                              className={cn(
                                'h-7 rounded-full text-[11px] font-bold',
                                isMDisabled
                                  ? 'text-emerald-600 hover:bg-emerald-50'
                                  : 'text-rose-600 hover:bg-rose-50',
                              )}
                              title={isMDisabled ? 'Reativar conta' : 'Desativar conta'}
                            >
                              {isMDisabled ? 'Reativar' : 'Desativar'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Surface>
        </TabsContent>

        {/* TAB 3.5: MATERIAIS DE APOIO (PDFs E RESUMOS) */}
        <TabsContent value="materials" className="space-y-4">
          <Suspense fallback={<AdminTabFallback label="Materiais de Apoio" />}>
            <AdminMaterialsTab />
          </Suspense>
        </TabsContent>

        {/* TAB SURI AI (WHATSAPP GATEWAY) */}
        <TabsContent value="suri" className="space-y-4">
          <Surface className="p-6">
            <Suspense fallback={<AdminTabFallback label="Suri AI" />}>
              <SuriIntegrationSettingsPanel />
            </Suspense>
          </Surface>
        </TabsContent>

        {/* TAB 4: CONFIGURAÇÕES DO ADMIN */}
        <TabsContent value="settings" className="space-y-4">
          <Surface className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-violet-100 pb-3 dark:border-violet-900/50">
              <div>
                <h3 className="text-base font-black">Integração WhatsApp — WATI (wati.io)</h3>
                <p className="text-xs text-muted-foreground">
                  Status de conexão da API oficial WhatsApp e simulador de envio para
                  administradores.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {loadingWhatsapp ? (
                  <span className="text-xs text-muted-foreground">Verificando…</span>
                ) : whatsappStatus?.connected ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    Conectado (WATI Ativo)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    Desconectado
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-3.5 dark:border-violet-900/40 dark:bg-white/5">
                <span className="text-[11px] font-black uppercase text-muted-foreground block mb-1">
                  Perfil Cadastrado
                </span>
                <span className="text-sm font-black text-foreground">
                  {whatsappStatus?.profile_name || 'Donna Simpática'}
                </span>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-3.5 dark:border-violet-900/40 dark:bg-white/5">
                <span className="text-[11px] font-black uppercase text-muted-foreground block mb-1">
                  Número Remetente
                </span>
                <span className="text-sm font-black text-foreground font-mono">
                  {whatsappStatus?.sender_phone || '+5569992680811'}
                </span>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-3.5 dark:border-violet-900/40 dark:bg-white/5">
                <span className="text-[11px] font-black uppercase text-muted-foreground block mb-1">
                  Phone Number ID
                </span>
                <span className="text-xs font-black text-foreground font-mono">
                  {whatsappStatus?.phone_number_id || '1238595032673922'}
                </span>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-3.5 dark:border-violet-900/40 dark:bg-white/5">
                <span className="text-[11px] font-black uppercase text-muted-foreground block mb-1">
                  BSUID / Atributo
                </span>
                <span
                  className="text-xs font-black text-foreground font-mono truncate block"
                  title={whatsappStatus?.bsuid}
                >
                  {whatsappStatus?.bsuid || 'BR.3315415158637582'}
                </span>
              </div>
            </div>

            {/* Teste de Envio */}
            <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-50/40 to-pink-50/30 p-4 space-y-3 dark:border-violet-900/40 dark:bg-violet-950/10">
              <div className="flex items-center justify-between">
                <div>
                  <strong className="block text-xs font-black text-foreground">
                    Teste de Envio de WhatsApp (Disparo Real WATI)
                  </strong>
                  <span className="text-[11px] text-muted-foreground">
                    Envie uma mensagem instantânea para o seu próprio número ou destinatário de
                    homologação.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-1">
                <div>
                  <label className="text-[11px] font-black text-muted-foreground block mb-1">
                    Número do Destinatário (com DDD)
                  </label>
                  <Input
                    type="tel"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="(69) 99268-0811"
                    className="rounded-xl text-xs font-bold bg-white dark:bg-card"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-black text-muted-foreground block mb-1">
                    Mensagem Personalizada (opcional)
                  </label>
                  <Input
                    value={testMessage}
                    onChange={(e) => setTestMessage(e.target.value)}
                    placeholder="Deixe em branco para usar a mensagem padrão de teste"
                    className="rounded-xl text-xs bg-white dark:bg-card"
                  />
                </div>

                <div>
                  <Button
                    onClick={() => void handleSendWaTest()}
                    disabled={sendingTestWa}
                    className="gradient-button w-full rounded-xl text-xs font-black h-9"
                  >
                    {sendingTestWa ? (
                      <>
                        <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        Disparando…
                      </>
                    ) : (
                      'Disparar Teste WhatsApp'
                    )}
                  </Button>
                </div>
              </div>

              {lastTestResult && (
                <div
                  className={cn(
                    'rounded-xl p-3 text-xs font-bold flex items-center gap-2 border',
                    lastTestResult.success
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300'
                      : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300',
                  )}
                >
                  <span className="text-base">{lastTestResult.success ? '✅' : '⚠️'}</span>
                  <span>{lastTestResult.message}</span>
                </div>
              )}
            </div>

            <div className="pt-2 divide-y divide-violet-100 dark:divide-violet-900/50">
              <div className="flex items-center justify-between py-3">
                <div>
                  <strong className="block text-sm font-black">Moderação Prévia de Posts</strong>
                  <span className="text-xs text-muted-foreground">
                    Exigir que novos posts criados por membros passem por validação nesta tela antes
                    de aparecerem no feed público.
                  </span>
                </div>
                <Switch
                  checked={moderateBeforePublish}
                  disabled={savingSetting}
                  onCheckedChange={handleToggleModeration}
                />
              </div>

              <div className="flex items-center justify-between py-3">
                <div>
                  <strong className="block text-sm font-black">
                    Emissão de Certificados Automática
                  </strong>
                  <span className="text-xs text-muted-foreground">
                    Permitir que os estudantes emitam certificados em PDF autenticados ao concluir
                    100% das aulas publicadas da trilha.
                  </span>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  Sempre Ativo
                </span>
              </div>
            </div>
          </Surface>

          {/* CARD DE STATUS DA CONEXÃO ASAAS */}
          <Surface className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-violet-100 pb-3 dark:border-violet-900/50">
              <div>
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-pink-500" />
                  <h3 className="text-base font-black">Integração Asaas — Gateway de Pagamentos</h3>
                </div>
                <p className="text-xs text-muted-foreground">
                  Status de conexão da API Asaas v3 para geração de cobranças (Pix, Boleto, Cartão),
                  matrículas automáticas e webhooks financeiros.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {loadingAsaas ? (
                  <span className="text-xs text-muted-foreground">Verificando…</span>
                ) : asaasStatus?.connected ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    Conectado (Asaas Ativo)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    Desconectado
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => void loadAsaasInfo()}
                  disabled={loadingAsaas}
                  title="Atualizar status Asaas"
                  className="h-8 w-8 rounded-full"
                >
                  <RefreshCw className={cn('h-3.5 w-3.5', loadingAsaas && 'animate-spin')} />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-3.5 dark:border-violet-900/40 dark:bg-white/5">
                <span className="text-[11px] font-black uppercase text-muted-foreground block mb-1">
                  Ambiente Asaas
                </span>
                <span className="text-sm font-black text-foreground capitalize flex items-center gap-1.5">
                  <span
                    className={cn(
                      'inline-block h-2 w-2 rounded-full',
                      asaasStatus?.environment === 'production' ? 'bg-emerald-500' : 'bg-amber-500',
                    )}
                  />
                  {asaasStatus?.environment || 'production'}
                </span>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-3.5 dark:border-violet-900/40 dark:bg-white/5">
                <span className="text-[11px] font-black uppercase text-muted-foreground block mb-1">
                  Chave de API (Protegida)
                </span>
                <span
                  className="text-xs font-black text-foreground font-mono truncate block"
                  title="Chave mascarada por segurança"
                >
                  {asaasStatus?.masked_key || 'Não configurada'}
                </span>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-3.5 dark:border-violet-900/40 dark:bg-white/5">
                <span className="text-[11px] font-black uppercase text-muted-foreground block mb-1">
                  Titular da Conta Asaas
                </span>
                <span
                  className="text-sm font-black text-foreground truncate block"
                  title={asaasStatus?.account_name || 'Conta Asaas Homologada'}
                >
                  {asaasStatus?.account_name || (asaasStatus?.connected ? 'Conta Homologada' : '—')}
                </span>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-3.5 dark:border-violet-900/40 dark:bg-white/5">
                <span className="text-[11px] font-black uppercase text-muted-foreground block mb-1">
                  Documento / CPF / CNPJ
                </span>
                <span className="text-xs font-black text-foreground font-mono truncate block">
                  {asaasStatus?.account_document ||
                    (asaasStatus?.connected ? 'Cadastrado no Asaas' : '—')}
                </span>
              </div>
            </div>

            {/* Painel de Diagnóstico e Endpoint Base */}
            <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-50/40 via-purple-50/30 to-pink-50/30 p-4 space-y-3 dark:border-violet-900/40 dark:bg-violet-950/10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <strong className="block text-xs font-black text-foreground">
                    Status dos Endpoints e Webhook Financeiro
                  </strong>
                  <span className="text-[11px] text-muted-foreground">
                    Comunicação ativa entre o backend do Portal Comunidade e a API v3 oficial do
                    Asaas.
                  </span>
                </div>
                <div className="text-xs font-mono text-muted-foreground bg-white/70 dark:bg-white/5 px-2.5 py-1 rounded-xl border border-violet-100 dark:border-violet-900/40 self-start sm:self-auto">
                  {asaasStatus?.api_base || 'https://api.asaas.com/v3'}
                </div>
              </div>

              {asaasStatus?.connected ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs font-bold text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300 flex items-center gap-2">
                  <span className="text-base">✅</span>
                  <span>
                    Conexão estabelecida com sucesso com a API v3 do Asaas em produção. Chave
                    autenticada e pronta para emissão de Pix e boletos.
                  </span>
                </div>
              ) : (
                <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs font-bold text-rose-800 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300 flex items-center gap-2">
                  <span className="text-base">⚠️</span>
                  <span>
                    {asaasStatus?.error ||
                      'Não foi possível validar a chave de API do Asaas. Verifique as credenciais no servidor.'}
                  </span>
                </div>
              )}

              {/* Status do Webhook Asaas Registrado via API */}
              <div className="rounded-xl border border-violet-100 bg-white/80 p-3.5 space-y-2.5 dark:border-violet-900/40 dark:bg-card/60">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">🔔</span>
                    <div>
                      <strong className="text-xs font-bold text-foreground block">
                        Webhook de Notificações Automáticas
                      </strong>
                      <span className="text-[11px] text-muted-foreground">
                        {asaasStatus?.webhook?.url ||
                          'https://portal-comunidade-mudar-curso-93990.shrd00.internal.goskip.dev/backend/v1/asaas/webhook'}
                      </span>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className={`font-black text-[10px] uppercase tracking-wider self-start sm:self-auto ${
                      asaasStatus?.webhook?.status === 'active' || asaasStatus?.webhook?.id
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                    }`}
                  >
                    {asaasStatus?.webhook?.status === 'active' || asaasStatus?.webhook?.id
                      ? '● Ativo na API Asaas'
                      : '○ Não Registrado'}
                  </Badge>
                </div>

                {asaasStatus?.webhook?.id && (
                  <div className="pt-2 border-t border-violet-100/60 dark:border-violet-900/30 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-muted-foreground">ID do Webhook no Asaas: </span>
                      <code className="font-mono font-bold text-violet-700 dark:text-violet-300">
                        {asaasStatus.webhook.id}
                      </code>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Eventos monitorados: </span>
                      <span className="font-semibold text-foreground">
                        {asaasStatus.webhook.events?.join(', ') ||
                          'PAYMENT_RECEIVED, PAYMENT_CONFIRMED, PAYMENT_OVERDUE'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* CARD DE NUTRIÇÃO / CARRINHO ABANDONADO */}
              <div className="rounded-2xl border-2 border-violet-200 bg-gradient-to-br from-violet-50/70 via-purple-50/40 to-white p-5 space-y-4 dark:border-violet-900/50 dark:from-violet-950/20 dark:via-purple-950/20 dark:to-card shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100 pb-3.5 dark:border-violet-900/40">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-pink-600 text-white shadow-md">
                      <Clock className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-sm sm:text-base font-black text-foreground">
                          Nutrição / Carrinho Abandonado (Checkout SERPRÓ)
                        </strong>
                        <Badge className="bg-violet-600 text-white text-[10px] font-black uppercase">
                          Cron Diário 10:00 UTC
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        Sequência automática de 3 e-mails (dia 1, 3 e 7) para visitantes que
                        iniciaram checkout mas não concluíram.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void loadNurtureInfo()}
                      disabled={loadingNurture}
                      className="rounded-full text-xs font-bold"
                    >
                      <RotateCw
                        className={cn('h-3.5 w-3.5 mr-1.5', loadingNurture && 'animate-spin')}
                      />
                      Atualizar Leads
                    </Button>
                  </div>
                </div>

                {/* Métricas do Carrinho Abandonado */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="rounded-2xl bg-white/80 dark:bg-card p-3 border border-violet-100 dark:border-violet-950">
                    <span className="text-[11px] font-bold text-muted-foreground block">
                      Total de Leads
                    </span>
                    <strong className="text-lg font-black text-violet-700 dark:text-violet-300 mt-0.5 block">
                      {nurtureStatus?.total_leads ?? 0}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">
                      Iniciaram checkout
                    </span>
                  </div>

                  <div className="rounded-2xl bg-white/80 dark:bg-card p-3 border border-violet-100 dark:border-violet-950">
                    <span className="text-[11px] font-bold text-muted-foreground block">
                      Matriculados
                    </span>
                    <strong className="text-lg font-black text-emerald-600 mt-0.5 block">
                      {nurtureStatus?.matriculados ?? 0}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">
                      Pagamento confirmado
                    </span>
                  </div>

                  <div className="rounded-2xl bg-white/80 dark:bg-card p-3 border border-violet-100 dark:border-violet-950">
                    <span className="text-[11px] font-bold text-muted-foreground block">
                      Em Abandono
                    </span>
                    <strong className="text-lg font-black text-amber-600 mt-0.5 block">
                      {nurtureStatus?.abandonados ?? 0}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">
                      Aguardando nutrição
                    </span>
                  </div>

                  <div className="rounded-2xl bg-white/80 dark:bg-card p-3 border border-violet-100 dark:border-violet-950">
                    <span className="text-[11px] font-bold text-muted-foreground block">
                      Taxa de Conversão
                    </span>
                    <strong className="text-lg font-black text-pink-600 mt-0.5 block">
                      {nurtureStatus?.taxa_conversao ?? 0}%
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">
                      Leads que viraram alunos
                    </span>
                  </div>

                  <div className="rounded-2xl bg-white/80 dark:bg-card p-3 border border-violet-100 dark:border-violet-950">
                    <span className="text-[11px] font-bold text-muted-foreground block">
                      E-mails Enviados
                    </span>
                    <strong className="text-lg font-black text-indigo-600 mt-0.5 block">
                      {nurtureStatus?.total_sent_emails ?? 0}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">
                      Disparos de nutrição
                    </span>
                  </div>
                </div>

                {/* Tabela dos Últimos 10 Leads */}
                <div className="pt-2">
                  <span className="text-[11px] font-black uppercase text-muted-foreground block mb-2">
                    Últimos 10 leads que visitaram o checkout:
                  </span>
                  {nurtureStatus?.recent_leads && nurtureStatus.recent_leads.length > 0 ? (
                    <div className="rounded-2xl border border-violet-100 bg-white/90 overflow-hidden dark:border-violet-900/40 dark:bg-card/90">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-violet-50/70 dark:bg-violet-950/40 text-[10px] font-black uppercase text-muted-foreground border-b">
                            <tr>
                              <th className="py-2.5 px-3">Lead / E-mail</th>
                              <th className="py-2.5 px-3">Nome</th>
                              <th className="py-2.5 px-3">Visitou em</th>
                              <th className="py-2.5 px-3">E-mails Enviados</th>
                              <th className="py-2.5 px-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y text-xs">
                            {nurtureStatus.recent_leads.map((lead) => (
                              <tr key={lead.id} className="hover:bg-muted/30">
                                <td className="py-2.5 px-3 font-mono font-bold text-foreground">
                                  {lead.email}
                                </td>
                                <td className="py-2.5 px-3 text-muted-foreground">
                                  {lead.nome || '—'}
                                </td>
                                <td className="py-2.5 px-3 text-muted-foreground">
                                  {lead.visited_at
                                    ? new Date(lead.visited_at).toLocaleDateString('pt-BR', {
                                        day: '2-digit',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                    : '—'}
                                </td>
                                <td className="py-2.5 px-3">
                                  <Badge variant="outline" className="text-[10px] font-black">
                                    {lead.sent_count} / 3 enviados
                                  </Badge>
                                </td>
                                <td className="py-2.5 px-3">
                                  {lead.matriculado ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                      <CheckCircle2 className="h-3 w-3" /> Matriculado
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                                      <Clock className="h-3 w-3" /> Em Nutrição
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
                      Nenhum lead de checkout registrado ainda. Visite /matricula/serpro para
                      registrar os primeiros acessos.
                    </div>
                  )}
                </div>
              </div>

              {/* TAREFA 2: CARD DA CAMPANHA SERPRÓ (STATUS, DISPARO E LOGS) */}
              <div className="rounded-2xl border-2 border-pink-200 bg-gradient-to-br from-pink-50/70 via-violet-50/50 to-white p-5 space-y-4 dark:border-pink-900/50 dark:from-pink-950/20 dark:via-violet-950/20 dark:to-card shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-pink-100 pb-3.5 dark:border-pink-900/40">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 via-pink-600 to-rose-500 text-white shadow-md">
                      <Mail className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-sm sm:text-base font-black text-foreground">
                          Campanha SERPRÓ — Lançamento & Divulgação
                        </strong>
                        <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white text-[10px] font-black uppercase">
                          Lote 1 (R$ 297)
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        Disparo de e-mails em massa para a base com anti-spam e integração WhatsApp
                        da Donna
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void loadCampaignInfo()}
                      disabled={loadingCampaign}
                      className="rounded-full text-xs font-bold"
                    >
                      <RotateCw
                        className={cn('h-3.5 w-3.5 mr-1.5', loadingCampaign && 'animate-spin')}
                      />
                      Atualizar Status
                    </Button>
                  </div>
                </div>

                {/* Métricas da Campanha */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-2xl bg-white/80 dark:bg-card p-3 border border-pink-100 dark:border-pink-950">
                    <span className="text-[11px] font-bold text-muted-foreground block">
                      Status da Campanha
                    </span>
                    <strong className="text-sm font-black flex items-center gap-1.5 mt-0.5">
                      {campaignStatus?.dispatched ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Disparada
                        </>
                      ) : (
                        <>
                          <Clock className="h-4 w-4 text-amber-500" /> Pendente
                        </>
                      )}
                    </strong>
                    {campaignStatus?.last_dispatched_at && (
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        Último:{' '}
                        {new Date(campaignStatus.last_dispatched_at).toLocaleString('pt-BR')}
                      </span>
                    )}
                  </div>

                  <div className="rounded-2xl bg-white/80 dark:bg-card p-3 border border-pink-100 dark:border-pink-950">
                    <span className="text-[11px] font-bold text-muted-foreground block">
                      E-mails Enviados
                    </span>
                    <strong className="text-lg font-black text-emerald-600 mt-0.5 block">
                      {campaignStatus?.total_sent ?? 0}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">
                      {campaignStatus?.total_failures ?? 0} falhas registradas
                    </span>
                  </div>

                  <div className="rounded-2xl bg-white/80 dark:bg-card p-3 border border-pink-100 dark:border-pink-950">
                    <span className="text-[11px] font-bold text-muted-foreground block">
                      Membros Elegíveis
                    </span>
                    <strong className="text-lg font-black text-violet-700 dark:text-violet-300 mt-0.5 block">
                      {campaignStatus?.target_community_active_members ?? 0}
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">
                      Usuários ativos da base
                    </span>
                  </div>

                  <div className="rounded-2xl bg-white/80 dark:bg-card p-3 border border-pink-100 dark:border-pink-950">
                    <span className="text-[11px] font-bold text-muted-foreground block">
                      Matrículas SERPRÓ
                    </span>
                    <strong className="text-lg font-black text-pink-600 mt-0.5 block">
                      {campaignStatus?.current_enrolled_count ?? 0} / 50
                    </strong>
                    <span className="text-[10px] text-muted-foreground block">
                      Preenchidas no Lote 1
                    </span>
                  </div>
                </div>

                {/* Ações Administrativas */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-pink-100 dark:border-pink-900/40">
                  <div className="text-xs text-muted-foreground">
                    Link oficial de divulgação:{' '}
                    <a
                      href="https://portal-comunidade-mudar-curso-93990.goskip.app/curso/serpro"
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-violet-700 hover:underline dark:text-violet-300"
                    >
                      /curso/serpro
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSendDonnaWaBroadcast}
                      disabled={sendingWaBroadcast}
                      className="rounded-full text-xs font-bold border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300"
                    >
                      <MessageCircle className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                      {sendingWaBroadcast
                        ? 'Enviando WhatsApp...'
                        : 'Reenviar WhatsApp Donna (+5569992680811)'}
                    </Button>

                    <Button
                      size="sm"
                      onClick={handleDispatchCampaign}
                      disabled={dispatchingCampaign}
                      className="gradient-button rounded-full text-xs font-black shadow-sm"
                    >
                      <Send className="h-3.5 w-3.5 mr-1" />
                      {dispatchingCampaign ? 'Processando envio...' : 'Disparar Campanha de E-mail'}
                    </Button>
                  </div>
                </div>

                {/* Logs Recentes de Envio */}
                {campaignStatus?.recent_logs && campaignStatus.recent_logs.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[11px] font-black uppercase text-muted-foreground block mb-1.5">
                      Últimos envios registrados no banco ({campaignStatus.recent_logs.length}):
                    </span>
                    <div className="max-h-44 overflow-y-auto rounded-xl border border-pink-100 bg-white/70 p-2.5 text-xs dark:border-pink-900/30 dark:bg-card/70 space-y-1.5">
                      {campaignStatus.recent_logs.map((log) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between gap-2 py-1 px-2 rounded-lg bg-pink-50/50 dark:bg-pink-950/20"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span
                              className={cn(
                                'h-2 w-2 rounded-full shrink-0',
                                log.status === 'enviado'
                                  ? 'bg-emerald-500'
                                  : log.status === 'falha'
                                    ? 'bg-rose-500'
                                    : 'bg-amber-400',
                              )}
                            />
                            <span className="font-bold text-foreground truncate">
                              {log.recipient}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-muted-foreground shrink-0">
                            <span className="capitalize font-semibold">{log.status}</span>
                            <span>•</span>
                            <span>
                              {new Date(log.sent_at).toLocaleTimeString('pt-BR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Surface>
        </TabsContent>
      </Tabs>

      {/* MODAL DE CRIAÇÃO / EDIÇÃO DE SIMULADO */}
      <Dialog open={quizModalOpen} onOpenChange={setQuizModalOpen}>
        <DialogContent className="rounded-3xl border-violet-100 sm:max-w-lg dark:border-violet-900">
          <DialogHeader>
            <DialogTitle className="text-lg font-black">
              {editingQuiz ? 'Editar Simulado' : 'Novo Simulado Personalizado'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Escolha a trilha ou Geral, defina duração, dificuldade e pontuação em XP.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Título do Simulado *
              </label>
              <Input
                value={quizForm.title}
                onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
                placeholder="Ex.: Simulado Geral de Revisão Planner 360"
                className="rounded-xl text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Descrição do Simulado
              </label>
              <Input
                value={quizForm.description}
                onChange={(e) => setQuizForm({ ...quizForm, description: e.target.value })}
                placeholder="Ex.: Treino completo cobrindo as competências essenciais..."
                className="rounded-xl text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Trilha Alvo *
                </label>
                <select
                  value={quizForm.track}
                  onChange={(e) => setQuizForm({ ...quizForm, track: e.target.value as QuizTrack })}
                  className="w-full h-9 rounded-xl border border-violet-200 bg-background px-3 text-xs font-bold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800"
                >
                  <option value="Português">Português</option>
                  <option value="Matemática">Matemática</option>
                  <option value="Redação">Redação</option>
                  <option value="Informática">Informática</option>
                  <option value="Metodologia & Rotina">Metodologia & Rotina</option>
                  <option value="Geral">Geral (Multidisciplinar)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Nível de Dificuldade
                </label>
                <select
                  value={quizForm.difficulty}
                  onChange={(e) =>
                    setQuizForm({
                      ...quizForm,
                      difficulty: e.target.value as 'Iniciante' | 'Intermediário' | 'Avançado',
                    })
                  }
                  className="w-full h-9 rounded-xl border border-violet-200 bg-background px-3 text-xs font-bold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800"
                >
                  <option value="Iniciante">Iniciante</option>
                  <option value="Intermediário">Intermediário</option>
                  <option value="Avançado">Avançado</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Duração (min)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={180}
                  value={quizForm.duration_minutes}
                  onChange={(e) =>
                    setQuizForm({ ...quizForm, duration_minutes: Number(e.target.value) || 20 })
                  }
                  className="rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  XP por Acerto
                </label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={quizForm.xp_per_question}
                  onChange={(e) =>
                    setQuizForm({ ...quizForm, xp_per_question: Number(e.target.value) || 10 })
                  }
                  className="rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Bônus 100%
                </label>
                <Input
                  type="number"
                  min={0}
                  max={500}
                  value={quizForm.bonus_perfect_xp}
                  onChange={(e) =>
                    setQuizForm({ ...quizForm, bonus_perfect_xp: Number(e.target.value) || 25 })
                  }
                  className="rounded-xl text-xs"
                />
              </div>
            </div>

            {/* BLOCO DESAFIO DA SEMANA */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-3.5 space-y-3 dark:border-amber-900/40 dark:bg-amber-950/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-amber-500 p-1 text-white">
                    <Flame className="h-4 w-4" />
                  </div>
                  <div>
                    <strong className="block text-xs font-black text-amber-950 dark:text-amber-200">
                      Desafio da Semana (Tempo Limitado)
                    </strong>
                    <span className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                      Destaca no topo da página de simulados com contagem regressiva e XP extra.
                    </span>
                  </div>
                </div>
                <Switch
                  checked={quizForm.is_weekly_challenge}
                  onCheckedChange={(val) => setQuizForm({ ...quizForm, is_weekly_challenge: val })}
                />
              </div>

              {quizForm.is_weekly_challenge && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-amber-200/60 dark:border-amber-900/40">
                  <div>
                    <label className="text-[11px] font-bold text-amber-900 dark:text-amber-200 block mb-1">
                      Início do Desafio
                    </label>
                    <Input
                      type="datetime-local"
                      value={quizForm.challenge_starts_at}
                      onChange={(e) =>
                        setQuizForm({ ...quizForm, challenge_starts_at: e.target.value })
                      }
                      className="rounded-xl text-xs bg-white dark:bg-card"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-amber-900 dark:text-amber-200 block mb-1">
                      Fim do Desafio (Prazo)
                    </label>
                    <Input
                      type="datetime-local"
                      value={quizForm.challenge_ends_at}
                      onChange={(e) =>
                        setQuizForm({ ...quizForm, challenge_ends_at: e.target.value })
                      }
                      className="rounded-xl text-xs bg-white dark:bg-card"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-amber-900 dark:text-amber-200 block mb-1">
                      Bônus Especial XP
                    </label>
                    <Input
                      type="number"
                      min={0}
                      max={1000}
                      value={quizForm.challenge_bonus_xp}
                      onChange={(e) =>
                        setQuizForm({
                          ...quizForm,
                          challenge_bonus_xp: Number(e.target.value) || 0,
                        })
                      }
                      className="rounded-xl text-xs bg-white dark:bg-card"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-violet-50/50 p-3 dark:bg-white/5">
              <div>
                <strong className="block text-xs font-black">Publicar Imediatamente</strong>
                <span className="text-[11px] text-muted-foreground">
                  Alunos verão este simulado na lista pública da página /comunidade/simulado.
                </span>
              </div>
              <Switch
                checked={quizForm.published}
                onCheckedChange={(val) => setQuizForm({ ...quizForm, published: val })}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setQuizModalOpen(false)}
              className="rounded-full text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              disabled={savingQuiz}
              onClick={handleSaveQuiz}
              className="gradient-button rounded-full text-xs font-black px-5 shadow-sm"
            >
              {savingQuiz ? 'Salvando…' : 'Salvar Simulado'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DE GERENCIAMENTO DE QUESTÕES DO SIMULADO */}
      {quizQuestionsModalOpen && (
        <Suspense fallback={null}>
          <QuizQuestionsModal
            quiz={questionsQuiz}
            open={quizQuestionsModalOpen}
            onClose={() => {
              setQuizQuestionsModalOpen(false)
              setQuestionsQuiz(null)
            }}
            onQuestionsUpdated={() => void loadOverview()}
          />
        </Suspense>
      )}

      {/* MODAL DE CRIAÇÃO / EDIÇÃO DE RECOMPENSA */}
      <Dialog open={rewardModalOpen} onOpenChange={setRewardModalOpen}>
        <DialogContent className="rounded-3xl border-violet-100 sm:max-w-md dark:border-violet-900">
          <DialogHeader>
            <DialogTitle className="text-lg font-black">
              {editingReward ? 'Editar Recompensa' : 'Nova Recompensa'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Cadastre um item resgatável com os pontos de experiência dos alunos.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Nome do Item
              </label>
              <Input
                value={rewardForm.name}
                onChange={(e) => setRewardForm({ ...rewardForm, name: e.target.value })}
                placeholder="Ex.: E-book Planner 360 de Redação"
                className="rounded-xl text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Descrição
              </label>
              <Input
                value={rewardForm.description}
                onChange={(e) => setRewardForm({ ...rewardForm, description: e.target.value })}
                placeholder="Ex.: Guia completo em PDF com 10 modelos nota 1000."
                className="rounded-xl text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Emoji / Ícone
                </label>
                <Input
                  value={rewardForm.icon}
                  onChange={(e) => setRewardForm({ ...rewardForm, icon: e.target.value })}
                  placeholder="🎁"
                  maxLength={4}
                  className="rounded-xl text-center text-base"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Custo em XP
                </label>
                <Input
                  type="number"
                  value={rewardForm.xp_cost}
                  onChange={(e) =>
                    setRewardForm({ ...rewardForm, xp_cost: Number(e.target.value) || 0 })
                  }
                  className="rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Estoque
                </label>
                <Input
                  type="number"
                  value={rewardForm.stock}
                  onChange={(e) =>
                    setRewardForm({ ...rewardForm, stock: Number(e.target.value) || 0 })
                  }
                  className="rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-violet-50/50 p-3 dark:bg-white/5">
              <div>
                <strong className="block text-xs font-black">Disponível para Resgate</strong>
                <span className="text-[11px] text-muted-foreground">
                  Alunos verão este item ativo no catálogo.
                </span>
              </div>
              <Switch
                checked={rewardForm.active}
                onCheckedChange={(val) => setRewardForm({ ...rewardForm, active: val })}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRewardModalOpen(false)}
              className="rounded-full text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              disabled={savingReward}
              onClick={handleSaveReward}
              className="gradient-button rounded-full text-xs font-black px-5 shadow-sm"
            >
              {savingReward ? 'Salvando…' : 'Salvar Recompensa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

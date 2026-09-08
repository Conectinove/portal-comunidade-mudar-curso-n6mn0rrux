import React, { useState, useEffect } from 'react'
import {
  MessageSquare,
  Plus,
  UploadCloud,
  ChevronDown,
  ChevronUp,
  Download,
  Pencil,
  Trash2,
  Send,
  RotateCw,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Flame,
  Zap,
  History,
  ShieldCheck,
  Mail,
  Bell,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Surface, EmptyState, LoadingState } from '@/components/community/CommunityUI'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import type {
  OnboardingStepRecord,
  OnboardingStepVersionRecord,
  OnboardingAccountRecord,
  OnboardingEventRecord,
  OnboardingPerformanceResponse,
  EnrollmentRecord,
  UserRecord,
} from '@/types/community'
import {
  listOnboardingSteps,
  listOnboardingStepVersions,
  saveOnboardingStep,
  listOnboardingAccounts,
  createOnboardingAccount,
  updateOnboardingAccount,
  deleteOnboardingAccount,
  listOnboardingEvents,
  dispatchOnboardingAction,
  getOnboardingPerformance,
  getOnboardingAutoSettings,
  saveOnboardingAutoSettings,
} from '@/services/community'
import type { OnboardingAutoAdvanceSettings } from '@/types/community'
import { OnboardingStepEditModal } from './OnboardingStepEditModal'
import { OnboardingAccountModal } from './OnboardingAccountModal'
import { OnboardingImportModal } from './OnboardingImportModal'

interface AdminOnboardingTabProps {
  enrollments?: EnrollmentRecord[]
  users?: UserRecord[]
}

export function AdminOnboardingTab({ enrollments = [], users = [] }: AdminOnboardingTabProps) {
  // Tabs internas: "contas" | "templates" | "desempenho"
  const [internalTab, setInternalTab] = useState<'contas' | 'templates' | 'desempenho'>('contas')

  // Dados principais
  const [steps, setSteps] = useState<OnboardingStepRecord[]>([])
  const [accounts, setAccounts] = useState<OnboardingAccountRecord[]>([])
  const [events, setEvents] = useState<OnboardingEventRecord[]>([])
  const [versions, setVersions] = useState<OnboardingStepVersionRecord[]>([])
  const [performance, setPerformance] = useState<OnboardingPerformanceResponse | null>(null)
  const [loading, setLoading] = useState(true)

  // Filtros de contas
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ativos' | 'inativos' | 'todos'>('ativos')

  // Modais
  const [stepEditModalOpen, setStepEditModalOpen] = useState(false)
  const [editingStep, setEditingStep] = useState<OnboardingStepRecord | null>(null)
  const [accountModalOpen, setAccountModalOpen] = useState(false)
  const [importModalOpen, setImportModalOpen] = useState(false)

  // Estados de expansão de accordion
  const [expandedAccounts, setExpandedAccounts] = useState<Record<string, boolean>>({
    // Donna Importa expandida por padrão como na referência
  })
  const [expandedStepVersions, setExpandedStepVersions] = useState<Record<string, boolean>>({})

  // Disparos em andamento
  const [dispatchingId, setDispatchingId] = useState<string | null>(null)
  const [dispatchingBatch, setDispatchingBatch] = useState(false)

  // Automação de Tempo
  const [autoSettings, setAutoSettings] = useState<OnboardingAutoAdvanceSettings>({
    days: 3,
    enabled: true,
    total_automated_events: 0,
    automated_accounts_count: 0,
    cron_schedule: '0 11 * * * (08:00 Horário de Brasília)',
  })
  const [savingSettings, setSavingSettings] = useState(false)
  const [inputDays, setInputDays] = useState('3')

  // Carregar dados
  const loadAll = async () => {
    try {
      setLoading(true)
      const [sData, aData, eData, vData, perfData, autoData] = await Promise.all([
        listOnboardingSteps(),
        listOnboardingAccounts(),
        listOnboardingEvents(),
        listOnboardingStepVersions(),
        getOnboardingPerformance().catch(() => null),
        getOnboardingAutoSettings().catch(() => null),
      ])
      setSteps(sData)
      setAccounts(aData)
      setEvents(eData)
      setVersions(vData)
      if (perfData) setPerformance(perfData)
      if (autoData) {
        setAutoSettings(autoData)
        setInputDays(String(autoData.days || 3))
      }

      // Autoexpandir a primeira conta demo se existir
      if (aData.length > 0) {
        setExpandedAccounts((prev) => ({
          ...prev,
          [aData[0].id]: true,
        }))
      }
    } catch (err) {
      console.error('Erro ao carregar dados do Onboarding:', err)
      toast.error('Erro ao carregar dados do Onboarding.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()

    // Realtime subscriptions
    let active = true
    const cleanups: Array<() => Promise<void>> = []

    const registerSub = (collectionName: string, onEvent: () => void) => {
      pb.collection(collectionName)
        .subscribe('*', () => {
          if (active) onEvent()
        })
        .then((cleanup) => {
          if (!active) {
            if (typeof cleanup === 'function') cleanup().catch(() => {})
          } else if (typeof cleanup === 'function') {
            cleanups.push(cleanup)
          }
        })
        .catch((err) => {
          console.warn(`[AdminOnboardingTab] Realtime ${collectionName} indisponível:`, err)
        })
    }

    registerSub('onboarding_steps', () => void listOnboardingSteps().then(setSteps))
    registerSub('onboarding_accounts', () => void listOnboardingAccounts().then(setAccounts))
    registerSub('onboarding_events', () => void listOnboardingEvents().then(setEvents))
    registerSub(
      'onboarding_step_versions',
      () => void listOnboardingStepVersions().then(setVersions),
    )

    return () => {
      active = false
      cleanups.forEach((cleanup) => {
        cleanup().catch(() => {})
      })
    }
  }, [])

  // Métricas de contagem
  const totalNewAccounts = accounts.filter((a) => a.current_step === 1 && a.is_active).length
  const totalNoPrazo = accounts.filter(
    (a) => a.progress_status === 'no_prazo' && a.is_active,
  ).length
  const totalAtrasado = accounts.filter(
    (a) => a.progress_status === 'atrasado' && a.is_active,
  ).length
  const totalEmRisco = accounts.filter(
    (a) => a.progress_status === 'em_risco' && a.is_active,
  ).length
  const totalConcluido = accounts.filter((a) => a.progress_status === 'concluido').length

  // Filtragem de contas
  const filteredAccounts = accounts.filter((acc) => {
    if (statusFilter === 'ativos' && !acc.is_active) return false
    if (statusFilter === 'inativos' && acc.is_active) return false

    if (!searchTerm.trim()) return true
    const term = searchTerm.toLowerCase()
    return (
      acc.name.toLowerCase().includes(term) ||
      (acc.phone || '').toLowerCase().includes(term) ||
      (acc.product || '').toLowerCase().includes(term) ||
      (acc.email || '').toLowerCase().includes(term)
    )
  })

  // Handlers de Ações
  const handleAdvanceStep = async (acc: OnboardingAccountRecord) => {
    try {
      setDispatchingId(acc.id)
      const res = await dispatchOnboardingAction({
        account_id: acc.id,
        advance: true,
      })
      toast.success(
        res.results[0]?.status === 'concluido'
          ? 'Onboarding concluído com sucesso!'
          : `Avançado para a Etapa ${res.results[0]?.step_order}: ${res.results[0]?.step_title}! Disparos efetuados.`,
      )
      await loadAll()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao avançar etapa.')
    } finally {
      setDispatchingId(null)
    }
  }

  const handleSendReminder = async (acc: OnboardingAccountRecord) => {
    try {
      setDispatchingId(acc.id)
      const res = await dispatchOnboardingAction({
        account_id: acc.id,
        advance: false,
      })
      toast.success(`Lembrete da Etapa ${res.results[0]?.step_order} reenviado nos canais ativos!`)
      await loadAll()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao reenviar lembrete.')
    } finally {
      setDispatchingId(null)
    }
  }

  const handleBatchResend = async () => {
    const targets = filteredAccounts.filter((a) => a.is_active && a.progress_status !== 'concluido')
    if (targets.length === 0) {
      toast.info('Nenhuma conta ativa elegível para reenvio no momento.')
      return
    }

    try {
      setDispatchingBatch(true)
      const res = await dispatchOnboardingAction({
        batch: true,
        account_ids: targets.map((t) => t.id),
        advance: false,
      })
      toast.success(`Disparos em lote executados para ${res.processed_count} contas!`)
      await loadAll()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao reenviar em lote.')
    } finally {
      setDispatchingBatch(false)
    }
  }

  const handleDeleteAccount = async (id: string) => {
    if (
      confirm(
        'Deseja realmente excluir esta conta de onboarding? O histórico de eventos será mantido.',
      )
    ) {
      try {
        await deleteOnboardingAccount(id)
        setAccounts((prev) => prev.filter((a) => a.id !== id))
        toast.success('Conta removida.')
      } catch (err) {
        console.error(err)
        toast.error('Erro ao excluir conta.')
      }
    }
  }

  const handleExportAccountAudit = (acc: OnboardingAccountRecord) => {
    const accEvents = events.filter((e) => e.account === acc.id)
    const auditData = {
      conta: {
        id: acc.id,
        nome: acc.name,
        telefone: acc.phone,
        email: acc.email,
        produto: acc.product,
        etapa_atual: acc.current_step,
        status: acc.progress_status,
        dias_ativos: acc.days_active,
        falhas: acc.failures_count,
        criado_em: acc.created,
      },
      eventos_auditoria: accEvents.map((ev) => ({
        etapa: ev.step_order,
        titulo: ev.step_title,
        canal: ev.channel,
        status: ev.status,
        versao_template: ev.version_used,
        tentativas: ev.attempts,
        destinatario: ev.recipient,
        mensagem: ev.dispatched_message,
        data: ev.created,
        erro: ev.error_details,
      })),
    }

    const blob = new Blob([JSON.stringify(auditData, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `auditoria_onboarding_${acc.name.toLowerCase().replace(/\s+/g, '_')}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Histórico e auditoria exportados com sucesso!')
  }

  const handleSaveAutoSettings = async () => {
    const d = parseInt(inputDays, 10)
    if (isNaN(d) || d < 1) {
      toast.error('Informe um valor de dias válido (mínimo 1).')
      return
    }

    try {
      setSavingSettings(true)
      const res = await saveOnboardingAutoSettings({
        days: d,
        enabled: autoSettings.enabled,
      })
      setAutoSettings((prev) => ({
        ...prev,
        days: res.days,
        enabled: res.enabled,
      }))
      toast.success('Configuração de Automação de Tempo atualizada!')
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar configuração da automação.')
    } finally {
      setSavingSettings(false)
    }
  }

  const handleTogglePauseAutomation = async (acc: OnboardingAccountRecord) => {
    const newPaused = !acc.pause_automation
    try {
      await updateOnboardingAccount(acc.id, { pause_automation: newPaused })
      setAccounts((prev) =>
        prev.map((a) => (a.id === acc.id ? { ...a, pause_automation: newPaused } : a)),
      )
      toast.info(
        newPaused ? `Automação pausada para ${acc.name}.` : `Automação reativada para ${acc.name}.`,
      )
    } catch (err) {
      console.error(err)
      toast.error('Erro ao atualizar pausa de automação.')
    }
  }

  const handleSaveStep = async (payload: {
    id: string
    title: string
    description: string
    weight: number
    weight_percentage: number
    message_template: string
    channel_whatsapp: boolean
    channel_email: boolean
    channel_site: boolean
    change_note: string
  }) => {
    await saveOnboardingStep(payload)
    await loadAll()
  }

  const handleCreateAccount = async (payload: {
    name: string
    phone: string
    email: string
    product: string
    enrollment?: string
    user?: string
    notes?: string
  }) => {
    const newRec = await createOnboardingAccount({
      ...payload,
      is_active: true,
      progress_status: 'no_prazo',
      current_step: 1,
      days_active: 1,
      failures_count: 0,
    })
    // Disparar etapa 1 automaticamente para o novo contato
    try {
      await dispatchOnboardingAction({
        account_id: newRec.id,
        advance: false,
      })
    } catch {
      /* intentionally ignored */
    }
    await loadAll()
  }

  const handleImportContacts = async (
    items: Array<{ name: string; phone: string; email: string; product: string }>,
  ) => {
    for (const item of items) {
      await createOnboardingAccount({
        name: item.name,
        phone: item.phone,
        email: item.email,
        product: item.product,
        is_active: true,
        progress_status: 'no_prazo',
        current_step: 1,
        days_active: 1,
        failures_count: 0,
      })
    }
    await loadAll()
  }

  // Progresso calculado para o card
  const getProgressPercentage = (stepNum: number, isConcluido: boolean) => {
    if (isConcluido) return 100
    // Cada etapa ~ 13% (etapa 8 finaliza 100%)
    if (stepNum <= 1) return 0
    if (stepNum === 2) return 13
    if (stepNum === 3) return 26
    if (stepNum === 4) return 39
    if (stepNum === 5) return 52
    if (stepNum === 6) return 65
    if (stepNum === 7) return 78
    return 91
  }

  if (loading && steps.length === 0) {
    return <LoadingState label="Carregando Onboarding Automatizado..." />
  }

  return (
    <div className="space-y-6">
      {/* 1. CABEÇALHO DO PAINEL DE ONBOARDING */}
      <Surface className="p-6 rounded-[28px] border-violet-100 dark:border-violet-900/40 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-black flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
                <MessageSquare className="h-5 w-5" />
              </span>
              Onboarding Automatizado
            </h2>
            <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
              Fluxos de sucesso com envio real via WhatsApp, e-mail e avisos no site. Versionamento
              de templates, retry com backoff e histórico auditável.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Button
              onClick={() => setAccountModalOpen(true)}
              className="gradient-button rounded-2xl font-black text-xs gap-1.5 h-10 px-4"
            >
              <Plus className="h-4 w-4" /> Novo Contato
            </Button>
            <Button
              variant="outline"
              onClick={() => setImportModalOpen(true)}
              className="rounded-2xl border-violet-200 dark:border-violet-800 text-xs font-bold gap-1.5 h-10 px-4 hover:bg-violet-50 dark:hover:bg-violet-950/40"
            >
              <UploadCloud className="h-4 w-4 text-violet-600" /> Importar
            </Button>
          </div>
        </div>

        {/* 2. CARDS DE MÉTRICAS COLORIDOS (EXATOS AOS SCREENSHOTS) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 mt-6">
          {/* Nova Conta */}
          <div className="p-4 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200/60 dark:border-violet-900/40 flex flex-col justify-between">
            <div className="text-3xl font-black text-violet-900 dark:text-violet-100">
              {totalNewAccounts}
            </div>
            <div className="text-xs font-bold text-violet-600 dark:text-violet-400 mt-2 flex items-center gap-1">
              <Plus className="h-3.5 w-3.5" /> Nova Conta
            </div>
          </div>

          {/* No Prazo */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-900/40 flex flex-col justify-between">
            <div className="text-3xl font-black text-emerald-900 dark:text-emerald-100">
              {totalNoPrazo}
            </div>
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-2 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> No Prazo
            </div>
          </div>

          {/* Atrasado */}
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 flex flex-col justify-between">
            <div className="text-3xl font-black text-amber-900 dark:text-amber-100">
              {totalAtrasado}
            </div>
            <div className="text-xs font-bold text-amber-600 dark:text-amber-400 mt-2 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> Atrasado
            </div>
          </div>

          {/* Em Risco */}
          <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/40 flex flex-col justify-between">
            <div className="text-3xl font-black text-rose-900 dark:text-rose-100">
              {totalEmRisco}
            </div>
            <div className="text-xs font-bold text-rose-600 dark:text-rose-400 mt-2 flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5" /> Em Risco
            </div>
          </div>

          {/* Concluído */}
          <div className="p-4 rounded-2xl bg-fuchsia-50/70 dark:bg-fuchsia-950/30 border border-fuchsia-200/60 dark:border-fuchsia-900/40 flex flex-col justify-between col-span-2 sm:col-span-1">
            <div className="text-3xl font-black text-fuchsia-900 dark:text-fuchsia-100">
              {totalConcluido}
            </div>
            <div className="text-xs font-bold text-fuchsia-600 dark:text-fuchsia-400 mt-2 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Concluído
            </div>
          </div>
        </div>
      </Surface>

      {/* 3. ABAS INTERNAS: CONTAS ATIVAS / TEMPLATE DE ETAPAS / DESEMPENHO */}
      <Tabs
        value={internalTab}
        onValueChange={(val) => setInternalTab(val as 'contas' | 'templates' | 'desempenho')}
        className="space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabsList className="bg-violet-100/60 dark:bg-violet-950/40 p-1 rounded-2xl h-auto">
            <TabsTrigger
              value="contas"
              className="rounded-xl font-black text-xs py-2 px-4 data-[state=active]:bg-white dark:data-[state=active]:bg-violet-900/80 shadow-none"
            >
              Contas Ativas
            </TabsTrigger>
            <TabsTrigger
              value="templates"
              className="rounded-xl font-black text-xs py-2 px-4 data-[state=active]:bg-white dark:data-[state=active]:bg-violet-900/80 shadow-none"
            >
              Template de Etapas
            </TabsTrigger>
            <TabsTrigger
              value="desempenho"
              className="rounded-xl font-black text-xs py-2 px-4 data-[state=active]:bg-white dark:data-[state=active]:bg-violet-900/80 shadow-none gap-1.5"
            >
              <Zap className="h-3.5 w-3.5 text-pink-500" /> Desempenho
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ============================================================== */}
        {/* ABA INTERNA 1: CONTAS ATIVAS */}
        {/* ============================================================== */}
        <TabsContent value="contas" className="space-y-4">
          {/* Card de Configuração: Automação de Tempo */}
          <Surface className="p-4 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-r from-violet-50/70 via-purple-50/40 to-pink-50/50 dark:from-violet-950/20 dark:via-purple-950/10 dark:to-pink-950/20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-600 text-white text-xs font-black">
                    <Clock className="h-4 w-4" />
                  </span>
                  <h4 className="text-sm font-black text-foreground">
                    Automação de Tempo (Avanço Automático de Etapas)
                  </h4>
                  <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-none text-[10px] font-bold">
                    Cron Ativo (08h BSB)
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Avança automaticamente contas sem interação há mais de X dias, respeitando a pausa
                  individual e anti-duplicação diária.
                </p>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {/* Contador de contas avançadas automaticamente */}
                <div className="text-right pr-2 border-r border-border/60">
                  <span className="text-[11px] text-muted-foreground block font-bold">
                    Auto-avançadas
                  </span>
                  <span className="text-base font-black text-violet-700 dark:text-violet-300">
                    {autoSettings.automated_accounts_count}{' '}
                    <span className="text-[11px] font-normal text-muted-foreground">
                      ({autoSettings.total_automated_events} disparos)
                    </span>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-foreground whitespace-nowrap">
                      Avançar após:
                    </span>
                    <Input
                      type="number"
                      min={1}
                      max={30}
                      value={inputDays}
                      onChange={(e) => setInputDays(e.target.value)}
                      className="w-16 h-8 text-center text-xs font-black rounded-xl bg-background"
                    />
                    <span className="text-xs font-bold text-muted-foreground">dias</span>
                  </div>

                  <Button
                    size="sm"
                    onClick={handleSaveAutoSettings}
                    disabled={savingSettings}
                    className="gradient-button h-8 rounded-xl text-xs font-black px-3"
                  >
                    {savingSettings ? 'Salvando...' : 'Salvar'}
                  </Button>
                </div>
              </div>
            </div>
          </Surface>

          {/* Barra de Filtros e Busca */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nome, telefone ou produto..."
                className="pl-10 rounded-2xl text-xs bg-background h-10"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center p-1 rounded-2xl border border-border bg-card">
                <Button
                  size="sm"
                  variant={statusFilter === 'ativos' ? 'default' : 'ghost'}
                  onClick={() => setStatusFilter('ativos')}
                  className={cn(
                    'rounded-xl text-xs font-bold h-8 px-3',
                    statusFilter === 'ativos' && 'bg-violet-600 text-white',
                  )}
                >
                  Ativos
                </Button>
                <Button
                  size="sm"
                  variant={statusFilter === 'inativos' ? 'default' : 'ghost'}
                  onClick={() => setStatusFilter('inativos')}
                  className={cn(
                    'rounded-xl text-xs font-bold h-8 px-3',
                    statusFilter === 'inativos' && 'bg-violet-600 text-white',
                  )}
                >
                  Inativos
                </Button>
                <Button
                  size="sm"
                  variant={statusFilter === 'todos' ? 'default' : 'ghost'}
                  onClick={() => setStatusFilter('todos')}
                  className={cn(
                    'rounded-xl text-xs font-bold h-8 px-3',
                    statusFilter === 'todos' && 'bg-violet-600 text-white',
                  )}
                >
                  Todos
                </Button>
              </div>

              <Button
                onClick={handleBatchResend}
                disabled={dispatchingBatch || filteredAccounts.length === 0}
                className="gradient-button rounded-2xl text-xs font-black h-10 px-4 gap-1.5"
              >
                <Zap className="h-3.5 w-3.5" />
                {dispatchingBatch
                  ? 'Reenviando...'
                  : `Reenviar em lote (${filteredAccounts.filter((a) => a.is_active && a.progress_status !== 'concluido').length})`}
              </Button>
            </div>
          </div>

          {/* Lista de Contas (Cards Fiel ao Screenshot 2) */}
          <div className="space-y-4">
            {filteredAccounts.length === 0 ? (
              <EmptyState
                title="Nenhuma conta de onboarding encontrada"
                description="Cadastre um novo contato ou importe contatos em lote para iniciar os fluxos."
              />
            ) : (
              filteredAccounts.map((acc) => {
                const isExpanded = Boolean(expandedAccounts[acc.id])
                const accEvents = events.filter((e) => e.account === acc.id)
                const isConcluido = acc.progress_status === 'concluido'
                const progressPct = getProgressPercentage(acc.current_step, isConcluido)

                return (
                  <Surface
                    key={acc.id}
                    className="p-5 rounded-[24px] border-violet-100 dark:border-violet-900/40 space-y-4 transition-all hover:border-violet-300 dark:hover:border-violet-800"
                  >
                    {/* Linha superior: Nome, Badges e Botões de Ação */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-xl font-black text-foreground">{acc.name}</h3>

                          {/* Badge de Status derivado */}
                          {acc.progress_status === 'no_prazo' && (
                            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 border-none font-bold text-[11px] px-2.5 py-0.5 rounded-xl gap-1">
                              <Clock className="h-3 w-3" /> No Prazo
                            </Badge>
                          )}
                          {acc.progress_status === 'atrasado' && (
                            <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-300 border-none font-bold text-[11px] px-2.5 py-0.5 rounded-xl gap-1">
                              <Clock className="h-3 w-3" /> Atrasado
                            </Badge>
                          )}
                          {acc.progress_status === 'em_risco' && (
                            <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-950/60 dark:text-rose-300 border-none font-bold text-[11px] px-2.5 py-0.5 rounded-xl gap-1">
                              <AlertTriangle className="h-3 w-3" /> Em Risco
                            </Badge>
                          )}
                          {acc.progress_status === 'concluido' && (
                            <Badge className="bg-violet-100 text-violet-700 hover:bg-violet-200 dark:bg-violet-950/60 dark:text-violet-300 border-none font-bold text-[11px] px-2.5 py-0.5 rounded-xl gap-1">
                              <CheckCircle2 className="h-3 w-3" /> Concluído
                            </Badge>
                          )}

                          {/* Badge de Falhas em vermelho */}
                          {acc.failures_count > 0 && (
                            <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-950/60 dark:text-rose-300 border-none font-bold text-[11px] px-2.5 py-0.5 rounded-xl">
                              {acc.failures_count} falha{acc.failures_count > 1 ? 's' : ''}
                            </Badge>
                          )}

                          {acc.product && (
                            <Badge
                              variant="outline"
                              className="text-[10px] text-muted-foreground font-semibold rounded-lg"
                            >
                              {acc.product}
                            </Badge>
                          )}

                          {acc.pause_automation && (
                            <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-none font-bold text-[10px] rounded-lg">
                              Automação Pausada
                            </Badge>
                          )}
                        </div>

                        {/* Linha de detalhes: dias ativos e telefone */}
                        <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                          <span>
                            — · {acc.days_active} dia{acc.days_active === 1 ? '' : 's'} ativo
                            {acc.days_active === 1 ? '' : 's'}
                          </span>
                          {acc.phone && (
                            <>
                              <span>·</span>
                              <span className="font-mono">{acc.phone}</span>
                            </>
                          )}
                          {acc.email && (
                            <>
                              <span>·</span>
                              <span>{acc.email}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Checkbox Pausar automação e Ações rápidas */}
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold text-muted-foreground hover:text-foreground bg-muted/40 px-2.5 py-1 rounded-xl transition border border-border/40">
                          <input
                            type="checkbox"
                            checked={Boolean(acc.pause_automation)}
                            onChange={() => void handleTogglePauseAutomation(acc)}
                            className="rounded border-violet-400 text-violet-600 focus:ring-violet-500 h-3.5 w-3.5"
                          />
                          <span>Pausar automação</span>
                        </label>

                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleExportAccountAudit(acc)}
                            title="Exportar auditoria JSON"
                            className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              const newStatus = acc.is_active ? false : true
                              void updateOnboardingAccount(acc.id, { is_active: newStatus })
                              setAccounts((prev) =>
                                prev.map((a) =>
                                  a.id === acc.id ? { ...a, is_active: newStatus } : a,
                                ),
                              )
                              toast.info(`Conta marcada como ${newStatus ? 'ativa' : 'inativa'}.`)
                            }}
                            title={acc.is_active ? 'Desativar conta' : 'Reativar conta'}
                            className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => void handleDeleteAccount(acc.id)}
                            title="Excluir conta"
                            className="h-8 w-8 rounded-xl text-muted-foreground hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Barra de Progresso com % */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-foreground">
                          Progresso: Etapa {acc.current_step}/{steps.length || 8}
                        </span>
                        <span className="text-muted-foreground font-mono">{progressPct}%</span>
                      </div>
                      {/* Barra roxa */}
                      <div className="h-2.5 w-full rounded-full bg-violet-100 dark:bg-violet-950/60 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-600 to-pink-500 transition-all duration-500"
                          style={{ width: `${Math.max(5, progressPct)}%` }}
                        />
                      </div>
                    </div>

                    {/* Chips Numerados das 8 Etapas */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
                      {steps.map((st) => {
                        const isCompletedStep = isConcluido || st.order < acc.current_step
                        const isCurrentStep = !isConcluido && st.order === acc.current_step
                        const isFutureStep = !isConcluido && st.order > acc.current_step

                        return (
                          <div
                            key={st.id}
                            title={`${st.order}. ${st.title}`}
                            className={cn(
                              'p-2 rounded-xl text-center text-[11px] font-bold transition border truncate',
                              isCompletedStep &&
                                'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50',
                              isCurrentStep &&
                                'bg-violet-50 text-violet-700 border-violet-400 ring-2 ring-violet-500/20 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-500 shadow-sm',
                              isFutureStep &&
                                'bg-muted/40 text-muted-foreground border-transparent opacity-60',
                            )}
                          >
                            <span className="block truncate">
                              {st.order}. {st.title}
                            </span>
                          </div>
                        )
                      })}
                    </div>

                    {/* Botões Avançar Etapa e Lembrete */}
                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        onClick={() => void handleAdvanceStep(acc)}
                        disabled={dispatchingId === acc.id || isConcluido}
                        className="gradient-button rounded-2xl text-xs font-black gap-1.5 h-9 px-4"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {dispatchingId === acc.id ? 'Disparando...' : 'Avançar Etapa'}
                      </Button>

                      <Button
                        variant="outline"
                        onClick={() => void handleSendReminder(acc)}
                        disabled={dispatchingId === acc.id || isConcluido}
                        className="rounded-2xl border-violet-200 dark:border-violet-800 text-xs font-bold gap-1.5 h-9 px-4 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                      >
                        <RotateCw className="h-3.5 w-3.5 text-violet-600" />
                        Lembrete
                      </Button>
                    </div>

                    {/* Histórico Expansível (como no Screenshot 2) */}
                    <div className="border-t border-border/60 pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAccounts((prev) => ({
                            ...prev,
                            [acc.id]: !prev[acc.id],
                          }))
                        }
                        className="flex items-center justify-between w-full text-xs font-bold text-muted-foreground hover:text-foreground transition"
                      >
                        <span className="flex items-center gap-1.5">
                          <History className="h-3.5 w-3.5 text-violet-600" />
                          Histórico ({accEvents.length})
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="mt-3 space-y-2">
                          {accEvents.length === 0 ? (
                            <p className="text-xs text-muted-foreground italic py-2">
                              Nenhum evento registrado ainda para esta conta.
                            </p>
                          ) : (
                            accEvents.map((ev) => (
                              <div
                                key={ev.id}
                                className={cn(
                                  'p-3 rounded-2xl border text-xs space-y-1',
                                  ev.status === 'enviado' || ev.status === 'lido'
                                    ? 'bg-emerald-50/50 border-emerald-200/60 dark:bg-emerald-950/20 dark:border-emerald-900/30'
                                    : 'bg-rose-50/50 border-rose-200/60 dark:bg-rose-950/20 dark:border-rose-900/30',
                                )}
                              >
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <div className="flex items-center gap-2">
                                    <Badge
                                      className={cn(
                                        'font-bold text-[10px] rounded-lg border-none',
                                        ev.channel === 'whatsapp' && 'bg-emerald-600 text-white',
                                        ev.channel === 'email' && 'bg-blue-600 text-white',
                                        ev.channel === 'site' && 'bg-pink-600 text-white',
                                      )}
                                    >
                                      {ev.channel.toUpperCase()}
                                    </Badge>
                                    <span className="font-extrabold text-foreground">
                                      Etapa {ev.step_order}: {ev.step_title}
                                    </span>
                                    <Badge variant="outline" className="text-[10px] font-mono">
                                      v{ev.version_used || 1}
                                    </Badge>
                                    {ev.is_automated && (
                                      <Badge className="bg-violet-600 text-white text-[9px] font-black rounded-md py-0 px-1.5">
                                        AUTOMÁTICO
                                      </Badge>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 text-muted-foreground text-[11px]">
                                    <span className="font-semibold">
                                      {new Date(ev.created).toLocaleString('pt-BR', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </span>
                                    <Badge
                                      variant={ev.status === 'enviado' ? 'default' : 'destructive'}
                                      className="text-[10px] uppercase font-bold py-0"
                                    >
                                      {ev.status}
                                    </Badge>
                                  </div>
                                </div>

                                <p className="text-muted-foreground italic text-[11px] line-clamp-2">
                                  "{ev.dispatched_message}"
                                </p>

                                {ev.error_details && (
                                  <div className="text-rose-600 dark:text-rose-400 font-medium text-[11px] flex items-center gap-1 mt-1">
                                    <AlertTriangle className="h-3 w-3 shrink-0" />
                                    <span>
                                      Erro: {ev.error_details} (Tentativas: {ev.attempts || 1})
                                    </span>
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </Surface>
                )
              })
            )}
          </div>
        </TabsContent>

        {/* ============================================================== */}
        {/* ABA INTERNA 2: TEMPLATE DE ETAPAS (FIEL AO SCREENSHOT 1) */}
        {/* ============================================================== */}
        <TabsContent value="templates" className="space-y-4">
          <div className="text-xs text-muted-foreground">
            Alterações em título, mensagem ou peso são versionadas automaticamente. Cada envio
            guarda a versão utilizada para auditoria.
          </div>

          <div className="space-y-3">
            {steps.map((step) => {
              const stepVers = versions.filter((v) => v.step === step.id)
              const isVersExpanded = Boolean(expandedStepVersions[step.id])

              return (
                <Surface
                  key={step.id}
                  className="p-4 rounded-2xl border-violet-100 dark:border-violet-900/40 space-y-3 transition hover:border-violet-300 dark:hover:border-violet-800"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {/* Número em círculo roxo */}
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300 font-extrabold text-sm mt-0.5">
                        {step.order}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-black text-base text-foreground">{step.title}</h4>
                          {/* Badge peso */}
                          <Badge
                            variant="secondary"
                            className="bg-muted text-muted-foreground text-[10px] font-bold rounded-lg py-0 px-2"
                          >
                            peso {step.weight} · {step.weight_percentage}%
                          </Badge>
                          {/* Badge versão */}
                          <Badge
                            variant="outline"
                            className="text-[10px] font-mono text-violet-600 border-violet-300 rounded-lg py-0 px-2"
                          >
                            v{step.current_version}
                          </Badge>
                        </div>

                        <p className="text-xs text-muted-foreground">{step.description}</p>

                        <p className="text-xs text-foreground/80 italic font-medium pt-0.5">
                          "{step.message_template}"
                        </p>

                        {/* Indicadores de canais */}
                        <div className="flex items-center gap-3 pt-1 text-[11px] text-muted-foreground">
                          <span
                            className={cn(
                              'flex items-center gap-1 font-bold',
                              step.channel_whatsapp ? 'text-emerald-600' : 'opacity-40',
                            )}
                          >
                            <MessageSquare className="h-3 w-3" /> WhatsApp
                          </span>
                          <span
                            className={cn(
                              'flex items-center gap-1 font-bold',
                              step.channel_email ? 'text-blue-600' : 'opacity-40',
                            )}
                          >
                            <Mail className="h-3 w-3" /> E-mail
                          </span>
                          <span
                            className={cn(
                              'flex items-center gap-1 font-bold',
                              step.channel_site ? 'text-pink-600' : 'opacity-40',
                            )}
                          >
                            <Bell className="h-3 w-3" /> Site
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Botão de Editar (Lápis) */}
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setEditingStep(step)
                        setStepEditModalOpen(true)
                      }}
                      className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground shrink-0"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Versões (N) expansível */}
                  <div className="border-t border-border/50 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedStepVersions((prev) => ({
                          ...prev,
                          [step.id]: !prev[step.id],
                        }))
                      }
                      className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition"
                    >
                      <RotateCw className="h-3.5 w-3.5 text-violet-600" />
                      <span>Versões ({stepVers.length || 1})</span>
                      {isVersExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5 ml-1" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 ml-1" />
                      )}
                    </button>

                    {isVersExpanded && (
                      <div className="mt-2 space-y-2 pl-4 border-l-2 border-violet-200 dark:border-violet-800">
                        {stepVers.length === 0 ? (
                          <p className="text-xs text-muted-foreground italic">Versão 1 (ativa).</p>
                        ) : (
                          stepVers.map((v) => (
                            <div
                              key={v.id}
                              className="p-2.5 rounded-xl bg-muted/40 border border-border/40 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-extrabold text-foreground flex items-center gap-1.5">
                                  <ShieldCheck className="h-3.5 w-3.5 text-violet-600" />
                                  Versão v{v.version_number}: {v.title}
                                </span>
                                <span className="text-[11px] text-muted-foreground font-mono">
                                  {new Date(v.created).toLocaleDateString('pt-BR')}
                                </span>
                              </div>
                              <p className="text-muted-foreground text-[11px]">
                                {v.change_note || 'Registro de versão do template'}
                              </p>
                              <p className="text-xs italic text-foreground/80 line-clamp-1">
                                "{v.message_template}"
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </Surface>
              )
            })}
          </div>
        </TabsContent>

        {/* ============================================================== */}
        {/* ABA INTERNA 3: DESEMPENHO */}
        {/* ============================================================== */}
        <TabsContent value="desempenho" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Canal WhatsApp */}
            <Surface className="p-5 rounded-[24px] border-emerald-100 dark:border-emerald-950/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <MessageSquare className="h-5 w-5" />
                </span>
                <Badge className="bg-emerald-600 text-white font-bold text-[10px]">
                  WATI Oficial
                </Badge>
              </div>
              <div>
                <h4 className="text-sm font-extrabold">Disparos WhatsApp</h4>
                <div className="text-2xl font-black mt-1 text-emerald-600">
                  {performance?.channels?.whatsapp?.enviado ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Total de tentativas: {performance?.channels?.whatsapp?.total ?? 0} · Falhas:{' '}
                  {performance?.channels?.whatsapp?.falhou ?? 0}
                </p>
              </div>
            </Surface>

            {/* Canal E-mail */}
            <Surface className="p-5 rounded-[24px] border-blue-100 dark:border-blue-950/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  <Mail className="h-5 w-5" />
                </span>
                <Badge className="bg-blue-600 text-white font-bold text-[10px]">
                  Transactional
                </Badge>
              </div>
              <div>
                <h4 className="text-sm font-extrabold">Disparos E-mail</h4>
                <div className="text-2xl font-black mt-1 text-blue-600">
                  {performance?.channels?.email?.enviado ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Total de tentativas: {performance?.channels?.email?.total ?? 0} · Falhas:{' '}
                  {performance?.channels?.email?.falhou ?? 0}
                </p>
              </div>
            </Surface>

            {/* Canal Site */}
            <Surface className="p-5 rounded-[24px] border-pink-100 dark:border-pink-950/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                  <Bell className="h-5 w-5" />
                </span>
                <Badge className="bg-pink-600 text-white font-bold text-[10px]">In-App Notif</Badge>
              </div>
              <div>
                <h4 className="text-sm font-extrabold">Avisos no Site</h4>
                <div className="text-2xl font-black mt-1 text-pink-600">
                  {performance?.channels?.site?.enviado ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Total gerados: {performance?.channels?.site?.total ?? 0}
                </p>
              </div>
            </Surface>
          </div>

          {/* Distribuição por Etapas (Onde os clientes estão parados) */}
          <Surface className="p-5 rounded-[24px] border-violet-100 dark:border-violet-900/40 space-y-4">
            <h4 className="font-extrabold text-base flex items-center gap-2">
              <Flame className="h-4 w-4 text-pink-500" />
              Distribuição do Funil de Onboarding (Contas Paradas por Etapa)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {steps.map((st) => {
                const count = performance?.step_distribution?.[st.order] ?? 0
                return (
                  <div
                    key={st.id}
                    className="p-3 rounded-2xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 text-center space-y-1"
                  >
                    <div className="text-2xl font-black text-violet-700 dark:text-violet-300">
                      {count}
                    </div>
                    <div
                      className="text-[11px] font-bold text-foreground truncate"
                      title={st.title}
                    >
                      Etapa {st.order}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate">{st.title}</div>
                  </div>
                )
              })}
            </div>
          </Surface>
        </TabsContent>
      </Tabs>

      {/* Modais */}
      <OnboardingStepEditModal
        open={stepEditModalOpen}
        step={editingStep}
        onClose={() => {
          setStepEditModalOpen(false)
          setEditingStep(null)
        }}
        onSave={handleSaveStep}
      />

      <OnboardingAccountModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        onSave={handleCreateAccount}
        enrollments={enrollments}
        users={users}
      />

      <OnboardingImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={handleImportContacts}
      />
    </div>
  )
}

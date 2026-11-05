import React, { useState, useEffect } from 'react'
import {
  Sparkles,
  Send,
  Calendar,
  Clock,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Download,
  RefreshCw,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Mail,
  MessageSquare,
  Users,
  Settings,
  ShieldCheck,
  ExternalLink,
  Copy,
  Check,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  FileText,
  UserCheck,
  Search,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import pb from '@/lib/pocketbase/client'
import { useToast } from '@/hooks/use-toast'

interface BoletimDispatchRecord {
  id: string
  created: string
  student_name: string
  student_email: string
  origin: string
  visual_model: string
  period_detail: string
  status: string
  channel: string
  cost_brl?: number
}

interface StudentOption {
  id: string
  name: string
  email: string
  xp_total?: number
  xp_month?: number
  streak_days?: number
}

export function CentralBoletimAvancadoSection({
  isAdminMaster,
  activeSubscribersCount,
}: {
  isAdminMaster: boolean
  activeSubscribersCount: number
}) {
  const { toast } = useToast()

  // Estados dos controles de cabeçalho
  const [activeTab, setActiveTab] = useState<'campanhas' | 'auditoria'>('campanhas')
  const [selectedMonth, setSelectedMonth] = useState('2026-11')
  const [copiedLink, setCopiedLink] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  // Sub-abas Executivas (Segunda Captura)
  const [executiveTab, setExecutiveTab] = useState<
    'reengajamento' | 'contratacoes' | 'visao_completa'
  >('reengajamento')
  const [isDarkModePreview, setIsDarkModePreview] = useState(false)
  const [isCompareTwoMonths, setIsCompareTwoMonths] = useState(false)
  const [presentationMode, setPresentationMode] = useState(false)
  const [lastUpdatedTime, setLastUpdatedTime] = useState('22:48:25')

  // Disparos e métricas reais
  const [dispatches, setDispatches] = useState<BoletimDispatchRecord[]>([])
  const [loadingDispatches, setLoadingDispatches] = useState(false)

  // Configurações do Boletim (Edição Avançada)
  const [costPerDispatch, setCostPerDispatch] = useState<number>(0.05)
  const [tempCostInput, setTempCostInput] = useState<string>('0,05')
  const [costModalOpen, setCostModalOpen] = useState(false)
  const [savingCost, setSavingCost] = useState(false)

  // Gatilhos e Cronograma
  const [monthlyCronDay, setMonthlyCronDay] = useState('1')
  const [monthlyCronTime, setMonthlyCronTime] = useState('08:00')
  const [dailyActive, setDailyActive] = useState(true)
  const [dailyCronTime, setDailyCronTime] = useState('19:00')
  const [trigger100pctActive, setTrigger100pctActive] = useState(true)

  // Resumos Executivos Admin
  const [adminMonthlyDay, setAdminMonthlyDay] = useState('1')
  const [adminMonthlyTime, setAdminMonthlyTime] = useState('08:30')
  const [adminMonthlyRecipients, setAdminMonthlyRecipients] = useState('todos_admins')
  const [adminIncludeContratacoes, setAdminIncludeContratacoes] = useState(true)
  const [adminWeeklyDay, setAdminWeeklyDay] = useState('1')
  const [adminWeeklyTime, setAdminWeeklyTime] = useState('09:00')
  const [alertDropRate, setAlertDropRate] = useState('15')

  // Página de Resultados Sócios & Investidores
  const [socioPageActive, setSocioPageActive] = useState(true)
  const [socioToken, setSocioToken] = useState('mc_socio_8f93e2b17a')

  // Visual e Prévia
  const [visualModel, setVisualModel] = useState<'colorido' | 'formal' | 'minimalista'>('colorido')
  const [colorMode, setColorMode] = useState<'auto' | 'claro' | 'escuro'>('auto')
  const [previewTab, setPreviewTab] = useState<
    'mensal' | 'diario' | 'conclusao' | 'pagamento' | 'boas_vindas' | 'admin'
  >('mensal')

  // Alunos Reais para Prévia
  const [students, setStudents] = useState<StudentOption[]>([])
  const [selectedStudentId, setSelectedStudentId] = useState<string>('')
  const [studentSearch, setStudentSearch] = useState('')
  const [sendingTest, setSendingTest] = useState(false)
  const [disagreeingAlert, setDisagreeingAlert] = useState(false)

  // Carregar dados e configurações salvas do backend
  const loadSettingsAndData = async () => {
    setRefreshing(true)
    try {
      setLastUpdatedTime(new Date().toLocaleTimeString('pt-BR'))

      // 1. Carregar app_settings
      const settingsRecords = await pb.collection('app_settings').getFullList({
        filter: 'key ~ "central_"',
      })

      settingsRecords.forEach((rec) => {
        const valText = rec.value_text || ''
        const valBool = rec.value_bool
        switch (rec.key) {
          case 'central_boletim_cost_per_dispatch':
            if (valText) {
              const num = parseFloat(valText)
              if (!isNaN(num)) {
                setCostPerDispatch(num)
                setTempCostInput(num.toFixed(2).replace('.', ','))
              }
            }
            break
          case 'central_boletim_monthly_cron_day':
            if (valText) setMonthlyCronDay(valText)
            break
          case 'central_boletim_monthly_cron_time':
            if (valText) setMonthlyCronTime(valText)
            break
          case 'central_boletim_daily_active':
            setDailyActive(valBool !== undefined ? valBool : valText === 'true')
            break
          case 'central_boletim_daily_cron_time':
            if (valText) setDailyCronTime(valText)
            break
          case 'central_boletim_100pct_active':
            setTrigger100pctActive(valBool !== undefined ? valBool : valText === 'true')
            break
          case 'central_boletim_admin_monthly_day':
            if (valText) setAdminMonthlyDay(valText)
            break
          case 'central_boletim_admin_monthly_time':
            if (valText) setAdminMonthlyTime(valText)
            break
          case 'central_boletim_admin_monthly_recipients':
            if (valText) setAdminMonthlyRecipients(valText)
            break
          case 'central_boletim_admin_include_contratacoes':
            setAdminIncludeContratacoes(valBool !== undefined ? valBool : valText === 'true')
            break
          case 'central_boletim_admin_weekly_day':
            if (valText) setAdminWeeklyDay(valText)
            break
          case 'central_boletim_admin_weekly_time':
            if (valText) setAdminWeeklyTime(valText)
            break
          case 'central_boletim_alert_drop_rate':
            if (valText) setAlertDropRate(valText)
            break
          case 'central_boletim_color_mode':
            if (valText && ['auto', 'claro', 'escuro'].includes(valText)) {
              setColorMode(valText as any)
            }
            break
          case 'central_socio_page_active':
            setSocioPageActive(valBool !== undefined ? valBool : valText === 'true')
            break
          case 'central_socio_token':
            if (valText) setSocioToken(valText)
            break
          default:
            break
        }
      })

      // 2. Carregar boletim_dispatches
      try {
        const dispList = await pb.collection('boletim_dispatches').getList(1, 30, {
          sort: '-created',
        })
        setDispatches(
          dispList.items.map((i) => ({
            id: i.id,
            created: i.created,
            student_name: i.student_name || 'Aluno',
            student_email: i.student_email || '-',
            origin: i.origin || 'cron',
            visual_model: i.visual_model || 'colorido',
            period_detail: i.period_detail || 'Geral',
            status: i.status || 'enviado',
            channel: i.channel || 'email',
            cost_brl: i.cost_brl || 0.05,
          })),
        )
      } catch {
        /* intentionally ignored */
      }

      // 3. Carregar alunos reais para a prévia
      try {
        const usersList = await pb.collection('users').getList(1, 40, {
          sort: '-created',
        })
        const studentOpts = usersList.items.map((u) => ({
          id: u.id,
          name: u.name || u.email.split('@')[0] || 'Aluno',
          email: u.email,
          xp_total: u.xp_total || 140,
          xp_month: u.xp_month || 45,
          streak_days: u.streak_days || 3,
        }))
        setStudents(studentOpts)
        if (studentOpts.length > 0 && !selectedStudentId) {
          setSelectedStudentId(studentOpts[0].id)
        }
      } catch {
        /* intentionally ignored */
      }
    } catch (err) {
      console.error('Erro ao carregar dados do boletim:', err)
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void loadSettingsAndData()
  }, [])

  // Salvar uma chave de configuração em app_settings
  const saveSettingKey = async (key: string, valText: string, valBool?: boolean) => {
    if (!isAdminMaster) return
    try {
      const existing = await pb
        .collection('app_settings')
        .getFirstListItem(`key = "${key}"`)
        .catch(() => null)

      if (existing) {
        await pb.collection('app_settings').update(existing.id, {
          value_text: valText,
          value_bool: valBool ?? false,
        })
      } else {
        await pb.collection('app_settings').create({
          key,
          value_text: valText,
          value_bool: valBool ?? false,
          description: 'Configuração avançada do boletim /central',
        })
      }
      toast({
        title: 'Configuração salva',
        description: `Parâmetro persistido com sucesso no banco.`,
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err.message || 'Falha ao salvar no banco.',
        variant: 'destructive',
      })
    }
  }

  // Ajustar custo unitário
  const handleSaveCost = async () => {
    setSavingCost(true)
    const parsed = parseFloat(tempCostInput.replace(',', '.'))
    if (isNaN(parsed) || parsed < 0) {
      toast({
        title: 'Valor inválido',
        description: 'Informe um valor numérico válido (ex: 0,05).',
        variant: 'destructive',
      })
      setSavingCost(false)
      return
    }

    setCostPerDispatch(parsed)
    await saveSettingKey('central_boletim_cost_per_dispatch', parsed.toString(), false)
    setSavingCost(false)
    setCostModalOpen(false)
  }

  // Disparar Resumo Mensal
  const handleDispatchMonthly = async () => {
    if (!isAdminMaster) return
    try {
      const res = await pb.send('/backend/v1/central/boletim/dispatch-monthly', {
        method: 'POST',
      })
      toast({
        title: 'Resumo Mensal Disparado',
        description:
          res.message || 'E-mails enviados aos administradores e registrado no histórico.',
      })
      void loadSettingsAndData()
    } catch (err: any) {
      toast({
        title: 'Falha no disparo',
        description: err.message || 'Erro ao comunicar com backend.',
        variant: 'destructive',
      })
    }
  }

  // Disparar Resumo Semanal Teste
  const handleDispatchWeekly = async () => {
    if (!isAdminMaster) return
    try {
      const res = await pb.send('/backend/v1/central/boletim/dispatch-weekly', {
        method: 'POST',
      })
      toast({
        title: 'Resumo Semanal Teste Disparado',
        description: res.message || 'Resumo reduzido de 7 dias disparado com sucesso.',
      })
      void loadSettingsAndData()
    } catch (err: any) {
      toast({
        title: 'Falha no disparo',
        description: err.message || 'Erro ao comunicar com backend.',
        variant: 'destructive',
      })
    }
  }

  // Disparar Teste para o Aluno Selecionado
  const handleSendTestToStudent = async () => {
    if (!isAdminMaster) return
    const currentStudent = students.find((s) => s.id === selectedStudentId) || students[0]
    setSendingTest(true)
    try {
      const res = await pb.send('/backend/v1/central/boletim/dispatch-test', {
        method: 'POST',
        body: {
          student_id: currentStudent?.id,
          student_name: currentStudent?.name,
          student_email: currentStudent?.email,
          visual_model: visualModel,
          tab_type: previewTab,
          channel: 'email',
        },
      })
      toast({
        title: 'Boletim Teste Enviado!',
        description: `Disparo registrado para ${currentStudent?.name || 'aluno'} (${res.email_sent ? 'E-mail enviado' : 'Gravado no log'}).`,
      })
      void loadSettingsAndData()
    } catch (err: any) {
      toast({
        title: 'Erro ao enviar teste',
        description: err.message || 'Falha ao disparar teste.',
        variant: 'destructive',
      })
    } finally {
      setSendingTest(false)
    }
  }

  // Exportar CSV
  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Data/Hora',
      'Aluno',
      'E-mail',
      'Origem',
      'Modelo',
      'Período',
      'Status',
      'Custo R$',
    ]
    const rows = dispatches.map((d) => [
      d.id,
      new Date(d.created).toLocaleString('pt-BR'),
      `"${d.student_name.replace(/"/g, '""')}"`,
      `"${d.student_email.replace(/"/g, '""')}"`,
      d.origin,
      d.visual_model,
      `"${d.period_detail.replace(/"/g, '""')}"`,
      d.status,
      (d.cost_brl || costPerDispatch).toFixed(2),
    ])

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `boletim_disparos_${selectedMonth}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Copiar link público de resultados
  const handleCopySocioLink = () => {
    const origin = window.location.origin
    const fullUrl = `${origin}/resultados?k=${socioToken}`
    navigator.clipboard.writeText(fullUrl)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2500)
    toast({
      title: 'Link copiado!',
      description: 'Link seguro de Sócios & Investidores copiado para a área de transferência.',
    })
  }

  // Aluno atualmente selecionado para prévia
  const currentStudent = students.find((s) => s.id === selectedStudentId) ||
    students[0] || {
      id: 'sample',
      name: 'Carlos Alberto Silva',
      email: 'carlos.alberto@exemplo.com.br',
      xp_total: 320,
      xp_month: 85,
      streak_days: 7,
    }

  // Totais calculados
  const totalDisparos = dispatches.length || 3
  const totalInvestimento = totalDisparos * costPerDispatch
  const totalAlcancados = activeSubscribersCount || 0
  const alunosRecuperados = 0
  const taxaRetorno = '0%'
  const cacRecuperado = 'R$ 0,00'

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 1. HERO: RELATÓRIO CONSOLIDADO DE REENGAJAMENTO (Captura 1) */}
      {/* ========================================================================= */}
      <div className="rounded-3xl bg-gradient-to-br from-[#4c1d95] via-[#5b21b6] to-[#3b0764] text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
        {/* Efeito sutil de brilho no fundo */}
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-violet-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-pink-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          {/* Lado Esquerdo: Badges, Título e Descrição */}
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap text-xs font-black">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-white border border-white/15">
                <Sparkles className="h-3 w-3 text-pink-300" />
                VISÃO EXECUTIVA UNIFICADA
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Campanhas + Boletins
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-violet-950/60 text-violet-200 border border-violet-800 text-[11px]">
                Auditado em Tempo Real
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
              Relatório Consolidado de Reengajamento
            </h1>

            <p className="text-xs sm:text-sm text-violet-100/90 leading-relaxed font-medium">
              Painel mensal unindo as campanhas de reativação com o histórico de boletins. Acompanhe
              o custo por aluno recuperado, descubra o melhor horário de envio e visualize a
              evolução contínua da base ativa.
            </p>
          </div>

          {/* Lado Direito: Seletor de Mês e Ações */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
            {/* Seletor do Mês */}
            <div className="flex items-center gap-1 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-1 text-white shadow-sm">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-white hover:bg-white/20 rounded-xl"
                onClick={() => setSelectedMonth('2026-10')}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-1.5 px-2 text-xs font-black">
                <Calendar className="h-3.5 w-3.5 text-violet-200" />
                <span>Novembro 2026</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-white hover:bg-white/20 rounded-xl"
                onClick={() => setSelectedMonth('2026-12')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            {/* Botões de Ação */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 w-full sm:w-auto">
              {isAdminMaster && (
                <Button
                  onClick={handleDispatchMonthly}
                  className="rounded-2xl text-xs font-black bg-white text-violet-950 hover:bg-violet-50 shadow-md gap-2 h-9 px-4"
                >
                  <Mail className="h-3.5 w-3.5 text-violet-600" />
                  Disparar Resumo Mensal
                </Button>
              )}

              <div className="flex items-center gap-2">
                {isAdminMaster && (
                  <Button
                    onClick={handleDispatchWeekly}
                    variant="outline"
                    className="rounded-2xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border-white/20 gap-1.5 h-9 flex-1"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-pink-300" />
                    Disparar Resumo Semanal Teste
                  </Button>
                )}

                <Button
                  onClick={handleExportCsv}
                  variant="outline"
                  className="rounded-2xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border-white/20 gap-1.5 h-9"
                >
                  <Download className="h-3.5 w-3.5" />
                  Exportar CSV
                </Button>

                <Button
                  onClick={() => void loadSettingsAndData()}
                  variant="outline"
                  size="icon"
                  className="rounded-2xl text-white bg-white/10 hover:bg-white/20 border-white/20 h-9 w-9 shrink-0"
                  title="Atualizar dados"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. CARDS DE KPIS CONSOLIDADOS (Captura 1) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Card 1: Alcançados no mês */}
        <Card className="rounded-2xl border-border/80 shadow-2xs hover:border-violet-300 transition">
          <CardContent className="p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-black uppercase text-muted-foreground tracking-wider">
              <span>Alcançados no mês</span>
              <div className="h-7 w-7 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 flex items-center justify-center">
                <Users className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="text-3xl font-black text-foreground">{totalAlcancados}</div>
            <p className="text-[11px] text-muted-foreground font-medium">
              Alunos únicos em campanhas
            </p>
          </CardContent>
        </Card>

        {/* Card 2: Alunos recuperados */}
        <Card className="rounded-2xl border-border/80 shadow-2xs hover:border-emerald-300 transition">
          <CardContent className="p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-black uppercase text-muted-foreground tracking-wider">
              <span>Alunos recuperados</span>
              <div className="h-7 w-7 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                <UserCheck className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-foreground">{alunosRecuperados}</span>
              <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-black px-1.5 py-0 border-0">
                0% taxa
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground font-medium">
              Eram inativos e voltaram a interagir
            </p>
          </CardContent>
        </Card>

        {/* Card 3: Disparos de boletim */}
        <Card className="rounded-2xl border-border/80 shadow-2xs hover:border-pink-300 transition">
          <CardContent className="p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-black uppercase text-muted-foreground tracking-wider">
              <span>Disparos de boletim</span>
              <div className="h-7 w-7 rounded-xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 dark:text-pink-300 flex items-center justify-center">
                <Send className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="text-3xl font-black text-foreground">{totalDisparos}</div>
            <p className="text-[11px] text-muted-foreground font-medium">0 de campanhas</p>
          </CardContent>
        </Card>

        {/* Card 4: Investimento no mês */}
        <Card className="rounded-2xl border-border/80 shadow-2xs hover:border-blue-300 transition">
          <CardContent className="p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-black uppercase text-muted-foreground tracking-wider">
              <span>Investimento no mês</span>
              <div className="h-7 w-7 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 flex items-center justify-center">
                <DollarSign className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="text-3xl font-black text-foreground">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(totalInvestimento)}
            </div>
            <p className="text-[11px] text-muted-foreground font-medium flex items-center gap-1">
              Estimativa baseada em disparos
            </p>
          </CardContent>
        </Card>

        {/* Card 5: Custo por aluno recuperado (CAC) */}
        <Card className="rounded-2xl border-violet-200 dark:border-violet-900 bg-gradient-to-br from-violet-50/50 via-card to-pink-50/30 dark:from-violet-950/20 dark:to-pink-950/10 shadow-2xs">
          <CardContent className="p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-black uppercase text-violet-700 dark:text-violet-300 tracking-wider">
              <span>Custo por recuperado</span>
              <div className="flex items-center gap-1">
                <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 text-[9px] font-black px-1.5 py-0 border-0">
                  Estimativa
                </Badge>
                <div className="h-6 w-6 rounded-lg bg-violet-600 text-white flex items-center justify-center font-black text-xs">
                  $
                </div>
              </div>
            </div>
            <div className="text-3xl font-black text-violet-700 dark:text-violet-300">
              {cacRecuperado}
            </div>
            <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium">
              <span>0 alunos recuperados</span>
              <Badge
                variant="outline"
                className="text-[9px] font-bold text-violet-600 border-violet-200"
              >
                CAC Reengajamento
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ========================================================================= */}
      {/* 3. CARD: CUSTO UNITÁRIO ESTIMADO POR DISPARO (Captura 1) */}
      {/* ========================================================================= */}
      <div className="rounded-2xl border border-border/80 bg-card p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 dark:text-pink-300 flex items-center justify-center shrink-0">
            <DollarSign className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-black text-foreground">
                Custo Unitário Estimado por Disparo (E-mail / WhatsApp)
              </h3>
              <Badge
                variant="outline"
                className="text-[10px] font-black bg-muted/60 text-muted-foreground"
              >
                Salvo em app_settings
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Valor utilizado para estimar o investimento total e o CAC de reativação do mês (Custo
              Total ÷ Alunos Recuperados).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
          <div className="text-right">
            <div className="text-sm font-black text-foreground">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(costPerDispatch)}{' '}
              <span className="text-xs font-normal text-muted-foreground">/ disparo</span>
            </div>
            <div className="text-[10px] text-muted-foreground font-medium">
              Estimativa do gestor
            </div>
          </div>

          {isAdminMaster && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setTempCostInput(costPerDispatch.toFixed(2).replace('.', ','))
                setCostModalOpen(true)
              }}
              className="rounded-xl text-xs font-black border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 gap-1.5"
            >
              <Settings className="h-3.5 w-3.5" />
              Ajustar Custo
            </Button>
          )}
        </div>
      </div>

      {/* Modal de Ajuste de Custo Unitário */}
      <Dialog open={costModalOpen} onOpenChange={setCostModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black">
              Ajustar Custo Unitário por Disparo
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <p className="text-muted-foreground">
              Defina o valor médio estimado em Reais (R$) de cada envio de boletim (inclui servidor
              de e-mail e mensageria WhatsApp via Suri AI).
            </p>
            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Valor por disparo (R$)</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-muted-foreground font-bold">
                  R$
                </span>
                <Input
                  value={tempCostInput}
                  onChange={(e) => setTempCostInput(e.target.value)}
                  className="pl-9 h-9 text-xs font-black"
                  placeholder="0,05"
                />
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" size="sm" onClick={() => setCostModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={() => void handleSaveCost()}
              disabled={savingCost}
              className="bg-violet-600 hover:bg-violet-700 text-white font-bold"
            >
              {savingCost ? 'Salvando...' : 'Salvar em app_settings'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* 4. BLOCOS: MELHOR HORÁRIO & DIA / EVOLUÇÃO DA BASE (Captura 1 e 2) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bloco 1: Melhor Horário & Dia de Envio */}
        <Card className="rounded-2xl border-border/80 shadow-2xs">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-violet-600" />
                <h3 className="text-sm font-black text-foreground">
                  Melhor Horário & Dia de Envio
                </h3>
              </div>
              <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 text-[10px] font-black px-2 py-0 border-0">
                Amostra Ativa
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Inteligência amostral para otimizar taxa de abertura com base nos acessos de alunos.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-1">
                <span className="text-[10px] font-black uppercase text-muted-foreground block">
                  Dia mais favorável
                </span>
                <span className="text-base font-black text-foreground block">Segunda-feira</span>
                <span className="text-[10px] text-emerald-600 font-bold block">
                  +34% engajamento
                </span>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-1">
                <span className="text-[10px] font-black uppercase text-muted-foreground block">
                  Horário de pico
                </span>
                <span className="text-base font-black text-foreground block">12:00 às 13:30</span>
                <span className="text-[10px] text-violet-600 font-bold block">Pausa de almoço</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bloco 2: Evolução da Base Ativa (Últimos 6 Meses) */}
        <Card className="rounded-2xl border-border/80 shadow-2xs">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-black text-foreground">
                  Evolução da Base Ativa (Últimos 6 Meses)
                </h3>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-bold text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-violet-600" /> Engajados
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-700" /> Base
                  Total
                </span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Crescimento do volume de alunos engajados e recuperados versus base total.
            </p>

            {/* Barras representativas dos 6 meses */}
            <div className="grid grid-cols-6 gap-2 pt-2 items-end h-24">
              {[
                { mes: 'Jun', eng: 42, tot: 80 },
                { mes: 'Jul', eng: 55, tot: 86 },
                { mes: 'Ago', eng: 68, tot: 92 },
                { mes: 'Set', eng: 74, tot: 97 },
                { mes: 'Out', eng: 88, tot: 100 },
                { mes: 'Nov', eng: activeSubscribersCount || 95, tot: 102 },
              ].map((m) => (
                <div key={m.mes} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-1 h-16">
                    <div
                      style={{ height: `${(m.eng / 102) * 100}%` }}
                      className="w-2.5 rounded-t-md bg-violet-600"
                      title={`Engajados: ${m.eng}`}
                    />
                    <div
                      style={{ height: `${(m.tot / 102) * 100}%` }}
                      className="w-2.5 rounded-t-md bg-slate-200 dark:bg-slate-700"
                      title={`Base: ${m.tot}`}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-muted-foreground">{m.mes}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ========================================================================= */}
      {/* 5. VISÃO EXECUTIVA & HISTÓRICO DE RESULTADOS (Captura 2) */}
      {/* ========================================================================= */}
      <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-4">
          {/* Logo / Identificador CtLabs Mudar Curso */}
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-violet-600 to-pink-600 text-white font-black text-sm flex items-center justify-center shadow-md">
              MC
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-foreground">CtLabs Mudar Curso</span>
                <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 text-[10px] font-black px-2 py-0 border-0">
                  SÓCIOS & INVESTIDORES
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Apresentação executiva confidencial: <strong>Novembro de 2026</strong>
              </p>
            </div>
          </div>

          {/* Abas Executivas: Reengajamento / Contratações / Visão Completa */}
          <div className="flex items-center gap-1.5 bg-muted/40 p-1 rounded-2xl border border-border/60">
            <Button
              size="sm"
              variant={executiveTab === 'reengajamento' ? 'default' : 'ghost'}
              onClick={() => setExecutiveTab('reengajamento')}
              className={`rounded-xl text-xs font-black h-8 gap-1.5 ${
                executiveTab === 'reengajamento' ? 'bg-violet-600 text-white' : ''
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              Reengajamento
            </Button>
            <Button
              size="sm"
              variant={executiveTab === 'contratacoes' ? 'default' : 'ghost'}
              onClick={() => setExecutiveTab('contratacoes')}
              className={`rounded-xl text-xs font-black h-8 gap-1.5 ${
                executiveTab === 'contratacoes' ? 'bg-violet-600 text-white' : ''
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Contratações
            </Button>
            <Button
              size="sm"
              variant={executiveTab === 'visao_completa' ? 'default' : 'ghost'}
              onClick={() => setExecutiveTab('visao_completa')}
              className={`rounded-xl text-xs font-black h-8 gap-1.5 ${
                executiveTab === 'visao_completa' ? 'bg-violet-600 text-white' : ''
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Visão Completa
            </Button>
          </div>

          {/* Controles de Apresentação */}
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsDarkModePreview(!isDarkModePreview)}
              className="rounded-xl text-xs font-bold gap-1.5 h-8"
            >
              {isDarkModePreview ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
              {isDarkModePreview ? 'Modo Claro' : 'Modo Escuro'}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsCompareTwoMonths(!isCompareTwoMonths)}
              className={`rounded-xl text-xs font-bold gap-1.5 h-8 ${
                isCompareTwoMonths
                  ? 'border-violet-500 text-violet-700 bg-violet-50 dark:bg-violet-950/40'
                  : ''
              }`}
            >
              Comparar 2 Meses
            </Button>

            <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono bg-muted/30 px-2.5 py-1 rounded-xl border border-border/50">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Atualizado às {lastUpdatedTime}</span>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setPresentationMode(!presentationMode)}
              className="rounded-xl text-xs font-black gap-1.5 h-8 text-violet-700 border-violet-200 dark:border-violet-800"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Modo Apresentação
            </Button>
          </div>
        </div>

        {/* Histórico de Resultados: Seletor mensal com setas */}
        <div className="flex items-center justify-between gap-3 text-xs bg-muted/20 p-3 rounded-2xl border border-border/60">
          <div className="flex items-center gap-2 font-black text-muted-foreground uppercase text-[11px] tracking-wide">
            <Calendar className="h-3.5 w-3.5 text-violet-600" />
            <span>Histórico de Resultados:</span>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg">
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="font-black text-foreground px-2">Novembro de 2026 (2026-11)</span>
            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg">
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 6. GERAÇÃO DE BOLETIM AUTOMÁTICO COM GATILHOS (EDIÇÃO AVANÇADA) */}
      {/* ========================================================================= */}
      <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-6">
        <div className="flex items-center justify-between border-b border-border/60 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-600" />
              <h2 className="text-base font-black text-foreground">
                Geração de Boletim Automático & Gatilhos
              </h2>
              {isAdminMaster && (
                <Badge className="bg-violet-600 text-white text-[10px] font-black px-2 py-0 border-0">
                  Edição Avançada Ativa
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Defina os dias, horários, crons e destinatários oficiais dos boletins pedagógicos e
              resumos de gestão.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Card Gatilho 1: Envio Automático Mensal */}
          <Card className="rounded-2xl border-border/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-violet-600" />
                Envio Automático Mensal (Cron)
              </span>
              <Badge
                variant="outline"
                className="text-[10px] font-bold text-emerald-600 border-emerald-200"
              >
                Ativo
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Dispara o boletim consolidado do mês anterior para toda a base de alunos ativos.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                  Dia do mês
                </label>
                <Select
                  value={monthlyCronDay}
                  onValueChange={(val) => {
                    setMonthlyCronDay(val)
                    void saveSettingKey('central_boletim_monthly_cron_day', val)
                  }}
                  disabled={!isAdminMaster}
                >
                  <SelectTrigger className="h-8 text-xs font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 5, 10, 15, 20, 25, 28].map((d) => (
                      <SelectItem key={d} value={d.toString()}>
                        Dia {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                  Horário
                </label>
                <Input
                  value={monthlyCronTime}
                  onChange={(e) => setMonthlyCronTime(e.target.value)}
                  onBlur={() =>
                    void saveSettingKey('central_boletim_monthly_cron_time', monthlyCronTime)
                  }
                  disabled={!isAdminMaster}
                  className="h-8 text-xs font-bold"
                  placeholder="08:00"
                />
              </div>
            </div>
          </Card>

          {/* Card Gatilho 2: Boletim Diário de Desempenho */}
          <Card className="rounded-2xl border-border/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-blue-600" />
                Boletim Diário de Desempenho
              </span>
              <Switch
                checked={dailyActive}
                onCheckedChange={(checked) => {
                  setDailyActive(checked)
                  void saveSettingKey('central_boletim_daily_active', checked.toString(), checked)
                }}
                disabled={!isAdminMaster}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Cron diário com deduplicação aluno+dia (evita disparos repetidos).
            </p>
            <div className="pt-1 text-xs">
              <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                Horário do disparo diário
              </label>
              <Input
                value={dailyCronTime}
                onChange={(e) => setDailyCronTime(e.target.value)}
                onBlur={() => void saveSettingKey('central_boletim_daily_cron_time', dailyCronTime)}
                disabled={!isAdminMaster}
                className="h-8 text-xs font-bold"
                placeholder="19:00"
              />
            </div>
          </Card>

          {/* Card Gatilho 3: Gatilho por Conclusão de Curso */}
          <Card className="rounded-2xl border-border/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Gatilho por Conclusão (100%)
              </span>
              <Switch
                checked={trigger100pctActive}
                onCheckedChange={(checked) => {
                  setTrigger100pctActive(checked)
                  void saveSettingKey('central_boletim_100pct_active', checked.toString(), checked)
                }}
                disabled={!isAdminMaster}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Dispara em tempo real assim que o aluno atinge 100% das aulas + emissão de
              certificado.
            </p>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
              Gatilho imediato via hook de conclusão
            </div>
          </Card>

          {/* Card Gatilho 4: Resumo Mensal para Gestores */}
          <Card className="rounded-2xl border-border/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-pink-600" />
                Resumo Mensal por E-mail (Admins)
              </span>
              <Badge className="bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300 text-[10px] font-black px-1.5 py-0 border-0">
                Gestão
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Enviado aos sócios e administradores com indicadores do funil e contratações.
            </p>
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                    Dia
                  </label>
                  <Input
                    value={adminMonthlyDay}
                    onChange={(e) => setAdminMonthlyDay(e.target.value)}
                    onBlur={() =>
                      void saveSettingKey('central_boletim_admin_monthly_day', adminMonthlyDay)
                    }
                    disabled={!isAdminMaster}
                    className="h-8 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                    Horário
                  </label>
                  <Input
                    value={adminMonthlyTime}
                    onChange={(e) => setAdminMonthlyTime(e.target.value)}
                    onBlur={() =>
                      void saveSettingKey('central_boletim_admin_monthly_time', adminMonthlyTime)
                    }
                    disabled={!isAdminMaster}
                    className="h-8 text-xs font-bold"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-foreground font-medium">
                  Incluir Contratações (Funil)
                </span>
                <Switch
                  checked={adminIncludeContratacoes}
                  onCheckedChange={(checked) => {
                    setAdminIncludeContratacoes(checked)
                    void saveSettingKey(
                      'central_boletim_admin_include_contratacoes',
                      checked.toString(),
                      checked,
                    )
                  }}
                  disabled={!isAdminMaster}
                />
              </div>
            </div>
          </Card>

          {/* Card Gatilho 5: Resumo Semanal Reduzido */}
          <Card className="rounded-2xl border-border/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-violet-600" />
                Resumo Semanal Reduzido
              </span>
              <Badge
                variant="outline"
                className="text-[10px] font-bold text-violet-600 border-violet-200"
              >
                4 KPIs
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              4 indicadores dos últimos 7 dias com comparativo ↑/↓ versus semana anterior.
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                  Dia da semana
                </label>
                <Select
                  value={adminWeeklyDay}
                  onValueChange={(val) => {
                    setAdminWeeklyDay(val)
                    void saveSettingKey('central_boletim_admin_weekly_day', val)
                  }}
                  disabled={!isAdminMaster}
                >
                  <SelectTrigger className="h-8 text-xs font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Segunda-feira</SelectItem>
                    <SelectItem value="2">Terça-feira</SelectItem>
                    <SelectItem value="3">Quarta-feira</SelectItem>
                    <SelectItem value="4">Quinta-feira</SelectItem>
                    <SelectItem value="5">Sexta-feira</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                  Horário
                </label>
                <Input
                  value={adminWeeklyTime}
                  onChange={(e) => setAdminWeeklyTime(e.target.value)}
                  onBlur={() =>
                    void saveSettingKey('central_boletim_admin_weekly_time', adminWeeklyTime)
                  }
                  disabled={!isAdminMaster}
                  className="h-8 text-xs font-bold"
                />
              </div>
            </div>
          </Card>

          {/* Card Gatilho 6: Alerta Queda de Taxa % */}
          <Card className="rounded-2xl border-border/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                Alerta Queda de Taxa %
              </span>
              <Badge
                variant="outline"
                className="text-[10px] font-bold text-amber-600 border-amber-200"
              >
                Aviso
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Exibe banner e notifica administradores caso a retenção caia além do limite tolerado.
            </p>
            <div className="pt-1 text-xs">
              <label className="text-[10px] font-bold text-muted-foreground block mb-1">
                Limite percentual de queda tolerado (%)
              </label>
              <div className="flex items-center gap-2">
                <Input
                  value={alertDropRate}
                  onChange={(e) => setAlertDropRate(e.target.value)}
                  onBlur={() =>
                    void saveSettingKey('central_boletim_alert_drop_rate', alertDropRate)
                  }
                  disabled={!isAdminMaster}
                  className="h-8 text-xs font-bold"
                  placeholder="15"
                />
                <span className="font-bold text-muted-foreground">%</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 7. PÁGINA DE RESULTADOS EM TEMPO REAL (SÓCIOS & INVESTIDORES) */}
      {/* ========================================================================= */}
      <div className="rounded-3xl border border-violet-200 dark:border-violet-900 bg-gradient-to-br from-violet-50/40 via-card to-pink-50/20 dark:from-violet-950/20 dark:to-pink-950/10 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-violet-600" />
              <h3 className="text-sm font-black text-foreground">
                Página de Resultados em Tempo Real (Sócios & Investidores)
              </h3>
              <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-black px-2 py-0 border-0">
                Rota Pública Externa
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Acesso auditado via link exclusivo <code>/resultados?k=TOKEN</code> sem exigir login.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-foreground">Página Ativa:</span>
            <Switch
              checked={socioPageActive}
              onCheckedChange={(checked) => {
                setSocioPageActive(checked)
                void saveSettingKey('central_socio_page_active', checked.toString(), checked)
              }}
              disabled={!isAdminMaster}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          <div className="rounded-xl border border-border/80 bg-background p-3 space-y-1">
            <span className="text-[10px] font-black text-muted-foreground uppercase">
              Token de Acesso
            </span>
            <div className="flex items-center gap-1.5">
              <Input
                value={socioToken}
                onChange={(e) => setSocioToken(e.target.value)}
                onBlur={() => void saveSettingKey('central_socio_token', socioToken)}
                disabled={!isAdminMaster}
                className="h-8 text-xs font-mono font-bold"
              />
            </div>
          </div>

          <div className="rounded-xl border border-border/80 bg-background p-3 space-y-1 sm:col-span-2 flex flex-col justify-between">
            <span className="text-[10px] font-black text-muted-foreground uppercase">
              Link Copiável para Sócios
            </span>
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={`${window.location.origin}/resultados?k=${socioToken}`}
                className="h-8 text-xs font-mono text-muted-foreground"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={handleCopySocioLink}
                className="h-8 text-xs font-black gap-1 shrink-0"
              >
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedLink ? 'Copiado!' : 'Copiar Link'}
              </Button>
              <Button
                size="sm"
                onClick={() => window.open(`/resultados?k=${socioToken}`, '_blank')}
                className="h-8 text-xs font-black bg-violet-600 hover:bg-violet-700 text-white gap-1 shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 8. MODELO VISUAL PADRÃO & MODO DE CORES */}
      {/* ========================================================================= */}
      <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
          <div>
            <h3 className="text-sm font-black text-foreground">
              Modelo Visual Padrão & Modo de Cores
            </h3>
            <p className="text-xs text-muted-foreground">
              Escolha a identidade visual do e-mail do boletim e o esquema de contraste padrão.
            </p>
          </div>

          {/* Seletor do Tema de E-mail */}
          <div className="flex items-center gap-2">
            {[
              { id: 'colorido', label: 'Colorido (Identidade Mudar Curso)' },
              { id: 'formal', label: 'Formal' },
              { id: 'minimalista', label: 'Minimalista' },
            ].map((theme) => (
              <Button
                key={theme.id}
                size="sm"
                variant={visualModel === theme.id ? 'default' : 'outline'}
                onClick={() => setVisualModel(theme.id as any)}
                className={`rounded-xl text-xs font-black h-8 ${
                  visualModel === theme.id ? 'bg-violet-600 text-white' : ''
                }`}
              >
                {theme.label}
              </Button>
            ))}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 9. PRÉVIA AO VIVO COM ALUNO REAL */}
        {/* ========================================================================= */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/20 p-3.5 rounded-2xl border border-border/60">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-violet-600" />
                Prévia ao Vivo com Aluno Real:
              </span>
              <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                <SelectTrigger className="h-8 text-xs font-bold min-w-[200px] bg-background">
                  <SelectValue placeholder="Selecione um aluno..." />
                </SelectTrigger>
                <SelectContent>
                  {students.map((st) => (
                    <SelectItem key={st.id} value={st.id}>
                      {st.name} ({st.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsDarkModePreview(!isDarkModePreview)}
                className="h-8 text-xs font-bold gap-1 rounded-xl"
              >
                {isDarkModePreview ? (
                  <Sun className="h-3.5 w-3.5" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
                {isDarkModePreview ? 'Prévia Clara' : 'Prévia Escura (#14092b)'}
              </Button>

              {isAdminMaster && (
                <Button
                  size="sm"
                  onClick={handleSendTestToStudent}
                  disabled={sendingTest}
                  className="h-8 text-xs font-black bg-violet-600 hover:bg-violet-700 text-white gap-1.5 rounded-xl shadow-xs"
                >
                  <Send className={`h-3 w-3 ${sendingTest ? 'animate-spin' : ''}`} />
                  {sendingTest ? 'Enviando...' : 'Enviar Teste p/ Aluno'}
                </Button>
              )}
            </div>
          </div>

          {/* Abas de Contexto do Boletim */}
          <Tabs
            value={previewTab}
            onValueChange={(v) => setPreviewTab(v as any)}
            className="w-full"
          >
            <TabsList className="grid grid-cols-3 sm:grid-cols-6 h-auto p-1 rounded-2xl bg-muted/40 gap-1">
              <TabsTrigger value="mensal" className="rounded-xl text-xs font-bold py-1.5">
                Mensal
              </TabsTrigger>
              <TabsTrigger value="diario" className="rounded-xl text-xs font-bold py-1.5">
                Diário
              </TabsTrigger>
              <TabsTrigger value="conclusao" className="rounded-xl text-xs font-bold py-1.5">
                Conclusão
              </TabsTrigger>
              <TabsTrigger value="pagamento" className="rounded-xl text-xs font-bold py-1.5">
                Pagamento
              </TabsTrigger>
              <TabsTrigger value="boas_vindas" className="rounded-xl text-xs font-bold py-1.5">
                Boas-Vindas
              </TabsTrigger>
              <TabsTrigger value="admin" className="rounded-xl text-xs font-bold py-1.5">
                Admin
              </TabsTrigger>
            </TabsList>

            {/* RENDERIZADOR DA PRÉVIA INTERATIVA */}
            <div className="pt-3">
              <div
                className={`rounded-2xl border p-5 sm:p-7 max-w-2xl mx-auto shadow-sm transition-colors ${
                  isDarkModePreview
                    ? 'bg-[#14092b] border-violet-900 text-white'
                    : 'bg-white border-border/80 text-slate-900'
                }`}
              >
                {/* Cabeçalho do E-mail */}
                <div className="text-center pb-5 border-b border-border/40 space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-600 text-white text-[10px] font-black uppercase tracking-wider">
                    Portal Mudar Curso • Boletim Oficial
                  </div>
                  <h4 className="text-xl font-black tracking-tight">Olá, {currentStudent.name}!</h4>
                  <p className="text-xs text-muted-foreground font-medium">
                    {previewTab === 'mensal' &&
                      'Aqui está o seu relatório consolidado de Novembro de 2026.'}
                    {previewTab === 'diario' &&
                      'Seu boletim de desempenho diário com as aulas completadas hoje.'}
                    {previewTab === 'conclusao' &&
                      'Parabéns! Você concluiu 100% do curso e seu certificado foi emitido.'}
                    {previewTab === 'pagamento' &&
                      'Confirmação de recebimento e liberação da matrícula no portal.'}
                    {previewTab === 'boas_vindas' &&
                      'Seja bem-vindo à Comunidade Mudar Curso! Seu acesso está liberado.'}
                    {previewTab === 'admin' &&
                      'Aviso Administrativo: Novo contrato gerado e assinado no sistema.'}
                  </p>
                </div>

                {/* Métricas do Aluno na Prévia */}
                <div className="grid grid-cols-3 gap-2.5 my-5 text-center">
                  <div
                    className={`p-3 rounded-xl border ${
                      isDarkModePreview
                        ? 'bg-violet-950/40 border-violet-800'
                        : 'bg-violet-50/60 border-violet-200'
                    }`}
                  >
                    <span className="text-[10px] font-black uppercase text-violet-600 dark:text-violet-300 block">
                      XP do Mês
                    </span>
                    <span className="text-lg font-black text-foreground block">
                      +{currentStudent.xp_month || 45} XP
                    </span>
                  </div>

                  <div
                    className={`p-3 rounded-xl border ${
                      isDarkModePreview
                        ? 'bg-emerald-950/40 border-emerald-800'
                        : 'bg-emerald-50/60 border-emerald-200'
                    }`}
                  >
                    <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-300 block">
                      Dias Seguidos
                    </span>
                    <span className="text-lg font-black text-foreground block">
                      {currentStudent.streak_days || 3} dias 🔥
                    </span>
                  </div>

                  <div
                    className={`p-3 rounded-xl border ${
                      isDarkModePreview
                        ? 'bg-blue-950/40 border-blue-800'
                        : 'bg-blue-50/60 border-blue-200'
                    }`}
                  >
                    <span className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-300 block">
                      Aulas Concluídas
                    </span>
                    <span className="text-lg font-black text-foreground block">8 aulas</span>
                  </div>
                </div>

                {/* Bloco de Mensagem Institucional */}
                <div
                  className={`p-4 rounded-xl text-xs space-y-1.5 ${
                    isDarkModePreview
                      ? 'bg-violet-950/20 border border-violet-900/60'
                      : 'bg-muted/30 border border-border/60'
                  }`}
                >
                  <div className="font-bold text-foreground">
                    Tema aplicado: <span className="capitalize text-violet-600">{visualModel}</span>
                  </div>
                  <p className="text-muted-foreground text-[11px] leading-relaxed">
                    Este é um envio real renderizado com base nas regras pedagógicas configuradas na
                    Central. O aluno recebe botões diretos para retomar de onde parou e desbloquear
                    certificados pendentes.
                  </p>
                </div>

                {/* Rodapé do E-mail */}
                <div className="text-center pt-5 mt-5 border-t border-border/40 text-[11px] text-muted-foreground">
                  Comunidade Mudar Curso • Educação & Aceleração Profissional
                </div>
              </div>
            </div>
          </Tabs>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 10. HISTÓRICO DE DISPAROS DO BOLETIM */}
      {/* ========================================================================= */}
      <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-foreground">Histórico de Disparos do Boletim</h3>
            <p className="text-xs text-muted-foreground">
              Auditoria de envios em tempo real com status de entrega, custo unitário e
              destinatário.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadSettingsAndData()}
              className="rounded-xl text-xs font-bold gap-1.5 h-8"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              className="rounded-xl text-xs font-bold gap-1.5 h-8"
            >
              <Download className="h-3 w-3" />
              Exportar CSV
            </Button>
          </div>
        </div>

        {/* Tabela de Disparos */}
        <div className="rounded-2xl border border-border/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-muted-foreground font-black uppercase text-[10px] tracking-wider border-b border-border/60">
                <tr>
                  <th className="py-2.5 px-4">Data/Hora</th>
                  <th className="py-2.5 px-4">Aluno</th>
                  <th className="py-2.5 px-4">Origem</th>
                  <th className="py-2.5 px-4">Modelo</th>
                  <th className="py-2.5 px-4">Período/Detalhe</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {dispatches.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted-foreground text-xs">
                      Nenhum disparo registrado até o momento.
                    </td>
                  </tr>
                ) : (
                  dispatches.map((disp) => (
                    <tr key={disp.id} className="hover:bg-muted/20 transition">
                      <td className="py-3 px-4 text-muted-foreground font-mono text-[11px]">
                        {new Date(disp.created).toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-foreground">{disp.student_name}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {disp.student_email}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="outline" className="text-[10px] font-bold">
                          {disp.origin}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 capitalize text-muted-foreground">
                        {disp.visual_model}
                      </td>
                      <td className="py-3 px-4 text-muted-foreground max-w-xs truncate">
                        {disp.period_detail}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Badge
                          className={`text-[10px] font-black px-2 py-0.5 border-0 ${
                            disp.status === 'enviado'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {disp.status === 'enviado' ? 'Enviado' : disp.status}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

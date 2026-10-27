import React, { useState, useEffect } from 'react'
import {
  Bell,
  Mail,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  Search,
  Filter,
  ShieldAlert,
  Smartphone,
  ExternalLink,
  Flame,
  Award,
  BookOpen,
  UserCheck,
  ShoppingCart,
  DollarSign,
  MessageSquare,
  Target,
  Tag,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { canAccessAdvancedEdition } from '@/lib/roles'
import {
  getNotificationsOverview,
  dispatchNotificationTest,
  listNotificationLogs,
  type NotificationLogItem,
  type NotificationOverviewResponse,
} from '@/services/notificationDispatcherService'
import {
  getUserNotificationPrefs,
  saveUserNotificationPrefs,
  type UserNotificationPrefs,
} from '@/services/userNotificationPrefsService'

const TRANSACTIONAL_EVENTS = [
  {
    key: 'notify_enrollment_welcome' as const,
    label: 'Boas-vindas à Matrícula',
    description: 'Disparado assim que a matrícula é confirmada para o aluno',
    icon: UserCheck,
    tag: 'Aluno & Início',
  },
  {
    key: 'notify_lesson_completed' as const,
    label: 'Conclusão de Aula',
    description: 'Enviado após finalizar uma aula na sala de aula interativa',
    icon: BookOpen,
    tag: 'Engajamento',
  },
  {
    key: 'notify_certificate_issued' as const,
    label: 'Emissão de Certificado',
    description: 'Notifica o aluno e envia o link direto do certificado oficial',
    icon: Award,
    tag: 'Conquista',
  },
  {
    key: 'notify_abandoned_cart' as const,
    label: 'Recuperação de Carrinho',
    description: 'Lembrete automático para quem iniciou checkout mas não pagou',
    icon: ShoppingCart,
    tag: 'Comercial',
  },
  {
    key: 'notify_group_posts' as const,
    label: 'Novidades & Posts dos Grupos',
    description: 'Avisos de interações relevantes, menções e tópicos no feed',
    icon: MessageSquare,
    tag: 'Comunidade',
  },
  {
    key: 'notify_admin_sales' as const,
    label: 'Alerta de Novas Vendas (Admin)',
    description: 'Notificação instantânea para os administradores ao confirmar pagamento',
    icon: DollarSign,
    tag: 'Operação',
  },
  {
    key: 'ritmo_vendas_baixo' as const,
    label: 'Ritmo de Vendas vs. Meta Mensal',
    description:
      'Compara receita confirmada acumulada com a meta de sales_goals (alerta < 80% dia 15 ou < 70% dia 20)',
    icon: Target,
    tag: 'Vendas',
  },
  {
    key: 'checkout_abandonado_4h' as const,
    label: 'Checkout Abandonado há +4h',
    description:
      'Checkouts iniciados sem confirmação de pagamento após 4 horas com lista de reengajamento',
    icon: ShoppingCart,
    tag: 'Vendas',
  },
  {
    key: 'cupom_donna10_alto_uso' as const,
    label: 'Uso Excessivo do Cupom DONNA10',
    description: 'Alerta quando o cupom exclusivo DONNA10 ultrapassar 50 usos no mês corrente',
    icon: Tag,
    tag: 'Vendas',
  },
]

export function AdminNotificationsTab() {
  const { user } = useAuth()
  const isMaster = canAccessAdvancedEdition(user)

  // Overview KPIs & Canais
  const [loadingOverview, setLoadingOverview] = useState(true)
  const [overview, setOverview] = useState<NotificationOverviewResponse | null>(null)

  // Preferências
  const [loadingPrefs, setLoadingPrefs] = useState(true)
  const [savingPrefs, setSavingPrefs] = useState(false)
  const [prefs, setPrefs] = useState<UserNotificationPrefs | null>(null)

  // Disparo de Teste
  const [testChannel, setTestChannel] = useState<'portal' | 'push' | 'email' | 'whatsapp'>('portal')
  const [testEvent, setTestEvent] = useState('notify_lesson_completed')
  const [testTitle, setTestTitle] = useState('Parabéns pela dedicação!')
  const [testMessage, setTestMessage] = useState(
    'Você acaba de concluir mais uma etapa rumo à sua aprovação. Acesse o portal para ver suas conquistas!',
  )
  const [testEmail, setTestEmail] = useState(user?.email || '')
  const [testPhone, setTestPhone] = useState(user?.phone || '')
  const [sendingTest, setSendingTest] = useState(false)
  const [lastTestOutcome, setLastTestOutcome] = useState<any>(null)

  // Logs
  const [logs, setLogs] = useState<NotificationLogItem[]>([])
  const [loadingLogs, setLoadingLogs] = useState(true)
  const [totalLogs, setTotalLogs] = useState(0)
  const [filterChannel, setFilterChannel] = useState<string>('todos')
  const [filterStatus, setFilterStatus] = useState<string>('todos')
  const [searchQuery, setSearchQuery] = useState('')
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null)

  useEffect(() => {
    void loadAllData()
  }, [])

  useEffect(() => {
    void loadLogs()
  }, [filterChannel, filterStatus])

  async function loadAllData() {
    await Promise.all([loadOverview(), loadPrefs(), loadLogs()])
  }

  async function loadOverview() {
    setLoadingOverview(true)
    try {
      const data = await getNotificationsOverview()
      setOverview(data)
    } catch {
      // Ignora erro
    } finally {
      setLoadingOverview(false)
    }
  }

  async function loadPrefs() {
    if (!user?.id) return
    setLoadingPrefs(true)
    try {
      const p = await getUserNotificationPrefs(user.id)
      setPrefs(p)
    } catch {
      // Fallback
    } finally {
      setLoadingPrefs(false)
    }
  }

  async function loadLogs() {
    setLoadingLogs(true)
    try {
      const res = await listNotificationLogs({
        page: 1,
        perPage: 50,
        channel: filterChannel,
        status: filterStatus,
        search: searchQuery,
      })
      setLogs(res.items)
      setTotalLogs(res.totalItems)
    } catch {
      // Ignora erro
    } finally {
      setLoadingLogs(false)
    }
  }

  async function handleTogglePref(key: keyof UserNotificationPrefs, val: boolean) {
    if (!prefs) return
    const updated = { ...prefs, [key]: val }
    setPrefs(updated)
    setSavingPrefs(true)
    try {
      await saveUserNotificationPrefs({ [key]: val })
      toast.success('Preferência de notificação atualizada!')
    } catch {
      toast.error('Erro ao salvar preferência.')
    } finally {
      setSavingPrefs(false)
    }
  }

  async function handleSendTest() {
    setSendingTest(true)
    setLastTestOutcome(null)
    try {
      const res = await dispatchNotificationTest({
        user_id: user?.id,
        event_type: testEvent,
        title: testTitle,
        message: testMessage,
        test_channel: testChannel,
        test_email: testEmail,
        test_phone: testPhone,
        test_name: user?.name || 'Admin Master',
      })
      setLastTestOutcome(res.outcome || res)
      toast.success(res.message || 'Disparo de teste concluído!')
      void loadOverview()
      void loadLogs()
    } catch (err: any) {
      toast.error(err?.message || 'Falha ao disparar notificação de teste.')
    } finally {
      setSendingTest(false)
    }
  }

  function copyLogSnippet(log: NotificationLogItem) {
    const text = `Log ID: ${log.id}\nCanal: ${log.channel}\nEvento: ${log.event_type}\nDestinatário: ${log.recipient_masked}\nStatus: ${log.status} (${log.status_code || ''})\nTítulo: ${log.title || ''}\nMensagem: ${log.message_snippet || ''}\nErro: ${log.error_message || 'Nenhum'}`
    void navigator.clipboard.writeText(text)
    setCopiedLogId(log.id)
    toast.success('Detalhes do log copiados!')
    setTimeout(() => setCopiedLogId(null), 2500)
  }

  if (!isMaster) {
    return (
      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardContent className="p-8 text-center space-y-3">
          <ShieldAlert className="h-12 w-12 text-amber-500 mx-auto" />
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            Acesso Restrito ao Admin Master
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            A central avançada de notificações multicanal (Portal, E-mail Marketing, WhatsApp Suri
            AI e CRM) está disponível exclusivamente para a governança master do portal.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-violet-900/40 via-purple-900/30 to-indigo-950/40 border border-violet-500/20 backdrop-blur-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl md:text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Bell className="h-6 w-6 text-violet-400 animate-pulse" />
              Central de Notificações Multicanal
            </h2>
            <Badge className="bg-violet-600/20 text-violet-300 border-violet-500/30 text-[10px] font-black uppercase tracking-wider">
              Exclusivo Admin Master
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300">
            Orquestração unificada de mensagens via Portal Comunidade, E-mail Marketing, WhatsApp
            (Suri AI) e Webhooks CRM com proteção estrita de PII.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadAllData()}
          disabled={loadingOverview}
          className="border-violet-500/30 hover:bg-violet-500/10 text-xs font-bold gap-2 shrink-0 self-start md:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
          Atualizar Dados
        </Button>
      </div>

      {/* KPIs do Dia */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-border/60 bg-card/60 backdrop-blur-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                Total Hoje
              </p>
              <p className="text-2xl font-black tracking-tight text-foreground">
                {overview?.kpis.total_today ?? 0}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-between p-2.5">
              <Bell className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-emerald-500/20 bg-emerald-500/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                Sucessos
              </p>
              <p className="text-2xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">
                {overview?.kpis.success ?? 0}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-500/20 bg-amber-500/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                Pulados / Regras
              </p>
              <p className="text-2xl font-black tracking-tight text-amber-600 dark:text-amber-400">
                {overview?.kpis.skipped ?? 0}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-rose-500/20 bg-rose-500/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                Erros / Falhas
              </p>
              <p className="text-2xl font-black tracking-tight text-rose-600 dark:text-rose-400">
                {overview?.kpis.error ?? 0}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
              <XCircle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Painel de Status WhatsApp Suri & Janela de 24h */}
      <Card className="border-border/60 bg-gradient-to-br from-violet-950/20 via-background to-emerald-950/20">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-sm md:text-base font-bold flex items-center gap-2">
                  Status do Canal WhatsApp (Suri AI)
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-black uppercase ${
                      overview?.channels.whatsapp.active
                        ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                    }`}
                  >
                    {overview?.channels.whatsapp.active
                      ? 'Conectado & Ativo'
                      : 'Não Configurado / Gate Fechado'}
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">
                  Disparos oficiais operam exclusivamente via Webhook Customizado da Suri.
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border/50 text-xs space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-foreground">
                  Regra da Janela de 24 Horas do WhatsApp:
                </p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Pelas políticas da Meta/WhatsApp, mensagens de texto livre só são entregues se o
                  aluno enviou uma mensagem para o número da instituição nas últimas 24 horas. Se a
                  janela estiver fechada, o aluno precisa mandar qualquer mensagem ao número oficial
                  para reabrir, ou você deve utilizar um template pré-aprovado na Meta via fluxo da
                  Suri.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg border border-border/40 bg-card/30">
              <span className="text-muted-foreground text-[11px] block">
                Caminho de Integração:
              </span>
              <span className="font-mono text-[11px] text-foreground font-semibold">
                Suri Webhook Customizado (/flow/hook)
              </span>
            </div>
            <div className="p-3 rounded-lg border border-border/40 bg-card/30">
              <span className="text-muted-foreground text-[11px] block">Webhook no Servidor:</span>
              <span className="font-mono text-[11px] text-foreground font-semibold">
                {overview?.channels.whatsapp.custom_webhook_url || 'Pendente'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status dos Canais Globais */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* Portal */}{' '}
        <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 shrink-0">
            <Bell className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-foreground">Canal Portal (In-App)</p>
              <Badge
                variant="outline"
                className="text-[10px] bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
              >
                Ativo
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Dispara notificações em tempo real no sino e central do aluno via coleção
              `notifications`.
            </p>
          </div>
        </div>
        {/* Push */}
        <div className="p-4 rounded-xl border border-border/60 bg-card/60 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-pink-500/10 text-pink-500 shrink-0">
            <Smartphone className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-foreground">Web Push (Navegador)</p>
              <Badge
                variant="outline"
                className="text-[10px] bg-pink-500/15 text-pink-500 border-pink-500/30"
              >
                Ativo ({overview?.channels.push?.subscribers_count ?? 0})
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Service Worker e Notification API com VAPID para desktop e celulares.
            </p>
          </div>
        </div>
        {/* E-mail */}{' '}
        <div className="p-4 rounded-xl border border-border/60 bg-card/60 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500 shrink-0">
            <Mail className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-foreground">E-mail Marketing</p>
              <Badge
                variant="outline"
                className={`text-[10px] ${
                  overview?.channels.email.active
                    ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                }`}
              >
                {overview?.channels.email.active ? 'Configurado' : 'Aguardando Webhook'}
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Integração ativa com Brevo / Mailchimp ou Webhook transacional em app_settings.
            </p>
          </div>
        </div>
        {/* WhatsApp Suri */}
        <div className="p-4 rounded-xl border border-border/60 bg-card/60 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 shrink-0">
            <Smartphone className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-foreground">WhatsApp (Suri AI)</p>
              <Badge
                variant="outline"
                className={`text-[10px] ${
                  overview?.channels.whatsapp.active
                    ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                }`}
              >
                {overview?.channels.whatsapp.active
                  ? 'Ativo (Webhook)'
                  : overview?.channels.whatsapp.custom_webhook_url === 'Configurado'
                    ? 'Gate Off'
                    : 'Webhook Pendente'}
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Envio real restrito ao Webhook Customizado do portal Suri
              (extra_config.custom_webhook_url).
            </p>
          </div>
        </div>
      </div>

      {/* Tabs principais da tela */}
      <Tabs defaultValue="toggles" className="w-full space-y-4">
        <TabsList className="bg-muted/60 p-1 rounded-xl w-full sm:w-auto grid grid-cols-3">
          <TabsTrigger value="toggles" className="text-xs font-bold rounded-lg">
            Configuração de Eventos
          </TabsTrigger>
          <TabsTrigger value="test" className="text-xs font-bold rounded-lg">
            Disparo de Teste
          </TabsTrigger>
          <TabsTrigger value="logs" className="text-xs font-bold rounded-lg">
            Histórico de Logs ({totalLogs})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: TOGGLES POR CANAL & EVENTO */}
        <TabsContent value="toggles" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Flame className="h-4 w-4 text-violet-500" />
                Canais Mestres Ativos
              </CardTitle>
              <CardDescription className="text-xs">
                Controle global dos canais de saída para testes e preferências desta conta master.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-muted/30 border border-border/50">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-foreground">Canal Portal</p>
                    <p className="text-[11px] text-muted-foreground">Sino & In-App</p>
                  </div>
                  <Switch
                    checked={prefs?.channel_portal ?? true}
                    onCheckedChange={(val) => void handleTogglePref('channel_portal', val)}
                    disabled={savingPrefs || loadingPrefs}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 border-t sm:border-t-0 sm:border-l border-border/40 pt-3 sm:pt-0 sm:pl-4">
                  <div>
                    <p className="text-xs font-bold text-foreground">Canal Push</p>
                    <p className="text-[11px] text-muted-foreground">Web Push Navegador</p>
                  </div>
                  <Switch
                    checked={prefs?.channel_push ?? true}
                    onCheckedChange={(val) => void handleTogglePref('channel_push', val)}
                    disabled={savingPrefs || loadingPrefs}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 border-t sm:border-t-0 sm:border-l border-border/40 pt-3 sm:pt-0 sm:pl-4">
                  <div>
                    <p className="text-xs font-bold text-foreground">Canal E-mail</p>
                    <p className="text-[11px] text-muted-foreground">Transacionais</p>
                  </div>
                  <Switch
                    checked={prefs?.channel_email ?? true}
                    onCheckedChange={(val) => void handleTogglePref('channel_email', val)}
                    disabled={savingPrefs || loadingPrefs}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 border-t sm:border-t-0 sm:border-l border-border/40 pt-3 sm:pt-0 sm:pl-4">
                  <div>
                    <p className="text-xs font-bold text-foreground">Canal WhatsApp</p>
                    <p className="text-[11px] text-muted-foreground">Suri AI Custom Webhook</p>
                  </div>
                  <Switch
                    checked={prefs?.channel_whatsapp ?? true}
                    onCheckedChange={(val) => void handleTogglePref('channel_whatsapp', val)}
                    disabled={savingPrefs || loadingPrefs}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 6 Eventos Transacionais */}
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold">
                Eventos Transacionais da Jornada
              </CardTitle>
              <CardDescription className="text-xs">
                Gatilhos automatizados que alimentam a régua de comunicação e os canais ativos.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {TRANSACTIONAL_EVENTS.map((ev) => {
                const IconComponent = ev.icon
                const isEnabled = prefs ? (prefs[ev.key] ?? true) : true
                return (
                  <div
                    key={ev.key}
                    className="p-3.5 rounded-xl border border-border/60 bg-card/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-violet-500/30 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-violet-500/10 text-violet-500 shrink-0 mt-0.5 sm:mt-0">
                        <IconComponent className="h-4 w-4" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-foreground">{ev.label}</p>
                          <Badge variant="secondary" className="text-[9px] py-0 px-1.5 font-bold">
                            {ev.tag}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground">{ev.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      <span className="text-[11px] font-bold text-muted-foreground">
                        {isEnabled ? 'Ativo' : 'Pausado'}
                      </span>
                      <Switch
                        checked={isEnabled}
                        onCheckedChange={(val) => void handleTogglePref(ev.key, val)}
                        disabled={savingPrefs || loadingPrefs}
                      />
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: DISPARO DE TESTE */}
        <TabsContent value="test" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Send className="h-4 w-4 text-violet-500" />
                Disparo de Notificação de Teste
              </CardTitle>
              <CardDescription className="text-xs">
                Valida a entrega real e grava o resultado imediato em `notification_logs` com
                mascaramento de PII.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Canal de Destino</label>
                  <Select value={testChannel} onValueChange={(val: any) => setTestChannel(val)}>
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder="Selecione o canal" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="portal">Portal da Comunidade (In-App)</SelectItem>
                      <SelectItem value="push">Notificação Push no Navegador</SelectItem>
                      <SelectItem value="email">E-mail Marketing (Brevo / Webhook)</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp (Suri AI Webhook)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Tipo de Evento</label>
                  <Select value={testEvent} onValueChange={setTestEvent}>
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder="Selecione o evento" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="notify_enrollment_welcome">
                        Boas-vindas à Matrícula
                      </SelectItem>
                      <SelectItem value="notify_lesson_completed">Conclusão de Aula</SelectItem>
                      <SelectItem value="notify_certificate_issued">
                        Emissão de Certificado
                      </SelectItem>
                      <SelectItem value="notify_abandoned_cart">Recuperação de Carrinho</SelectItem>
                      <SelectItem value="notify_group_posts">Novidades dos Grupos</SelectItem>
                      <SelectItem value="notify_admin_sales">Alerta de Nova Venda</SelectItem>
                      <SelectItem value="ritmo_vendas_baixo">
                        Alerta: Ritmo de Vendas vs. Meta
                      </SelectItem>
                      <SelectItem value="checkout_abandonado_4h">
                        Alerta: Checkout Abandonado (+4h)
                      </SelectItem>
                      <SelectItem value="cupom_donna10_alto_uso">
                        Alerta: Cupom DONNA10 Acima do Esperado
                      </SelectItem>
                      <SelectItem value="teste_manual">Teste Manual Genérico</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {testChannel === 'email' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">
                    E-mail de Destino (para teste)
                  </label>
                  <Input
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="seu.email@exemplo.com"
                    className="text-xs"
                  />
                </div>
              )}

              {testChannel === 'whatsapp' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">
                    WhatsApp de Destino (com DDD)
                  </label>
                  <Input
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="6992680811"
                    className="text-xs"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    O número será devidamente mascarado nos logs (+55 69 ***-811).
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Título / Assunto</label>
                <Input
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  placeholder="Título da notificação"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Corpo da Mensagem</label>
                <textarea
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  rows={3}
                  placeholder="Mensagem da notificação..."
                  className="w-full text-xs rounded-md border border-input bg-transparent px-3 py-2 shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <Button
                onClick={() => void handleSendTest()}
                disabled={sendingTest || !testTitle.trim()}
                className="w-full sm:w-auto text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white gap-2"
              >
                <Send className={`h-3.5 w-3.5 ${sendingTest ? 'animate-spin' : ''}`} />
                {sendingTest ? 'Disparando Notificação...' : 'Enviar Notificação de Teste'}
              </Button>

              {/* Resultado do Teste */}
              {lastTestOutcome && (
                <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-2 mt-4">
                  <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Resultado do Último Disparo
                  </p>
                  <pre className="text-[11px] p-2.5 rounded-lg bg-black/60 text-emerald-400 overflow-x-auto font-mono">
                    {JSON.stringify(lastTestOutcome, null, 2)}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: HISTÓRICO DE LOGS */}
        <TabsContent value="logs" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold">
                    Auditoria de Logs de Notificação
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Registro de disparos com status, status code e mascaramento rigoroso de PII.
                  </CardDescription>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void loadLogs()}
                  disabled={loadingLogs}
                  className="text-xs gap-1.5 self-start sm:self-auto"
                >
                  <RefreshCw className={`h-3 w-3 ${loadingLogs ? 'animate-spin' : ''}`} />
                  Recarregar Logs
                </Button>
              </div>

              {/* Filtros */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                  <Input
                    placeholder="Buscar evento ou destinatário..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && void loadLogs()}
                    className="pl-8 text-xs h-8"
                  />
                </div>

                <Select value={filterChannel} onValueChange={setFilterChannel}>
                  <SelectTrigger className="text-xs h-8">
                    <Filter className="h-3 w-3 mr-1.5 text-muted-foreground" />
                    <SelectValue placeholder="Canal" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os Canais</SelectItem>
                    <SelectItem value="portal">Portal</SelectItem>
                    <SelectItem value="push">Push</SelectItem>
                    <SelectItem value="email">E-mail</SelectItem>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="crm">CRM</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="text-xs h-8">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os Status</SelectItem>
                    <SelectItem value="success">Sucesso</SelectItem>
                    <SelectItem value="error">Erro</SelectItem>
                    <SelectItem value="skipped">Pulado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loadingLogs ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Carregando logs de notificação...
                </div>
              ) : logs.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Nenhum log encontrado para os filtros selecionados.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 border-y border-border/50 text-[11px] font-bold text-muted-foreground uppercase">
                      <tr>
                        <th className="py-2.5 px-3">Data/Hora</th>
                        <th className="py-2.5 px-3">Canal</th>
                        <th className="py-2.5 px-3">Evento</th>
                        <th className="py-2.5 px-3">Destinatário</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Mensagem / Erro</th>
                        <th className="py-2.5 px-3 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {logs.map((log) => {
                        const isSuccess = log.status === 'success'
                        const isError = log.status === 'error'
                        const isSkipped = log.status === 'skipped'

                        return (
                          <tr key={log.id} className="hover:bg-muted/20 transition-colors">
                            <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap text-muted-foreground">
                              {new Date(log.created).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <Badge
                                variant="outline"
                                className="text-[10px] font-bold uppercase tracking-wider"
                              >
                                {log.channel}
                              </Badge>
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap font-medium text-foreground">
                              {log.event_type}
                            </td>

                            <td className="py-2.5 px-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                              {log.recipient_masked || '—'}
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <Badge
                                className={`text-[10px] font-bold ${
                                  isSuccess
                                    ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                                    : isError
                                      ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                                      : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                                }`}
                              >
                                {isSuccess ? 'Sucesso' : isError ? 'Erro' : 'Pulado'}
                                {log.status_code ? ` (${log.status_code})` : ''}
                              </Badge>
                            </td>

                            <td
                              className="py-2.5 px-3 max-w-xs truncate text-[11px] text-muted-foreground"
                              title={log.error_message || log.message_snippet || ''}
                            >
                              {log.error_message ? (
                                <span className="text-rose-400 font-medium">
                                  {log.error_message}
                                </span>
                              ) : (
                                log.message_snippet || log.title || '—'
                              )}
                            </td>

                            <td className="py-2.5 px-3 text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyLogSnippet(log)}
                                className="h-7 w-7 p-0"
                                title="Copiar detalhes do log"
                              >
                                {copiedLogId === log.id ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                                )}
                              </Button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

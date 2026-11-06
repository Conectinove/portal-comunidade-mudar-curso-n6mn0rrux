import React, { useState, useEffect, useCallback } from 'react'
import { Mail, RefreshCw, ShieldCheck, Target, Calendar, Award, Bell, Sliders } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import {
  getEmailNotificationEventsConfig,
  saveEmailNotificationEventsConfig,
  checkEmailServiceStatus,
  listRecentNotificationAttempts,
  type EmailNotificationEventsConfig,
  type EmailServiceStatus,
  type EmailAttemptLog,
} from '@/services/adminEmailNotificationSettingsService'
import { MessageSquare, AlertTriangle, ShieldAlert, Info, CheckCircle2 } from 'lucide-react'
import { AdminEmailNotificationLogsCard } from './AdminEmailNotificationLogsCard'
import { AdminEmailTemplatesCard } from './AdminEmailTemplatesCard'
import { AdminNotificationMetricsCard } from './AdminNotificationMetricsCard'
import pb from '@/lib/pocketbase/client'

export function AdminEmailNotificationsTab() {
  const [config, setConfig] = useState<EmailNotificationEventsConfig>({
    goal_created: true,
    goal_near_deadline: true,
    goal_achieved: true,
    portal_general: true,
  })
  const [serviceStatus, setServiceStatus] = useState<EmailServiceStatus>({
    operating: true,
    providerName: 'Carregando...',
    details: 'Verificando conectividade...',
    lastChecked: '--:--',
  })
  const [logs, setLogs] = useState<EmailAttemptLog[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [savingKey, setSavingKey] = useState<string | null>(null)
  const [suriStatus, setSuriStatus] = useState<{
    gateEnabled: boolean
    hasCustomWebhook: boolean
    webhookUrl: string
  }>({
    gateEnabled: true,
    hasCustomWebhook: false,
    webhookUrl: '',
  })
  const [adminMasterEmail, setAdminMasterEmail] = useState<string>('')

  const loadAllData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    try {
      const [cfg, status, recentLogs] = await Promise.all([
        getEmailNotificationEventsConfig(),
        checkEmailServiceStatus(),
        listRecentNotificationAttempts(100),
      ])

      // Checar status da integração Suri WhatsApp
      let gate = true
      let hasCustomWebhook = false
      let customUrl = ''
      try {
        const suriSettings = await pb
          .collection('integrations_settings')
          .getFirstListItem('provider = "suri"', { requestKey: null })
          .catch(() => null)
        if (suriSettings) {
          gate = suriSettings.is_active ?? true
          const extra =
            typeof suriSettings.extra_config === 'string'
              ? JSON.parse(suriSettings.extra_config || '{}')
              : suriSettings.extra_config || {}
          customUrl = extra?.custom_webhook_url || ''
          hasCustomWebhook = Boolean(customUrl && customUrl.includes('/flow/hook'))
        }
      } catch {
        /* intentionally ignored */
      }

      // Carregar admin_master_email de app_settings
      let adminEmail = ''
      try {
        const adminRec = await pb
          .collection('app_settings')
          .getFirstListItem('key = "admin_master_email"', { requestKey: null })
          .catch(() => null)
        if (adminRec?.value_text?.trim()) {
          adminEmail = adminRec.value_text.trim()
        }
      } catch {
        /* intentionally ignored */
      }

      setConfig(cfg)
      setServiceStatus(status)
      setLogs(recentLogs)
      setAdminMasterEmail(adminEmail)
      setSuriStatus({
        gateEnabled: gate,
        hasCustomWebhook,
        webhookUrl: customUrl,
      })
    } catch (err: any) {
      console.error('[AdminEmailNotificationsTab] Erro ao carregar dados:', err)
      toast.error('Erro ao carregar dados das notificações de e-mail.')
    } finally {
      setLoading(false)
      if (isRefresh) setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadAllData()

    const handleEmailUpdated = (e: any) => {
      const email = e?.detail?.email
      if (typeof email === 'string') {
        setAdminMasterEmail(email.trim())
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('admin_master_email_updated', handleEmailUpdated)
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('admin_master_email_updated', handleEmailUpdated)
      }
    }
  }, [loadAllData])

  const handleToggle = async (key: keyof EmailNotificationEventsConfig) => {
    const nextValue = !config[key]
    const updated = { ...config, [key]: nextValue }
    setConfig(updated)
    setSavingKey(key)

    try {
      const res = await saveEmailNotificationEventsConfig({ [key]: nextValue })
      if (res.success) {
        toast.success(
          nextValue
            ? 'Notificações deste evento foram ativadas.'
            : 'Notificações deste evento foram pausadas.',
          {
            description: res.persistedInCloud
              ? 'Alteração salva e persistida em app_settings.'
              : 'Salvo localmente neste navegador.',
          },
        )
      } else {
        toast.error('Não foi possível gravar em app_settings.')
      }
    } catch (err: any) {
      console.error('Erro ao salvar toggle:', err)
      toast.error('Erro ao salvar alteração.')
      setConfig((prev) => ({ ...prev, [key]: !nextValue }))
    } finally {
      setSavingKey(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* CABEÇALHO DO PAINEL */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card to-card/60 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-600 to-violet-600 text-white shadow-md">
            <Mail className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl font-black tracking-tight text-foreground">
                Painel de Notificações de E-mail
              </h2>
              <Badge
                variant="outline"
                className="bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20 font-bold"
              >
                Transacional & Metas
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Gerencie os disparos automáticos de e-mail por tipo de evento, acompanhe o status
              operacional do serviço e audite em tempo real o histórico das últimas tentativas reais
              de entrega.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadAllData(true)}
            disabled={loading || refreshing}
            className="rounded-xl font-bold gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* STATUS DO SERVIÇO DE E-MAIL */}
      <Card className="rounded-3xl border-border/80 shadow-xs overflow-hidden">
        <CardHeader className="p-5 sm:p-6 pb-3 border-b border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl font-bold text-white shadow-xs ${
                  serviceStatus.operating ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              >
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base font-black flex items-center gap-2">
                  Status do Serviço de E-mail
                </CardTitle>
                <CardDescription className="text-xs">
                  Conectividade do envio de mensagens transacionais no backend
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                Última checagem: {serviceStatus.lastChecked}
              </span>
              <Badge
                className={`font-black text-xs px-3 py-1 ${
                  serviceStatus.operating
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                }`}
                variant="outline"
              >
                <span
                  className={`inline-block h-2 w-2 rounded-full mr-1.5 ${
                    serviceStatus.operating ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                {serviceStatus.operating ? 'Serviço Operando' : 'Atenção / Pausado'}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 space-y-1">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Provedor Ativo
            </span>
            <p className="text-sm font-black text-foreground">{serviceStatus.providerName}</p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 space-y-1 md:col-span-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Diagnóstico Operacional
            </span>
            <p className="text-sm text-foreground/90">{serviceStatus.details}</p>
          </div>
        </CardContent>
      </Card>

      {/* DESTINATÁRIO PADRÃO DOS EVENTOS ADMINISTRATIVOS */}
      <Card className="rounded-3xl border-border/80 shadow-xs overflow-hidden">
        <CardHeader className="p-5 sm:p-6 pb-3 border-b border-border/60 bg-blue-500/5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/25">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-base font-black">
                    Destinatário Padrão dos Eventos Administrativos
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-bold bg-muted text-muted-foreground"
                  >
                    admin_master_email
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  Endereço configurado em app_settings para receber relatórios diários, alertas
                  operacionais e resumos de sistema
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {adminMasterEmail ? (
                <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-bold gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  E-mail Ativo
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 text-xs font-bold gap-1"
                >
                  <AlertTriangle className="h-3 w-3" />
                  Não Configurado
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 sm:p-6 space-y-4">
          {adminMasterEmail ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 space-y-1 md:col-span-2">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  E-mail do Administrador Master
                </span>
                <p className="text-base font-black text-foreground flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  {adminMasterEmail}
                </p>
                <p className="text-xs text-muted-foreground pt-1">
                  Alertas críticos, resumos diários de matrículas e cópias de segurança são roteados
                  automaticamente para esta caixa.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 space-y-2 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                    Origem do Parâmetro
                  </span>
                  <span className="text-xs font-medium text-foreground">
                    Tabela <code>app_settings</code> (chave <code>admin_master_email</code>)
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Altere ou atualize este endereço na aba <strong>Central de Integrações</strong>.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    Nenhum e-mail administrativo cadastrado
                  </h4>
                  <p className="text-xs text-amber-800/90 dark:text-amber-300/90 max-w-xl">
                    O destinatário padrão de eventos do sistema ainda não foi definido. Acesse a{' '}
                    <strong>Central de Integrações</strong> no menu lateral e preencha o card{' '}
                    <em>E-mail do Administrador Master</em> para ativar o recebimento de alertas
                    operacionais e relatórios executivos.
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* CANAL WHATSAPP NO LUGAR DE SMS */}
      <Card className="rounded-3xl border-border/80 shadow-xs overflow-hidden">
        <CardHeader className="p-5 sm:p-6 pb-3 border-b border-border/60 bg-emerald-500/5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-base font-black">Canal WhatsApp via Suri AI</CardTitle>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-bold bg-muted text-muted-foreground"
                  >
                    Substitui SMS
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  Notificações instantâneas de metas, prazos e comunidade diretamente no WhatsApp do
                  aluno
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {suriStatus.hasCustomWebhook ? (
                <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-bold gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Webhook Customizado Ativo
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 text-xs font-bold gap-1"
                >
                  <AlertTriangle className="h-3 w-3" />
                  Webhook Customizado Pendente
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Integração
              </span>
              <p className="text-sm font-black text-foreground">Suri AI (WhatsApp Cloud)</p>
            </div>

            <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Gate Operacional
              </span>
              <p className="text-sm font-bold text-foreground flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    suriStatus.gateEnabled ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                {suriStatus.gateEnabled ? 'Habilitado (comms_whatsapp)' : 'Desabilitado'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 space-y-1">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Disparo via Webhook
              </span>
              <p
                className="text-sm font-bold text-foreground truncate"
                title={suriStatus.webhookUrl || 'Não configurado'}
              >
                {suriStatus.hasCustomWebhook
                  ? 'Configurado (/flow/hook)'
                  : 'Aguardando configuração'}
              </p>
            </div>
          </div>

          <div className="text-xs text-muted-foreground leading-relaxed p-4 rounded-2xl bg-muted/20 border border-border/60 space-y-2">
            <div className="flex items-start gap-2 text-foreground font-medium">
              <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <span>
                <strong>Aviso sobre SMS:</strong> Notificação por SMS tradicional não faz parte do
                plano contratado da instituição. Em vez de SMS, o portal emprega a infraestrutura
                oficial de WhatsApp via Suri AI.
              </span>
            </div>

            {!suriStatus.hasCustomWebhook && (
              <div className="flex items-start gap-2 pt-2 border-t border-border/50 text-amber-800 dark:text-amber-300">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Aviso técnico do disparo WhatsApp:</strong> O disparo real depende
                  exclusivamente do <u>Webhook Customizado</u> configurado pelo usuário no portal da
                  Suri AI (menu Fluxos &rarr; Webhooks) e cadastrado em{' '}
                  <code>extra_config.custom_webhook_url</code>. Sem ele, as tentativas são
                  registradas no histórico com status de pendência e orientação.
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* TOGGLES POR TIPO DE EVENTO */}
      <Card className="rounded-3xl border-border/80 shadow-xs">
        <CardHeader className="p-5 sm:p-6 pb-4 border-b border-border/60">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
                <Sliders className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base font-black">
                  Toggles Liga/Desliga por Tipo de Evento
                </CardTitle>
                <CardDescription className="text-xs">
                  Configurações salvas diretamente na coleção global app_settings
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="text-[11px] font-semibold text-muted-foreground">
              Persistência Imediata
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 space-y-4">
          {/* 1. Criação de Meta */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border/70 hover:border-violet-500/40 hover:bg-violet-500/5 transition-all">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 mt-0.5">
                <Target className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-foreground">Criação de Meta</h4>
                  <Badge variant="secondary" className="text-[10px] font-bold">
                    Aluno & Metas
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground max-w-xl">
                  Envia um e-mail de confirmação e incentivo para o aluno assim que ele define uma
                  nova meta de estudos no portal.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-end sm:self-center">
              <span className="text-xs font-bold text-muted-foreground">
                {config.goal_created ? 'Ativo' : 'Desativado'}
              </span>
              <Switch
                checked={config.goal_created}
                onCheckedChange={() => handleToggle('goal_created')}
                disabled={savingKey === 'goal_created'}
                aria-label="Alternar notificação de criação de meta"
              />
            </div>
          </div>

          {/* 2. Lembrete de Prazo */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border/70 hover:border-amber-500/40 hover:bg-amber-500/5 transition-all">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 mt-0.5">
                <Calendar className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-foreground">Lembrete de Prazo</h4>
                  <Badge variant="secondary" className="text-[10px] font-bold">
                    Engajamento
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground max-w-xl">
                  Dispara alerta por e-mail quando o prazo da meta estiver a menos de 3 dias do
                  término, evitando o abandono de objetivos.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-end sm:self-center">
              <span className="text-xs font-bold text-muted-foreground">
                {config.goal_near_deadline ? 'Ativo' : 'Desativado'}
              </span>
              <Switch
                checked={config.goal_near_deadline}
                onCheckedChange={() => handleToggle('goal_near_deadline')}
                disabled={savingKey === 'goal_near_deadline'}
                aria-label="Alternar notificação de lembrete de prazo"
              />
            </div>
          </div>

          {/* 3. Conclusão de Meta */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border/70 hover:border-emerald-500/40 hover:bg-emerald-500/5 transition-all">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 mt-0.5">
                <Award className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-foreground">Conclusão de Meta</h4>
                  <Badge variant="secondary" className="text-[10px] font-bold">
                    Celebração & XP
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground max-w-xl">
                  Envia e-mail de congratulações com o resumo das horas dedicadas, XP ganho e
                  incentivo para iniciar uma nova meta.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-end sm:self-center">
              <span className="text-xs font-bold text-muted-foreground">
                {config.goal_achieved ? 'Ativo' : 'Desativado'}
              </span>
              <Switch
                checked={config.goal_achieved}
                onCheckedChange={() => handleToggle('goal_achieved')}
                disabled={savingKey === 'goal_achieved'}
                aria-label="Alternar notificação de conclusão de meta"
              />
            </div>
          </div>

          {/* 4. Notificações Gerais */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border/70 hover:border-sky-500/40 hover:bg-sky-500/5 transition-all">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 mt-0.5">
                <Bell className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-foreground">
                    Notificações Gerais do Portal
                  </h4>
                  <Badge variant="secondary" className="text-[10px] font-bold">
                    Portal Geral
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground max-w-xl">
                  Comunicados da comunidade, novidades sobre turmas, avisos pedagógicos e
                  atualizações do sistema enviadas aos alunos.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-end sm:self-center">
              <span className="text-xs font-bold text-muted-foreground">
                {config.portal_general ? 'Ativo' : 'Desativado'}
              </span>
              <Switch
                checked={config.portal_general}
                onCheckedChange={() => handleToggle('portal_general')}
                disabled={savingKey === 'portal_general'}
                aria-label="Alternar notificações gerais do portal"
              />
            </div>
          </div>

          {/* 5. Conclusão de Aula */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border/70 hover:border-purple-500/40 hover:bg-purple-500/5 transition-all">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 mt-0.5">
                <Award className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-foreground">Conclusão de Aula</h4>
                  <Badge variant="secondary" className="text-[10px] font-bold">
                    Sala de Aula
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground max-w-xl">
                  Dispara confirmação de aula concluída com XP ganho e incentivo para continuar no
                  curso.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-end sm:self-center">
              <span className="text-xs font-bold text-muted-foreground">
                {config.lesson_completed !== false ? 'Ativo' : 'Desativado'}
              </span>
              <Switch
                checked={config.lesson_completed !== false}
                onCheckedChange={() => handleToggle('lesson_completed')}
                disabled={savingKey === 'lesson_completed'}
                aria-label="Alternar notificação de conclusão de aula"
              />
            </div>
          </div>

          {/* 6. Feedback de Submissão */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-border/70 hover:border-pink-500/40 hover:bg-pink-500/5 transition-all">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pink-500/10 text-pink-600 dark:text-pink-400 border border-pink-500/20 mt-0.5">
                <Sliders className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-foreground">Feedback de Submissão</h4>
                  <Badge variant="secondary" className="text-[10px] font-bold">
                    Pedagógico
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground max-w-xl">
                  Notifica o aluno assim que o professor avalia e salva comentários de uma entrega
                  de atividade ou redação.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-end sm:self-center">
              <span className="text-xs font-bold text-muted-foreground">
                {config.submission_feedback !== false ? 'Ativo' : 'Desativado'}
              </span>
              <Switch
                checked={config.submission_feedback !== false}
                onCheckedChange={() => handleToggle('submission_feedback')}
                disabled={savingKey === 'submission_feedback'}
                aria-label="Alternar notificação de feedback de submissão"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. MÉTRICAS DE DISPARO DOS E-MAILS E CANAIS */}
      <AdminNotificationMetricsCard logs={logs} />

      {/* 3. TEMPLATES DE E-MAIL E WHATSAPP CUSTOMIZADOS */}
      <AdminEmailTemplatesCard />

      {/* 4. AUDITORIA: LOG REAL DAS ÚLTIMAS TENTATIVAS */}
      <AdminEmailNotificationLogsCard logs={logs} />
    </div>
  )
}

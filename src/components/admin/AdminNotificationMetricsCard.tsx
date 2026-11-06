import React, { useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Mail,
  MessageSquare,
  Globe,
  Bell,
  Layers,
  Activity,
  Eye,
  MousePointerClick,
  ExternalLink,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { EmailAttemptLog } from '@/services/adminEmailNotificationSettingsService'
import { getWaLinkClicksSummary, type WaLinkClicksSummary } from '@/services/waLinkTrackerService'

interface AdminNotificationMetricsCardProps {
  logs: EmailAttemptLog[]
}

export function AdminNotificationMetricsCard({ logs }: AdminNotificationMetricsCardProps) {
  const [waClicks, setWaClicks] = useState<WaLinkClicksSummary>({
    totalClicks: 0,
    uniqueUsers: 0,
    lastClickAt: null,
    clicksByOrigin: {},
  })
  const [loadingClicks, setLoadingClicks] = useState(false)

  useEffect(() => {
    let isCancelled = false
    setLoadingClicks(true)
    getWaLinkClicksSummary()
      .then((res) => {
        if (!isCancelled) setWaClicks(res)
      })
      .catch((err) => {
        console.warn('[AdminNotificationMetricsCard] Erro ao carregar cliques wa.me:', err)
      })
      .finally(() => {
        if (!isCancelled) setLoadingClicks(false)
      })

    return () => {
      isCancelled = true
    }
  }, [])

  const metrics = useMemo(() => {
    const total = logs.length
    const success = logs.filter((l) => l.status === 'success').length
    const error = logs.filter((l) => l.status === 'error').length
    const skipped = logs.filter((l) => l.status === 'skipped').length

    const successRate = total > 0 ? Math.round((success / total) * 100) : 0
    const errorRate = total > 0 ? Math.round((error / total) * 100) : 0

    // Por canal
    const byChannel: Record<
      string,
      { total: number; success: number; error: number; skipped: number }
    > = {
      email: { total: 0, success: 0, error: 0, skipped: 0 },
      whatsapp: { total: 0, success: 0, error: 0, skipped: 0 },
      push: { total: 0, success: 0, error: 0, skipped: 0 },
      portal: { total: 0, success: 0, error: 0, skipped: 0 },
    }

    let emailDelivered = 0
    let emailOpened = 0

    // Por evento
    const byEvent: Record<
      string,
      { label: string; count: number; success: number; error: number }
    > = {}

    logs.forEach((log) => {
      const ch = log.channel || 'email'
      if (!byChannel[ch]) {
        byChannel[ch] = { total: 0, success: 0, error: 0, skipped: 0 }
      }
      byChannel[ch].total++
      if (log.status === 'success') {
        byChannel[ch].success++
        if (ch === 'email') {
          emailDelivered++
          if (log.opened_at) {
            emailOpened++
          }
        }
      } else if (log.status === 'error') {
        byChannel[ch].error++
      } else if (log.status === 'skipped') {
        byChannel[ch].skipped++
      }

      const evKey = log.eventType || 'outros'
      const evLabel = log.eventLabel || evKey
      if (!byEvent[evKey]) {
        byEvent[evKey] = { label: evLabel, count: 0, success: 0, error: 0 }
      }
      byEvent[evKey].count++
      if (log.status === 'success') byEvent[evKey].success++
      if (log.status === 'error') byEvent[evKey].error++
    })

    const openRate = emailDelivered > 0 ? Math.round((emailOpened / emailDelivered) * 100) : 0

    return {
      total,
      success,
      error,
      skipped,
      successRate,
      errorRate,
      emailDelivered,
      emailOpened,
      openRate,
      byChannel,
      byEvent: Object.values(byEvent).sort((a, b) => b.count - a.count),
    }
  }, [logs])

  return (
    <Card className="rounded-3xl border-border/80 shadow-xs">
      <CardHeader className="p-5 sm:p-6 pb-4 border-b border-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base font-black">
                Métricas de Disparo em Tempo Real
              </CardTitle>
              <CardDescription className="text-xs">
                Indicadores calculados exclusivamente com base nos registros reais da coleção
                notification_logs
              </CardDescription>
            </div>
          </div>

          <Badge
            variant="outline"
            className="text-xs font-bold bg-muted/40 gap-1.5 self-start sm:self-auto"
          >
            <Activity className="h-3 w-3 text-emerald-500" />
            Auditoria Real ({metrics.total} {metrics.total === 1 ? 'tentativa' : 'tentativas'})
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-5 sm:p-6 space-y-6">
        {metrics.total === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-dashed border-border/80 bg-muted/20 space-y-3">
            <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <BarChart3 className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-black text-foreground">
              Nenhuma métrica de disparo disponível ainda
            </h4>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              As estatísticas de sucesso, falhas, quebra por evento e volume por canal serão
              consolidadas automaticamente assim que as primeiras notificações forem processadas no
              portal.
            </p>
          </div>
        ) : (
          <>
            {/* CARDS SUPERIORES DE TOTAL, TAXA DE SUCESSO E ERRO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-muted/30 border border-border/70 space-y-1">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  Total de Disparos
                </span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-foreground">{metrics.total}</span>
                  <Badge variant="outline" className="text-[10px] font-bold">
                    100%
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">Tentativas registradas na base</p>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-1">
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Taxa de Sucesso
                </span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                    {metrics.successRate}%
                  </span>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {metrics.success} entregues
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">Notificações enviadas sem erro</p>
              </div>

              <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20 space-y-1">
                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1">
                  <XCircle className="h-3.5 w-3.5" /> Taxa de Erro
                </span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-rose-600 dark:text-rose-400">
                    {metrics.errorRate}%
                  </span>
                  <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                    {metrics.error} falhas
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Falhas de SMTP, webhook ou token
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-1">
                <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" /> Ignorados / Sem Webhook
                </span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                    {metrics.skipped}
                  </span>
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                    {metrics.total > 0 ? Math.round((metrics.skipped / metrics.total) * 100) : 0}%
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Sem permissão ou webhook pendente
                </p>
              </div>
            </div>

            {/* SEÇÃO 2: QUEBRA POR CANAL E QUEBRA POR EVENTO */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* POR CANAL */}
              <div className="p-4 rounded-2xl border border-border/70 bg-card space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-border/50">
                  <h4 className="text-xs font-black uppercase text-foreground tracking-wider flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-primary" />
                    Disparos por Canal
                  </h4>
                  <span className="text-[11px] text-muted-foreground font-semibold">
                    Volume / Sucesso
                  </span>
                </div>

                <div className="space-y-2.5">
                  {/* E-mail */}
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-muted/30 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-sky-500/10 text-sky-600 flex items-center justify-center">
                        <Mail className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <p className="font-bold text-foreground">E-mail Transacional</p>
                        <p className="text-[10px] text-muted-foreground">
                          Provedor SMTP Skip Cloud
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-foreground">
                        {metrics.byChannel.email?.total || 0}
                      </p>
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                        {metrics.byChannel.email?.success || 0} ok •{' '}
                        {metrics.byChannel.email?.error || 0} erro
                      </p>
                    </div>
                  </div>

                  {/* WhatsApp */}
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-muted/30 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                        <MessageSquare className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <p className="font-bold text-foreground">WhatsApp (Suri AI)</p>
                        <p className="text-[10px] text-muted-foreground">
                          Substituto oficial de SMS no portal
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-foreground">
                        {metrics.byChannel.whatsapp?.total || 0}
                      </p>
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                        {metrics.byChannel.whatsapp?.success || 0} ok •{' '}
                        {metrics.byChannel.whatsapp?.skipped || 0} pendente
                      </p>
                    </div>
                  </div>

                  {/* Navegador */}
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-muted/30 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                        <Globe className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <p className="font-bold text-foreground">Navegador (Notification API)</p>
                        <p className="text-[10px] text-muted-foreground">
                          Alertas desktop e mobile
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-foreground">
                        {metrics.byChannel.push?.total || 0}
                      </p>
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                        {metrics.byChannel.push?.success || 0} ok •{' '}
                        {metrics.byChannel.push?.skipped || 0} sem perm.
                      </p>
                    </div>
                  </div>

                  {/* Portal */}
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-muted/30 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-violet-500/10 text-violet-600 flex items-center justify-center">
                        <Bell className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <p className="font-bold text-foreground">Portal Interno (Sino)</p>
                        <p className="text-[10px] text-muted-foreground">
                          Central de notificações da comunidade
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-foreground">
                        {metrics.byChannel.portal?.total || 0}
                      </p>
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                        {metrics.byChannel.portal?.success || 0} ok
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* POR TIPO DE EVENTO */}
              <div className="p-4 rounded-2xl border border-border/70 bg-card space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-border/50">
                  <h4 className="text-xs font-black uppercase text-foreground tracking-wider flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5 text-primary" />
                    Disparos por Tipo de Evento
                  </h4>
                  <span className="text-[11px] text-muted-foreground font-semibold">
                    Total de Envios
                  </span>
                </div>

                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {metrics.byEvent.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic py-3">
                      Nenhum evento registrado.
                    </p>
                  ) : (
                    metrics.byEvent.map((ev) => (
                      <div
                        key={ev.label}
                        className="flex items-center justify-between p-2 rounded-xl bg-muted/30 text-xs"
                      >
                        <span className="font-bold text-foreground truncate pr-2">{ev.label}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] font-mono text-muted-foreground font-semibold">
                            {ev.count} {ev.count === 1 ? 'envio' : 'envios'}
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            {ev.success} ok
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* SEÇÃO 3: MÉTRICA DE ABERTURA REAL DE E-MAILS E CLIQUES EM WA.ME */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl border border-sky-500/20 bg-sky-500/5 flex items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                    <Eye className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <h5 className="text-xs font-black text-foreground flex items-center gap-1.5">
                      Abertura de E-mails
                      <Badge
                        variant="outline"
                        className="text-[10px] font-bold bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30"
                      >
                        Pixel 1x1 Ativo
                      </Badge>
                    </h5>
                    <p className="text-[11px] text-muted-foreground">
                      Auditoria real de abertura nos e-mails enviados.
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xl font-black text-sky-600 dark:text-sky-400 block font-mono">
                    {metrics.openRate}%
                  </span>
                  <span className="text-[10px] text-muted-foreground font-semibold">
                    {metrics.emailOpened} de {metrics.emailDelivered} abertos
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 flex items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <MousePointerClick className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <h5 className="text-xs font-black text-foreground flex items-center gap-1.5">
                      Cliques wa.me
                      <Badge
                        variant="outline"
                        className="text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                      >
                        556984129320
                      </Badge>
                    </h5>
                    <p className="text-[11px] text-muted-foreground">
                      Cliques interceptados no link oficial de WhatsApp.
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 block font-mono">
                    {loadingClicks ? '...' : waClicks.totalClicks}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-semibold">
                    {waClicks.uniqueUsers > 0
                      ? `${waClicks.uniqueUsers} usuários únicos`
                      : 'cliques auditados'}
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

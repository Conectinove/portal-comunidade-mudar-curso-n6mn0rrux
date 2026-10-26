import React, { useState, useEffect } from 'react'
import {
  Mail,
  ExternalLink,
  ShieldCheck,
  Check,
  Sparkles,
  Activity,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Send,
  Sliders,
  History,
  Lock,
  ListFilter,
  CheckCircle,
  XCircle,
  KeyRound,
  Layers,
  ArrowRight,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import {
  type EmailMarketingConfig,
  type EmailMarketingProvider,
  type EmailMarketingLog,
  type BatchSyncSubscriberItem,
  type BatchSyncSummary,
  DEFAULT_EMAIL_MARKETING_CONFIG,
  testEmailMarketingConnection,
  listEmailMarketingLogs,
  resendEmailMarketingLog,
  syncSubscribersInBatches,
} from '@/services/emailMarketingIntegrationService'

interface EmailMarketingSettingsCardProps {
  value?: EmailMarketingConfig
  onChange: (config: EmailMarketingConfig) => void
}

export function EmailMarketingSettingsCard({ value, onChange }: EmailMarketingSettingsCardProps) {
  const current: EmailMarketingConfig = value || DEFAULT_EMAIL_MARKETING_CONFIG

  const [activeTab, setActiveTab] = useState<'config' | 'events' | 'mapping' | 'logs'>('config')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{
    success: boolean
    provider: string
    statusCode?: number
    responseTimeMs?: number
    listName?: string
    message?: string
    error?: string
  } | null>(null)

  const [logs, setLogs] = useState<EmailMarketingLog[]>([])
  const [loadingLogs, setLoadingLogs] = useState(false)
  const [resendingId, setResendingId] = useState<string | null>(null)
  const [logFilter, setLogFilter] = useState<'all' | 'success' | 'error'>('all')

  // Estado da Sincronização em Lote de Inscritos
  const [syncingBatch, setSyncingBatch] = useState(false)
  const [batchProgress, setBatchProgress] = useState<{
    processed: number
    total: number
    currentBatch: number
    totalBatches: number
  } | null>(null)
  const [batchSummary, setBatchSummary] = useState<BatchSyncSummary | null>(null)
  const [batchItems, setBatchItems] = useState<BatchSyncSubscriberItem[]>([])
  const [batchModalOpen, setBatchModalOpen] = useState(false)

  const isConfigured = Boolean(
    (current.provider === 'webhook' && current.webhookUrl) ||
    (current.provider !== 'webhook' && current.apiKey),
  )

  const handleProviderChange = (provider: EmailMarketingProvider) => {
    onChange({
      ...current,
      provider,
    })
    setTestResult(null)
  }

  const handleToggle = (enabled: boolean) => {
    onChange({
      ...current,
      enabled,
    })
  }

  const handleFieldChange = (field: keyof EmailMarketingConfig, val: any) => {
    onChange({
      ...current,
      [field]: val,
    })
    setTestResult(null)
  }

  const handleEventToggle = (key: keyof EmailMarketingConfig['events'], checked: boolean) => {
    onChange({
      ...current,
      events: {
        ...current.events,
        [key]: checked,
      },
    })
  }

  const handleMappingChange = (key: keyof EmailMarketingConfig['fieldMapping'], val: string) => {
    onChange({
      ...current,
      fieldMapping: {
        ...current.fieldMapping,
        [key]: val,
      },
    })
  }

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const res = await testEmailMarketingConnection({
        provider: current.provider,
        apiKey: current.apiKey,
        listId: current.listId,
        webhookUrl: current.webhookUrl,
        apiEndpoint: current.apiEndpoint,
      })
      setTestResult(res)
      if (res.success) {
        toast.success(res.message || 'Conexão testada com sucesso!')
      } else {
        toast.error(res.error || 'Falha ao conectar com o provedor.')
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        provider: current.provider,
        error: err?.message || 'Erro inesperado no teste',
      })
      toast.error('Erro ao executar teste de integração.')
    } finally {
      setTesting(false)
    }
  }

  const loadLogs = async () => {
    setLoadingLogs(true)
    try {
      const list = await listEmailMarketingLogs(50)
      setLogs(list)
    } catch {
      toast.error('Erro ao carregar logs.')
    } finally {
      setLoadingLogs(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'logs') {
      void loadLogs()
    }
  }, [activeTab])

  const handleStartBatchSync = async () => {
    if (!isConfigured) {
      toast.error('Configure a API Key ou Webhook antes de sincronizar contatos.')
      return
    }

    setSyncingBatch(true)
    setBatchSummary(null)
    setBatchProgress(null)
    setBatchModalOpen(true)

    try {
      const res = await syncSubscribersInBatches({
        batchSize: 50,
        onProgress: (p) => {
          setBatchProgress({
            processed: p.processed,
            total: p.total,
            currentBatch: p.currentBatch,
            totalBatches: p.totalBatches,
          })
          setBatchItems(p.items)
        },
      })
      setBatchSummary(res.summary)
      setBatchItems(res.items)
      toast.success(
        `Sincronização concluída! ${res.summary.successCount} novos enviados, ${res.summary.skippedCount} já atualizados, ${res.summary.errorCount} falhas.`,
      )
      void loadLogs()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao sincronizar em lotes.')
    } finally {
      setSyncingBatch(false)
    }
  }

  const handleResend = async (log: EmailMarketingLog) => {
    setResendingId(log.id)
    try {
      const ok = await resendEmailMarketingLog(log)
      if (ok) {
        toast.success(`Contato ${log.contact_email} reenviado com sucesso!`)
        void loadLogs()
      } else {
        toast.error('Falha no reenvio do contato.')
      }
    } catch {
      toast.error('Erro inesperado ao reenviar.')
    } finally {
      setResendingId(null)
    }
  }

  // KPIs de logs
  const todayStr = new Date().toISOString().slice(0, 10)
  const sentToday = logs.filter(
    (l) => l.created.startsWith(todayStr) && l.status === 'success',
  ).length
  const errorsToday = logs.filter(
    (l) => l.created.startsWith(todayStr) && l.status === 'error',
  ).length

  const filteredLogs = logs.filter((l) => {
    if (logFilter === 'success') return l.status === 'success'
    if (logFilter === 'error') return l.status === 'error'
    return true
  })

  // Mascara de e-mail / whatsapp para exibição
  const maskEmail = (em: string) => {
    if (!em) return ''
    const [user, domain] = em.split('@')
    if (!domain) return '••••'
    const maskedUser = user.length > 2 ? `${user.slice(0, 2)}•••` : '••'
    return `${maskedUser}@${domain}`
  }

  return (
    <Card className="p-5 sm:p-6 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-tr from-pink-500 via-rose-500 to-violet-600 text-white shadow-sm">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-foreground">
                E-mail Marketing & Automação de Leads
              </h3>
              <Badge
                variant={isConfigured && current.enabled ? 'default' : 'outline'}
                className={`text-[10px] font-bold ${
                  isConfigured && current.enabled
                    ? 'bg-emerald-600 text-white'
                    : 'text-muted-foreground'
                }`}
              >
                {isConfigured && current.enabled ? (
                  <span className="flex items-center gap-1">
                    <Check className="h-3 w-3" /> Ativo ({current.provider.toUpperCase()})
                  </span>
                ) : (
                  'Inativo / Não configurado'
                )}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Sincronização em tempo real de contatos com Mailchimp, Brevo, ActiveCampaign ou
              Webhook.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Label
            htmlFor="em-enable-switch"
            className="text-xs font-bold text-muted-foreground cursor-pointer"
          >
            {current.enabled ? 'Ativado' : 'Desativado'}
          </Label>
          <Switch id="em-enable-switch" checked={current.enabled} onCheckedChange={handleToggle} />
        </div>
      </div>

      {/* Abas Internas */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
        <TabsList className="grid grid-cols-4 h-9 p-1 bg-muted/60 rounded-xl text-xs">
          <TabsTrigger value="config" className="rounded-lg text-xs font-bold gap-1">
            <Sliders className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Conexão</span>
          </TabsTrigger>
          <TabsTrigger value="events" className="rounded-lg text-xs font-bold gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Eventos</span>
          </TabsTrigger>
          <TabsTrigger value="mapping" className="rounded-lg text-xs font-bold gap-1">
            <Layers className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Campos</span>
          </TabsTrigger>
          <TabsTrigger value="logs" className="rounded-lg text-xs font-bold gap-1">
            <History className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Logs</span>
          </TabsTrigger>
        </TabsList>

        {/* BOTÃO E MODAL DE SINCRONIZAÇÃO EM LOTE */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-violet-200 dark:border-violet-900/60 bg-violet-50/50 dark:bg-violet-950/20">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-foreground">
                Sincronização em Lote de Inscritos
              </span>
              <Badge variant="outline" className="text-[10px] font-mono">
                Lotes de 50
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Dispara todos os contatos de newsletter_leads para o provedor com idempotência
              automática.
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handleStartBatchSync}
            disabled={syncingBatch || !isConfigured}
            className="rounded-xl text-xs font-black gap-1.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-700 hover:to-indigo-700 shadow-xs h-9 shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncingBatch ? 'animate-spin' : ''}`} />
            {syncingBatch ? 'Sincronizando lotes...' : 'Sincronizar inscritos agora'}
          </Button>
        </div>

        {/* PAINEL DE PROGRESSO & TABELA DE STATUS DO LOTE */}
        {(syncingBatch || batchSummary || batchItems.length > 0) && (
          <div className="p-4 rounded-xl border border-border/80 bg-muted/20 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">
                Status da Sincronização em Lote
              </span>
              {batchProgress && (
                <span className="text-[11px] font-mono font-bold text-violet-600">
                  {batchProgress.processed} de {batchProgress.total} contatos (
                  {batchProgress.currentBatch}/{batchProgress.totalBatches} lotes)
                </span>
              )}
            </div>

            {/* Barra de progresso */}
            {batchProgress && batchProgress.total > 0 && (
              <div className="w-full bg-muted/60 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-violet-600 to-emerald-500 h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.round((batchProgress.processed / batchProgress.total) * 100)}%`,
                  }}
                />
              </div>
            )}

            {/* Resumo Final */}
            {batchSummary && (
              <div className="grid grid-cols-4 gap-2 pt-1">
                <div className="p-2 rounded-lg border bg-background text-center">
                  <span className="text-[9px] uppercase font-bold text-muted-foreground block">
                    Total
                  </span>
                  <span className="text-sm font-black text-foreground">{batchSummary.total}</span>
                </div>
                <div className="p-2 rounded-lg border bg-background text-center">
                  <span className="text-[9px] uppercase font-bold text-emerald-600 block">
                    Enviados
                  </span>
                  <span className="text-sm font-black text-emerald-600">
                    {batchSummary.successCount}
                  </span>
                </div>
                <div className="p-2 rounded-lg border bg-background text-center">
                  <span className="text-[9px] uppercase font-bold text-indigo-600 block">
                    Ignorados
                  </span>
                  <span className="text-sm font-black text-indigo-600">
                    {batchSummary.skippedCount}
                  </span>
                </div>
                <div className="p-2 rounded-lg border bg-background text-center">
                  <span className="text-[9px] uppercase font-bold text-rose-600 block">Erros</span>
                  <span className="text-sm font-black text-rose-600">
                    {batchSummary.errorCount}
                  </span>
                </div>
              </div>
            )}

            {/* Tabela de contatos processados */}
            <div className="border rounded-xl overflow-hidden max-h-48 overflow-y-auto">
              <table className="w-full text-[11px] text-left">
                <thead className="bg-muted/50 border-b text-[10px] font-bold uppercase text-muted-foreground">
                  <tr>
                    <th className="p-2">Contato</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Código HTTP</th>
                    <th className="p-2">Mensagem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {batchItems.slice(0, 30).map((it) => (
                    <tr key={it.id} className="hover:bg-muted/30">
                      <td className="p-2 font-mono font-bold">{it.maskedEmail}</td>
                      <td className="p-2">
                        <Badge
                          variant="outline"
                          className={`text-[9px] font-bold ${
                            it.status === 'success'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                              : it.status === 'skipped'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-300'
                                : it.status === 'error'
                                  ? 'bg-rose-50 text-rose-700 border-rose-300'
                                  : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {it.status === 'success'
                            ? 'Sincronizado'
                            : it.status === 'skipped'
                              ? 'Já enviado'
                              : it.status === 'error'
                                ? 'Falha'
                                : 'Pendente'}
                        </Badge>
                      </td>
                      <td className="p-2 font-mono">{it.statusCode || '—'}</td>
                      <td className="p-2 text-muted-foreground truncate max-w-xs">
                        {it.message || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 1. ABA CONEXÃO */}
        <TabsContent value="config" className="space-y-4 pt-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Provedor de E-mail</Label>
              <Select
                value={current.provider}
                onValueChange={(val) => handleProviderChange(val as EmailMarketingProvider)}
              >
                <SelectTrigger className="h-9 text-xs rounded-xl font-bold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="webhook">Webhook Genérico (Zapier, n8n, Make)</SelectItem>
                  <SelectItem value="brevo">Brevo (antigo Sendinblue)</SelectItem>
                  <SelectItem value="mailchimp">Mailchimp</SelectItem>
                  <SelectItem value="activecampaign">ActiveCampaign</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {current.provider !== 'webhook' ? (
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground flex items-center justify-between">
                  <span>Chave de API (API Key)</span>
                  <span className="text-[10px] text-muted-foreground flex items-center gap-1 font-normal">
                    <Lock className="h-3 w-3 text-emerald-600" /> Protegido
                  </span>
                </Label>
                <Input
                  type="password"
                  value={current.apiKey || ''}
                  onChange={(e) => handleFieldChange('apiKey', e.target.value)}
                  placeholder="Cole sua API Key secreta"
                  className="font-mono text-xs rounded-xl h-9"
                />
              </div>
            ) : (
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-bold text-foreground">
                  URL do Webhook (Endpoint HTTP)
                </Label>
                <Input
                  value={current.webhookUrl || ''}
                  onChange={(e) => handleFieldChange('webhookUrl', e.target.value)}
                  placeholder="https://hooks.zapier.com/hooks/catch/..."
                  className="font-mono text-xs rounded-xl h-9"
                />
              </div>
            )}
          </div>

          {current.provider === 'activecampaign' && (
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                URL da Conta ActiveCampaign
              </Label>
              <Input
                value={current.apiEndpoint || ''}
                onChange={(e) => handleFieldChange('apiEndpoint', e.target.value)}
                placeholder="https://suaconta.api-us1.com"
                className="font-mono text-xs rounded-xl h-9"
              />
            </div>
          )}

          {current.provider !== 'webhook' && (
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                ID da Lista / Audience / List ID
              </Label>
              <Input
                value={current.listId || ''}
                onChange={(e) => handleFieldChange('listId', e.target.value)}
                placeholder={
                  current.provider === 'mailchimp'
                    ? 'Ex: a1b2c3d4e5'
                    : current.provider === 'brevo'
                      ? 'Ex: 2 (número da lista)'
                      : 'Ex: 1'
                }
                className="font-mono text-xs rounded-xl h-9"
              />
              <p className="text-[11px] text-muted-foreground">
                Lista onde novos contatos serão adicionados automaticamente pelo portal.
              </p>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleTest}
              disabled={testing || !isConfigured}
              className="rounded-xl text-xs font-bold gap-1.5 h-9 border-violet-200 dark:border-violet-900/50 hover:bg-violet-50 text-violet-700 dark:text-violet-300"
            >
              <Activity className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
              {testing ? 'Testando conexão...' : 'Testar integração'}
            </Button>

            <span className="text-[11px] text-muted-foreground">
              A chave de API é enviada somente em chamadas server-side protegidas.
            </span>
          </div>

          {/* Resultado do Teste */}
          {testResult && (
            <div
              className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                testResult.success
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200'
              }`}
            >
              <div className="font-bold flex items-center gap-1.5">
                {testResult.success ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-rose-600" />
                )}
                {testResult.success ? 'Conexão confirmada!' : 'Falha na conexão'}
              </div>
              <p className="text-[11px] leading-relaxed">
                {testResult.success ? testResult.message : testResult.error}
              </p>
              {testResult.responseTimeMs && (
                <div className="text-[10px] font-mono opacity-80">
                  Tempo de resposta: {testResult.responseTimeMs}ms
                  {testResult.listName ? ` · Lista: ${testResult.listName}` : ''}
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* 2. ABA EVENTOS LIGÁVEIS */}
        <TabsContent value="events" className="space-y-3 pt-3">
          <p className="text-xs text-muted-foreground">
            Escolha quais momentos da jornada do usuário sincronizam automaticamente o contato no
            provedor com tags contextuais:
          </p>

          <div className="space-y-2.5">
            {[
              {
                key: 'lead_captado' as const,
                title: 'Lead da Landing Captado',
                desc: 'Formulários em /carreiras, e-book ou download de material',
                tag: 'lead-criativo',
              },
              {
                key: 'cadastro_conta' as const,
                title: 'Cadastro de Nova Conta',
                desc: 'Novo membro registrado na comunidade ou na Central de Aulas',
                tag: 'membro-comunidade',
              },
              {
                key: 'quiz_concluido' as const,
                title: 'Quiz Vocacional Concluído',
                desc: 'Usuário finalizou o teste de 101 profissões com interesse dominante',
                tag: 'quiz-carreiras',
              },
              {
                key: 'checkout_iniciado' as const,
                title: 'Checkout Iniciado (Carrinho Aberto)',
                desc: 'Visitante abriu o modal de pagamento de um produto da Central',
                tag: 'checkout-iniciado',
              },
              {
                key: 'matricula_paga' as const,
                title: 'Matrícula Paga / Compra Confirmada',
                desc: 'Pagamento Asaas aprovado (PIX, Cartão ou Boleto)',
                tag: 'aluno-matriculado',
              },
            ].map((ev) => (
              <div
                key={ev.key}
                className="flex items-center justify-between p-3 rounded-xl border bg-muted/20 hover:bg-muted/40 transition-colors"
              >
                <div className="space-y-0.5 pr-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-foreground">{ev.title}</span>
                    <Badge variant="outline" className="text-[10px] font-mono">
                      tag: {ev.tag}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">{ev.desc}</p>
                </div>
                <Switch
                  checked={current.events[ev.key] !== false}
                  onCheckedChange={(checked) => handleEventToggle(ev.key, checked)}
                />
              </div>
            ))}
          </div>
        </TabsContent>

        {/* 3. ABA MAPEAMENTO DE CAMPOS */}
        <TabsContent value="mapping" className="space-y-3 pt-3">
          <p className="text-xs text-muted-foreground">
            Mapeie as propriedades internas do portal para os campos correspondentes no seu
            provedor:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl border bg-muted/20 space-y-1.5">
              <Label className="text-xs font-bold">Campo E-mail</Label>
              <Input
                value={current.fieldMapping.email}
                onChange={(e) => handleMappingChange('email', e.target.value)}
                placeholder="email"
                className="font-mono text-xs h-8 rounded-lg"
              />
              <span className="text-[10px] text-muted-foreground">Padrão: email</span>
            </div>

            <div className="p-3 rounded-xl border bg-muted/20 space-y-1.5">
              <Label className="text-xs font-bold">Campo Nome</Label>
              <Input
                value={current.fieldMapping.name}
                onChange={(e) => handleMappingChange('name', e.target.value)}
                placeholder="nome ou FNAME"
                className="font-mono text-xs h-8 rounded-lg"
              />
              <span className="text-[10px] text-muted-foreground">Padrão: nome</span>
            </div>

            <div className="p-3 rounded-xl border bg-muted/20 space-y-1.5">
              <Label className="text-xs font-bold">Campo WhatsApp / Telefone</Label>
              <Input
                value={current.fieldMapping.whatsapp}
                onChange={(e) => handleMappingChange('whatsapp', e.target.value)}
                placeholder="whatsapp ou PHONE"
                className="font-mono text-xs h-8 rounded-lg"
              />
              <span className="text-[10px] text-muted-foreground">Padrão: whatsapp</span>
            </div>
          </div>
        </TabsContent>

        {/* 4. ABA HISTÓRICO DE LOGS */}
        <TabsContent value="logs" className="space-y-3.5 pt-3">
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl border bg-muted/30 space-y-0.5">
              <span className="text-[10px] font-bold uppercase text-muted-foreground">
                Sincronizados Hoje
              </span>
              <div className="text-xl font-black text-emerald-600">{sentToday}</div>
            </div>
            <div className="p-3 rounded-xl border bg-muted/30 space-y-0.5">
              <span className="text-[10px] font-bold uppercase text-muted-foreground">
                Erros Hoje
              </span>
              <div className="text-xl font-black text-rose-600">{errorsToday}</div>
            </div>
            <div className="p-3 rounded-xl border bg-muted/30 space-y-0.5">
              <span className="text-[10px] font-bold uppercase text-muted-foreground">
                Total Carregados
              </span>
              <div className="text-xl font-black text-foreground">{logs.length}</div>
            </div>
            <div className="p-3 rounded-xl border bg-muted/30 flex items-center justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={loadLogs}
                disabled={loadingLogs}
                className="h-8 rounded-lg text-xs font-bold gap-1 w-full"
              >
                <RefreshCw className={`h-3 w-3 ${loadingLogs ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
            </div>
          </div>

          {/* Filtros */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Button
                variant={logFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setLogFilter('all')}
                className="h-7 text-xs rounded-lg px-2.5"
              >
                Todos
              </Button>
              <Button
                variant={logFilter === 'success' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setLogFilter('success')}
                className="h-7 text-xs rounded-lg px-2.5"
              >
                Sucesso
              </Button>
              <Button
                variant={logFilter === 'error' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setLogFilter('error')}
                className="h-7 text-xs rounded-lg px-2.5"
              >
                Falhas
              </Button>
            </div>
          </div>

          {/* Tabela de Logs */}
          <div className="border rounded-xl overflow-hidden">
            {filteredLogs.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                Nenhum log registrado ainda.
              </div>
            ) : (
              <div className="divide-y divide-border/60 max-h-72 overflow-y-auto">
                {filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-muted/30 transition-colors text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {log.status === 'success' ? (
                          <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                        )}
                        <span className="font-bold text-foreground truncate">
                          {maskEmail(log.contact_email)}
                        </span>
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {log.event_type}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {log.provider}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-2 flex-wrap">
                        <span>{new Date(log.created).toLocaleString('pt-BR')}</span>
                        {log.response_time_ms && <span>· {log.response_time_ms}ms</span>}
                        {log.error_message && (
                          <span className="text-rose-600 truncate max-w-xs">
                            · {log.error_message}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                      {log.status === 'error' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleResend(log)}
                          disabled={resendingId === log.id}
                          className="h-7 text-xs rounded-lg gap-1 border-rose-200 hover:bg-rose-50 text-rose-700"
                        >
                          <Send className="h-3 w-3" />
                          {resendingId === log.id ? 'Reenviando...' : 'Reenviar'}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </Card>
  )
}

export default EmailMarketingSettingsCard

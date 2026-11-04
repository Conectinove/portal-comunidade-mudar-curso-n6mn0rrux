import React, { useState, useEffect } from 'react'
import {
  Webhook,
  CheckCircle2,
  AlertCircle,
  Play,
  Activity,
  Plus,
  Trash2,
  RefreshCw,
  Clock,
  ShieldCheck,
  Send,
  Sliders,
  FileSpreadsheet,
  Layers,
  Code,
  Check,
  X,
  ExternalLink,
  KeyRound,
} from 'lucide-react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  listCrmIntegrations,
  saveCrmIntegration,
  deleteCrmIntegration,
  sendTestLeadToCrm,
  pingCrmWebhook,
  listCrmLogs,
  resendCrmLog,
  CRM_DEFAULT_EVENTS,
  CrmIntegration,
  CrmLogRecord,
  CrmCustomHeader,
  CrmPayloadFormat,
  CrmPingResult,
} from '@/services/crmIntegrationService'
import { useToast } from '@/hooks/use-toast'

export function CrmIntegrationCard() {
  const { toast } = useToast()
  const [integrations, setIntegrations] = useState<CrmIntegration[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'config' | 'events' | 'advanced' | 'logs'>('config')

  // Estado do formulário da integração selecionada / nova
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [name, setName] = useState('Webhook CRM Principal')
  const [provider, setProvider] = useState('webhook')
  const [endpointUrl, setEndpointUrl] = useState('')
  const [httpMethod, setHttpMethod] = useState<'POST' | 'PUT'>('POST')
  const [payloadFormat, setPayloadFormat] = useState<CrmPayloadFormat>('flat_json')
  const [authHeaderName, setAuthHeaderName] = useState('Authorization')
  const [authHeaderPrefix, setAuthHeaderPrefix] = useState('Bearer')
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)
  const [active, setActive] = useState(true)
  const [maskPhone, setMaskPhone] = useState(true)
  const [eventsEnabled, setEventsEnabled] = useState<string[]>([
    'lead_novo',
    'lead_qualificado',
    'venda',
    'matricula',
  ])
  const [customHeaders, setCustomHeaders] = useState<CrmCustomHeader[]>([])
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>({
    nome: 'nome',
    email: 'email',
    whatsapp: 'whatsapp',
    score: 'score',
    curso_interesse: 'curso_interesse',
    valor: 'valor',
  })

  // Teste de conexão / Ping
  const [testingPing, setTestingPing] = useState(false)
  const [pingResult, setPingResult] = useState<CrmPingResult | null>(null)

  // Teste de Lead
  const [sendingTest, setSendingTest] = useState(false)
  const [testEventType, setTestEventType] = useState('lead_qualificado')

  // Logs
  const [logs, setLogs] = useState<CrmLogRecord[]>([])
  const [loadingLogs, setLoadingLogs] = useState(false)
  const [logFilterStatus, setLogFilterStatus] = useState<'all' | 'success' | 'error'>('all')
  const [logFilterEvent, setLogFilterEvent] = useState<string>('all')
  const [logFilterIntegration, setLogFilterIntegration] = useState<string>('all')
  const [logFilterPeriod, setLogFilterPeriod] = useState<'all' | 'today' | '7d' | '30d'>('all')
  const [logFilterSegment, setLogFilterSegment] = useState<string>('all')
  const [testingEndpointId, setTestingEndpointId] = useState<string | null>(null)
  const [resendingLogId, setResendingLogId] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    const list = await listCrmIntegrations()
    setIntegrations(list)

    if (list.length > 0) {
      applyIntegrationToForm(list[0])
    } else {
      resetForm()
    }
    setLoading(false)
  }

  const loadLogsData = async () => {
    setLoadingLogs(true)
    const items = await listCrmLogs(100)
    setLogs(items)
    setLoadingLogs(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (activeTab === 'logs') {
      loadLogsData()
    }
  }, [activeTab])

  const applyIntegrationToForm = (item: CrmIntegration) => {
    setSelectedId(item.id)
    setName(item.name || 'Webhook CRM Principal')
    setProvider(item.provider || 'webhook')
    setEndpointUrl(item.endpoint_url || '')
    setHttpMethod(item.http_method || 'POST')
    setPayloadFormat(item.payload_format || 'flat_json')
    setAuthHeaderName(item.auth_header_name || 'Authorization')
    setAuthHeaderPrefix(item.auth_header_prefix || 'Bearer')
    setApiKeyInput(item.api_key_hint || '')
    setActive(item.active !== false)
    setMaskPhone(item.mask_phone !== false)
    setEventsEnabled(
      item.events_enabled && item.events_enabled.length > 0
        ? item.events_enabled
        : ['lead_novo', 'lead_qualificado', 'venda', 'matricula'],
    )
    setCustomHeaders(item.custom_headers || [])
    setFieldMapping(
      item.field_mapping && Object.keys(item.field_mapping).length > 0
        ? item.field_mapping
        : {
            nome: 'nome',
            email: 'email',
            whatsapp: 'whatsapp',
            score: 'score',
            curso_interesse: 'curso_interesse',
            valor: 'valor',
          },
    )
    setPingResult(null)
  }

  const resetForm = () => {
    setSelectedId(null)
    setName('Nova Integração CRM')
    setProvider('webhook')
    setEndpointUrl('')
    setHttpMethod('POST')
    setPayloadFormat('flat_json')
    setAuthHeaderName('Authorization')
    setAuthHeaderPrefix('Bearer')
    setApiKeyInput('')
    setActive(true)
    setMaskPhone(true)
    setEventsEnabled(['lead_novo', 'lead_qualificado', 'venda', 'matricula'])
    setCustomHeaders([])
    setFieldMapping({
      nome: 'nome',
      email: 'email',
      whatsapp: 'whatsapp',
      score: 'score',
      curso_interesse: 'curso_interesse',
      valor: 'valor',
    })
    setPingResult(null)
  }

  const handleSave = async () => {
    if (!endpointUrl || !endpointUrl.startsWith('http')) {
      toast({
        title: 'URL inválida',
        description: 'Informe uma URL válida iniciando com https:// ou http://',
        variant: 'destructive',
      })
      return
    }

    try {
      const saved = await saveCrmIntegration({
        id: selectedId || undefined,
        name,
        provider,
        endpoint_url: endpointUrl,
        http_method: httpMethod,
        payload_format: payloadFormat,
        auth_header_name: authHeaderName,
        auth_header_prefix: authHeaderPrefix,
        api_key_hint: apiKeyInput,
        active,
        events_enabled: eventsEnabled,
        mask_phone: maskPhone,
        custom_headers: customHeaders.filter((h) => h.name.trim() !== ''),
        field_mapping: fieldMapping,
      })

      toast({
        title: 'Configurações salvas',
        description: 'A integração com o CRM foi gravada com sucesso.',
      })
      loadData()
      setSelectedId(saved.id)
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err.message || 'Não foi possível gravar no banco.',
        variant: 'destructive',
      })
    }
  }

  const handleDelete = async () => {
    if (!selectedId) return
    if (!window.confirm('Tem certeza que deseja remover esta integração?')) return
    const ok = await deleteCrmIntegration(selectedId)
    if (ok) {
      toast({ title: 'Integração excluída' })
      loadData()
    }
  }

  const handlePingTest = async () => {
    if (!endpointUrl || !endpointUrl.startsWith('http')) {
      toast({
        title: 'URL obrigatória',
        description: 'Digite a URL do webhook antes de testar a conexão.',
        variant: 'destructive',
      })
      return
    }
    setTestingPing(true)
    setPingResult(null)
    try {
      const res = await pingCrmWebhook({
        endpoint_url: endpointUrl,
        http_method: httpMethod,
        auth_header_name: authHeaderName,
        auth_header_prefix: authHeaderPrefix,
        api_key: apiKeyInput,
        custom_headers: customHeaders,
      })
      setPingResult(res)
      if (res.success) {
        toast({
          title: 'Conexão OK!',
          description: `HTTP ${res.status_code} em ${res.response_time_ms}ms`,
        })
      } else {
        toast({
          title: 'Falha no teste de conexão',
          description: res.friendly_message,
          variant: 'destructive',
        })
      }
    } catch (err: any) {
      toast({
        title: 'Erro ao conectar',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setTestingPing(false)
    }
  }

  const handleSendTestLead = async () => {
    if (!selectedId) {
      toast({
        title: 'Salve antes de testar',
        description: 'Grave a configuração antes de disparar o lead de teste.',
        variant: 'destructive',
      })
      return
    }
    setSendingTest(true)
    try {
      const res = await sendTestLeadToCrm(selectedId, apiKeyInput, testEventType)
      const first = res.results?.[0]
      if (first?.success) {
        toast({
          title: 'Lead de teste disparado com sucesso!',
          description: `Status: HTTP ${first.status_code} (${first.response_time_ms}ms)`,
        })
      } else {
        toast({
          title: 'CRM respondeu com erro',
          description: first?.error || 'Verifique o endpoint ou cabeçalhos de autenticação.',
          variant: 'destructive',
        })
      }
      loadData()
      if (activeTab === 'logs') loadLogsData()
    } catch (err: any) {
      toast({
        title: 'Erro no disparo de teste',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setSendingTest(false)
    }
  }

  const handleResendLog = async (logId: string) => {
    setResendingLogId(logId)
    try {
      const res = await resendCrmLog(logId)
      if (res.success) {
        toast({
          title: 'Evento reenviado!',
          description: res.message,
        })
      } else {
        toast({
          title: 'Falha no reenvio',
          description: res.message,
          variant: 'destructive',
        })
      }
      loadLogsData()
    } catch (err: any) {
      toast({
        title: 'Erro ao reenviar',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setResendingLogId(null)
    }
  }

  const handleExportCsv = () => {
    if (filteredLogs.length === 0) {
      toast({ title: 'Nenhum log para exportar' })
      return
    }

    const headers = ['Data', 'Evento', 'Status', 'HTTP Code', 'Tempo (ms)', 'Endpoint', 'Erro']
    const rows = filteredLogs.map((l) => [
      `"${new Date(l.created).toLocaleString('pt-BR')}"`,
      `"${l.event_type}"`,
      `"${l.status}"`,
      l.status_code || '',
      l.response_time_ms || '',
      `"${l.endpoint_url}"`,
      `"${(l.error_message || '').replace(/"/g, '""')}"`,
    ])

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `crm_logs_mudarcurso_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const toggleEvent = (key: string) => {
    setEventsEnabled((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    )
  }

  const addCustomHeader = () => {
    setCustomHeaders((prev) => [...prev, { name: '', value: '' }])
  }

  const updateCustomHeader = (idx: number, field: 'name' | 'value', val: string) => {
    setCustomHeaders((prev) => {
      const next = [...prev]
      next[idx] = { ...next[idx], [field]: val }
      return next
    })
  }

  const removeCustomHeader = (idx: number) => {
    setCustomHeaders((prev) => prev.filter((_, i) => i !== idx))
  }

  const currentItem = integrations.find((i) => i.id === selectedId)

  const handleTestSpecificEndpoint = async (item: CrmIntegration) => {
    if (!item.endpoint_url || !item.endpoint_url.startsWith('http')) {
      toast({
        title: 'Endpoint sem URL válida',
        description: 'Configure uma URL HTTP/HTTPS para este endpoint.',
        variant: 'destructive',
      })
      return
    }
    setTestingEndpointId(item.id)
    try {
      const res = await pingCrmWebhook({
        endpoint_url: item.endpoint_url,
        http_method: item.http_method || 'POST',
        auth_header_name: item.auth_header_name,
        auth_header_prefix: item.auth_header_prefix,
        api_key: item.api_key_hint,
        custom_headers: item.custom_headers,
      })
      if (res.success) {
        toast({
          title: `Teste OK: ${item.name}`,
          description: `HTTP ${res.status_code} em ${res.response_time_ms}ms`,
        })
      } else {
        toast({
          title: `Falha no teste: ${item.name}`,
          description: res.friendly_message,
          variant: 'destructive',
        })
      }
      loadData()
      if (activeTab === 'logs') loadLogsData()
    } catch (err: any) {
      toast({
        title: 'Erro ao testar endpoint',
        description: err.message,
        variant: 'destructive',
      })
    } finally {
      setTestingEndpointId(null)
    }
  }

  const handleToggleIntegrationActive = async (item: CrmIntegration, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const nextActive = !item.active
      await saveCrmIntegration({
        ...item,
        active: nextActive,
      })
      toast({
        title: nextActive ? 'Integração ativada' : 'Integração pausada',
        description: `${item.name} agora está ${nextActive ? 'ativa' : 'inativa'}.`,
      })
      loadData()
      if (selectedId === item.id) {
        setActive(nextActive)
      }
    } catch (err: any) {
      toast({
        title: 'Erro ao alternar status',
        description: err.message,
        variant: 'destructive',
      })
    }
  }

  // Filtragem dos logs
  const filteredLogs = logs.filter((log) => {
    if (logFilterStatus !== 'all' && log.status !== logFilterStatus) return false
    if (logFilterEvent !== 'all' && log.event_type !== logFilterEvent) return false
    if (logFilterIntegration !== 'all') {
      const matched = integrations.find((i) => i.id === logFilterIntegration)
      if (matched && matched.endpoint_url && log.endpoint_url !== matched.endpoint_url) {
        return false
      }
    }
    if (logFilterSegment !== 'all') {
      const payloadStr =
        typeof log.payload_sent === 'string'
          ? log.payload_sent
          : JSON.stringify(log.payload_sent || {})
      if (!payloadStr.toLowerCase().includes(logFilterSegment.toLowerCase())) {
        return false
      }
    }
    if (logFilterPeriod !== 'all') {
      const logTime = new Date(log.created).getTime()
      const now = Date.now()
      if (logFilterPeriod === 'today') {
        const startOfDay = new Date().setHours(0, 0, 0, 0)
        if (logTime < startOfDay) return false
      } else if (logFilterPeriod === '7d') {
        if (now - logTime > 7 * 86400 * 1000) return false
      } else if (logFilterPeriod === '30d') {
        if (now - logTime > 30 * 86400 * 1000) return false
      }
    }
    return true
  })

  return (
    <Card className="border border-violet-200 dark:border-violet-900/40 shadow-sm bg-white dark:bg-zinc-950">
      <CardHeader className="bg-gradient-to-r from-violet-500/10 via-purple-500/5 to-transparent pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-violet-600 text-white shadow-md shadow-violet-500/20">
              <Webhook className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold flex items-center gap-2 text-zinc-900 dark:text-zinc-100">
                Integração com CRM Externo
                <Badge
                  variant="outline"
                  className="border-violet-300 text-violet-700 dark:text-violet-300"
                >
                  v2.0 Webhook Avançado
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs text-zinc-600 dark:text-zinc-400">
                Sincronize leads, compras, matrículas, cadastros e quizzes com HubSpot, RD Station,
                Pipedrive, ActiveCampaign ou Webhook próprio.
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={resetForm}
              className="text-xs gap-1 border-violet-300 text-violet-700 hover:bg-violet-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Webhook
            </Button>
            {integrations.length > 1 && (
              <Select
                value={selectedId || ''}
                onValueChange={(val) => {
                  const found = integrations.find((i) => i.id === val)
                  if (found) applyIntegrationToForm(found)
                }}
              >
                <SelectTrigger className="w-[180px] h-8 text-xs">
                  <SelectValue placeholder="Selecionar CRM" />
                </SelectTrigger>
                <SelectContent>
                  {integrations.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* LISTA DE INTEGRAÇÕES CADASTRADAS (MULTI-ENDPOINT COM TOGGLES E TESTE INDIVIDUAL) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <span>Endpoints & Integrações Ativas</span>
              <Badge variant="secondary" className="text-[10px]">
                {integrations.length} configurada{integrations.length === 1 ? '' : 's'}
              </Badge>
            </h4>
            <span className="text-[11px] text-zinc-500">
              Selecione para editar ou execute testes em tempo real por endpoint
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {integrations.map((item) => {
              const isSelected = item.id === selectedId
              const isTesting = testingEndpointId === item.id
              const eventsCount = item.events_enabled?.length || 0

              return (
                <div
                  key={item.id}
                  onClick={() => applyIntegrationToForm(item)}
                  className={`p-3 rounded-lg border text-xs transition-all cursor-pointer relative flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'border-violet-500 bg-violet-50/40 dark:bg-violet-950/20 shadow-sm ring-1 ring-violet-400'
                      : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 hover:border-zinc-300'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-bold text-zinc-900 dark:text-zinc-100 truncate flex-1">
                        {item.name || 'Webhook sem nome'}
                      </span>
                      <div
                        className="flex items-center gap-1.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Switch
                          checked={item.active !== false}
                          onCheckedChange={() => handleToggleIntegrationActive(item, {} as any)}
                          className="scale-75 origin-right"
                          title={item.active !== false ? 'Desativar endpoint' : 'Ativar endpoint'}
                        />
                        <Badge
                          variant={item.active !== false ? 'default' : 'secondary'}
                          className={`text-[9px] py-0 px-1.5 h-4 ${
                            item.active !== false
                              ? 'bg-emerald-600 hover:bg-emerald-700'
                              : 'bg-zinc-300 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {item.active !== false ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                    </div>

                    <p
                      className="font-mono text-[10px] text-zinc-500 truncate"
                      title={item.endpoint_url}
                    >
                      {item.endpoint_url || 'Sem URL configurada'}
                    </p>

                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <Badge
                        variant="outline"
                        className="text-[10px] py-0 h-4 border-violet-200 text-violet-700 dark:text-violet-300"
                      >
                        {eventsCount} evento{eventsCount === 1 ? '' : 's'}
                      </Badge>
                      {item.last_sync_status === 'success' ? (
                        <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-200 dark:text-emerald-300 text-[10px] py-0 h-4 gap-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" /> OK
                        </Badge>
                      ) : item.last_sync_status === 'error' ? (
                        <Badge variant="destructive" className="text-[10px] py-0 h-4 gap-0.5">
                          <AlertCircle className="w-2.5 h-2.5" /> Erro
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  <div
                    className="pt-2 border-t flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[10px] text-zinc-400">
                      {item.last_sync_at
                        ? new Date(item.last_sync_at).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Nunca testado'}
                    </span>

                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isTesting}
                      onClick={() => handleTestSpecificEndpoint(item)}
                      className="h-6 text-[10px] px-2 gap-1 border-violet-300 text-violet-700 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                    >
                      {isTesting ? (
                        <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                      ) : (
                        <Play className="w-2.5 h-2.5" />
                      )}
                      Testar Endpoint
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Status bar da integração selecionada */}
        {currentItem && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-zinc-50 dark:bg-zinc-900/60 rounded-lg border text-xs">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                Editando:{' '}
                <span className="text-violet-600 dark:text-violet-400 font-bold">
                  {currentItem.name}
                </span>
              </span>
              {currentItem.last_sync_status === 'success' ? (
                <Badge className="bg-emerald-600 hover:bg-emerald-700 gap-1 text-[11px]">
                  <CheckCircle2 className="w-3 h-3" /> Conectado / Sucesso
                </Badge>
              ) : currentItem.last_sync_status === 'error' ? (
                <Badge variant="destructive" className="gap-1 text-[11px]">
                  <AlertCircle className="w-3 h-3" /> Falha recente
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[11px]">
                  Nunca sincronizado
                </Badge>
              )}
              {currentItem.last_sync_at && (
                <span className="text-zinc-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(currentItem.last_sync_at).toLocaleString('pt-BR')}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-zinc-600 dark:text-zinc-400">
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                {currentItem.success_count || 0} sucessos
              </span>
              <span>•</span>
              <span className="text-rose-700 dark:text-rose-400 font-medium">
                {currentItem.error_count || 0} erros
              </span>
            </div>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="w-full">
          <TabsList className="grid grid-cols-4 w-full bg-violet-50/50 dark:bg-zinc-900 p-1">
            <TabsTrigger value="config" className="text-xs gap-1.5">
              <Sliders className="w-3.5 h-3.5" />
              Endpoint & Auth
            </TabsTrigger>
            <TabsTrigger value="events" className="text-xs gap-1.5">
              <Activity className="w-3.5 h-3.5" />
              Eventos ({eventsEnabled.length})
            </TabsTrigger>
            <TabsTrigger value="advanced" className="text-xs gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              Headers & Mapeamento
            </TabsTrigger>
            <TabsTrigger value="logs" className="text-xs gap-1.5">
              <Code className="w-3.5 h-3.5" />
              Histórico de Logs ({logs.length})
            </TabsTrigger>
          </TabsList>

          {/* ABA 1: ENDPOINT & AUTENTICAÇÃO */}
          <TabsContent value="config" className="space-y-4 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2 space-y-1.5">
                <Label className="text-xs font-semibold">Identificação da Integração</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: RD Station - Funil Principal"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Provedor CRM</Label>
                <Select value={provider} onValueChange={setProvider}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="webhook">Webhook Genérico</SelectItem>
                    <SelectItem value="rd_station">RD Station Marketing</SelectItem>
                    <SelectItem value="hubspot">HubSpot CRM</SelectItem>
                    <SelectItem value="pipedrive">Pipedrive</SelectItem>
                    <SelectItem value="active_campaign">ActiveCampaign</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-3 space-y-1.5">
                <Label className="text-xs font-semibold flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-zinc-900 dark:text-zinc-100">
                    <Webhook className="w-3.5 h-3.5 text-violet-600" />
                    URL do Webhook do CRM (Endpoint de Destino) *
                  </span>
                  <span className="text-[11px] text-zinc-500 font-normal">
                    URL visível e editável para conferência do Admin Master
                  </span>
                </Label>
                <div className="relative">
                  <Input
                    type="url"
                    value={endpointUrl}
                    onChange={(e) => setEndpointUrl(e.target.value)}
                    placeholder="https://api.rd.services/platform/conversions ou https://hooks.zapier.com/hooks/catch/..."
                    className={`h-9 text-xs font-mono pr-28 ${
                      endpointUrl &&
                      !endpointUrl.startsWith('http://') &&
                      !endpointUrl.startsWith('https://')
                        ? 'border-rose-400 focus-visible:ring-rose-400'
                        : endpointUrl.startsWith('https://')
                          ? 'border-emerald-300 dark:border-emerald-800'
                          : ''
                    }`}
                  />
                  <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {endpointUrl ? (
                      endpointUrl.startsWith('https://') ? (
                        <Badge
                          variant="outline"
                          className="text-[10px] py-0 h-5 border-emerald-400 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40"
                        >
                          HTTPS OK
                        </Badge>
                      ) : endpointUrl.startsWith('http://') ? (
                        <Badge
                          variant="outline"
                          className="text-[10px] py-0 h-5 border-amber-400 text-amber-700 bg-amber-50"
                        >
                          HTTP
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="text-[10px] py-0 h-5">
                          Inválida
                        </Badge>
                      )
                    ) : (
                      <span className="text-[10px] text-zinc-400 mr-1 font-mono">
                        Não configurado
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-zinc-500">
                  Cole aqui a URL completa do endpoint fornecido pelo seu CRM (HubSpot, RD Station,
                  ActiveCampaign, Zapier, n8n ou Webhook HTTP próprio). A URL nunca é mascarada para
                  o administrador.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Método HTTP</Label>
                <Select value={httpMethod} onValueChange={(v: 'POST' | 'PUT') => setHttpMethod(v)}>
                  <SelectTrigger className="h-9 text-xs font-mono">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="POST">POST (Padrão)</SelectItem>
                    <SelectItem value="PUT">PUT (Atualizar)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Formato do Payload</Label>
                <Select
                  value={payloadFormat}
                  onValueChange={(v: CrmPayloadFormat) => setPayloadFormat(v)}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="flat_json">JSON Plano (Flat Webhook)</SelectItem>
                    <SelectItem value="nested_crm">JSON Aninhado (HubSpot / RD)</SelectItem>
                    <SelectItem value="form_urlencoded">Form Urlencoded</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Header de Autorização</Label>
                <Input
                  value={authHeaderName}
                  onChange={(e) => setAuthHeaderName(e.target.value)}
                  placeholder="Authorization ou token"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Prefixo do Token</Label>
                <Input
                  value={authHeaderPrefix}
                  onChange={(e) => setAuthHeaderPrefix(e.target.value)}
                  placeholder="Bearer (ou vazio)"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-zinc-500" />
                  Chave de API / Token do CRM (Opcional)
                </Label>
                <span className="text-[11px] text-zinc-500 font-normal">
                  Pode ser informado aqui ou via segredo de ambiente{' '}
                  <code className="text-[10px] bg-zinc-100 dark:bg-zinc-800 px-1 rounded">
                    CRM_API_KEY
                  </code>
                </span>
              </div>
              <div className="relative">
                <Input
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Insira o Bearer token ou chave de API privada do seu CRM..."
                  className="h-9 text-xs font-mono pr-20"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowApiKey((v) => !v)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-2 text-[11px] text-zinc-500 hover:text-zinc-800"
                >
                  {showApiKey ? 'Ocultar' : 'Ver chave'}
                </Button>
              </div>
            </div>

            {/* Teste de conexão rápido (Ping) */}
            <div className="p-3 bg-violet-50/70 dark:bg-violet-950/20 border border-violet-200 dark:border-violet-900/50 rounded-lg space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-violet-900 dark:text-violet-200 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-violet-600" />
                    Teste Real de Conexão (Ping)
                  </h4>
                  <p className="text-[11px] text-violet-700 dark:text-violet-300">
                    Envia um pacote de verificação ao webhook para medir tempo de resposta e validar
                    status HTTP.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePingTest}
                  disabled={testingPing}
                  className="h-8 text-xs gap-1 border-violet-300 text-violet-800 bg-white hover:bg-violet-50 dark:bg-zinc-900"
                >
                  {testingPing ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  {testingPing ? 'Testando...' : 'Testar Conexão (Ping)'}
                </Button>
              </div>

              {pingResult && (
                <div
                  className={`mt-2 p-2.5 rounded border text-xs flex items-start gap-2 ${
                    pingResult.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-300'
                      : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-300'
                  }`}
                >
                  {pingResult.success ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  )}
                  <div className="flex-1 space-y-1">
                    <div className="font-semibold flex items-center justify-between">
                      <span>{pingResult.friendly_message}</span>
                      <span className="font-mono text-[11px]">
                        HTTP {pingResult.status_code} • {pingResult.response_time_ms}ms
                      </span>
                    </div>
                    {pingResult.response_sample && (
                      <p className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 truncate">
                        Resposta: {pingResult.response_sample}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch checked={active} onCheckedChange={setActive} id="switch-active" />
                  <Label htmlFor="switch-active" className="text-xs cursor-pointer">
                    Integração Ativa
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={maskPhone} onCheckedChange={setMaskPhone} id="switch-mask" />
                  <Label
                    htmlFor="switch-mask"
                    className="text-xs cursor-pointer flex items-center gap-1"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Mascarar telefone LGPD: (XX) 9****-**12
                  </Label>
                </div>
              </div>

              {selectedId && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDelete}
                  className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8 gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Excluir Integração
                </Button>
              )}
            </div>
          </TabsContent>

          {/* ABA 2: EVENTOS DISPARÁVEIS */}
          <TabsContent value="events" className="space-y-4 pt-2">
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Selecione quais eventos enviar automaticamente ao CRM
              </h4>
              <p className="text-[11px] text-zinc-500">
                O servidor sincroniza em tempo real apenas os eventos marcados abaixo.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CRM_DEFAULT_EVENTS.map((evt) => {
                const isChecked = eventsEnabled.includes(evt.key)
                return (
                  <div
                    key={evt.key}
                    onClick={() => toggleEvent(evt.key)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all flex items-start gap-3 ${
                      isChecked
                        ? 'border-violet-500 bg-violet-50/50 dark:bg-violet-950/20 shadow-sm'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/40'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center border transition-colors ${
                        isChecked
                          ? 'bg-violet-600 border-violet-600 text-white'
                          : 'border-zinc-400 bg-white dark:bg-zinc-800'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {evt.label}
                        </span>
                        <code className="text-[10px] text-zinc-500 font-mono">{evt.key}</code>
                      </div>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{evt.desc}</p>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Teste manual com evento selecionado */}
            <div className="p-3 bg-zinc-50 dark:bg-zinc-900/60 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-violet-600" />
                  Disparo de Teste com Amostra Completa
                </span>
                <p className="text-[11px] text-zinc-500">
                  Envia um payload realista com dados de aluno, score, curso e UTMs.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Select value={testEventType} onValueChange={setTestEventType}>
                  <SelectTrigger className="w-[180px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CRM_DEFAULT_EVENTS.map((e) => (
                      <SelectItem key={e.key} value={e.key}>
                        {e.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  size="sm"
                  onClick={handleSendTestLead}
                  disabled={sendingTest || !selectedId}
                  className="h-8 text-xs gap-1.5 bg-violet-600 hover:bg-violet-700 text-white"
                >
                  {sendingTest ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  {sendingTest ? 'Enviando...' : 'Enviar Lead de Teste'}
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* ABA 3: HEADERS CUSTOMIZADOS & MAPEAMENTO DE CAMPOS */}
          <TabsContent value="advanced" className="space-y-4 pt-2">
            {/* Headers Customizados */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    Headers Personalizados
                  </h4>
                  <p className="text-[11px] text-zinc-500">
                    Adicione cabeçalhos HTTP adicionais exigidos pelo seu CRM (ex: X-Tenant-Id,
                    X-Api-Key).
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addCustomHeader}
                  className="h-7 text-xs gap-1 border-violet-300 text-violet-700"
                >
                  <Plus className="w-3 h-3" />
                  Adicionar Header
                </Button>
              </div>

              {customHeaders.length === 0 ? (
                <div className="p-3 text-center border border-dashed rounded-lg text-xs text-zinc-500">
                  Nenhum cabeçalho personalizado. O webhook utilizará apenas Content-Type e
                  Authorization padrão.
                </div>
              ) : (
                <div className="space-y-2">
                  {customHeaders.map((header, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Input
                        value={header.name}
                        onChange={(e) => updateCustomHeader(idx, 'name', e.target.value)}
                        placeholder="Nome (ex: X-Custom-Token)"
                        className="h-8 text-xs font-mono"
                      />
                      <Input
                        value={header.value}
                        onChange={(e) => updateCustomHeader(idx, 'value', e.target.value)}
                        placeholder="Valor do header"
                        className="h-8 text-xs font-mono"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeCustomHeader(idx)}
                        className="h-8 w-8 text-zinc-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mapeamento de Campos */}
            <div className="space-y-2 pt-2 border-t">
              <div>
                <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Mapeamento de Campos (Interno → CRM)
                </h4>
                <p className="text-[11px] text-zinc-500">
                  Defina o nome da chave que seu CRM espera receber para cada campo do portal.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {[
                  { key: 'nome', label: 'Nome Completo', default: 'nome' },
                  { key: 'email', label: 'E-mail', default: 'email' },
                  { key: 'whatsapp', label: 'WhatsApp / Telefone', default: 'whatsapp' },
                  { key: 'score', label: 'Score do Lead', default: 'score' },
                  {
                    key: 'curso_interesse',
                    label: 'Curso de Interesse',
                    default: 'curso_interesse',
                  },
                  { key: 'valor', label: 'Valor da Matrícula', default: 'valor' },
                  { key: 'origem', label: 'Origem do Tráfego', default: 'origem' },
                  { key: 'quiz_resultado', label: 'Resultado do Quiz', default: 'quiz_resultado' },
                  {
                    key: 'post_titulo',
                    label: 'Título do Post Compartilhado',
                    default: 'post_titulo',
                  },
                ].map((f) => (
                  <div key={f.key} className="p-2 border rounded-md bg-zinc-50 dark:bg-zinc-900/40">
                    <Label className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                      {f.label}{' '}
                      <span className="font-mono text-[10px] text-zinc-400">({f.key})</span>
                    </Label>
                    <Input
                      value={fieldMapping[f.key] ?? f.default}
                      onChange={(e) =>
                        setFieldMapping((prev) => ({ ...prev, [f.key]: e.target.value }))
                      }
                      placeholder={f.default}
                      className="h-7 text-xs font-mono mt-1"
                    />
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* ABA 4: HISTÓRICO DE LOGS E AUDITORIA */}
          <TabsContent value="logs" className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Select value={logFilterIntegration} onValueChange={setLogFilterIntegration}>
                  <SelectTrigger className="w-[160px] h-8 text-xs">
                    <SelectValue placeholder="Integração" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as Integrações</SelectItem>
                    {integrations.map((i) => (
                      <SelectItem key={i.id} value={i.id}>
                        {i.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={logFilterStatus}
                  onValueChange={(v: 'all' | 'success' | 'error') => setLogFilterStatus(v)}
                >
                  <SelectTrigger className="w-[120px] h-8 text-xs">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Status</SelectItem>
                    <SelectItem value="success">Apenas Sucesso</SelectItem>
                    <SelectItem value="error">Apenas Erros</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={logFilterEvent} onValueChange={setLogFilterEvent}>
                  <SelectTrigger className="w-[140px] h-8 text-xs">
                    <SelectValue placeholder="Evento" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Eventos</SelectItem>
                    {CRM_DEFAULT_EVENTS.map((e) => (
                      <SelectItem key={e.key} value={e.key}>
                        {e.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={logFilterPeriod}
                  onValueChange={(v: 'all' | 'today' | '7d' | '30d') => setLogFilterPeriod(v)}
                >
                  <SelectTrigger className="w-[120px] h-8 text-xs">
                    <SelectValue placeholder="Período" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todo o Período</SelectItem>
                    <SelectItem value="today">Hoje</SelectItem>
                    <SelectItem value="7d">Últimos 7 dias</SelectItem>
                    <SelectItem value="30d">Últimos 30 dias</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={logFilterSegment} onValueChange={setLogFilterSegment}>
                  <SelectTrigger className="w-[150px] h-8 text-xs">
                    <SelectValue placeholder="Segmento" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Segmentos</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="informatica">Informática</SelectItem>
                    <SelectItem value="redacao">Redação</SelectItem>
                    <SelectItem value="concursos">Concursos</SelectItem>
                    <SelectItem value="ativo">Membros Ativos</SelectItem>
                    <SelectItem value="inativo">Inativos</SelectItem>
                    <SelectItem value="visitante">Visitantes</SelectItem>
                    <SelectItem value="lead">Leads</SelectItem>
                    <SelectItem value="aluno">Alunos Ativos</SelectItem>
                    <SelectItem value="concluinte">Concluintes</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadLogsData}
                  disabled={loadingLogs}
                  className="h-8 text-xs gap-1 border-zinc-300"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                  Atualizar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCsv}
                  className="h-8 text-xs gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Exportar CSV
                </Button>
              </div>
            </div>

            {/* Contadores e Métricas de Envios por Segmento e Evento */}
            <div className="p-3.5 rounded-xl border border-violet-100 bg-violet-50/40 dark:border-violet-900/40 dark:bg-violet-950/20 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-violet-900 dark:text-violet-200">
                  Envios Recentes por Evento & Segmento ({filteredLogs.length} logs)
                </span>
                <span className="text-[10px] text-zinc-500">
                  {filteredLogs.filter((l) => l.status === 'success').length} sucesso /{' '}
                  {filteredLogs.filter((l) => l.status === 'error').length} falhas
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(
                  filteredLogs.reduce<Record<string, number>>((acc, l) => {
                    const evt = l.event_type || 'outro'
                    acc[evt] = (acc[evt] || 0) + 1
                    return acc
                  }, {}),
                ).map(([evt, count]) => (
                  <Badge
                    key={evt}
                    variant="outline"
                    className="text-[10px] bg-white dark:bg-zinc-900 border-violet-200 text-violet-800 dark:text-violet-300 font-semibold"
                  >
                    {evt}: {count}
                  </Badge>
                ))}
              </div>
            </div>

            {loadingLogs ? (
              <div className="p-8 text-center text-xs text-zinc-500">Carregando logs do CRM...</div>
            ) : filteredLogs.length === 0 ? (
              <div className="p-8 text-center border border-dashed rounded-lg text-xs text-zinc-500">
                Nenhum log encontrado para os filtros selecionados.
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden divide-y divide-zinc-200 dark:divide-zinc-800 max-h-[400px] overflow-y-auto">
                {filteredLogs.map((log) => {
                  const isSuccess = log.status === 'success'
                  return (
                    <div
                      key={log.id}
                      className="p-3 text-xs bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-900/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isSuccess ? (
                            <Badge className="bg-emerald-600 hover:bg-emerald-700 text-[10px] gap-1 py-0 h-5">
                              <CheckCircle2 className="w-3 h-3" /> HTTP {log.status_code || 200}
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="text-[10px] gap-1 py-0 h-5">
                              <AlertCircle className="w-3 h-3" /> HTTP {log.status_code || 500}
                            </Badge>
                          )}

                          <Badge variant="outline" className="font-mono text-[10px] py-0 h-5">
                            {log.event_type}
                          </Badge>

                          {log.http_method && (
                            <Badge variant="secondary" className="font-mono text-[10px] py-0 h-5">
                              {log.http_method}
                            </Badge>
                          )}

                          {log.is_test && (
                            <Badge className="bg-amber-500 hover:bg-amber-600 text-[10px] py-0 h-5">
                              Teste
                            </Badge>
                          )}

                          {log.is_resend && (
                            <Badge className="bg-blue-600 hover:bg-blue-700 text-[10px] py-0 h-5">
                              Reenvio
                            </Badge>
                          )}

                          <span className="text-[11px] text-zinc-400">
                            {new Date(log.created).toLocaleString('pt-BR')}
                          </span>

                          {log.response_time_ms !== undefined && (
                            <span className="text-[10px] text-zinc-500">
                              ({log.response_time_ms}ms)
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 truncate">
                          {log.endpoint_url}
                        </p>

                        {log.error_message && (
                          <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium truncate">
                            Erro: {log.error_message}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleResendLog(log.id)}
                          disabled={resendingLogId === log.id}
                          className="h-7 text-xs gap-1 border-violet-300 text-violet-700 hover:bg-violet-50"
                        >
                          <RefreshCw
                            className={`w-3 h-3 ${resendingLogId === log.id ? 'animate-spin' : ''}`}
                          />
                          Reenviar
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>

      <CardFooter className="bg-zinc-50/70 dark:bg-zinc-900/50 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3">
        <p className="text-xs text-zinc-500">
          Disparos ocorrem automaticamente no Lead Scoring, Matrículas, Vendas e Atividades.
        </p>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleSave}
            disabled={loading}
            className="h-8 text-xs gap-1.5 bg-violet-600 hover:bg-violet-700 text-white shadow-sm"
          >
            <Check className="w-3.5 h-3.5" />
            Salvar Configurações
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}

export default CrmIntegrationCard

import React, { useState, useEffect } from 'react'
import {
  Bot,
  Power,
  RefreshCw,
  Send,
  MessageSquare,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  Radio,
  Workflow,
  ArrowRight,
  Info,
  ShieldAlert,
  ShieldCheck,
  History,
  HelpCircle,
  AlertTriangle,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { SuriAuditLogsTab } from './SuriAuditLogsTab'
import { DonnaAbTonePerformancePanel } from './DonnaAbTonePerformancePanel'
import { DONNA_WHATSAPP_NUMBER } from '@/constants/donna'

export { DONNA_WHATSAPP_NUMBER }

interface WhatsAppChatRecord {
  id: string
  phone: string
  contact_name: string
  last_user_message: string
  last_assistant_response: string
  message_count: number
  status: string
  updated: string
}

interface TestDiagnostics {
  channel_connected: boolean
  channel_identifier: string
  gate_active: boolean
  webhook_receipt_ready: boolean
  custom_webhook_configured: boolean
  custom_webhook_url: string
  rejection_reason: string | null
  recommendation: string | null
}

export function AdminAssistenteWhatsAppSection() {
  const [enabled, setEnabled] = useState(true)
  const [gateActive, setGateActive] = useState(true)
  const [channelConnected, setChannelConnected] = useState(false)
  const [channelIdentifier, setChannelIdentifier] = useState('')
  const [customWebhookConfigured, setCustomWebhookConfigured] = useState(false)
  const [customWebhookUrl, setCustomWebhookUrl] = useState('')
  const [newWebhookInput, setNewWebhookInput] = useState('')
  const [savingWebhook, setSavingWebhook] = useState(false)
  const [chats, setChats] = useState<WhatsAppChatRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)
  const [copiedReceipt, setCopiedReceipt] = useState(false)
  const [subTab, setSubTab] = useState<'guia' | 'ab_performance' | 'logs'>('guia')

  // Estado do teste
  const [testPhone, setTestPhone] = useState(DONNA_WHATSAPP_NUMBER)
  const [testMessage, setTestMessage] = useState(
    'Olá! Mensagem de teste do Assistente MudarCurso no WhatsApp.',
  )
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{
    success: boolean
    message: string
    statusCode?: number
    rawError?: string
    diagnostics?: TestDiagnostics
  } | null>(null)

  // URL de recebimento (Skip Cloud / PocketBase)
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://mudarcurso.com.br'
  const backendBaseUrl = pb.baseUrl || origin
  const receiptWebhookUrl = `${backendBaseUrl}/backend/v1/suri/webhook`

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await pb.send('/backend/v1/assistente-whatsapp/chats', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${pb.authStore.token}`,
        },
      })
      if (res) {
        setChats(res.chats || [])
        setGateActive(Boolean(res.gate_active))
        setEnabled(res.assistente_enabled !== false)
        setCustomWebhookConfigured(Boolean(res.custom_webhook_configured))
        setCustomWebhookUrl(res.custom_webhook_url || '')
        setNewWebhookInput(res.custom_webhook_url || '')
        setChannelConnected(Boolean(res.channel_connected))
        setChannelIdentifier(res.channel_identifier || '')
      }
    } catch (err) {
      console.warn('Erro ao carregar dados do Assistente no WhatsApp:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const handleToggle = async (checked: boolean) => {
    setToggling(true)
    try {
      const res = await pb.send('/backend/v1/assistente-whatsapp/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pb.authStore.token}`,
        },
        body: JSON.stringify({ enabled: checked }),
      })
      if (res && res.success) {
        setEnabled(checked)
        toast({
          title: checked ? 'Atendimento ativado! 🤖' : 'Atendimento pausado',
          description: checked
            ? 'O Assistente IA responderá novas mensagens recebidas no WhatsApp.'
            : 'Atendimento do Assistente IA pausado no WhatsApp.',
        })
      }
    } catch {
      toast({
        title: 'Erro ao alterar status',
        description: 'Não foi possível salvar a alteração.',
        variant: 'destructive',
      })
    } finally {
      setToggling(false)
    }
  }

  const handleToggleGate = async () => {
    try {
      // Alterna comms_whatsapp_enabled em app_settings
      const newGate = !gateActive
      const records = await pb.collection('app_settings').getList(1, 1, {
        filter: 'key = "comms_whatsapp_enabled"',
      })
      if (records.items.length > 0) {
        await pb.collection('app_settings').update(records.items[0].id, {
          value_bool: newGate,
          value_text: String(newGate),
        })
      } else {
        await pb.collection('app_settings').create({
          key: 'comms_whatsapp_enabled',
          value_bool: newGate,
          value_text: String(newGate),
          description: 'Gate geral para envio de mensagens WhatsApp via Suri',
        })
      }
      setGateActive(newGate)
      toast({
        title: newGate ? 'Gate WhatsApp Ativado! 🟢' : 'Gate WhatsApp Desativado 🔴',
        description: newGate
          ? 'Mensagens de saída liberadas para a integração Suri.'
          : 'Nenhuma mensagem sairá do sistema enquanto desativado.',
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao alternar gate'
      toast({
        title: 'Falha ao alterar Gate',
        description: msg,
        variant: 'destructive',
      })
    }
  }

  const handleSaveCustomWebhook = async () => {
    const trimmed = newWebhookInput.trim()
    if (!trimmed) {
      toast({
        title: 'Campo obrigatório',
        description: 'Cole a URL gerada no portal da Suri (Fluxos → Webhooks).',
        variant: 'destructive',
      })
      return
    }

    setSavingWebhook(true)
    try {
      const records = await pb.collection('integrations_settings').getList(1, 1, {
        filter: 'provider = "suri"',
      })

      if (records.items.length > 0) {
        const item = records.items[0]
        let currentExtra: Record<string, unknown> = {}
        try {
          currentExtra =
            typeof item.extra_config === 'string'
              ? JSON.parse(item.extra_config || '{}')
              : item.extra_config || {}
        } catch {
          /* intentionally ignored */
        }

        currentExtra.custom_webhook_url = trimmed
        await pb.collection('integrations_settings').update(item.id, {
          extra_config: currentExtra,
        })
      } else {
        await pb.collection('integrations_settings').create({
          provider: 'suri',
          is_active: true,
          extra_config: { custom_webhook_url: trimmed },
        })
      }

      setCustomWebhookUrl(trimmed)
      const isConfigured = Boolean(
        trimmed.startsWith('http') &&
        trimmed !== 'https://api.suri.ai' &&
        trimmed !== 'https://api.suri.ai/' &&
        (trimmed.includes('/flow/') ||
          trimmed.includes('hook') ||
          trimmed.includes('webhook') ||
          trimmed.includes('?type=') ||
          trimmed.includes('api.suri.ai/flow')),
      )
      setCustomWebhookConfigured(isConfigured)

      toast({
        title: 'Webhook Customizado salvo!',
        description: 'URL de disparo atualizada com sucesso no banco de dados.',
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar'
      toast({
        title: 'Falha ao salvar webhook',
        description: msg,
        variant: 'destructive',
      })
    } finally {
      setSavingWebhook(false)
    }
  }

  const handleCopyReceiptWebhook = () => {
    void navigator.clipboard.writeText(receiptWebhookUrl)
    setCopiedReceipt(true)
    toast({
      title: 'URL de recebimento copiada!',
      description:
        'Cole esta URL nas configurações de Webhook do portal Suri para receber mensagens dos alunos.',
    })
    setTimeout(() => setCopiedReceipt(false), 2500)
  }

  const handleTestConnection = async (e: React.FormEvent) => {
    e.preventDefault()
    setTesting(true)
    setTestResult(null)
    try {
      const res = await pb.send('/backend/v1/assistente-whatsapp/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pb.authStore.token}`,
        },
        body: JSON.stringify({
          phone: testPhone,
          message: testMessage,
        }),
      })

      setTestResult({
        success: Boolean(res.success),
        message:
          res.message || (res.success ? 'Envio realizado com sucesso!' : 'Falha no disparo.'),
        statusCode: res.status_code,
        rawError: res.raw_error,
        diagnostics: res.diagnostics,
      })

      if (res.success) {
        toast({
          title: 'Teste realizado com sucesso! 🚀',
          description: 'A mensagem de teste foi entregue ao fluxo da Suri.',
        })
        void loadData()
      } else {
        toast({
          title: 'Atenção no teste de envio',
          description: res.message || 'Verifique o Webhook Customizado na Suri.',
          variant: 'destructive',
        })
      }
    } catch (err) {
      setTestResult({
        success: false,
        message: 'Erro ao invocar teste: ' + String(err),
      })
    } finally {
      setTesting(false)
    }
  }

  // Checklist de status para o assistente passo a passo
  const checklist = [
    {
      step: 1,
      title: 'Canal Suri Conectado',
      ok: channelConnected,
      statusLabel: channelConnected ? 'Conectado' : 'Pendente',
      description: channelConnected
        ? `Canal ativo no sistema (${channelIdentifier || 'ID registrado'}).`
        : 'Canal desconectado. Configure o token da Suri em Configurações > Conexão Suri AI.',
    },
    {
      step: 2,
      title: 'Gate comms_whatsapp_enabled',
      ok: gateActive && enabled,
      statusLabel: gateActive && enabled ? 'Liberado' : 'Bloqueado',
      description:
        gateActive && enabled
          ? 'Gate de mensagens ativo e atendimento da IA habilitado.'
          : !gateActive
            ? 'O Gate geral está desligado. Nenhuma mensagem sai do servidor.'
            : 'O atendimento do Assistente IA está pausado.',
    },
    {
      step: 3,
      title: 'Webhook de Recebimento',
      ok: true,
      statusLabel: 'Pronto para copiar',
      description: 'Endpoint /backend/v1/suri/webhook para a Suri entregar as mensagens recebidas.',
    },
    {
      step: 4,
      title: 'Webhook Customizado de Disparo',
      ok: customWebhookConfigured,
      statusLabel: customWebhookConfigured ? 'Configurado' : 'Aguardando URL do Fluxo',
      description: customWebhookConfigured
        ? 'URL do fluxo Suri registrada. Disparos ocorrem pelo caminho validado.'
        : 'Crie um Webhook Customizado no portal da Suri (Fluxos → Webhooks) e cole a URL abaixo.',
    },
    {
      step: 5,
      title: 'Disparo de Mensagem de Teste',
      ok: Boolean(testResult?.success),
      statusLabel: testResult?.success
        ? 'Validado'
        : testResult
          ? 'Falha no último teste'
          : 'Aguardando teste',
      description: 'Envie uma mensagem real para validar a entrega no WhatsApp.',
    },
  ]

  return (
    <Card className="p-5 sm:p-6 rounded-3xl border-border/80 shadow-xs space-y-6 bg-card">
      {/* Topo da Seção */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/70 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-500 text-white shadow-sm">
            <Bot className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-foreground">
                Assistente Passo a Passo: WhatsApp Suri AI
              </h3>
              <Badge
                variant="outline"
                className={`text-[10px] font-bold ${
                  enabled && gateActive && customWebhookConfigured
                    ? 'border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-amber-300 text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300'
                }`}
              >
                {enabled && gateActive && customWebhookConfigured
                  ? 'Totalmente Operacional'
                  : 'Configuração Parcial'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Guia completo de 5 etapas para ativar o agente{' '}
              <code className="font-mono text-violet-600">assistente-mudarcurso</code> via Webhook
              Customizado.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {/* Sub-abas: Guia de Configuração vs A/B & Performance vs Histórico de Logs */}
          <div className="flex items-center bg-muted/70 p-1 rounded-2xl border border-border/70 gap-1 flex-wrap">
            <Button
              size="sm"
              variant={subTab === 'guia' ? 'default' : 'ghost'}
              onClick={() => setSubTab('guia')}
              className="h-8 text-xs font-bold rounded-xl px-3"
            >
              Checklist & Configuração
            </Button>
            <Button
              size="sm"
              variant={subTab === 'ab_performance' ? 'default' : 'ghost'}
              onClick={() => setSubTab('ab_performance')}
              className="h-8 text-xs font-bold rounded-xl px-3 gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-violet-600" />
              A/B & Performance Donna
            </Button>
            <Button
              size="sm"
              variant={subTab === 'logs' ? 'default' : 'ghost'}
              onClick={() => setSubTab('logs')}
              className="h-8 text-xs font-bold rounded-xl px-3 gap-1.5"
            >
              <History className="h-3.5 w-3.5" />
              Histórico de Logs
            </Button>
          </div>

          <div className="flex items-center gap-2 bg-muted/60 p-1.5 px-3 rounded-2xl border border-border/70">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Power className="h-3.5 w-3.5 text-muted-foreground" />
              Atendimento IA
            </span>
            <Switch checked={enabled} onCheckedChange={handleToggle} disabled={toggling} />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="rounded-2xl text-xs h-9 gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Renderização Condicional por Sub-Aba */}
      {subTab === 'logs' ? (
        <SuriAuditLogsTab />
      ) : subTab === 'ab_performance' ? (
        <DonnaAbTonePerformancePanel />
      ) : (
        <>
          {/* CHECKLIST VISUAL DOS 5 PASSOS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Progresso da Integração
              </span>
              <span className="text-xs font-bold text-muted-foreground">
                {checklist.filter((c) => c.ok).length} de {checklist.length} passos concluídos
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
              {checklist.map((item) => (
                <div
                  key={item.step}
                  className={`p-3 rounded-2xl border transition-all ${
                    item.ok
                      ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-500/[0.04]'
                      : 'border-amber-200 dark:border-amber-900/60 bg-amber-500/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-black uppercase text-muted-foreground">
                      Passo 0{item.step}
                    </span>
                    {item.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                    )}
                  </div>
                  <h4 className="text-xs font-black text-foreground line-clamp-1">{item.title}</h4>
                  <Badge
                    variant="outline"
                    className={`mt-1.5 text-[9px] font-bold px-1.5 py-0 ${
                      item.ok
                        ? 'border-emerald-300 text-emerald-700 dark:text-emerald-400'
                        : 'border-amber-300 text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {item.statusLabel}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          {/* DETALHAMENTO PASSO A PASSO */}
          <div className="space-y-4 pt-2">
            {/* PASSO 1 & 2: STATUS DO CANAL E GATE */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Passo 1: Canal Suri */}
              <div className="p-4 rounded-2xl border bg-muted/30 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-foreground flex items-center gap-1.5">
                    <Radio className="h-4 w-4 text-violet-600" />
                    Passo 1: Canal Suri Conectado
                  </span>
                  <Badge
                    variant={channelConnected ? 'default' : 'secondary'}
                    className={channelConnected ? 'bg-emerald-600 text-white' : ''}
                  >
                    {channelConnected ? 'Conectado' : 'Desconectado'}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  O token de autenticação e os parâmetros do canal Suri são validados contra a API
                  oficial.
                  {channelIdentifier && (
                    <span className="block mt-1 font-mono text-[10px] text-foreground">
                      Identificador: {channelIdentifier}
                    </span>
                  )}
                </p>
              </div>

              {/* Passo 2: Gate comms_whatsapp_enabled */}
              <div className="p-4 rounded-2xl border bg-muted/30 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Passo 2: Gate WhatsApp (comms_whatsapp_enabled)
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={gateActive ? 'default' : 'destructive'}
                      className={gateActive ? 'bg-emerald-600 text-white font-bold' : 'font-bold'}
                    >
                      {gateActive ? 'Ativo' : 'Desligado'}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleToggleGate}
                      className="h-6 text-[10px] px-2 font-bold rounded-lg"
                    >
                      {gateActive ? 'Desligar' : 'Ligar Gate'}
                    </Button>
                  </div>
                </div>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Disjuntor de segurança geral da plataforma: impede qualquer disparo acidental caso
                  esteja desligado.
                </p>
              </div>
            </div>

            {/* PASSO 3: WEBHOOK DE RECEBIMENTO */}
            <div className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-black text-foreground flex items-center gap-1.5">
                  <Info className="h-4 w-4 text-violet-600" />
                  Passo 3: Webhook de Recebimento de Mensagens
                </span>
                <Badge variant="outline" className="text-[10px] font-mono text-violet-600">
                  POST /backend/v1/suri/webhook
                </Badge>
              </div>
              <p className="text-muted-foreground text-[11px] leading-relaxed">
                Copie a URL abaixo e cadastre-a no portal da Suri nas configurações do
                canal/webhook. É por aqui que as mensagens enviadas pelos alunos chegam para o
                Assistente MudarCurso responder.
              </p>

              <div className="flex items-center gap-2 pt-1">
                <Input
                  readOnly
                  value={receiptWebhookUrl}
                  className="font-mono text-xs bg-muted/40 rounded-xl h-9 select-all"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyReceiptWebhook}
                  className="rounded-xl text-xs font-bold gap-1.5 shrink-0 h-9 px-3"
                >
                  {copiedReceipt ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" /> Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copiar URL
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* PASSO 4: WEBHOOK CUSTOMIZADO DE DISPARO */}
            <div className="p-4 sm:p-5 rounded-2xl border border-violet-200 dark:border-violet-800 bg-gradient-to-br from-violet-50/20 via-card to-pink-50/10 space-y-3 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-black text-foreground flex items-center gap-1.5 text-sm">
                    <ExternalLink className="h-4 w-4 text-violet-600" />
                    Passo 4: Webhook Customizado de Disparo (Portal Suri)
                  </span>
                  <p className="text-muted-foreground text-[11px] mt-0.5">
                    Salva em <code className="font-mono">extra_config.custom_webhook_url</code>. O
                    disparo real da Suri{' '}
                    <strong>só funciona via Webhook Customizado de Fluxo</strong> (rotas REST
                    diretas retornam 404).
                  </p>
                </div>

                <a
                  href="https://suri.ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-violet-600 hover:underline flex items-center gap-1 self-start sm:self-auto"
                >
                  Abrir Portal Suri <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {/* Dica amigável de onde pegar */}
              <div className="p-3 rounded-xl bg-violet-100/50 dark:bg-violet-950/40 border border-violet-200/60 dark:border-violet-900/60 space-y-1">
                <strong className="text-violet-900 dark:text-violet-200 font-bold flex items-center gap-1 text-[11px]">
                  <HelpCircle className="h-3.5 w-3.5" /> Onde encontrar essa URL no portal da Suri?
                </strong>
                <p className="text-violet-800 dark:text-violet-300 text-[11px] leading-relaxed">
                  1. Acesse o portal da Suri → Vá no menu lateral em <strong>Fluxos</strong>.<br />
                  2. Clique na aba <strong>Webhooks</strong> → Crie um novo{' '}
                  <em>Webhook Customizado</em>
                  .<br />
                  3. Copie a URL gerada (ela contém o endpoint do fluxo da Suri) e cole no campo
                  abaixo.
                </p>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] font-bold text-foreground">
                  URL do Webhook Customizado da Suri:
                </label>
                <div className="flex gap-2">
                  <Input
                    value={newWebhookInput}
                    onChange={(e) => setNewWebhookInput(e.target.value)}
                    placeholder="https://api.suri.ai/flow/hook/..."
                    className="h-10 text-xs font-mono rounded-xl bg-background"
                  />
                  <Button
                    type="button"
                    onClick={handleSaveCustomWebhook}
                    disabled={savingWebhook}
                    className="gradient-button h-10 px-5 text-xs font-black rounded-xl gap-1.5 shrink-0"
                  >
                    {savingWebhook ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    Salvar URL
                  </Button>
                </div>
                {customWebhookConfigured && (
                  <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1 pt-0.5">
                    <CheckCircle2 className="h-3 w-3" /> URL validada e pronta para disparo de
                    mensagens.
                  </span>
                )}
              </div>
            </div>

            {/* PASSO 5: CARD DE TESTE DE DISPARO E DIAGNÓSTICO */}
            <div className="p-5 rounded-2xl border border-violet-200 dark:border-violet-900 bg-gradient-to-br from-violet-50/40 via-card to-pink-50/20 dark:from-violet-950/20 dark:to-card space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-violet-600" />
                  <h4 className="text-sm font-black text-foreground">
                    Passo 5: Disparar Mensagem Real de Teste
                  </h4>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  Validação com a Suri em tempo real
                </span>
              </div>

              <form onSubmit={handleTestConnection} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground">
                      Número de Destino (com DDI e DDD)
                    </label>
                    <Input
                      value={testPhone}
                      onChange={(e) => setTestPhone(e.target.value)}
                      placeholder="5569992680811"
                      className="h-9 text-xs rounded-xl font-mono bg-background"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] font-bold text-muted-foreground">
                      Mensagem de Teste
                    </label>
                    <div className="flex gap-2">
                      <Input
                        value={testMessage}
                        onChange={(e) => setTestMessage(e.target.value)}
                        placeholder="Mensagem..."
                        className="h-9 text-xs rounded-xl bg-background"
                        required
                      />
                      <Button
                        type="submit"
                        size="sm"
                        disabled={testing}
                        className="h-9 px-4 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 shadow-xs shrink-0"
                      >
                        {testing ? (
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        {testing ? 'Testando...' : 'Enviar mensagem de teste'}
                      </Button>
                    </div>
                  </div>
                </div>
              </form>

              {/* DIAGNÓSTICO AUTOMÁTICO EM LINGUAGEM SIMPLES */}
              {testResult && (
                <div
                  className={`p-4 rounded-2xl border text-xs space-y-2 transition-all ${
                    testResult.success
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-900 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-extrabold text-sm">
                      {testResult.success ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-rose-600" />
                      )}
                      <span>
                        {testResult.success
                          ? 'Mensagem Entregue com Sucesso à Suri!'
                          : 'Falha no Disparo do Teste'}
                      </span>
                    </div>

                    {testResult.statusCode && (
                      <Badge variant="outline" className="text-[10px] font-mono">
                        HTTP {testResult.statusCode}
                      </Badge>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed font-medium">{testResult.message}</p>

                  {/* Diagnóstico detalhado */}
                  {testResult.diagnostics?.rejection_reason && (
                    <div className="p-2.5 rounded-xl bg-background/80 border border-border/80 space-y-1 text-[11px]">
                      <strong className="block text-foreground font-black">
                        Diagnóstico Automático do Erro:
                      </strong>
                      <p className="text-muted-foreground">
                        {testResult.diagnostics.rejection_reason}
                      </p>
                      {testResult.diagnostics.recommendation && (
                        <p className="text-violet-600 dark:text-violet-400 font-bold pt-0.5 flex items-center gap-1">
                          <ArrowRight className="h-3 w-3 shrink-0" />
                          Como resolver: {testResult.diagnostics.recommendation}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Lembrete de Janela de 24h da Meta/WhatsApp */}
                  {!testResult.success && (
                    <div className="p-2 rounded-xl bg-amber-100/60 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-900 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-1.5">
                      <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                      <span>
                        <strong>Atenção com a Janela de 24h:</strong> O WhatsApp (Meta) exige que o
                        cliente tenha enviado uma mensagem ao número nos últimos 24h, a menos que
                        seja um template oficialmente aprovado. Peça ao aluno ou ao seu número de
                        teste mandar qualquer "Oi" para o WhatsApp conectado (5569992680811) antes
                        do teste.
                      </span>
                    </div>
                  )}

                  {testResult.rawError && (
                    <details className="text-[10px] font-mono text-muted-foreground pt-1">
                      <summary className="cursor-pointer hover:underline">
                        Ver payload técnico do servidor
                      </summary>
                      <pre className="p-2 bg-black/10 rounded mt-1 overflow-x-auto whitespace-pre-wrap">
                        {testResult.rawError}
                      </pre>
                    </details>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Histórico das Últimas Conversas */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between border-b border-border/70 pb-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-violet-600" />
                <h4 className="text-sm font-extrabold text-foreground">
                  Últimas Conversas no WhatsApp
                </h4>
                <Badge variant="outline" className="text-[10px] font-bold">
                  {chats.length} registradas
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={loadData}
                disabled={loading}
                className="h-7 text-xs font-bold gap-1 text-muted-foreground"
              >
                <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
            </div>

            {chats.length === 0 ? (
              <div className="p-8 text-center space-y-1.5 border border-dashed rounded-2xl bg-muted/20">
                <MessageSquare className="h-6 w-6 text-muted-foreground mx-auto" />
                <p className="text-xs font-bold text-foreground">
                  Nenhuma conversa registrada ainda
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Quando os alunos enviarem mensagens pelo WhatsApp, o histórico e as respostas da
                  IA aparecerão aqui.
                </p>
              </div>
            ) : (
              <div className="divide-y border rounded-2xl overflow-hidden bg-card">
                {chats.map((chat) => (
                  <div
                    key={chat.id}
                    className="p-3.5 hover:bg-muted/40 transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs text-foreground">
                          {chat.contact_name || 'Aluno'}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          ({chat.phone})
                        </span>
                        <Badge variant="outline" className="text-[10px] font-medium h-5">
                          {chat.message_count} msgs
                        </Badge>
                      </div>
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(chat.updated).toLocaleString('pt-BR')}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="bg-muted/60 p-2 rounded-xl text-foreground text-[11px]">
                        <strong className="text-muted-foreground text-[10px] block uppercase">
                          Aluno:
                        </strong>
                        {chat.last_user_message}
                      </div>
                      <div className="bg-violet-50/70 dark:bg-violet-950/40 border border-violet-200/50 dark:border-violet-900/50 p-2 rounded-xl text-foreground text-[11px]">
                        <strong className="text-violet-700 dark:text-violet-300 text-[10px] block uppercase flex items-center gap-1">
                          <Sparkles className="h-2.5 w-2.5" />
                          Assistente MudarCurso:
                        </strong>
                        {chat.last_assistant_response}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </Card>
  )
}

export default AdminAssistenteWhatsAppSection

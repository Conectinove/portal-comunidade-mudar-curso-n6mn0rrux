import React, { useState, useEffect } from 'react'
import {
  Bot,
  MessageSquare,
  Sparkles,
  Send,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Power,
  Users,
  Clock,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'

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

export function AdminAssistenteWhatsAppSection() {
  const [enabled, setEnabled] = useState(true)
  const [gateActive, setGateActive] = useState(true)
  const [customWebhookConfigured, setCustomWebhookConfigured] = useState(false)
  const [customWebhookUrl, setCustomWebhookUrl] = useState('')
  const [chats, setChats] = useState<WhatsAppChatRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState(false)

  // Estado do teste
  const [testPhone, setTestPhone] = useState('556992680811')
  const [testMessage, setTestMessage] = useState(
    'Olá! Mensagem de teste do Assistente MudarCurso no WhatsApp.',
  )
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{
    success: boolean
    message: string
    statusCode?: number
    rawError?: string
  } | null>(null)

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

  return (
    <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs space-y-6 bg-card">
      {/* Topo da Seção */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-500 text-white shadow-sm">
            <Bot className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-foreground">
                Assistente IA no WhatsApp (Suri)
              </h3>
              <Badge
                variant="outline"
                className={`text-[10px] font-bold ${
                  enabled && gateActive
                    ? 'border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-slate-300 text-slate-600'
                }`}
              >
                {enabled && gateActive ? 'Ativo' : 'Pausado'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              O agente nativo{' '}
              <code className="font-mono text-violet-600">assistente-mudarcurso</code> atende e
              responde alunos no WhatsApp da Comunidade via Webhook Customizado da Suri.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-muted/50 p-2 rounded-2xl border border-border/70 self-start sm:self-auto">
          <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Power className="h-3.5 w-3.5 text-muted-foreground" />
            Atendimento IA
          </span>
          <Switch checked={enabled} onCheckedChange={handleToggle} disabled={toggling} />
        </div>
      </div>

      {/* Aviso de Gate e Webhook Customizado */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-xl border bg-muted/40 space-y-1.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Gate Geral WhatsApp (<code className="font-mono">comms_whatsapp_enabled</code>)
          </div>
          <p className="text-muted-foreground text-[11px]">
            Estado atual:{' '}
            <strong className={gateActive ? 'text-emerald-600' : 'text-rose-600'}>
              {gateActive ? 'HABILITADO' : 'DESABILITADO'}
            </strong>
            . Mensagens só são enviadas quando o gate estiver ligado.
          </p>
        </div>

        <div className="p-4 rounded-xl border bg-muted/40 space-y-1.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-foreground">
            <ExternalLink className="h-4 w-4 text-violet-600" />
            Webhook Customizado da Suri (Obrigatório)
          </div>
          <p className="text-muted-foreground text-[11px]">
            {customWebhookConfigured ? (
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                URL configurada:{' '}
                <span className="font-mono text-[10px] truncate max-w-[200px] inline-block align-bottom">
                  {customWebhookUrl}
                </span>
              </span>
            ) : (
              <span className="text-amber-600 font-semibold flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" />
                Crie em <strong>Fluxos → Webhooks</strong> no portal da Suri e cole a URL no painel.
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Card de Teste de Conexão */}
      <div className="p-5 rounded-2xl border border-violet-200 dark:border-violet-900 bg-gradient-to-br from-violet-50/40 via-card to-pink-50/20 dark:from-violet-950/20 dark:to-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-600" />
            <h4 className="text-sm font-black text-foreground">Testar Conexão com o WhatsApp</h4>
          </div>
          <span className="text-[11px] text-muted-foreground">Disparo em tempo real</span>
        </div>

        <form onSubmit={handleTestConnection} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground">
                Número (com DDD)
              </label>
              <Input
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="556992680811"
                className="h-9 text-xs rounded-xl font-mono"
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
                  className="h-9 text-xs rounded-xl"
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
                  {testing ? 'Testando...' : 'Testar Conexão'}
                </Button>
              </div>
            </div>
          </div>
        </form>

        {testResult && (
          <div
            className={`p-3.5 rounded-xl border text-xs space-y-1 ${
              testResult.success
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 text-rose-800 dark:text-rose-300'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {testResult.success ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-600" />
              )}
              <span>{testResult.success ? 'Conexão Aprovada!' : 'Falha no Teste'}</span>
              {testResult.statusCode && (
                <Badge variant="outline" className="text-[10px] font-mono">
                  HTTP {testResult.statusCode}
                </Badge>
              )}
            </div>
            <p className="text-[11px] font-medium leading-relaxed">{testResult.message}</p>
            {testResult.rawError && (
              <details className="text-[10px] font-mono text-muted-foreground pt-1">
                <summary className="cursor-pointer">Ver diagnóstico técnico</summary>
                <pre className="p-2 bg-black/10 rounded mt-1 overflow-x-auto whitespace-pre-wrap">
                  {testResult.rawError}
                </pre>
              </details>
            )}
          </div>
        )}
      </div>

      {/* Histórico das Últimas Conversas */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b pb-2">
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
          <div className="p-8 text-center space-y-1.5 border border-dashed rounded-xl bg-muted/20">
            <MessageSquare className="h-6 w-6 text-muted-foreground mx-auto" />
            <p className="text-xs font-bold text-foreground">Nenhuma conversa registrada ainda</p>
            <p className="text-[11px] text-muted-foreground">
              Quando os alunos enviarem mensagens pelo WhatsApp, o histórico e as respostas da IA
              aparecerão aqui.
            </p>
          </div>
        ) : (
          <div className="divide-y border rounded-xl overflow-hidden bg-card">
            {chats.map((chat) => (
              <div key={chat.id} className="p-3.5 hover:bg-muted/40 transition-colors space-y-2">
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
                  <div className="bg-muted/60 p-2 rounded-lg text-foreground text-[11px]">
                    <strong className="text-muted-foreground text-[10px] block uppercase">
                      Aluno:
                    </strong>
                    {chat.last_user_message}
                  </div>
                  <div className="bg-violet-50/70 dark:bg-violet-950/40 border border-violet-200/50 dark:border-violet-900/50 p-2 rounded-lg text-foreground text-[11px]">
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
    </Card>
  )
}

export default AdminAssistenteWhatsAppSection

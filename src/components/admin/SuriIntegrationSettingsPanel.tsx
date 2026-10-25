import { useState, useEffect } from 'react'
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Globe,
  Link as LinkIcon,
  Loader2,
  MessageCircle,
  Phone,
  Radio,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wifi,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  getSuriSettings,
  saveSuriSettings,
  testSuriConnection,
  sendSuriMessage,
  listWhatsappMessages,
  type SuriSettingsData,
  type WhatsappMessageItem,
} from '@/services/community'

export function SuriIntegrationSettingsPanel() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [sendingTest, setSendingTest] = useState(false)

  // Campos do formulário
  const [identifier, setIdentifier] = useState('cb11960664')
  const [tokenInput, setTokenInput] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [hasStoredToken, setHasStoredToken] = useState(false)
  const [maskedToken, setMaskedToken] = useState('')
  const [endpoint, setEndpoint] = useState('https://cb11960664.api.suri.ai/')
  const [phone, setPhone] = useState('556992680811')
  const [isActive, setIsActive] = useState(true)
  const [webhookUrl, setWebhookUrl] = useState('')
  const [customWebhookUrl, setCustomWebhookUrl] = useState('')
  const [savedCustomWebhookUrl, setSavedCustomWebhookUrl] = useState('')
  const [savedExtraConfig, setSavedExtraConfig] = useState<Record<string, any>>({})

  // Estado do Teste
  const [testResult, setTestResult] = useState<{
    success: boolean
    message: string
    statusCode?: number
    testedAt?: string
  } | null>(null)

  // Envio de mensagem de teste
  const [testMessagePhone, setTestMessagePhone] = useState('556992680811')
  const [testMessageText, setTestMessageText] = useState(
    '👋 Olá! Teste de integração do Portal Comunidade MudarCurso via Suri AI realizado com sucesso! 🚀📚',
  )
  const [lastSendResult, setLastSendResult] = useState<{
    success: boolean
    message: string
    at?: string
  } | null>(null)

  // Logs recentes do Webhook
  const [recentMessages, setRecentMessages] = useState<WhatsappMessageItem[]>([])
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [copiedWebhook, setCopiedWebhook] = useState(false)

  const loadSettings = async () => {
    setLoading(true)
    try {
      const res = await getSuriSettings()
      if (res.success && res.data) {
        const d: SuriSettingsData = res.data
        setIdentifier(d.identifier || 'cb11960664')
        setEndpoint(d.endpoint || 'https://cb11960664.api.suri.ai/')
        setPhone(d.phone || '556992680811')
        setIsActive(d.is_active ?? true)
        setHasStoredToken(d.has_token)
        setMaskedToken(d.masked_token || '')
        setWebhookUrl(d.webhook_url || '')
        const extra = d.extra_config || {}
        setSavedExtraConfig(extra)
        setSavedCustomWebhookUrl(String(extra.custom_webhook_url || ''))
        setCustomWebhookUrl(String(extra.custom_webhook_url || ''))
        if (d.phone) setTestMessagePhone(d.phone)
      }
    } catch (err) {
      console.warn('Erro ao carregar configurações da Suri:', err)
      toast.error('Não foi possível carregar as configurações da Suri.')
    } finally {
      setLoading(false)
    }
  }

  const loadWebhookLogs = async () => {
    setLoadingMessages(true)
    try {
      const msgs = await listWhatsappMessages(10)
      setRecentMessages(msgs)
    } catch {
      /* intentionally ignored */
    } finally {
      setLoadingMessages(false)
    }
  }

  useEffect(() => {
    void loadSettings()
    void loadWebhookLogs()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload: Parameters<typeof saveSuriSettings>[0] = {
        identifier,
        endpoint,
        phone,
        is_active: isActive,
        extra_config: { ...savedExtraConfig, custom_webhook_url: customWebhookUrl.trim() },
      }
      // Apenas envia token se o usuário digitou algo novo
      if (tokenInput.trim()) {
        payload.token = tokenInput.trim()
      }

      const res = await saveSuriSettings(payload)
      if (res.success) {
        toast.success('Configurações da Suri AI salvas com sucesso!')
        setTokenInput('')
        setShowToken(false)
        setSavedCustomWebhookUrl(customWebhookUrl.trim())
        await loadSettings()
      } else {
        toast.error('Erro ao salvar configurações.')
      }
    } catch (err: any) {
      toast.error('Erro ao salvar: ' + (err?.message || String(err)))
    } finally {
      setSaving(false)
    }
  }

  const handleTestConnection = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const payload: Parameters<typeof testSuriConnection>[0] = {
        endpoint,
        custom_webhook_url: customWebhookUrl.trim(),
      }
      if (tokenInput.trim()) {
        payload.token = tokenInput.trim()
      }
      const res = await testSuriConnection(payload)
      const nowStr = new Date().toLocaleTimeString('pt-BR')
      setTestResult({
        success: res.success,
        message: res.message,
        statusCode: res.status_code,
        testedAt: nowStr,
      })

      const sc = res.status_code
      const msg = res.message || ''

      if (res.success) {
        toast.success(
          msg ||
            (sc
              ? `Webhook respondeu ${sc} — conexão OK!`
              : 'Conexão com a Suri AI validada com sucesso!'),
          { duration: 5000 },
        )
      } else {
        if (sc === 404 || msg.includes('404')) {
          toast.error(
            'URL respondeu 404 — verifique se o webhook está ativo no portal da Suri (Fluxos → Webhooks) e se o fluxo foi publicado.',
            { duration: 7000 },
          )
        } else if (msg.includes('stringToEscape')) {
          toast.warning(
            'Atenção: A Suri respondeu com stringToEscape. O webhook do portal precisa apontar para o fluxo correto e mapear o telefone (use "phone" ou "data.customer.phone").',
            { duration: 8000 },
          )
        } else {
          toast.error(msg || `URL respondeu com status ${sc || 500}. Verifique a URL do webhook.`, {
            duration: 6000,
          })
        }
      }
    } catch (err: any) {
      const msg = err?.message || String(err)
      setTestResult({
        success: false,
        message: 'Erro ao executar teste de conexão: ' + msg,
        testedAt: new Date().toLocaleTimeString('pt-BR'),
      })
      toast.error('Falha ao testar conexão.')
    } finally {
      setTesting(false)
    }
  }

  const handleSendTestMessage = async () => {
    if (!testMessagePhone.trim()) {
      toast.error('Informe o número de destino para o teste.')
      return
    }
    if (!testMessageText.trim()) {
      toast.error('Informe o texto da mensagem de teste.')
      return
    }

    setSendingTest(true)
    setLastSendResult(null)
    try {
      const res = await sendSuriMessage({
        phone: testMessagePhone,
        message: testMessageText,
      })

      const nowStr = new Date().toLocaleTimeString('pt-BR')
      if (res.success) {
        setLastSendResult({
          success: true,
          message: res.message || 'Mensagem enviada com sucesso via Suri AI!',
          at: nowStr,
        })
        toast.success('Mensagem de teste disparada com sucesso!')
        void loadWebhookLogs()
      } else {
        setLastSendResult({
          success: false,
          message: res.error || 'A API da Suri rejeitou o disparo.',
          at: nowStr,
        })
        toast.error(res.error || 'Falha no disparo via Suri AI.')
        if (
          res.error &&
          (res.error.includes('stringToEscape') || res.error.includes('Webhook Customizado'))
        ) {
          setTestResult({
            success: false,
            message:
              'A Suri não encontrou o telefone no webhook Customizado. Siga o passo a passo na seção ' +
              '“Webhook Customizado da Suri” desta página: crie o webhook em Fluxos → Webhooks → Customizado ' +
              '(canal WhatsApp 01), defina o Caminho do telefone no JSON e cole a URL gerada no campo indicado.',
          })
        }
      }
    } catch (err: any) {
      setLastSendResult({
        success: false,
        message: 'Falha na requisição: ' + (err?.message || String(err)),
        at: new Date().toLocaleTimeString('pt-BR'),
      })
      toast.error('Erro ao disparar mensagem.')
    } finally {
      setSendingTest(false)
    }
  }

  const handleCopyWebhookUrl = () => {
    if (!webhookUrl) return
    navigator.clipboard.writeText(webhookUrl)
    setCopiedWebhook(true)
    toast.success('URL do Webhook copiada para a área de transferência!')
    setTimeout(() => setCopiedWebhook(false), 2500)
  }

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        Carregando configurações da Suri AI…
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header com Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-violet-500/10 border border-emerald-200/80 dark:border-emerald-900/40">
        <div className="flex items-start sm:items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-md shrink-0">
            <MessageCircle className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-black text-foreground">
                Suri AI — Gateway WhatsApp Oficial
              </h3>
              <Badge
                className={
                  hasStoredToken
                    ? 'bg-emerald-600 text-white text-[10px] font-black uppercase shadow-xs'
                    : 'bg-amber-500 text-white text-[10px] font-black uppercase shadow-xs'
                }
              >
                {hasStoredToken ? 'Conectado (Token Ativo)' : 'Token Pendente'}
              </Badge>
              {isActive ? (
                <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Ativo
                </span>
              ) : (
                <span className="text-[11px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  Pausado
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Integração Cloud API WhatsApp para envio automático de publicações do feed, suporte e
              notificações no número conectado.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={testing}
            onClick={handleTestConnection}
            className="rounded-xl text-xs font-bold gap-1.5 border-emerald-300 text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
          >
            {testing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wifi className="h-3.5 w-3.5" />
            )}
            Testar conexão
          </Button>

          <Button
            type="button"
            size="sm"
            disabled={saving}
            onClick={handleSave}
            className="rounded-xl text-xs font-black gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Salvar
          </Button>
        </div>
      </div>

      {/* Alerta de Resultado do Teste de Conexão */}
      {testResult && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-start gap-3 transition ${
            testResult.success
              ? 'border-emerald-300 bg-emerald-50/90 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
              : 'border-rose-300 bg-rose-50/90 text-rose-900 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200'
          }`}
        >
          {testResult.success ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <strong className="block text-sm font-black">
                {testResult.success
                  ? 'Conexão Estabelecida com a Suri AI'
                  : 'Falha no Teste de Conexão'}
              </strong>
              {testResult.testedAt && (
                <span className="text-[10px] text-muted-foreground font-mono">
                  {testResult.testedAt}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs">{testResult.message}</p>
          </div>
        </div>
      )}

      {/* Formulário de Credenciais e Configuração da Suri */}
      <div className="p-6 rounded-3xl border border-violet-100 bg-card dark:border-white/5 shadow-xs space-y-5">
        <div className="border-b border-violet-100 dark:border-white/5 pb-3 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-black text-foreground flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Credenciais & Endpoints do Chatbot Suri
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Conforme o painel da sua conta Suri em <strong>Configurações → Geral</strong> e{' '}
              <strong>Canais</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-muted-foreground">Integração Ativa:</span>
            <Switch checked={isActive} onCheckedChange={setIsActive} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Identificador */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              Identificador do Chatbot
              <span className="text-[10px] text-muted-foreground font-normal">(Workspace ID)</span>
            </label>
            <Input
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Ex: cb11960664"
              className="rounded-2xl text-xs font-mono font-bold bg-muted/20"
            />
            <span className="text-[11px] text-muted-foreground block">
              Identificador oficial gerado pelo painel da Suri (ex: <code>cb11960664</code>).
            </span>
          </div>

          {/* Token Secreto */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center justify-between">
              <span>Token da API (Bearer)</span>
              {hasStoredToken && maskedToken && (
                <span className="text-[10px] text-emerald-600 font-mono font-semibold">
                  Armazenado: {maskedToken}
                </span>
              )}
            </label>
            <div className="relative">
              <Input
                type={showToken ? 'text' : 'password'}
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder={
                  hasStoredToken
                    ? 'Token protegido (deixe em branco para manter)'
                    : 'Cole o token da Suri aqui'
                }
                className="rounded-2xl text-xs font-mono pr-10"
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                title={showToken ? 'Ocultar token' : 'Mostrar token'}
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <span className="text-[11px] text-muted-foreground block">
              Gravado de forma segura na coleção <code>integrations_settings</code> com RLS restrito
              a admin.
            </span>
          </div>

          {/* Endpoint */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-violet-500" />
              Endpoint da API Suri
            </label>
            <Input
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              placeholder="https://cb11960664.api.suri.ai/"
              className="rounded-2xl text-xs font-mono font-bold bg-muted/20"
            />
            <span className="text-[11px] text-muted-foreground block">
              URL base padrão fornecida no seu painel (default:{' '}
              <code>https://cb11960664.api.suri.ai/</code>).
            </span>
          </div>

          {/* Número WhatsApp Conectado */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5 text-emerald-600" />
              Número WhatsApp Conectado (Canal)
            </label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="556992680811"
              className="rounded-2xl text-xs font-mono font-bold bg-muted/20"
            />
            <span className="text-[11px] text-muted-foreground block">
              Telefone com DDI 55 e DDD (default: <code>556992680811</code> — canal "WhatsApp 01"
              Conectado).
            </span>
          </div>
        </div>

        {/* Webhook Gerado pelo Portal */}
        <div className="p-4 rounded-2xl bg-violet-50/60 dark:bg-white/[.02] border border-violet-100 dark:border-white/5 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 text-violet-600 animate-pulse" />
                URL do Webhook de Entrada do Portal MudarCurso
              </label>
              <p className="text-[11px] text-muted-foreground">
                Copie esta URL e cole no campo <strong>Webhook</strong> em{' '}
                <em>Configurações → Geral</em> do painel da Suri AI.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyWebhookUrl}
              className="rounded-xl text-xs font-bold gap-1.5 shrink-0 border-violet-200 dark:border-violet-800"
            >
              {copiedWebhook ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedWebhook ? 'Copiado!' : 'Copiar URL'}
            </Button>
          </div>

          <div className="p-2.5 rounded-xl bg-background border border-border font-mono text-xs text-foreground break-all select-all">
            {webhookUrl ||
              'https://portal-comunidade-mudar-curso-93990.shrd00.internal.goskip.dev/backend/v1/suri/webhook'}
          </div>

          <p className="text-[11px] text-muted-foreground">
            🔒 <strong>Handshake automático:</strong> A Suri executa um <code>GET</code> nesta URL
            ao salvar e valida o Identificador (<code>{identifier}</code>). Quando novos eventos e
            mensagens chegam, a Suri envia requisições <code>POST</code> que são gravadas em{' '}
            <code>whatsapp_messages</code>.
          </p>
        </div>
      </div>

      {/* Webhook Customizado da Suri (disparo de fluxo para o contato) */}
      <div className="p-6 rounded-3xl border border-violet-100 dark:border-white/5 bg-card shadow-xs space-y-3">
        <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
          <div>
            <h4 className="text-sm font-black text-foreground flex items-center gap-2">
              <Radio className="h-4 w-4 text-violet-600" />
              Webhook Customizado da Suri (Disparo de Mensagens)
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              O envio real de mensagens no WhatsApp é realizado via{' '}
              <strong>Webhook Customizado</strong> do fluxo no portal da Suri.
            </p>
          </div>
          <Badge
            className={
              savedCustomWebhookUrl &&
              (savedCustomWebhookUrl.includes('/flow/') ||
                savedCustomWebhookUrl.includes('hook') ||
                savedCustomWebhookUrl.includes('webhook') ||
                savedCustomWebhookUrl.includes('?type='))
                ? 'bg-emerald-600 text-white text-[10px] font-black uppercase'
                : 'bg-amber-500 text-white text-[10px] font-black uppercase'
            }
          >
            {savedCustomWebhookUrl &&
            (savedCustomWebhookUrl.includes('/flow/') ||
              savedCustomWebhookUrl.includes('hook') ||
              savedCustomWebhookUrl.includes('webhook') ||
              savedCustomWebhookUrl.includes('?type='))
              ? 'Webhook Conectado'
              : 'Webhook Pendente'}
          </Badge>
        </div>

        {(!savedCustomWebhookUrl ||
          savedCustomWebhookUrl === 'https://cb11960664.api.suri.ai/' ||
          savedCustomWebhookUrl === 'https://cb11960664.api.suri.ai') && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-950 dark:text-amber-200">
            <strong className="block font-black text-xs mb-1">
              ⚠️ Atenção: Webhook de disparo pendente
            </strong>
            Crie um Webhook Customizado no portal da Suri (<strong>Fluxos → Webhooks</strong>) e
            cole a URL do fluxo aqui.
          </div>
        )}

        <ol className="text-xs text-muted-foreground space-y-1.5 list-decimal pl-4">
          <li>
            No portal da Suri, abra <strong>Fluxos → Webhooks → Customizado</strong> e crie um
            webhook com o canal <strong>WhatsApp 01</strong>.
          </li>
          <li>
            Em <strong>“Caminho do telefone no JSON”</strong>, informe{' '}
            <code className="font-mono text-[11px] bg-muted px-1 rounded">phone</code> — o portal
            envia o telefone em múltiplos caminhos do JSON, incluindo{' '}
            <code className="font-mono text-[11px] bg-muted px-1 rounded">phone</code> na raiz.
          </li>
          <li>
            Copie a <strong>URL completa</strong> gerada pela Suri (ex.:{' '}
            <code>https://cb11960664.api.suri.ai/flow/hook?type=1000...</code>) e cole no campo
            abaixo. Em seguida, clique em <strong>Salvar</strong> e depois em{' '}
            <strong>Testar conexão</strong>.
          </li>
        </ol>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <LinkIcon className="h-3.5 w-3.5 text-violet-600" />
            URL do Webhook Customizado (gerada pelo portal da Suri)
          </label>
          <Input
            value={customWebhookUrl}
            onChange={(e) => setCustomWebhookUrl(e.target.value)}
            placeholder="Cole aqui a URL do fluxo gerada pela Suri (ex.: https://cb11960664.api.suri.ai/flow/hook?type=...)"
            className="rounded-2xl text-xs font-mono bg-muted/20"
          />
          <span className="text-[11px] text-muted-foreground block">
            {savedCustomWebhookUrl &&
            savedCustomWebhookUrl !== 'https://cb11960664.api.suri.ai/' &&
            savedCustomWebhookUrl !== 'https://cb11960664.api.suri.ai'
              ? '✅ URL configurada e salva em extra_config.custom_webhook_url — o portal dispara as mensagens diretamente para este fluxo.'
              : 'Crie um Webhook Customizado no portal da Suri (Fluxos → Webhooks) e cole a URL do fluxo aqui.'}
          </span>
        </div>
      </div>

      {/* Bloco de Disparo de Teste Real */}
      <div className="p-6 rounded-3xl border border-violet-100 bg-card dark:border-white/5 shadow-xs space-y-4">
        <div>
          <h4 className="text-sm font-black text-foreground flex items-center gap-2">
            <Send className="h-4 w-4 text-emerald-600" />
            Disparo de Teste Imediato via Suri AI
          </h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            Envie uma mensagem real pelo canal da Suri para homologar a entrega no WhatsApp.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-emerald-600" />
              Número de Destino (com DDD)
            </label>
            <Input
              value={testMessagePhone}
              onChange={(e) => setTestMessagePhone(e.target.value)}
              placeholder="556992680811"
              className="rounded-2xl text-xs font-mono font-bold"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="text-xs font-bold text-foreground">Mensagem de Texto</label>
            <div className="flex gap-2">
              <Input
                value={testMessageText}
                onChange={(e) => setTestMessageText(e.target.value)}
                placeholder="Texto da mensagem..."
                className="rounded-2xl text-xs flex-1"
              />
              <Button
                type="button"
                disabled={sendingTest}
                onClick={handleSendTestMessage}
                className="rounded-2xl text-xs font-black gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shrink-0 shadow-xs"
              >
                {sendingTest ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Disparar Teste
              </Button>
            </div>
          </div>
        </div>

        {lastSendResult && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center justify-between gap-3 ${
              lastSendResult.success
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300'
                : 'border-rose-200 bg-rose-50/70 text-rose-950 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {lastSendResult.success ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
              )}
              <span>{lastSendResult.message}</span>
            </div>
            {lastSendResult.at && (
              <span className="text-[10px] text-muted-foreground font-mono">
                {lastSendResult.at}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Histórico Recente de Mensagens / Eventos Recebidos via Webhook */}
      <div className="p-6 rounded-3xl border border-violet-100 bg-card dark:border-white/5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-violet-100 dark:border-white/5 pb-3">
          <div>
            <h4 className="text-sm font-black text-foreground flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-600" />
              Histórico Recente de Disparos e Mensagens WhatsApp
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Registros da coleção <code>whatsapp_messages</code> (disparos outbound e webhooks
              inbound).
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={loadWebhookLogs}
            disabled={loadingMessages}
            className="rounded-xl text-xs gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingMessages ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>

        {recentMessages.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground">
            Nenhuma mensagem ou evento registrado ainda na coleção <code>whatsapp_messages</code>.
            Ao enviar publicações ou receber eventos da Suri, eles serão listados aqui.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {recentMessages.map((msg) => (
              <div
                key={msg.id}
                className="p-3 rounded-2xl border border-violet-100 dark:border-white/5 bg-violet-50/30 dark:bg-white/[.01] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      className={
                        msg.direction === 'outbound'
                          ? 'bg-violet-600 text-white text-[9px] font-black uppercase'
                          : 'bg-teal-600 text-white text-[9px] font-black uppercase'
                      }
                    >
                      {msg.direction === 'outbound' ? 'Envio (Outbound)' : 'Recebida (Inbound)'}
                    </Badge>
                    <span className="font-mono text-[11px] font-bold text-foreground">
                      {msg.direction === 'outbound'
                        ? `Para: ${msg.recipient}`
                        : `De: ${msg.sender}`}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {new Date(msg.created).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <p className="text-xs text-foreground mt-1 line-clamp-2">{msg.text}</p>
                </div>

                <Badge
                  variant="outline"
                  className={
                    msg.status === 'sent' || msg.status === 'received'
                      ? 'border-emerald-300 text-emerald-700 bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300'
                      : 'border-rose-300 text-rose-700 bg-rose-50 dark:border-rose-800 dark:text-rose-300'
                  }
                >
                  {msg.status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

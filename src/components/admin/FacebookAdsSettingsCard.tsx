import React, { useState, useEffect } from 'react'
import {
  Share2,
  ExternalLink,
  ShieldCheck,
  Check,
  AlertCircle,
  RefreshCw,
  Send,
  Eye,
  EyeOff,
  CheckCircle2,
  Lock,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import {
  facebookAdsService,
  type MetaAdsStatus,
  type MetaAdsTestResult,
} from '@/services/facebookAdsService'

export function FacebookAdsSettingsCard() {
  const { toast } = useToast()
  const [status, setStatus] = useState<MetaAdsStatus>({
    configured: false,
    enabled: false,
    pixel_id_masked: '',
    has_access_token: false,
    has_test_code: false,
  })
  const [pixelIdInput, setPixelIdInput] = useState('')
  const [tokenInput, setTokenInput] = useState('')
  const [testCodeInput, setTestCodeInput] = useState('')
  const [enabled, setEnabled] = useState(false)
  const [showToken, setShowToken] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<MetaAdsTestResult | null>(null)

  const loadStatus = async () => {
    setLoading(true)
    try {
      const data = await facebookAdsService.getStatus(true)
      setStatus(data)
      setEnabled(data.enabled)
      if (data.test_event_code) setTestCodeInput(data.test_event_code)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadStatus()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload: {
        pixel_id: string
        access_token?: string
        test_event_code?: string
        is_active: boolean
      } = {
        pixel_id: pixelIdInput.trim() || status.pixel_id_masked.replace(/•/g, ''),
        test_event_code: testCodeInput.trim(),
        is_active: enabled,
      }
      if (tokenInput.trim()) {
        payload.access_token = tokenInput.trim()
      }

      await facebookAdsService.saveSettings(payload)
      setTokenInput('')
      await loadStatus()

      toast({
        title: 'Configurações do Facebook Ads salvas!',
        description: 'Credenciais protegidas salvas com sucesso no backend.',
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao salvar'
      toast({
        title: 'Erro ao salvar',
        description: msg,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const res = await facebookAdsService.testIntegration()
      setTestResult(res)
      if (res.connected) {
        toast({
          title: 'Integração Conectada! 🚀',
          description: res.message,
        })
      } else {
        toast({
          title: 'Atenção no teste',
          description: res.message,
          variant: 'destructive',
        })
      }
    } catch (err) {
      setTestResult({
        success: false,
        connected: false,
        message: 'Erro ao invocar teste no servidor: ' + String(err),
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Card className="p-5 sm:p-6 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-5">
      {/* Topo do Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-tr from-blue-700 via-indigo-600 to-sky-600 text-white shadow-sm">
            <Share2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-foreground">
                Facebook Ads (Meta Pixel & Conversions API)
              </h3>
              <Badge
                variant={status.configured && enabled ? 'default' : 'outline'}
                className={`text-[10px] font-bold ${
                  status.configured && enabled
                    ? 'bg-emerald-600 text-white'
                    : 'text-muted-foreground'
                }`}
              >
                {status.configured && enabled ? (
                  <span className="flex items-center gap-1">
                    <Check className="h-3 w-3" /> Ativo ({status.pixel_id_masked || 'Pixel'})
                  </span>
                ) : (
                  'Inativo'
                )}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Rastreamento de conversões server-side (CAPI) e otimização de campanhas no Facebook &
              Instagram.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Label
            htmlFor="meta-enable-switch"
            className="text-xs font-bold text-muted-foreground cursor-pointer"
          >
            {enabled ? 'Ativado' : 'Desativado'}
          </Label>
          <Switch id="meta-enable-switch" checked={enabled} onCheckedChange={setEnabled} />
        </div>
      </div>

      {/* Formulário de Credenciais Protegidas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Pixel ID */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold text-foreground">
              Pixel ID (Identificador do Pixel)
            </Label>
            {status.pixel_id_masked && (
              <span className="font-mono text-[10px] text-muted-foreground">
                Atual: {status.pixel_id_masked}
              </span>
            )}
          </div>
          <Input
            value={pixelIdInput}
            onChange={(e) => setPixelIdInput(e.target.value)}
            placeholder={
              status.pixel_id_masked ? `Atual: ${status.pixel_id_masked}` : 'Ex: 123456789012345'
            }
            className="font-mono text-xs rounded-xl"
          />
          <p className="text-[11px] text-muted-foreground">
            Apenas números do Pixel no Gerenciador de Eventos da Meta.
          </p>
        </div>

        {/* Conversions API Access Token */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold text-foreground flex items-center gap-1">
              <Lock className="h-3 w-3 text-violet-600" />
              Token da Conversions API (CAPI)
            </Label>
            {status.has_access_token && (
              <Badge
                variant="outline"
                className="text-[9px] border-emerald-300 text-emerald-700 bg-emerald-50"
              >
                Token Gravado
              </Badge>
            )}
          </div>
          <div className="relative">
            <Input
              type={showToken ? 'text' : 'password'}
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder={
                status.has_access_token
                  ? '•••••••••••• (deixe em branco para manter)'
                  : 'Cole o token de acesso (EAA...)'
              }
              className="font-mono text-xs pr-9 rounded-xl"
            />
            <button
              type="button"
              onClick={() => setShowToken(!showToken)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Gerado em: Gerenciador de Eventos &rarr; Configurações &rarr; API de Conversões &rarr;
            Gerar token de acesso.
          </p>
        </div>

        {/* Test Event Code (Opcional) */}
        <div className="space-y-1.5 md:col-span-2">
          <Label className="text-xs font-bold text-foreground">
            Código de Evento de Teste (Test Event Code) — Opcional
          </Label>
          <Input
            value={testCodeInput}
            onChange={(e) => setTestCodeInput(e.target.value)}
            placeholder="Ex: TEST12345 (para validar eventos em tempo real no Gerenciador da Meta)"
            className="font-mono text-xs rounded-xl"
          />
          <p className="text-[11px] text-muted-foreground">
            Copie o código da aba "Testar eventos" no Gerenciador de Eventos para verificar as
            conversões em tempo real.
          </p>
        </div>
      </div>

      {/* Ações: Salvar e Testar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/60">
        <div className="text-xs text-muted-foreground">
          {status.configured ? (
            <span className="flex items-center gap-1 text-emerald-600 font-bold">
              <CheckCircle2 className="h-3.5 w-3.5" /> Integração configurada e ativa no servidor
            </span>
          ) : (
            <span>Insira o Pixel ID e o Access Token para ativar.</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleTest}
            disabled={testing || (!status.has_access_token && !tokenInput.trim())}
            className="h-9 rounded-xl text-xs font-bold gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
            {testing ? 'Testando no servidor...' : 'Testar integração'}
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="h-9 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white gap-1.5"
          >
            {saving ? 'Salvando...' : 'Salvar Facebook Ads'}
          </Button>
        </div>
      </div>

      {/* Feedback do Teste */}
      {testResult && (
        <div
          className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
            testResult.connected
              ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
              : 'border-rose-300 bg-rose-50/70 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-black flex items-center gap-1.5">
              {testResult.connected ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Conexão Meta Graph API: Conectado
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 text-rose-600" />
                  Conexão Meta Graph API: Não conectado
                </>
              )}
            </span>
            {testResult.response_time_ms && (
              <span className="font-mono text-[10px] font-bold">
                {testResult.response_time_ms}ms
              </span>
            )}
          </div>
          <p className="leading-relaxed">{testResult.message}</p>
          {testResult.pixel_name && (
            <p className="font-bold text-[11px]">Nome do Pixel: {testResult.pixel_name}</p>
          )}
        </div>
      )}

      {/* Tutorial Passo a Passo da Meta */}
      <div className="rounded-xl border border-blue-100 bg-blue-50/50 dark:border-blue-900/40 dark:bg-blue-950/20 p-3.5 text-xs space-y-2">
        <div className="font-bold text-foreground flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-blue-600" />
          Como obter o Pixel ID e o Token da Conversions API (CAPI) no Meta Business:
        </div>
        <ol className="list-decimal list-inside space-y-1 text-muted-foreground text-[11px] pl-1 leading-relaxed">
          <li>
            No Meta Business Suite (<code className="font-mono">business.facebook.com</code>),
            acesse <strong>Gerenciador de Eventos &rarr; Fontes de Dados</strong>.
          </li>
          <li>
            Selecione seu Pixel/Dataset e copie o{' '}
            <strong>Identificador do Conjunto de Dados (Pixel ID)</strong>.
          </li>
          <li>
            Clique na aba <strong>Configurações</strong> &rarr; role até{' '}
            <strong>API de Conversões</strong>.
          </li>
          <li>
            Em "Configurar integração direta", clique em <strong>Gerar token de acesso</strong> e
            cole o token acima.
          </li>
          <li>
            Clique em <strong>Testar integração</strong> para validar a conectividade server-side
            instantaneamente.
          </li>
        </ol>
      </div>
    </Card>
  )
}

export default FacebookAdsSettingsCard

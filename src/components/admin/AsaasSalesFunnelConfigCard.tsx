import React, { useState, useEffect } from 'react'
import {
  ShieldCheck,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  KeyRound,
  RefreshCw,
  Save,
  CreditCard,
  QrCode,
  FileText,
  Percent,
  Wallet,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import {
  asaasIntegrationService,
  type AsaasIntegrationStatus,
  type AsaasPixRealResult,
} from '@/services/asaasIntegrationService'

export function AsaasSalesFunnelConfigCard() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [status, setStatus] = useState<AsaasIntegrationStatus | null>(null)
  const [testingCheckout, setTestingCheckout] = useState(false)
  const [pixResult, setPixResult] = useState<AsaasPixRealResult | null>(null)
  const [pixCopied, setPixCopied] = useState(false)

  // Campos de configuração
  const [enablePix, setEnablePix] = useState(true)
  const [enableBoleto, setEnableBoleto] = useState(true)
  const [enableCard, setEnableCard] = useState(true)
  const [commissionPercent, setCommissionPercent] = useState('10')
  const [notifyEmailOnConfirm, setNotifyEmailOnConfirm] = useState(true)
  const [autoEnrollmentOnPayment, setAutoEnrollmentOnPayment] = useState(true)

  const webhookUrl = asaasIntegrationService.getWebhookUrl()

  const loadStatus = async () => {
    setLoading(true)
    try {
      const data = await asaasIntegrationService.getStatus()
      setStatus(data)
      setEnablePix(data.settings.enablePix)
      setEnableBoleto(data.settings.enableBoleto)
      setEnableCard(data.settings.enableCard)
      setCommissionPercent(String(data.settings.authorCommissionPercent))
      if (data.settings.notifyEmailOnConfirm !== undefined) {
        setNotifyEmailOnConfirm(data.settings.notifyEmailOnConfirm)
      }
      if (data.settings.autoEnrollmentOnPayment !== undefined) {
        setAutoEnrollmentOnPayment(data.settings.autoEnrollmentOnPayment)
      }
    } catch {
      toast({
        title: 'Erro ao carregar status',
        description: 'Não foi possível verificar a conexão com o Asaas.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadStatus()
  }, [])

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl)
    setCopied(true)
    toast({
      title: 'URL copiada!',
      description: 'Cole esta URL no painel do Asaas em Configurações > Webhooks > Cobranças.',
    })
    setTimeout(() => setCopied(false), 2500)
  }

  const handleTestCheckout = async () => {
    setTestingCheckout(true)
    setPixResult(null)
    setPixCopied(false)
    try {
      const result = await asaasIntegrationService.testPixReal()
      setPixResult(result)
      if (result.success) {
        if (result.invoice_url) {
          window.open(result.invoice_url, '_blank', 'noopener,noreferrer')
        }
        toast({
          title: 'Pix de teste gerado!',
          description:
            result.message ||
            'Escaneie o QR Code ou use o copia-e-cola para pagar R$ 1,00 de verdade.',
        })
      } else if (!result.configured) {
        toast({
          title: 'Chave ASAAS_API_KEY ausente',
          description:
            result.message ||
            'Adicione o segredo ASAAS_API_KEY no painel do Skip Cloud para gerar o Pix.',
          variant: 'destructive',
        })
      } else {
        toast({
          title: 'Falha ao gerar o Pix de teste',
          description: result.message || result.error || 'Erro desconhecido no Asaas.',
          variant: 'destructive',
        })
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha desconhecida'
      toast({
        title: 'Erro ao gerar Pix de teste',
        description: msg,
        variant: 'destructive',
      })
    } finally {
      setTestingCheckout(false)
    }
  }

  const handleCopyPix = () => {
    const payload = pixResult?.pix_copypaste || ''
    if (!payload) return
    navigator.clipboard.writeText(payload)
    setPixCopied(true)
    toast({
      title: 'Código Pix copiado!',
      description: 'Cole no app do seu banco para pagar os R$ 1,00 de teste.',
    })
    setTimeout(() => setPixCopied(false), 2500)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const ok = await asaasIntegrationService.saveSettings({
        enablePix,
        enableBoleto,
        enableCard,
        authorCommissionPercent: Number(commissionPercent) || 0,
        notifyEmailOnConfirm,
        autoEnrollmentOnPayment,
      })
      if (ok) {
        toast({
          title: 'Configurações salvas',
          description: 'Opções do funil e pagamentos Asaas atualizadas com sucesso.',
        })
      } else {
        throw new Error('Falha ao salvar')
      }
    } catch {
      toast({
        title: 'Falha ao salvar',
        description: 'Verifique sua conexão e tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="p-5 sm:p-6 rounded-3xl border border-violet-100 dark:border-violet-900/50 bg-gradient-to-br from-white via-violet-50/20 to-pink-50/20 dark:from-card dark:via-violet-950/10 dark:to-background shadow-xs space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100 dark:border-violet-900/40 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-sm">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-foreground">
                Configuração do Gateway & Funil Asaas
              </h3>
              {loading ? (
                <Badge variant="outline" className="text-[10px] animate-pulse">
                  Verificando...
                </Badge>
              ) : status?.configured ? (
                <Badge className="bg-emerald-600 text-white font-bold text-[10px] gap-1">
                  <ShieldCheck className="h-3 w-3" /> Chave Conectada
                </Badge>
              ) : (
                <Badge variant="destructive" className="font-bold text-[10px] gap-1">
                  <AlertCircle className="h-3 w-3" /> Chave Pendente
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Recebimento de PIX, Cartão e Boletos integrado ao funil de conversão da Central de
              Posts.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <Button
            size="sm"
            onClick={handleTestCheckout}
            disabled={testingCheckout || loading}
            className="gradient-button rounded-xl text-xs font-black gap-1.5 shadow-sm"
          >
            {testingCheckout ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wallet className="h-3.5 w-3.5" />
            )}
            Testar checkout real
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={loadStatus}
            disabled={loading}
            className="rounded-xl text-xs font-bold gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar Status
          </Button>
        </div>
      </div>

      {/* Resultado do Teste REAL de Pix (cobrança persistida, pagável de verdade) */}
      {pixResult && (
        <div
          className={`rounded-2xl border p-4 transition-all ${
            pixResult.success
              ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-500/10'
              : !pixResult.configured
                ? 'border-amber-300 dark:border-amber-800 bg-amber-500/10'
                : 'border-rose-300 dark:border-rose-800 bg-rose-500/10'
          }`}
        >
          <div className="flex items-start gap-3">
            {pixResult.success ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            ) : !pixResult.configured ? (
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
            ) : (
              <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
            )}

            <div className="space-y-1.5 text-xs flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm font-black text-foreground">
                  {pixResult.success
                    ? '🎉 Pix de R$ 1,00 gerado — pague de verdade para testar o fluxo completo'
                    : !pixResult.configured
                      ? '⚠️ Configuração Pendente: Adicionar Chave no Painel Skip Cloud'
                      : '❌ Falha ao gerar a cobrança Pix no Asaas'}
                </strong>

                <div className="flex items-center gap-1.5">
                  {pixResult.environment && (
                    <Badge variant="outline" className="text-[10px] uppercase font-bold">
                      {pixResult.environment}
                    </Badge>
                  )}
                  {pixResult.asaas_payment_id && (
                    <Badge variant="secondary" className="text-[10px] font-mono gap-1">
                      <Clock className="h-3 w-3" />
                      {pixResult.asaas_payment_id}
                    </Badge>
                  )}
                </div>
              </div>

              <p className="text-muted-foreground leading-relaxed">
                {pixResult.message || pixResult.error}
              </p>

              {pixResult.success && (pixResult.pix_qrcode_image || pixResult.pix_copypaste) && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-[auto,1fr] gap-3 items-start p-3 rounded-xl bg-background/80 border border-border">
                  {pixResult.pix_qrcode_image && (
                    <div className="flex flex-col items-center gap-1.5">
                      <img
                        src={pixResult.pix_qrcode_image}
                        alt="QR Code Pix de R$ 1,00 para pagamento de teste"
                        width={160}
                        height={160}
                        className="rounded-lg border bg-white p-1.5 h-40 w-40"
                      />
                      <span className="text-[10px] font-bold text-muted-foreground">
                        Escaneie com o app do banco
                      </span>
                    </div>
                  )}
                  <div className="space-y-2 min-w-0">
                    <div>
                      <Label className="text-[11px] font-bold text-foreground">
                        Pix copia-e-cola
                      </Label>
                      <p className="mt-1 break-all rounded-lg bg-muted/60 border border-border p-2 font-mono text-[10px] leading-relaxed max-h-24 overflow-y-auto select-all">
                        {pixResult.pix_copypaste || '(payload não disponível)'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleCopyPix}
                        disabled={!pixResult.pix_copypaste}
                        className="rounded-xl text-[11px] font-bold gap-1.5"
                      >
                        {pixCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" /> Copiado!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copiar código Pix
                          </>
                        )}
                      </Button>
                      {pixResult.invoice_url && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            window.open(pixResult.invoice_url, '_blank', 'noopener,noreferrer')
                          }
                          className="rounded-xl text-[11px] font-bold gap-1.5"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Abrir fatura no Asaas
                        </Button>
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      A cobrança <strong>não é excluída</strong>: ela fica ativa no Asaas e, ao
                      pagar, o webhook confirma a venda (course_payments → matrícula → avisos).
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Alerta de Status da Chave ASAAS_API_KEY */}
      {!loading && !status?.configured && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <KeyRound className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
            <div className="space-y-1 text-xs">
              <strong className="block font-black text-amber-900 dark:text-amber-200">
                Adicione o segredo ASAAS_API_KEY no painel Skip Cloud
              </strong>
              <p className="text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                Para que as cobranças reais sejam geradas e os pagamentos confirmados no Asaas,
                acesse o painel do Skip Cloud (ou variáveis de ambiente da plataforma), adicione a
                chave de produção com o nome
                <code className="mx-1 px-1.5 py-0.5 bg-amber-200/60 dark:bg-amber-900/60 rounded font-mono font-bold">
                  ASAAS_API_KEY
                </code>
                (e opcionalmente{' '}
                <code className="mx-1 px-1.5 py-0.5 bg-amber-200/60 dark:bg-amber-900/60 rounded font-mono font-bold">
                  ASAAS_WEBHOOK_TOKEN
                </code>{' '}
                para validação segura).
              </p>
            </div>
          </div>
        </div>
      )}

      {!loading && status?.configured && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-900/40 dark:bg-emerald-950/20 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>
              Segredo Asaas ativo no servidor:{' '}
              <strong className="font-mono">{status.masked_key}</strong>
            </span>
          </div>
          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
            Ambiente pronto para processar vendas
          </span>
        </div>
      )}

      {/* URL do Webhook do Asaas */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-bold text-foreground">
            URL do Webhook para Cobranças (Cole no painel do Asaas)
          </Label>
          <a
            href="https://www.asaas.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-bold text-violet-600 hover:underline flex items-center gap-1"
          >
            Abrir Painel Asaas <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <div className="flex items-center gap-2">
          <Input
            readOnly
            value={webhookUrl}
            className="font-mono text-xs bg-muted/40 rounded-xl select-all"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyWebhook}
            className="rounded-xl text-xs font-bold gap-1.5 shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Copiado!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copiar Webhook
              </>
            )}
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Eventos recomendados no Asaas:{' '}
          <span className="font-mono font-semibold text-foreground">PAYMENT_RECEIVED</span>,{' '}
          <span className="font-mono font-semibold text-foreground">PAYMENT_CONFIRMED</span>,{' '}
          <span className="font-mono font-semibold text-foreground">PAYMENT_OVERDUE</span> e{' '}
          <span className="font-mono font-semibold text-foreground">PAYMENT_REFUNDED</span>.
        </p>

        {/* Tabela de Eventos Suportados e Estados do Webhook */}
        <div className="rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card/60 p-3.5 space-y-2 mt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-violet-700 dark:text-violet-300">
              Eventos Suportados pelo Webhook Asaas (/backend/v1/asaas/webhook)
            </span>
            <Badge
              variant="outline"
              className="text-[10px] text-emerald-600 border-emerald-300 dark:border-emerald-800"
            >
              Ativo no Servidor
            </Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="flex items-center justify-between p-2 rounded-xl bg-background/60 border border-border/50">
              <div className="flex items-center gap-1.5 font-mono text-[11px]">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span className="font-bold">PAYMENT_CONFIRMED</span>
              </div>
              <span className="text-[10px] text-muted-foreground">Ativa matrícula / curso</span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-background/60 border border-border/50">
              <div className="flex items-center gap-1.5 font-mono text-[11px]">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span className="font-bold">PAYMENT_RECEIVED</span>
              </div>
              <span className="text-[10px] text-muted-foreground">PIX recebido / liquidação</span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-background/60 border border-border/50">
              <div className="flex items-center gap-1.5 font-mono text-[11px]">
                <Clock className="h-3.5 w-3.5 text-amber-500" />
                <span className="font-bold">PAYMENT_OVERDUE</span>
              </div>
              <span className="text-[10px] text-muted-foreground">Notifica cobrança vencida</span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-background/60 border border-border/50">
              <div className="flex items-center gap-1.5 font-mono text-[11px]">
                <XCircle className="h-3.5 w-3.5 text-rose-500" />
                <span className="font-bold">PAYMENT_REFUNDED</span>
              </div>
              <span className="text-[10px] text-muted-foreground">Estorno / cancelamento</span>
            </div>
          </div>
        </div>

        {/* Notificações e Ações Automáticas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="flex items-center justify-between p-2.5 rounded-xl border bg-card/60">
            <div>
              <div className="text-xs font-bold text-foreground">Notificar Aluno por E-mail</div>
              <div className="text-[10px] text-muted-foreground">
                Dispara confirmação na aprovação do pagamento
              </div>
            </div>
            <Switch checked={notifyEmailOnConfirm} onCheckedChange={setNotifyEmailOnConfirm} />
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-xl border bg-card/60">
            <div>
              <div className="text-xs font-bold text-foreground">Liberação Imediata de Acesso</div>
              <div className="text-[10px] text-muted-foreground">
                Cria/ativa matrícula instantaneamente via hook
              </div>
            </div>
            <Switch
              checked={autoEnrollmentOnPayment}
              onCheckedChange={setAutoEnrollmentOnPayment}
            />
          </div>
        </div>
      </div>

      {/* Parâmetros do Funil e Métodos Aceitos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-violet-100 dark:border-violet-900/30">
        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
            Formas de Pagamento no Checkout
          </h4>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between p-2.5 rounded-xl border bg-card/60">
              <div className="flex items-center gap-2">
                <QrCode className="h-4 w-4 text-emerald-600" />
                <span className="text-xs font-bold">PIX Dinâmico com QR Code</span>
              </div>
              <Switch checked={enablePix} onCheckedChange={setEnablePix} />
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl border bg-card/60">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-violet-600" />
                <span className="text-xs font-bold">Cartão de Crédito</span>
              </div>
              <Switch checked={enableCard} onCheckedChange={setEnableCard} />
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl border bg-card/60">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-amber-600" />
                <span className="text-xs font-bold">Boleto Bancário</span>
              </div>
              <Switch checked={enableBoleto} onCheckedChange={setEnableBoleto} />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
            Regras de Comissão do Criador
          </h4>
          <div className="space-y-2 p-3 rounded-xl border bg-card/60">
            <Label htmlFor="commission" className="text-xs font-bold flex items-center gap-1.5">
              <Percent className="h-3.5 w-3.5 text-pink-600" /> Percentual de comissão ao autor do
              post (%)
            </Label>
            <Input
              id="commission"
              type="number"
              min="0"
              max="100"
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(e.target.value)}
              className="rounded-xl text-xs h-9"
              placeholder="Ex: 10"
            />
            <p className="text-[11px] text-muted-foreground">
              Define a margem creditada nas métricas e repasses quando um leitor compra o produto
              embutido no post.
            </p>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSave}
              disabled={saving}
              className="gradient-button rounded-xl text-xs font-black gap-1.5 shadow-sm px-4"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Salvando...' : 'Salvar Regras'}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}

export default AsaasSalesFunnelConfigCard

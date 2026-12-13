/**
 * Seção "Integrações" da Central de Configurações — visível APENAS para admin master.
 * - Status Asaas: GET /backend/v1/asaas/status (chave mascarada + ambiente)
 * - Toggle sandbox/produção: POST /backend/v1/integracoes/config
 *   (grava registro key='environment' na coleção asaas_config — formato lido pelos hooks asaas_*)
 * - WhatsApp: owner_number + phone_number_id gravados em app_settings key='whatsapp_config'
 *   com value_text = {"owner_number":"...","phone_number_id":"..."} — formato exato lido
 *   pelo asaas_webhook ao notificar o owner de uma venda confirmada.
 * - Portal do Desenvolvedor (réplica MudarCurso OS): API Explorer, abas API/Webhooks/Agentes/
 *   MCP/Configurações, grade 2×3 "Configurações do desenvolvedor" e Edição avançada.
 *
 * Frontend usa pb.send() — fetch com path relativo falha (405) neste projeto.
 */
import { useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { useToast } from '@/hooks/use-toast'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Link } from 'react-router-dom'
import { FOCUS_RING } from '@/lib/designTokens'
import { cn } from '@/lib/utils'
import {
  KeyRound,
  Link2,
  Loader2,
  MessageCircle,
  RefreshCw,
  Save,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { DeveloperPortalSection } from './DeveloperPortalSection'

type AsaasStatus = {
  configured: boolean
  environment: string
  masked_key: string
}

/** Formato real do GET /backend/v1/asaas/status (resposta plana com webhook aninhado). */
type AsaasStatusResponse = AsaasStatus & {
  connected?: boolean
  api_base?: string
  webhook?: { status?: string; url?: string }
}

type WhatsappState = {
  configured: boolean
  owner_number: string
  phone_number_id: string
}

export function IntegracoesSection() {
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [savingEnv, setSavingEnv] = useState(false)
  const [savingWa, setSavingWa] = useState(false)
  const [asaas, setAsaas] = useState<AsaasStatus | null>(null)
  const [webhookStatus, setWebhookStatus] = useState('')
  const [sandbox, setSandbox] = useState(false)
  const [wa, setWa] = useState<WhatsappState | null>(null)
  const [ownerNumber, setOwnerNumber] = useState('')
  const [phoneNumberId, setPhoneNumberId] = useState('')

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const [statusRaw, cfg] = await Promise.all([
        pb.send('/backend/v1/asaas/status', {}) as Promise<AsaasStatusResponse | null>,
        pb.send('/backend/v1/integracoes/config', {}) as Promise<{
          asaas?: AsaasStatus
          whatsapp?: WhatsappState
        }>,
      ])
      // /asaas/status é plano (sem wrapper "asaas"); o /integracoes/config aninha.
      const a: AsaasStatus | null = statusRaw?.masked_key
        ? {
            configured: Boolean(statusRaw.configured),
            environment: statusRaw.environment || 'production',
            masked_key: statusRaw.masked_key,
          }
        : cfg?.asaas || null
      setAsaas(a)
      setWebhookStatus(statusRaw?.webhook?.status || cfg?.asaas?.webhook_status || '')
      setSandbox(a?.environment === 'sandbox')
      const w = cfg?.whatsapp || null
      setWa(w)
      setOwnerNumber(w?.owner_number || '')
      setPhoneNumberId(w?.phone_number_id || '')
    } catch {
      toast({
        title: 'Erro ao carregar integrações',
        description: 'Não foi possível ler o status atual. Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSaveEnvironment = async (nextSandbox: boolean) => {
    setSandbox(nextSandbox)
    setSavingEnv(true)
    try {
      await pb.send('/backend/v1/integracoes/config', {
        method: 'POST',
        body: JSON.stringify({ environment: nextSandbox ? 'sandbox' : 'production' }),
      })
      toast({
        title: 'Ambiente atualizado',
        description: nextSandbox
          ? 'O Asaas agora opera em SANDBOX (testes).'
          : 'O Asaas agora opera em PRODUÇÃO.',
      })
      await load(true)
    } catch {
      setSandbox((v) => !nextSandbox) // reverte em caso de falha
      toast({
        title: 'Erro ao salvar ambiente',
        description: 'Não foi possível gravar o ambiente do Asaas.',
        variant: 'destructive',
      })
    } finally {
      setSavingEnv(false)
    }
  }

  const handleSaveWhatsapp = async () => {
    if (!ownerNumber.trim() || !phoneNumberId.trim()) {
      toast({
        title: 'Preencha os dois campos',
        description: 'Número do owner e Phone Number ID são obrigatórios.',
        variant: 'destructive',
      })
      return
    }
    setSavingWa(true)
    try {
      await pb.send('/backend/v1/integracoes/config', {
        method: 'POST',
        body: JSON.stringify({
          whatsapp: { owner_number: ownerNumber.trim(), phone_number_id: phoneNumberId.trim() },
        }),
      })
      toast({
        title: 'WhatsApp salvo',
        description: 'Avisos de venda confirmada serão enviados para este número.',
      })
      await load(true)
    } catch {
      toast({
        title: 'Erro ao salvar WhatsApp',
        description: 'Não foi possível gravar a configuração do WhatsApp.',
        variant: 'destructive',
      })
    } finally {
      setSavingWa(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  const envBadge = sandbox ? 'Sandbox' : 'Produção'

  return (
    <div className="space-y-6">
      {/* --------------------- Portal do Desenvolvedor ----------------------- */}
      <DeveloperPortalSection />

      {/* ------------------------------- Asaas ------------------------------- */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
            Asaas — Pagamentos
          </CardTitle>
          <CardDescription>
            Chave da API e ambiente usado pelos hooks de cobrança, webhook e checkout.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge variant={asaas?.configured ? 'default' : 'secondary'}>
              {asaas?.configured ? 'Chave configurada' : 'Sem chave'}
            </Badge>
            <Badge
              variant={sandbox ? 'outline' : 'default'}
              className={cn(!sandbox && 'bg-emerald-600 text-white')}
            >
              {envBadge}
            </Badge>
            {webhookStatus && <Badge variant="outline">Webhook: {webhookStatus}</Badge>}
          </div>

          <div className="grid gap-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">
              Chave da API (mascarada)
            </span>
            <code
              className={cn(
                'w-fit max-w-full truncate rounded-lg border bg-muted/50 px-3 py-1.5 font-mono text-xs',
                FOCUS_RING,
              )}
              title="Chave exibida parcialmente por segurança"
            >
              {asaas?.masked_key || 'Não configurada'}
            </code>
          </div>

          <div
            className={cn(
              'flex items-center justify-between gap-4 rounded-xl border bg-muted/30 p-4',
              savingEnv && 'opacity-60',
            )}
          >
            <div className="min-w-0">
              <Label htmlFor="asaas-sandbox" className="text-sm font-semibold">
                Modo sandbox (testes)
              </Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {sandbox
                  ? 'Ativo: cobranças vão para o ambiente de testes do Asaas.'
                  : 'Inativo: cobranças reais em produção.'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Switch
                id="asaas-sandbox"
                checked={sandbox}
                disabled={savingEnv}
                onCheckedChange={handleSaveEnvironment}
              />
              {savingEnv && (
                <Loader2
                  className="h-4 w-4 animate-spin text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ------------------------------ WhatsApp ------------------------------ */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-primary" aria-hidden="true" />
                WhatsApp — Avisos de venda ao owner
              </CardTitle>
              <CardDescription>
                Número que recebe o aviso de venda confirmada (via webhook Asaas).
              </CardDescription>
            </div>
            <Badge
              variant={wa?.configured ? 'default' : 'secondary'}
              className="shrink-0 bg-emerald-600 text-white"
            >
              {wa?.configured ? 'Configurado' : 'Não configurado'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Estado atual da conexão + reconexão pela conta do owner (Conectores) */}
          <div
            className={cn(
              'rounded-xl border p-4',
              wa?.configured && phoneNumberId.trim()
                ? 'border-emerald-500/30 bg-emerald-500/5'
                : 'border-amber-500/40 bg-amber-500/5',
            )}
            role="status"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {wa?.configured
                    ? `Config salva — aviso de venda para ${wa.owner_number}`
                    : 'Nenhuma config de WhatsApp salva ainda'}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {phoneNumberId.trim()
                    ? `Phone Number ID: ${phoneNumberId}`
                    : 'Phone Number ID não preenchido.'}
                </p>
              </div>
              <Button asChild variant="outline" size="sm" className={cn('shrink-0', FOCUS_RING)}>
                <Link to="/perfil?aba=conectores">
                  <Link2 className="mr-2 h-4 w-4" aria-hidden="true" />
                  Reconectar WhatsApp (WABA)
                </Link>
              </Button>
            </div>
            {!phoneNumberId.trim() && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
                <TriangleAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                  Sem o Phone Number ID o envio de avisos NÃO funciona. Pegue o ID no Meta App
                  Dashboard → WhatsApp → API Setup e preencha o campo abaixo (ou salve junto ao
                  reconectar).
                </p>
              </div>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="wa-owner-number">Número do owner (que recebe o aviso de venda)</Label>
            <Input
              id="wa-owner-number"
              value={ownerNumber}
              onChange={(ev) => setOwnerNumber(ev.target.value)}
              placeholder="5511999999999"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="wa-phone-number-id">
              Phone Number ID (Meta App Dashboard → WhatsApp → API Setup)
            </Label>
            <Input
              id="wa-phone-number-id"
              value={phoneNumberId}
              onChange={(ev) => setPhoneNumberId(ev.target.value)}
              placeholder="Ex.: 123456789012345"
              type="text"
              autoComplete="off"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleSaveWhatsapp} disabled={savingWa} className={FOCUS_RING}>
              {savingWa ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              Salvar WhatsApp
            </Button>
            <Button
              variant="ghost"
              onClick={() => load()}
              disabled={loading}
              className={FOCUS_RING}
            >
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
              Recarregar
            </Button>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Somente admin master
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default IntegracoesSection

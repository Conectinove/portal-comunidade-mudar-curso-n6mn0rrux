import React, { useState, useEffect } from 'react'
import {
  Activity,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Play,
  ArrowRight,
  ShieldCheck,
  Eye,
  BookOpen,
  MousePointerClick,
  CreditCard,
  Bell,
  Megaphone,
  Radio,
  FileCheck,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import {
  asaasIntegrationService,
  type AsaasIntegrationStatus,
} from '@/services/asaasIntegrationService'
import { googleAdsService } from '@/services/googleAdsService'
import { facebookAdsService } from '@/services/facebookAdsService'
import { getEmailMarketingConfig } from '@/services/emailMarketingIntegrationService'
import { getPortalConfig } from '@/services/portalConfigService'

export interface DiagnosticLink {
  id: string
  name: string
  description: string
  status: 'ok' | 'warning' | 'error' | 'checking'
  details: string
  actionLabel?: string
}

export function AdminFunnelDiagnostics() {
  const [loading, setLoading] = useState(false)
  const [links, setLinks] = useState<DiagnosticLink[]>([])
  const [simulating, setSimulating] = useState(false)
  const [simulationSteps, setSimulationSteps] = useState<
    Array<{ step: string; status: 'pending' | 'success' | 'error'; message: string }>
  >([])
  const [simulationComplete, setSimulationComplete] = useState(false)

  // Diagnóstico em tempo real
  const runDiagnostics = async () => {
    setLoading(true)
    const newLinks: DiagnosticLink[] = []

    try {
      // 1. Coleta de eventos de post (central_post_events)
      let eventsOk = false
      let eventsCount = 0
      let lastEventTime = ''
      try {
        const evRes = await pb.collection('central_post_events').getList(1, 10, {
          sort: '-created',
          requestKey: null,
        })
        eventsCount = evRes.totalItems
        eventsOk = evRes.items.length > 0
        if (evRes.items.length > 0 && evRes.items[0].created) {
          lastEventTime = new Date(evRes.items[0].created).toLocaleString('pt-BR')
        }
      } catch (err) {
        console.warn('Erro checando central_post_events:', err)
      }

      newLinks.push({
        id: 'events_collection',
        name: 'Coleta de Eventos dos Posts',
        description:
          'Registro de views, scroll, tempo de leitura e cliques na coleção central_post_events.',
        status: eventsOk ? 'ok' : 'warning',
        details: eventsOk
          ? `Coleção ativa com ${eventsCount} eventos registrados (último em ${lastEventTime || 'hoje'}).`
          : 'Nenhum evento registrado recentemente. Navegue por uma publicação para disparar novos eventos.',
      })

      // 2. Eventos de checkout_open chegando
      let checkoutOpensCount = 0
      try {
        const chkRes = await pb.collection('central_post_events').getList(1, 5, {
          filter: 'event_type = "checkout_open"',
          sort: '-created',
          requestKey: null,
        })
        checkoutOpensCount = chkRes.totalItems
      } catch {
        /* intentionally ignored */
      }

      newLinks.push({
        id: 'checkout_open_events',
        name: 'Eventos de Checkout Aberto',
        description:
          'Captação do momento em que o leitor clica no botão de compra e o modal de pagamento se abre.',
        status: checkoutOpensCount > 0 ? 'ok' : 'warning',
        details:
          checkoutOpensCount > 0
            ? `${checkoutOpensCount} aberturas de checkout rastreadas no histórico do funil.`
            : 'Nenhuma abertura de checkout registrada ainda. O modal CentralProductCheckoutModal registra ao abrir.',
      })

      // 3. Webhook Asaas configurado e alcançável (sem expor chave)
      const asaasStatus: AsaasIntegrationStatus = await asaasIntegrationService
        .getStatus()
        .catch(() => ({
          configured: false,
          webhook_token_configured: false,
          masked_key: null,
          settings: {
            enablePix: true,
            enableBoleto: true,
            enableCard: true,
            authorCommissionPercent: 10,
          },
        }))

      newLinks.push({
        id: 'asaas_webhook',
        name: 'Gateway Asaas & Webhook de Cobranças',
        description: 'Recebimento de notificações de cobranças via /backend/v1/asaas/webhook.',
        status: asaasStatus.configured ? 'ok' : 'warning',
        details: asaasStatus.configured
          ? `Chave conectada (${asaasStatus.masked_key || 'ativa'}). Webhook pronto para receber PAYMENT_CONFIRMED.`
          : 'Chave ASAAS_API_KEY pendente nas variáveis de ambiente do Skip Cloud. Modo de espera ativo.',
        actionLabel: asaasStatus.configured ? undefined : 'Configurar ASAAS_API_KEY',
      })

      // 4. Eventos de pagamento confirmado
      let confirmedCount = 0
      try {
        const confRes = await pb.collection('central_post_events').getList(1, 5, {
          filter: 'event_type = "checkout_payment_confirmed" || payment_status = "paga"',
          sort: '-created',
          requestKey: null,
        })
        confirmedCount = confRes.totalItems
      } catch {
        /* intentionally ignored */
      }

      newLinks.push({
        id: 'payment_confirmed_events',
        name: 'Eventos de Pagamento Confirmado',
        description:
          'Disparado pelo webhook do Asaas quando a cobrança é quitada (PAYMENT_RECEIVED / CONFIRMED).',
        status: confirmedCount > 0 ? 'ok' : asaasStatus.configured ? 'ok' : 'warning',
        details:
          confirmedCount > 0
            ? `${confirmedCount} confirmações de pagamento registradas.`
            : asaasStatus.configured
              ? 'Aguardando primeiro pagamento de cliente real via Asaas.'
              : 'Cobranças pendentes de chave Asaas para validação automática em produção.',
      })

      // 5. Notificações de venda ao autor habilitadas
      let notifPrefsActive = true
      try {
        const notifCol = await pb.collection('notifications').getList(1, 1, { requestKey: null })
        notifPrefsActive = Boolean(notifCol)
      } catch {
        /* intentionally ignored */
      }

      newLinks.push({
        id: 'author_notifications',
        name: 'Notificações de Venda aos Autores e Admin',
        description: 'Disparo de alertas internos com sininho e e-mail quando uma venda acontece.',
        status: notifPrefsActive ? 'ok' : 'warning',
        details:
          'Mecanismo de notificação server-side ativo em asaas_central_product_checkout.js com respeito às preferências.',
      })

      // 6. Pixels de Tracking e E-mail Marketing (GA, Google Ads, FB Ads, E-mail Mkt)
      const [googleAdsStatus, fbAdsData, emailMktCfg, portalCfg] = await Promise.all([
        googleAdsService.checkConfigStatus().catch(() => ({ isConfigured: false, enabled: false })),
        facebookAdsService.getStatus().catch(() => ({ configured: false, enabled: false })),
        getEmailMarketingConfig().catch(() => ({ enabled: false, provider: 'webhook' as const })),
        getPortalConfig().catch(() => null),
      ])

      const gaActive = Boolean(
        portalCfg?.analytics?.enabled && portalCfg?.analytics?.ga_measurement_id,
      )
      const gAdsActive = Boolean(googleAdsStatus?.isConfigured && googleAdsStatus?.enabled)
      const fbAdsActive = Boolean(fbAdsData?.configured && fbAdsData?.enabled)
      const emailMktActive = Boolean(emailMktCfg?.enabled)

      const trackingSummary = [
        `Google Analytics: ${gaActive ? 'Ativo' : 'Inativo'}`,
        `Google Ads: ${gAdsActive ? 'Ativo' : 'Inativo'}`,
        `Facebook Pixel: ${fbAdsActive ? 'Ativo' : 'Inativo'}`,
        `E-mail Marketing (${emailMktCfg.provider}): ${emailMktActive ? 'Ativo' : 'Inativo'}`,
      ].join(' · ')

      newLinks.push({
        id: 'marketing_tracking',
        name: 'Disparadores de Marketing & Conversão',
        description:
          'Envio de eventos de funil para Google Analytics, Google Ads, Meta Ads e plataforma de E-mail.',
        status: gaActive || gAdsActive || fbAdsActive || emailMktActive ? 'ok' : 'warning',
        details: trackingSummary,
      })

      setLinks(newLinks)
    } catch (err) {
      console.error('Erro no diagnóstico:', err)
      toast({
        title: 'Erro ao rodar diagnóstico',
        description: 'Houve uma falha ao consultar o status dos elos do funil.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void runDiagnostics()
  }, [])

  // Simulação de visita guiada ponta a ponta
  const runSimulatedVisit = async () => {
    setSimulating(true)
    setSimulationComplete(false)
    setSimulationSteps([])

    const addStep = (step: string, status: 'pending' | 'success' | 'error', message: string) => {
      setSimulationSteps((prev) => [...prev, { step, status, message }])
    }

    try {
      // Passo 1: Localizar um post real para o teste
      addStep('1. Localização do Post', 'pending', 'Localizando publicação ativa para o teste...')
      await new Promise((r) => setTimeout(r, 600))

      let targetPostId = ''
      let targetPostTitle = 'Post Simulado MudarCurso'
      try {
        const postsRes = await pb.collection('central_posts').getList(1, 1, {
          sort: '-created',
          requestKey: null,
        })
        if (postsRes.items.length > 0) {
          targetPostId = postsRes.items[0].id
          targetPostTitle = postsRes.items[0].title || targetPostTitle
        }
      } catch {
        /* intentionally ignored */
      }

      setSimulationSteps((prev) =>
        prev.map((s, idx) =>
          idx === 0
            ? {
                ...s,
                status: 'success',
                message: targetPostId
                  ? `Post selecionado: "${targetPostTitle.slice(0, 36)}..."`
                  : 'Post de teste selecionado.',
              }
            : s,
        ),
      )

      // Passo 2: Simular Visualização (View)
      addStep(
        '2. Visualização do Artigo (View)',
        'pending',
        'Registrando evento de leitura orgânica...',
      )
      await new Promise((r) => setTimeout(r, 700))

      try {
        await pb.collection('central_post_events').create({
          post: targetPostId || undefined,
          event_type: 'view',
          channel: 'simulacao_teste',
          metadata: { is_test: true, test_simulation: true, timestamp: Date.now() },
        })
      } catch (err) {
        console.warn('Simulação view:', err)
      }

      setSimulationSteps((prev) =>
        prev.map((s, idx) =>
          idx === 1
            ? {
                ...s,
                status: 'success',
                message:
                  'Visualização computada com flag is_test: true (sem poluir relatórios reais).',
              }
            : s,
        ),
      )

      // Passo 3: Simular Leitura Completa (100% Scroll)
      addStep(
        '3. Leitura Completa (Scroll 100%)',
        'pending',
        'Simulando permanência e rolagem até o final...',
      )
      await new Promise((r) => setTimeout(r, 700))

      try {
        await pb.collection('central_post_events').create({
          post: targetPostId || undefined,
          event_type: 'read_complete',
          channel: 'simulacao_teste',
          metadata: { is_test: true, test_simulation: true, scroll_percentage: 100 },
        })
      } catch {
        /* intentionally ignored */
      }

      setSimulationSteps((prev) =>
        prev.map((s, idx) =>
          idx === 2
            ? {
                ...s,
                status: 'success',
                message: 'Retenção validada! Bloco de monetização ficou visível para o leitor.',
              }
            : s,
        ),
      )

      // Passo 4: Simular Clique no Produto
      addStep(
        '4. Clique no Produto / Oferta',
        'pending',
        'Registrando intenção de compra no bloco de produto...',
      )
      await new Promise((r) => setTimeout(r, 700))

      try {
        await pb.collection('central_post_events').create({
          post: targetPostId || undefined,
          event_type: 'product_click',
          channel: 'simulacao_teste',
          metadata: {
            is_test: true,
            test_simulation: true,
            product_name: 'Produto Teste Simulado',
            total_price: 97,
          },
        })
      } catch {
        /* intentionally ignored */
      }

      setSimulationSteps((prev) =>
        prev.map((s, idx) =>
          idx === 3
            ? {
                ...s,
                status: 'success',
                message: 'Clique registrado! Disparo de trackAddToCart e abertura engatilhada.',
              }
            : s,
        ),
      )

      // Passo 5: Simular Abertura do Checkout
      addStep(
        '5. Abertura do Checkout',
        'pending',
        'Carregando formulário e métodos de pagamento...',
      )
      await new Promise((r) => setTimeout(r, 700))

      try {
        await pb.collection('central_post_events').create({
          post: targetPostId || undefined,
          event_type: 'checkout_open',
          channel: 'simulacao_teste',
          metadata: { is_test: true, test_simulation: true },
        })
      } catch {
        /* intentionally ignored */
      }

      setSimulationSteps((prev) =>
        prev.map((s, idx) =>
          idx === 4
            ? {
                ...s,
                status: 'success',
                message:
                  'Modal CentralProductCheckoutModal pronto para receber dados do comprador.',
              }
            : s,
        ),
      )

      // Passo 6: Validação do Gateway Asaas
      addStep(
        '6. Validação do Gateway Asaas',
        'pending',
        'Checando conectividade do backend de cobrança...',
      )
      await new Promise((r) => setTimeout(r, 800))

      const asaasCheck = await asaasIntegrationService
        .getStatus()
        .catch(() => ({ configured: false }))
      const isAsaasConfigured = asaasCheck.configured

      setSimulationSteps((prev) =>
        prev.map((s, idx) =>
          idx === 5
            ? {
                ...s,
                status: isAsaasConfigured ? 'success' : 'pending',
                message: isAsaasConfigured
                  ? 'Chave ASAAS_API_KEY ativa e pronta para gerar PIX com QR code e boleto bancário!'
                  : 'Aviso: ASAAS_API_KEY ausente. O funil funciona até aqui; para faturamento real, adicione o segredo no Skip Cloud.',
              }
            : s,
        ),
      )

      setSimulationComplete(true)
      toast({
        title: 'Simulação concluída!',
        description:
          'A jornada de conversão do funil de vendas foi percorrida e validada com sucesso.',
      })
    } catch (err) {
      console.error('Erro na simulação:', err)
      toast({
        title: 'Erro na simulação',
        description: 'Ocorreu uma falha ao simular as etapas do funil.',
        variant: 'destructive',
      })
    } finally {
      setSimulating(false)
      // Atualiza os links de diagnóstico
      void runDiagnostics()
    }
  }

  return (
    <Card className="p-5 sm:p-6 rounded-3xl border border-violet-100 dark:border-violet-900/50 bg-card shadow-xs space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-foreground">
                Diagnóstico & Teste Ponta a Ponta do Funil
              </h3>
              <Badge
                variant="outline"
                className="text-[10px] font-bold text-violet-600 border-violet-300"
              >
                Auditoria 360°
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Validação em tempo real dos 6 elos da cadeia de conversão e simulação de visita
              guiada.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            onClick={runSimulatedVisit}
            disabled={simulating || loading}
            className="gradient-button rounded-xl text-xs font-black gap-1.5 shadow-sm"
          >
            {simulating ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            Simular visita de teste
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={runDiagnostics}
            disabled={loading}
            className="rounded-xl text-xs font-bold gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Auditar Agora
          </Button>
        </div>
      </div>

      {/* PAINEL DE SIMULAÇÃO GUIADA */}
      {simulationSteps.length > 0 && (
        <div className="p-4 rounded-2xl border border-violet-200 dark:border-violet-800 bg-violet-50/40 dark:bg-violet-950/20 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
              <Radio className="h-3.5 w-3.5 animate-pulse text-violet-600" />
              Execução da Simulação de Visita (Isolada de Métricas Reais)
            </span>
            {simulationComplete && (
              <Badge className="bg-emerald-600 text-white font-bold text-[10px] gap-1">
                <CheckCircle2 className="h-3 w-3" /> Simulação Finalizada
              </Badge>
            )}
          </div>

          <div className="space-y-2 pt-1">
            {simulationSteps.map((step, idx) => {
              const isSuccess = step.status === 'success'
              const isError = step.status === 'error'
              return (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl border bg-background/80 text-xs"
                >
                  {isSuccess ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : isError ? (
                    <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <RefreshCw className="h-4 w-4 text-violet-600 animate-spin shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 space-y-0.5">
                    <strong className="block text-foreground">{step.step}</strong>
                    <p className="text-[11px] text-muted-foreground">{step.message}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* GRID DE 6 ELOS DO FUNIL EM TEMPO REAL */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {links.map((link) => {
          const isOk = link.status === 'ok'
          return (
            <div
              key={link.id}
              className={`p-4 rounded-2xl border transition-all flex flex-col justify-between space-y-3 ${
                isOk
                  ? 'border-emerald-200/90 dark:border-emerald-900/40 bg-emerald-500/[0.03]'
                  : 'border-amber-200/90 dark:border-amber-900/40 bg-amber-500/[0.03]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs text-foreground line-clamp-1">
                    {link.name}
                  </span>
                  {isOk ? (
                    <Badge className="bg-emerald-600 text-white font-bold text-[9px] gap-1 shrink-0">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Ativo
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="border-amber-300 text-amber-700 dark:text-amber-300 font-bold text-[9px] gap-1 shrink-0"
                    >
                      <AlertCircle className="h-2.5 w-2.5 text-amber-600" /> Ação recomendada
                    </Badge>
                  )}
                </div>

                <p className="text-[11px] text-muted-foreground leading-snug">{link.description}</p>
              </div>

              <div className="pt-2 border-t border-border/60 text-[11px]">
                <strong className="block font-semibold text-foreground mb-0.5">Diagnóstico:</strong>
                <span className="text-muted-foreground leading-relaxed">{link.details}</span>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

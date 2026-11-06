import React, { useState, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import {
  getCrmWebhookConfig,
  saveCrmWebhookUrl,
  testCrmWebhookConnection,
  getSuriWebhookConfig,
  saveSuriCustomWebhookUrl,
  testSuriWebhookConnection,
  getAdPlatformsConfig,
  saveAdPlatformsConfig,
  getAdminMasterEmail,
  saveAdminMasterEmail,
  getCrmLeadsEmail,
  saveCrmLeadsEmail,
  listCrmWebhookLeads,
  getCampaignMetricsLast30Days,
  AdPlatformsConfig,
  CrmLeadItem,
  CampaignConversionMetric,
} from '@/services/centralIntegracoesService'
import {
  Globe,
  MessageSquare,
  BarChart3,
  Mail,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  Save,
  Link as LinkIcon,
  RefreshCw,
  ShieldCheck,
  ExternalLink,
  Flame,
  Users,
  Target,
  ArrowUpRight,
  TrendingUp,
  Inbox,
  Sparkles,
  Phone,
  Calendar,
} from 'lucide-react'

// Central de Integrações do Gestor Mudar Curso
export const AdminCentralIntegracoesTab: React.FC = () => {
  const { toast } = useToast()

  // 1. CRM Estado
  const [crmUrl, setCrmUrl] = useState('')
  const [crmLoading, setCrmLoading] = useState(false)
  const [crmTesting, setCrmTesting] = useState(false)
  const [crmTestResult, setCrmTestResult] = useState<{
    success?: boolean
    message?: string
  } | null>(null)

  // 2. Suri WhatsApp Estado
  const [suriUrl, setSuriUrl] = useState('')
  const [suriStatus, setSuriStatus] = useState<'configurado' | 'aguardando_webhook'>(
    'aguardando_webhook',
  )
  const [suriLoading, setSuriLoading] = useState(false)
  const [suriTesting, setSuriTesting] = useState(false)
  const [suriTestResult, setSuriTestResult] = useState<{
    success?: boolean
    message?: string
  } | null>(null)

  // 3. Plataformas de Anúncios Estado
  const [adsConfig, setAdsConfig] = useState<AdPlatformsConfig>({
    meta_pixel_id: '184920492817291',
    tiktok_pixel_id: '',
    microsoft_clarity_id: '',
    google_ads_conversion_id: '',
    ga_measurement_id: 'G-99MUDARCURSO',
  })
  const [adsLoading, setAdsLoading] = useState(false)

  // 4. Admin Master Email Estado
  const [adminEmail, setAdminEmail] = useState('')
  const [adminEmailLoading, setAdminEmailLoading] = useState(false)

  // 5. E-mail para Leads (CRM Webhook notifications)
  const [leadsEmail, setLeadsEmail] = useState('')
  const [leadsEmailLoading, setLeadsEmailLoading] = useState(false)

  // 6. Painel de Leads Reais (crm_webhook_leads)
  const [leadsList, setLeadsList] = useState<CrmLeadItem[]>([])
  const [leadsTotal, setLeadsTotal] = useState<number>(0)
  const [leadsLoading, setLeadsLoading] = useState<boolean>(false)

  // 7. Painel de Campanhas (últimos 30 dias - visitas, leads, conversão)
  const [campaignMetrics, setCampaignMetrics] = useState<CampaignConversionMetric[]>([])
  const [campaignsLoading, setCampaignsLoading] = useState<boolean>(false)

  // Carregamento inicial de todas as credenciais/URLs e dados reais
  const loadAllConfigs = async () => {
    try {
      const [crm, suri, ads, email, crmEmail] = await Promise.all([
        getCrmWebhookConfig(),
        getSuriWebhookConfig(),
        getAdPlatformsConfig(),
        getAdminMasterEmail(),
        getCrmLeadsEmail(),
      ])

      setCrmUrl(crm.webhook_url || '')
      setSuriUrl(suri.custom_webhook_url || '')
      setSuriStatus(suri.status)
      setAdsConfig(ads)
      setAdminEmail(email || '')
      setLeadsEmail(crmEmail || '')
    } catch (err) {
      console.error('[AdminCentralIntegracoesTab] Erro ao carregar configurações:', err)
      toast({
        title: 'Aviso',
        description: 'Não foi possível carregar todas as configurações da central.',
        variant: 'destructive',
      })
    }
  }

  const loadLeadsAndCampaigns = async () => {
    setLeadsLoading(true)
    setCampaignsLoading(true)
    try {
      const [leadsRes, campRes] = await Promise.all([
        listCrmWebhookLeads(15),
        getCampaignMetricsLast30Days(),
      ])
      setLeadsList(leadsRes.items)
      setLeadsTotal(leadsRes.total)
      setCampaignMetrics(campRes)
    } catch (err) {
      console.warn('[AdminCentralIntegracoesTab] Erro ao carregar dados de leads/campanhas:', err)
    } finally {
      setLeadsLoading(false)
      setCampaignsLoading(false)
    }
  }

  useEffect(() => {
    void loadAllConfigs()
    void loadLeadsAndCampaigns()
  }, [])

  // -------------------------------------------------------------
  // Ações do CRM
  // -------------------------------------------------------------
  const handleSaveCrm = async () => {
    setCrmLoading(true)
    try {
      const ok = await saveCrmWebhookUrl(crmUrl)
      if (ok) {
        toast({
          title: 'CRM Salvo',
          description: crmUrl.trim()
            ? 'URL do Webhook do CRM salva e ativada com sucesso!'
            : 'URL removida. Configure a URL do CRM para ativar os envios.',
        })
      } else {
        toast({
          title: 'Erro ao salvar',
          description: 'Houve uma falha ao persistir a URL do CRM.',
          variant: 'destructive',
        })
      }
    } finally {
      setCrmLoading(false)
    }
  }

  const handleTestCrm = async () => {
    if (!crmUrl.trim()) {
      toast({
        title: 'URL Vazia',
        description: 'Cole a URL do webhook do CRM antes de testar.',
        variant: 'destructive',
      })
      return
    }

    setCrmTesting(true)
    setCrmTestResult(null)
    try {
      const res = await testCrmWebhookConnection(crmUrl)
      setCrmTestResult(res)
      toast({
        title: res.success ? 'Conexão OK' : 'Atenção no teste',
        description: res.message,
        variant: res.success ? 'default' : 'destructive',
      })
    } finally {
      setCrmTesting(false)
    }
  }

  // -------------------------------------------------------------
  // Ações da Suri
  // -------------------------------------------------------------
  const handleSaveSuri = async () => {
    setSuriLoading(true)
    try {
      const ok = await saveSuriCustomWebhookUrl(suriUrl)
      if (ok) {
        const isFull = Boolean(
          suriUrl &&
          suriUrl.startsWith('http') &&
          suriUrl !== 'https://api.suri.ai' &&
          suriUrl !== 'https://api.suri.ai/' &&
          (suriUrl.includes('/flow/') || suriUrl.includes('hook') || suriUrl.includes('webhook')),
        )
        setSuriStatus(isFull ? 'configurado' : 'aguardando_webhook')
        toast({
          title: 'Webhook Suri Salvo',
          description: isFull
            ? 'URL do Webhook Customizado configurada e ativada no fluxo Suri AI!'
            : 'URL salva. Aguardando URL completa do Webhook Customizado gerada na Suri.',
        })
      } else {
        toast({
          title: 'Erro ao salvar',
          description: 'Falha ao atualizar o registro de integração da Suri.',
          variant: 'destructive',
        })
      }
    } finally {
      setSuriLoading(false)
    }
  }

  const handleTestSuri = async () => {
    if (!suriUrl.trim()) {
      toast({
        title: 'URL Vazia',
        description: 'Cole a URL completa do Webhook Customizado da Suri antes de testar.',
        variant: 'destructive',
      })
      return
    }

    setSuriTesting(true)
    setSuriTestResult(null)
    try {
      const res = await testSuriWebhookConnection(suriUrl)
      setSuriTestResult(res)
      toast({
        title: res.success ? 'Conexão OK' : 'Atenção no teste Suri',
        description: res.message,
        variant: res.success ? 'default' : 'destructive',
      })
    } finally {
      setSuriTesting(false)
    }
  }

  // -------------------------------------------------------------
  // Ações de Plataformas de Anúncios
  // -------------------------------------------------------------
  const handleSaveAds = async () => {
    setAdsLoading(true)
    try {
      const ok = await saveAdPlatformsConfig(adsConfig)
      if (ok) {
        toast({
          title: 'Pixels e Tags Salvas',
          description:
            'As credenciais das plataformas de anúncios foram atualizadas e injetadas com sucesso!',
        })
      } else {
        toast({
          title: 'Erro ao salvar',
          description: 'Houve uma falha ao salvar as configurações de anúncios.',
          variant: 'destructive',
        })
      }
    } finally {
      setAdsLoading(false)
    }
  }

  // -------------------------------------------------------------
  // Ações do E-mail de Leads
  // -------------------------------------------------------------
  const handleSaveLeadsEmail = async () => {
    setLeadsEmailLoading(true)
    try {
      const ok = await saveCrmLeadsEmail(leadsEmail)
      if (ok) {
        toast({
          title: 'E-mail de Leads Salvo',
          description: leadsEmail.trim()
            ? `Novos leads recebidos pelo webhook notificarão ${leadsEmail.trim()}.`
            : 'E-mail removido. Novos leads não enviarão notificação direta.',
        })
      } else {
        toast({
          title: 'Erro ao salvar',
          description: 'Não foi possível salvar o e-mail de leads.',
          variant: 'destructive',
        })
      }
    } finally {
      setLeadsEmailLoading(false)
    }
  }

  // -------------------------------------------------------------
  // Ações do E-mail Master
  // -------------------------------------------------------------
  const handleSaveAdminEmail = async () => {
    if (!adminEmail.trim() || !adminEmail.includes('@')) {
      toast({
        title: 'E-mail inválido',
        description: 'Por favor, informe um endereço de e-mail válido.',
        variant: 'destructive',
      })
      return
    }

    setAdminEmailLoading(true)
    try {
      const ok = await saveAdminMasterEmail(adminEmail)
      if (ok) {
        toast({
          title: 'E-mail do Administrador Salvo',
          description: `Destinatário administrativo atualizado para: ${adminEmail.trim().toLowerCase()}`,
        })
      } else {
        toast({
          title: 'Erro ao salvar',
          description: 'Não foi possível salvar o e-mail do administrador.',
          variant: 'destructive',
        })
      }
    } finally {
      setAdminEmailLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl pb-12">
      {/* Cabeçalho Geral da Central */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-card border rounded-xl p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="h-6 w-6 text-primary" />
            <h2 className="text-2xl font-bold tracking-tight">Central de Integrações</h2>
            <Badge
              variant="outline"
              className="text-xs bg-primary/5 text-primary border-primary/20"
            >
              Admin Master
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Gerencie credenciais, webhooks externos e pixels de rastreamento com persistência
            centralizada em <span className="font-mono text-xs">app_settings</span>.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadAllConfigs()}
          className="gap-2 shrink-0"
        >
          <RefreshCw className="h-4 w-4" />
          Recarregar Valores
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* ======================================================== */}
        {/* CARD 1: CRM */}
        {/* ======================================================== */}
        <Card className="flex flex-col justify-between shadow-sm border-border/80">
          <div>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Webhook do CRM</CardTitle>
                    <CardDescription className="text-xs">
                      Envio de leads e eventos de conversão (matrícula, aulas, certificados)
                    </CardDescription>
                  </div>
                </div>

                {crmUrl.trim() && crmUrl.startsWith('http') ? (
                  <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700 text-xs">
                    Ativo
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-xs">
                    Pendente
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-1">
              <div className="space-y-2">
                <Label htmlFor="crm_webhook_url" className="text-sm font-medium">
                  URL do Webhook do CRM
                </Label>
                <div className="relative">
                  <Input
                    id="crm_webhook_url"
                    placeholder="https://seu-crm.com.br/api/webhook/lead"
                    value={crmUrl}
                    onChange={(e) => setCrmUrl(e.target.value)}
                    className="font-mono text-xs pr-8"
                  />
                  <LinkIcon className="h-4 w-4 text-muted-foreground absolute right-2.5 top-2.5 opacity-50" />
                </div>
                {!crmUrl.trim() ? (
                  <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1.5 mt-1 font-medium">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    Configure a URL do CRM para ativar
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Quando preenchida, o dispatcher envia POST JSON com dados de conversão e
                    timestamp.
                  </p>
                )}
              </div>

              {crmTestResult && (
                <div
                  className={`p-3 rounded-lg text-xs flex items-start gap-2 border ${
                    crmTestResult.success
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      : 'bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800'
                  }`}
                >
                  {crmTestResult.success ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                  )}
                  <div className="flex-1">
                    <span className="font-semibold block mb-0.5">
                      {crmTestResult.success ? 'Conexão OK' : 'Falha no Teste'}
                    </span>
                    <span>{crmTestResult.message}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </div>

          <div className="p-6 pt-0 flex items-center justify-end gap-2 border-t mt-4 pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleTestCrm}
              disabled={crmTesting || !crmUrl.trim()}
              className="gap-2"
            >
              {crmTesting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Testar conexão
            </Button>

            <Button
              size="sm"
              onClick={handleSaveCrm}
              disabled={crmLoading}
              className="gap-2 bg-primary"
            >
              {crmLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Salvar CRM
            </Button>
          </div>
        </Card>

        {/* ======================================================== */}
        {/* CARD 2: WHATSAPP / SURI */}
        {/* ======================================================== */}
        <Card className="flex flex-col justify-between shadow-sm border-border/80">
          <div>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">WhatsApp via Suri AI</CardTitle>
                    <CardDescription className="text-xs">
                      Webhook Customizado para disparo de fluxos automatizados
                    </CardDescription>
                  </div>
                </div>

                <Badge
                  variant={suriStatus === 'configurado' ? 'default' : 'secondary'}
                  className={
                    suriStatus === 'configurado'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-xs'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 text-xs'
                  }
                >
                  {suriStatus === 'configurado' ? 'Configurado' : 'Aguardando Webhook'}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-1">
              <div className="space-y-2">
                <Label htmlFor="suri_custom_webhook_url" className="text-sm font-medium">
                  URL Completa do Webhook Customizado Suri
                </Label>
                <div className="relative">
                  <Input
                    id="suri_custom_webhook_url"
                    placeholder="https://api.suri.ai/flow/hook/seu-token-de-fluxo"
                    value={suriUrl}
                    onChange={(e) => setSuriUrl(e.target.value)}
                    className="font-mono text-xs pr-8"
                  />
                  <LinkIcon className="h-4 w-4 text-muted-foreground absolute right-2.5 top-2.5 opacity-50" />
                </div>
                <p className="text-xs text-muted-foreground">
                  Gere o gatilho em <span className="font-semibold">Fluxos → Webhooks</span> no
                  portal da Suri AI e cole a URL completa aqui. Os disparos utilizam exclusivamente
                  o path <span className="font-mono text-xs font-semibold">/flow/hook</span>.
                </p>
              </div>

              {suriTestResult && (
                <div
                  className={`p-3 rounded-lg text-xs flex items-start gap-2 border ${
                    suriTestResult.success
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      : 'bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800'
                  }`}
                >
                  {suriTestResult.success ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                  )}
                  <div className="flex-1">
                    <span className="font-semibold block mb-0.5">
                      {suriTestResult.success ? 'Conexão OK' : 'Aviso no Teste Suri'}
                    </span>
                    <span>{suriTestResult.message}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </div>

          <div className="p-6 pt-0 flex items-center justify-end gap-2 border-t mt-4 pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleTestSuri}
              disabled={suriTesting || !suriUrl.trim()}
              className="gap-2"
            >
              {suriTesting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Testar conexão
            </Button>

            <Button
              size="sm"
              onClick={handleSaveSuri}
              disabled={suriLoading}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {suriLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Salvar Suri
            </Button>
          </div>
        </Card>

        {/* ======================================================== */}
        {/* CARD 3: PLATAFORMAS DE ANÚNCIOS */}
        {/* ======================================================== */}
        <Card className="flex flex-col justify-between shadow-sm border-border/80">
          <div>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-lg">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Plataformas de Anúncios</CardTitle>
                    <CardDescription className="text-xs">
                      Meta Pixel, TikTok, Microsoft Clarity, Google Ads e GA4
                    </CardDescription>
                  </div>
                </div>

                <Badge variant="outline" className="text-xs font-mono">
                  Pixels Ativos
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-3.5 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="meta_pixel_id" className="text-xs font-medium">
                    Meta Pixel ID (Facebook)
                  </Label>
                  <Input
                    id="meta_pixel_id"
                    placeholder="184920492817291"
                    value={adsConfig.meta_pixel_id}
                    onChange={(e) => setAdsConfig({ ...adsConfig, meta_pixel_id: e.target.value })}
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ga_measurement_id" className="text-xs font-medium">
                    Google Analytics 4 (GA4 ID)
                  </Label>
                  <Input
                    id="ga_measurement_id"
                    placeholder="G-99MUDARCURSO"
                    value={adsConfig.ga_measurement_id}
                    onChange={(e) =>
                      setAdsConfig({ ...adsConfig, ga_measurement_id: e.target.value })
                    }
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tiktok_pixel_id" className="text-xs font-medium">
                    TikTok Pixel ID
                  </Label>
                  <Input
                    id="tiktok_pixel_id"
                    placeholder="Ex: CXXXXX..."
                    value={adsConfig.tiktok_pixel_id}
                    onChange={(e) =>
                      setAdsConfig({ ...adsConfig, tiktok_pixel_id: e.target.value })
                    }
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="microsoft_clarity_id" className="text-xs font-medium">
                    Microsoft Clarity ID
                  </Label>
                  <Input
                    id="microsoft_clarity_id"
                    placeholder="Ex: abcdef123"
                    value={adsConfig.microsoft_clarity_id}
                    onChange={(e) =>
                      setAdsConfig({ ...adsConfig, microsoft_clarity_id: e.target.value })
                    }
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="google_ads_conversion_id" className="text-xs font-medium">
                    Google Ads Conversion ID (Tag AW-XXXX)
                  </Label>
                  <Input
                    id="google_ads_conversion_id"
                    placeholder="Ex: AW-123456789"
                    value={adsConfig.google_ads_conversion_id}
                    onChange={(e) =>
                      setAdsConfig({ ...adsConfig, google_ads_conversion_id: e.target.value })
                    }
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="linkedin_insight_tag" className="text-xs font-medium">
                    LinkedIn Insight Partner ID
                  </Label>
                  <Input
                    id="linkedin_insight_tag"
                    placeholder="Ex: 1234567"
                    value={adsConfig.linkedin_insight_tag || ''}
                    onChange={(e) =>
                      setAdsConfig({ ...adsConfig, linkedin_insight_tag: e.target.value })
                    }
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pinterest_tag_id" className="text-xs font-medium">
                    Pinterest Tag ID
                  </Label>
                  <Input
                    id="pinterest_tag_id"
                    placeholder="Ex: 2612345678901"
                    value={adsConfig.pinterest_tag_id || ''}
                    onChange={(e) =>
                      setAdsConfig({ ...adsConfig, pinterest_tag_id: e.target.value })
                    }
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="taboola_pixel_id" className="text-xs font-medium">
                    Taboola Pixel ID (Conta)
                  </Label>
                  <Input
                    id="taboola_pixel_id"
                    placeholder="Ex: 1234567"
                    value={adsConfig.taboola_pixel_id || ''}
                    onChange={(e) =>
                      setAdsConfig({ ...adsConfig, taboola_pixel_id: e.target.value })
                    }
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              <p className="text-xs text-muted-foreground pt-1">
                Valores vazios não são injetados. Scripts do Google Ads, LinkedIn, Pinterest e
                Taboola são carregados dinamicamente pelo{' '}
                <span className="font-semibold">AnalyticsScriptInjector</span> apenas quando
                preenchidos.
              </p>
            </CardContent>
          </div>

          <div className="p-6 pt-0 flex items-center justify-end border-t mt-4 pt-4">
            <Button
              size="sm"
              onClick={handleSaveAds}
              disabled={adsLoading}
              className="gap-2 bg-primary"
            >
              {adsLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Salvar Plataformas de Anúncios
            </Button>
          </div>
        </Card>

        {/* ======================================================== */}
        {/* CARD 4: E-MAIL DO ADMINISTRADOR MASTER E LEADS */}
        {/* ======================================================== */}
        <Card className="flex flex-col justify-between shadow-sm border-border/80">
          <div>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">E-mails de Destino e Alertas</CardTitle>
                    <CardDescription className="text-xs">
                      Admin Master (resumos e sistema) e Notificação imediata de Leads
                    </CardDescription>
                  </div>
                </div>

                <Badge
                  variant="outline"
                  className="text-xs bg-amber-500/10 text-amber-600 border-amber-300"
                >
                  Alertas Ativos
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-1">
              {/* E-mail Master */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="admin_master_email" className="text-xs font-medium">
                    E-mail do Administrador Master (Otaviano)
                  </Label>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleSaveAdminEmail}
                    disabled={adminEmailLoading}
                    className="h-7 px-2 text-xs text-amber-700 hover:text-amber-800 dark:text-amber-400 gap-1"
                  >
                    {adminEmailLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Save className="h-3 w-3" />
                    )}
                    Salvar Admin
                  </Button>
                </div>
                <div className="relative">
                  <Input
                    id="admin_master_email"
                    type="email"
                    placeholder="otaviano@mudarcurso.com.br"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="font-mono text-xs pr-8"
                  />
                  <Mail className="h-4 w-4 text-muted-foreground absolute right-2.5 top-2.5 opacity-50" />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Resumos diários, relatórios de evasão e alertas operacionais.
                </p>
              </div>

              {/* E-mail para Leads */}
              <div className="space-y-1.5 pt-2 border-t">
                <div className="flex items-center justify-between">
                  <Label htmlFor="crm_leads_email" className="text-xs font-medium">
                    E-mail para Alerta de Novos Leads (CRM Webhook)
                  </Label>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleSaveLeadsEmail}
                    disabled={leadsEmailLoading}
                    className="h-7 px-2 text-xs text-primary hover:text-primary/80 gap-1"
                  >
                    {leadsEmailLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Save className="h-3 w-3" />
                    )}
                    Salvar Leads
                  </Button>
                </div>
                <div className="relative">
                  <Input
                    id="crm_leads_email"
                    type="email"
                    placeholder="comercial@mudarcurso.com.br"
                    value={leadsEmail}
                    onChange={(e) => setLeadsEmail(e.target.value)}
                    className="font-mono text-xs pr-8"
                  />
                  <Inbox className="h-4 w-4 text-muted-foreground absolute right-2.5 top-2.5 opacity-50" />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Quando preenchido, o hook <span className="font-mono">/backend/v1/crm/leads</span>{' '}
                  dispara o aviso por e-mail e grava no log unificado de notificações no evento{' '}
                  <span className="font-mono text-primary font-semibold">'lead'</span>.
                </p>
              </div>

              <div className="p-3 bg-muted/50 rounded-lg text-xs space-y-1">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-primary" />
                  Persistência Segura:
                </span>
                <p className="text-muted-foreground text-[11px]">
                  Ambos os e-mails são gravados em <span className="font-mono">
                    app_settings
                  </span> (
                  <span className="font-mono">admin_master_email</span> e{' '}
                  <span className="font-mono">crm_leads_email</span>) sem necessidade de migração.
                </p>
              </div>
            </CardContent>
          </div>

          <div className="p-6 pt-0 flex items-center justify-end gap-2 border-t mt-4 pt-4">
            <Button
              size="sm"
              onClick={() => {
                void handleSaveAdminEmail()
                void handleSaveLeadsEmail()
              }}
              disabled={adminEmailLoading || leadsEmailLoading}
              className="gap-2 bg-amber-600 hover:bg-amber-700 text-white"
            >
              {adminEmailLoading || leadsEmailLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Salvar Todos os E-mails
            </Button>
          </div>
        </Card>
      </div>

      {/* ======================================================== */}
      {/* SEÇÃO 5: PAINEL DE LEADS REAIS (CRM Webhook Leads) */}
      {/* ======================================================== */}
      <Card className="shadow-sm border-border/80">
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  Painel de Leads Recentes
                  <Badge variant="secondary" className="font-mono text-xs">
                    {leadsTotal} {leadsTotal === 1 ? 'lead' : 'leads'} total
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">
                  Leads reais recebidos pelo webhook{' '}
                  <span className="font-mono">/backend/v1/crm/leads</span> e cadastros de CRM
                </CardDescription>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadLeadsAndCampaigns()}
              disabled={leadsLoading}
              className="gap-1.5 h-8 text-xs shrink-0 self-start sm:self-auto"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${leadsLoading ? 'animate-spin' : ''}`} />
              Atualizar Leads
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4 p-0 sm:p-6">
          {leadsLoading && leadsList.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center text-muted-foreground gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <p className="text-sm">Carregando leads registrados...</p>
            </div>
          ) : leadsList.length === 0 ? (
            /* Estado vazio instrutivo */
            <div className="py-12 px-6 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
              <div className="h-12 w-12 rounded-full bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <Inbox className="h-6 w-6" />
              </div>
              <h4 className="text-base font-semibold text-foreground">
                Nenhum lead capturado ainda
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Envie dados via POST para{' '}
                <span className="font-mono font-medium text-foreground">/backend/v1/crm/leads</span>{' '}
                com o corpo JSON contendo <span className="font-mono">nome</span>,{' '}
                <span className="font-mono">email</span>,{' '}
                <span className="font-mono">telefone</span> e{' '}
                <span className="font-mono">origem</span>. Quando o primeiro lead chegar, ele
                aparecerá listado aqui em tempo real.
              </p>
              <div className="p-3 bg-muted/60 rounded-lg text-left w-full text-[11px] font-mono text-muted-foreground border">
                <span className="text-foreground font-semibold block mb-1">
                  Exemplo de Payload POST:
                </span>
                <code>{`{\n  "nome": "João Silva",\n  "email": "joao@exemplo.com",\n  "telefone": "(69) 99999-0000",\n  "origem": "facebook_ads",\n  "campanha": "matriculas_2026"\n}`}</code>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-b">
                  <tr>
                    <th className="py-2.5 px-3">Lead / Nome</th>
                    <th className="py-2.5 px-3">E-mail</th>
                    <th className="py-2.5 px-3">Telefone</th>
                    <th className="py-2.5 px-3">Origem / Canal</th>
                    <th className="py-2.5 px-3">Interesse</th>
                    <th className="py-2.5 px-3">Data / Hora</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {leadsList.map((lead) => (
                    <tr key={lead.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-3 font-medium text-foreground flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold uppercase shrink-0">
                          {lead.nome?.charAt(0) || 'L'}
                        </div>
                        <span className="truncate max-w-[150px]">
                          {lead.nome || 'Não informado'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-muted-foreground font-mono">
                        {lead.email || '—'}
                      </td>
                      <td className="py-3 px-3 text-muted-foreground">
                        {lead.telefone ? (
                          <span className="flex items-center gap-1 font-mono">
                            <Phone className="h-3 w-3 opacity-60" />
                            {lead.telefone}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant="outline" className="text-[10px] capitalize bg-background">
                          {lead.origem_canal || 'webhook'}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-muted-foreground max-w-[140px] truncate">
                        {lead.curso_interesse || 'Geral'}
                      </td>
                      <td className="py-3 px-3 text-muted-foreground whitespace-nowrap">
                        <span className="flex items-center gap-1 text-[11px]">
                          <Calendar className="h-3 w-3 opacity-60" />
                          {new Date(lead.created).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Badge
                          variant="secondary"
                          className="text-[10px] capitalize bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                        >
                          {lead.status || 'novo'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ======================================================== */}
      {/* SEÇÃO 6: PAINEL DE CAMPANHAS (ÚLTIMOS 30 DIAS) */}
      {/* ======================================================== */}
      <Card className="shadow-sm border-border/80">
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  Painel de Campanhas (Últimos 30 Dias)
                  <Badge
                    variant="outline"
                    className="text-xs font-mono bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300"
                  >
                    UTM Tracking Real
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">
                  Desempenho consolidado de campanhas com visitas, leads capturados e taxa de
                  conversão
                </CardDescription>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadLeadsAndCampaigns()}
              disabled={campaignsLoading}
              className="gap-1.5 h-8 text-xs shrink-0 self-start sm:self-auto"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${campaignsLoading ? 'animate-spin' : ''}`} />
              Atualizar Métricas
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4 p-0 sm:p-6">
          {campaignsLoading && campaignMetrics.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center text-muted-foreground gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              <p className="text-sm">Consolidando métricas dos últimos 30 dias...</p>
            </div>
          ) : campaignMetrics.length === 0 ? (
            /* Estado vazio instrutivo */
            <div className="py-12 px-6 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
              <div className="h-12 w-12 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="h-6 w-6" />
              </div>
              <h4 className="text-base font-semibold text-foreground">
                Sem dados de campanha nos últimos 30 dias
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                O serviço{' '}
                <span className="font-mono font-medium text-foreground">utmTrackingService</span>{' '}
                rastreia automaticamente parâmetros como{' '}
                <span className="font-mono">utm_source</span>,{' '}
                <span className="font-mono">utm_medium</span> e{' '}
                <span className="font-mono">utm_campaign</span> em acessos ao portal e grava na
                coleção <span className="font-mono">campaign_visits</span>.
              </p>
              <div className="p-3 bg-muted/60 rounded-lg text-left w-full text-[11px] font-mono text-muted-foreground border">
                <span className="text-foreground font-semibold block mb-1">
                  Exemplo de Link com Rastreamento:
                </span>
                <code>
                  https://portal.mudarcurso.com.br/?utm_source=meta&utm_medium=cpc&utm_campaign=vestibular_2026
                </code>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-b">
                  <tr>
                    <th className="py-2.5 px-3">Campanha</th>
                    <th className="py-2.5 px-3">Canal / Origem</th>
                    <th className="py-2.5 px-3 text-right">Visitas Registradas</th>
                    <th className="py-2.5 px-3 text-right">Leads Gerados</th>
                    <th className="py-2.5 px-3 text-right">Taxa de Conversão</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {campaignMetrics.map((item, idx) => (
                    <tr
                      key={`${item.campanha}-${item.canal}-${idx}`}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="py-3 px-3 font-semibold text-foreground flex items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5 text-primary opacity-70 shrink-0" />
                        <span className="truncate max-w-[200px]">{item.campanha}</span>
                      </td>
                      <td className="py-3 px-3">
                        <Badge
                          variant="outline"
                          className="text-[10px] uppercase font-mono bg-background"
                        >
                          {item.canal}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-medium">
                        {item.visitas.toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-primary">
                        {item.leads.toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            item.taxa_conversao >= 10
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : item.taxa_conversao >= 3
                                ? 'text-blue-600 dark:text-blue-400'
                                : 'text-muted-foreground'
                          }`}
                        >
                          {item.taxa_conversao.toFixed(1)}%
                          {item.taxa_conversao > 0 && <ArrowUpRight className="h-3 w-3" />}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default AdminCentralIntegracoesTab

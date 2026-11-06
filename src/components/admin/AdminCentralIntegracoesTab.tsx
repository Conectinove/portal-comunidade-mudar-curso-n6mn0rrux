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
  AdPlatformsConfig,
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
} from 'lucide-react'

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

  // Carregamento inicial de todas as credenciais/URLs
  const loadAllConfigs = async () => {
    try {
      const [crm, suri, ads, email] = await Promise.all([
        getCrmWebhookConfig(),
        getSuriWebhookConfig(),
        getAdPlatformsConfig(),
        getAdminMasterEmail(),
      ])

      setCrmUrl(crm.webhook_url || '')
      setSuriUrl(suri.custom_webhook_url || '')
      setSuriStatus(suri.status)
      setAdsConfig(ads)
      setAdminEmail(email || '')
    } catch (err) {
      console.error('[AdminCentralIntegracoesTab] Erro ao carregar configurações:', err)
      toast({
        title: 'Aviso',
        description: 'Não foi possível carregar todas as configurações da central.',
        variant: 'destructive',
      })
    }
  }

  useEffect(() => {
    void loadAllConfigs()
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
          title: 'Plataformas de Anúncios Salvas',
          description:
            'Pixels atualizados e sincronizados com Google Analytics e telemetria de marketing!',
        })
      } else {
        toast({
          title: 'Erro ao salvar',
          description: 'Não foi possível salvar os IDs das plataformas de anúncios.',
          variant: 'destructive',
        })
      }
    } finally {
      setAdsLoading(false)
    }
  }

  // -------------------------------------------------------------
  // Ações do E-mail do Administrador Master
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
              </div>

              <p className="text-xs text-muted-foreground pt-1">
                Valores vazios não são injetados. O Google Analytics é sincronizado automaticamente
                com o <span className="font-semibold">AnalyticsScriptInjector</span> em tempo real.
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
        {/* CARD 4: E-MAIL DO ADMINISTRADOR MASTER */}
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
                    <CardTitle className="text-lg">E-mail do Administrador</CardTitle>
                    <CardDescription className="text-xs">
                      Destinatário principal (Otaviano) para alertas de sistema e resumos
                    </CardDescription>
                  </div>
                </div>

                <Badge
                  variant="outline"
                  className="text-xs bg-amber-500/10 text-amber-600 border-amber-300"
                >
                  Otaviano
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-1">
              <div className="space-y-2">
                <Label htmlFor="admin_master_email" className="text-sm font-medium">
                  Endereço de E-mail de Notificações
                </Label>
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
                <p className="text-xs text-muted-foreground">
                  Este e-mail é utilizado pelo dispatcher para envio de resumos diários, relatórios
                  de evasão e alertas operacionais da plataforma. É exibido também no painel de{' '}
                  <span className="font-semibold">Notificações de E-mail</span>.
                </p>
              </div>

              <div className="p-3 bg-muted/50 rounded-lg text-xs space-y-1">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-primary" />
                  Status da Entrega Administrativa:
                </span>
                <p className="text-muted-foreground">
                  Configurado para envio prioritário via SMTP/Resend na coleção{' '}
                  <span className="font-mono">app_settings (admin_master_email)</span>.
                </p>
              </div>
            </CardContent>
          </div>

          <div className="p-6 pt-0 flex items-center justify-end border-t mt-4 pt-4">
            <Button
              size="sm"
              onClick={handleSaveAdminEmail}
              disabled={adminEmailLoading}
              className="gap-2 bg-amber-600 hover:bg-amber-700 text-white"
            >
              {adminEmailLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Salvar E-mail do Admin
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default AdminCentralIntegracoesTab

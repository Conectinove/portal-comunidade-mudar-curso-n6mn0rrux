import { useState, useEffect } from 'react'
import {
  Shield,
  Activity,
  BarChart3,
  Mail,
  Share2,
  DollarSign,
  PlugZap,
  CheckCircle2,
  Lock,
  Layers,
  Sparkles,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/AuthContext'
import { canAccessAdvancedEdition } from '@/lib/roles'
import {
  getPortalConfig,
  savePortalConfig,
  type PortalGlobalConfig,
  type PortalAnalyticsConfig,
  type GoogleAdsPortalConfig,
} from '@/services/portalConfigService'

// Import dos cards oficiais
import { GoogleAnalyticsSettingsCard } from '@/components/admin/GoogleAnalyticsSettingsCard'
import { GoogleAdsSettingsCard } from '@/components/admin/GoogleAdsSettingsCard'
import { FacebookAdsSettingsCard } from '@/components/admin/FacebookAdsSettingsCard'
import { MultiPlatformAdsSettingsCard } from '@/components/admin/MultiPlatformAdsSettingsCard'
import { EmailMarketingSettingsCard } from '@/components/admin/EmailMarketingSettingsCard'
import { CrmIntegrationCard } from '@/components/admin/CrmIntegrationCard'
import { AsaasSalesFunnelConfigCard } from '@/components/admin/AsaasSalesFunnelConfigCard'
import { SuriIntegrationSettingsPanel } from '@/components/admin/SuriIntegrationSettingsPanel'

export function AdvancedIntegrationsGroupSection() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<
    'analytics' | 'google_ads' | 'meta_ads' | 'email' | 'crm' | 'asaas' | 'suri'
  >('analytics')
  const [portalConfig, setPortalConfig] = useState<PortalGlobalConfig | null>(null)
  const [loading, setLoading] = useState(false)
  const [savingConfig, setSavingConfig] = useState(false)

  // Trava de segurança Admin Master: esconder completamente de quem não tem permissão
  const hasAccess = canAccessAdvancedEdition(user)

  useEffect(() => {
    if (!hasAccess) return
    let isMounted = true
    async function load() {
      setLoading(true)
      try {
        const cfg = await getPortalConfig()
        if (isMounted) setPortalConfig(cfg)
      } catch (err) {
        console.warn('Erro ao carregar configurações de integrações avançadas:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    load()
    return () => {
      isMounted = false
    }
  }, [hasAccess])

  if (!hasAccess) {
    return null
  }

  const handleUpdateAnalytics = async (analytics: PortalAnalyticsConfig) => {
    if (!portalConfig) return
    const updated = { ...portalConfig, analytics }
    setPortalConfig(updated)
    try {
      setSavingConfig(true)
      await savePortalConfig(updated)
      toast.success('Configurações do Google Analytics salvas!')
    } catch (err: any) {
      toast.error('Erro ao salvar Google Analytics: ' + (err?.message || ''))
    } finally {
      setSavingConfig(false)
    }
  }

  const handleUpdateGoogleAds = async (google_ads: GoogleAdsPortalConfig) => {
    if (!portalConfig) return
    const updated = { ...portalConfig, google_ads }
    setPortalConfig(updated)
    try {
      setSavingConfig(true)
      await savePortalConfig(updated)
      toast.success('Configurações do Google Ads salvas!')
    } catch (err: any) {
      toast.error('Erro ao salvar Google Ads: ' + (err?.message || ''))
    } finally {
      setSavingConfig(false)
    }
  }

  const handleUpdateEmail = async (emailConfig: any) => {
    if (!portalConfig) return
    const updated = { ...portalConfig, email_marketing: emailConfig }
    setPortalConfig(updated)
    try {
      setSavingConfig(true)
      await savePortalConfig(updated)
      toast.success('Configurações de E-mail Marketing salvas!')
    } catch (err: any) {
      toast.error('Erro ao salvar E-mail Marketing: ' + (err?.message || ''))
    } finally {
      setSavingConfig(false)
    }
  }

  return (
    <div className="rounded-3xl border border-violet-500/30 bg-gradient-to-b from-card via-card to-violet-950/5 p-6 sm:p-8 shadow-xl space-y-6">
      {/* Banner de cabeçalho unificado com selo Admin Master */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-violet-500/20 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-pink-500 text-white flex items-center justify-center shadow-md shrink-0">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-foreground tracking-tight">
                Edição Avançada · Central de Integrações
              </h2>
              <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white font-black text-[10px] uppercase tracking-wider shadow-xs">
                <Sparkles className="h-3 w-3 mr-1" /> Exclusivo Admin Master
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
              Gestão centralizada de Analytics, campanhas pagas, automação de e-mails, CRM
              comercial, pagamentos Asaas e mensageria oficial WhatsApp (Suri AI).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge
            variant="outline"
            className="text-xs font-bold border-violet-500/30 text-violet-600 dark:text-violet-400"
          >
            <Lock className="h-3 w-3 mr-1" /> Acesso Restrito
          </Badge>
        </div>
      </div>

      {/* Tabs com as 7 integrações */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as any)}
        className="w-full space-y-6"
      >
        <div className="overflow-x-auto no-scrollbar pb-1">
          <TabsList className="bg-muted/60 p-1.5 rounded-2xl h-auto gap-1 inline-flex min-w-full sm:min-w-0">
            <TabsTrigger
              value="analytics"
              className="rounded-xl text-xs font-black py-2 px-3 data-[state=active]:bg-violet-600 data-[state=active]:text-white transition gap-1.5"
            >
              <BarChart3 className="h-3.5 w-3.5" /> Google Analytics 4
            </TabsTrigger>
            <TabsTrigger
              value="google_ads"
              className="rounded-xl text-xs font-black py-2 px-3 data-[state=active]:bg-violet-600 data-[state=active]:text-white transition gap-1.5"
            >
              <Activity className="h-3.5 w-3.5" /> Google Ads
            </TabsTrigger>
            <TabsTrigger
              value="meta_ads"
              className="rounded-xl text-xs font-black py-2 px-3 data-[state=active]:bg-violet-600 data-[state=active]:text-white transition gap-1.5"
            >
              <Share2 className="h-3.5 w-3.5" /> Meta Pixel / Ads
            </TabsTrigger>
            <TabsTrigger
              value="email"
              className="rounded-xl text-xs font-black py-2 px-3 data-[state=active]:bg-violet-600 data-[state=active]:text-white transition gap-1.5"
            >
              <Mail className="h-3.5 w-3.5" /> E-mail Marketing
            </TabsTrigger>
            <TabsTrigger
              value="crm"
              className="rounded-xl text-xs font-black py-2 px-3 data-[state=active]:bg-violet-600 data-[state=active]:text-white transition gap-1.5"
            >
              <Layers className="h-3.5 w-3.5" /> Integração CRM
            </TabsTrigger>
            <TabsTrigger
              value="asaas"
              className="rounded-xl text-xs font-black py-2 px-3 data-[state=active]:bg-violet-600 data-[state=active]:text-white transition gap-1.5"
            >
              <DollarSign className="h-3.5 w-3.5" /> Pagamentos Asaas
            </TabsTrigger>
            <TabsTrigger
              value="suri"
              className="rounded-xl text-xs font-black py-2 px-3 data-[state=active]:bg-violet-600 data-[state=active]:text-white transition gap-1.5"
            >
              <PlugZap className="h-3.5 w-3.5" /> Suri / WhatsApp
            </TabsTrigger>
          </TabsList>
        </div>

        {/* 1. Google Analytics 4 */}
        <TabsContent value="analytics" className="m-0 space-y-4">
          <GoogleAnalyticsSettingsCard
            value={portalConfig?.analytics}
            onChange={handleUpdateAnalytics}
          />
        </TabsContent>

        {/* 2. Google Ads */}
        <TabsContent value="google_ads" className="m-0 space-y-4">
          <GoogleAdsSettingsCard
            value={portalConfig?.google_ads}
            onChange={handleUpdateGoogleAds}
          />
        </TabsContent>

        {/* 3. Facebook / Meta Ads */}
        <TabsContent value="meta_ads" className="m-0 space-y-4">
          <MultiPlatformAdsSettingsCard />
          <FacebookAdsSettingsCard />
        </TabsContent>

        {/* 4. E-mail Marketing */}
        <TabsContent value="email" className="m-0 space-y-4">
          <EmailMarketingSettingsCard
            value={(portalConfig as any)?.email_marketing}
            onChange={handleUpdateEmail}
          />
        </TabsContent>

        {/* 5. Integração CRM */}
        <TabsContent value="crm" className="m-0 space-y-4">
          <CrmIntegrationCard />
        </TabsContent>

        {/* 6. Asaas */}
        <TabsContent value="asaas" className="m-0 space-y-4">
          <AsaasSalesFunnelConfigCard />
        </TabsContent>

        {/* 7. Suri / WhatsApp */}
        <TabsContent value="suri" className="m-0 space-y-4">
          <SuriIntegrationSettingsPanel />
        </TabsContent>
      </Tabs>
    </div>
  )
}
export default AdvancedIntegrationsGroupSection

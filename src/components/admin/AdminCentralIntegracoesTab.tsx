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
  pingCrmWebhookServer,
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
  getConversionFunnelData,
  suriWebhookHasFlowPath,
  AdPlatformsConfig,
  CrmLeadItem,
  CrmPingResult,
  CampaignConversionMetric,
  ConversionFunnelReport,
} from '@/services/centralIntegracoesService'
import pb from '@/lib/pocketbase/client'
import PlaceholderValueBadge from '@/components/admin/PlaceholderValueBadge'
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
  Copy,
  Check,
  ShieldCheck,
  Flame,
  Users,
  Target,
  ArrowUpRight,
  TrendingUp,
  Inbox,
  Sparkles,
  Phone,
  Calendar,
  Download,
  Filter,
  Eye,
  UserCheck,
  GraduationCap,
  Activity,
  MousePointerClick,
} from 'lucide-react'

// Ícones das etapas do funil (o campo `icone` do serviço guarda o nome do lucide icon)
const FUNNEL_STEP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Eye,
  UserCheck,
  GraduationCap,
  MousePointerClick,
}

// Central de Integrações do Gestor Mudar Curso
export const AdminCentralIntegracoesTab: React.FC = () => {
  const { toast } = useToast()

  // 1. CRM Estado
  const [crmUrl, setCrmUrl] = useState('')
  const [crmLoading, setCrmLoading] = useState(false)
  const [crmTesting, setCrmTesting] = useState(false)
  const [crmTestResult, setCrmTestResult] = useState<CrmPingResult | null>(null)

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
  // Quantidade de IDs de anúncios preenchidos: define o status pendente/conectado do card
  const adsFilledCount = [
    adsConfig.meta_pixel_id,
    adsConfig.ga_measurement_id,
    adsConfig.tiktok_pixel_id,
    adsConfig.microsoft_clarity_id,
    adsConfig.google_ads_conversion_id,
    adsConfig.linkedin_insight_tag,
    adsConfig.pinterest_tag_id,
    adsConfig.taboola_pixel_id,
  ].filter((v) => Boolean(v && v.trim())).length

  // 4. Admin Master Email Estado
  const [adminEmail, setAdminEmail] = useState('')
  const [adminEmailLoading, setAdminEmailLoading] = useState(false)

  // 5. E-mail para Leads (CRM Webhook notifications)
  const [leadsEmail, setLeadsEmail] = useState('')
  const [leadsEmailLoading, setLeadsEmailLoading] = useState(false)

  // 6b. Última mensagem recebida do webhook Suri (whatsapp_messages direction=inbound)
  const [suriLastInbound, setSuriLastInbound] = useState<{
    text: string
    eventType: string
    created: string
  } | null>(null)

  // 7. Painel de Leads Reais (crm_webhook_leads)
  const [leadsList, setLeadsList] = useState<CrmLeadItem[]>([])
  const [leadsTotal, setLeadsTotal] = useState<number>(0)
  const [leadsLoading, setLeadsLoading] = useState<boolean>(false)

  // 7. Painel de Campanhas (últimos 30 dias - visitas, leads, conversão, engajamento)
  const [campaignMetrics, setCampaignMetrics] = useState<CampaignConversionMetric[]>([])
  const [campaignsLoading, setCampaignsLoading] = useState<boolean>(false)

  // 8. Funil de Conversão com Etapas Reais (com seletor de período)
  const [funnelData, setFunnelData] = useState<ConversionFunnelReport | null>(null)
  const [funnelLoading, setFunnelLoading] = useState<boolean>(false)
  const [funnelDays, setFunnelDays] = useState<number>(30)
  const FUNNEL_PERIODS: Array<{ days: number; label: string }> = [
    { days: 7, label: '7 dias' },
    { days: 30, label: '30 dias' },
    { days: 90, label: '90 dias' },
    { days: 0, label: 'Tudo' },
  ]

  // 10. Exportação de Engajamento (CSV)
  const [exportingEngagement, setExportingEngagement] = useState(false)

  // 11. URL de recebimento do Webhook Suri (endpoint público deste backend)
  const backendBaseUrl = pb.baseUrl || (typeof window !== 'undefined' ? window.location.origin : '')
  const suriReceiptWebhookUrl = `${backendBaseUrl}/backend/v1/suri/webhook`
  const [copiedSuriReceipt, setCopiedSuriReceipt] = useState(false)
  const handleCopySuriReceipt = async () => {
    try {
      await navigator.clipboard.writeText(suriReceiptWebhookUrl)
      setCopiedSuriReceipt(true)
      toast({
        title: 'URL copiada',
        description: 'Cole este endpoint no portal da Suri (configurações do canal/webhook).',
      })
      setTimeout(() => setCopiedSuriReceipt(false), 2000)
    } catch {
      toast({
        title: 'Não foi possível copiar',
        description: 'Copie manualmente: ' + suriReceiptWebhookUrl,
        variant: 'destructive',
      })
    }
  }

  // 9. Filtro e busca de leads para visualização e exportação
  const [leadSearchTerm, setLeadSearchTerm] = useState('')
  const [leadOrigemFilter, setLeadOrigemFilter] = useState('todos')
  const [exportingLeads, setExportingLeads] = useState(false)
  const [exportingCampaigns, setExportingCampaigns] = useState(false)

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

      // Frente 4: última mensagem recebida do webhook Suri (dados reais, direction=inbound)
      try {
        const lastInbound = await pb.collection('whatsapp_messages').getList(1, 1, {
          filter: "provider='suri' && direction='inbound'",
          sort: '-created',
        })
        const m = lastInbound.items[0]
        if (m) {
          setSuriLastInbound({
            text: String(m.text || ''),
            eventType: String(m.event_type || ''),
            created: String(m.created || ''),
          })
        } else {
          setSuriLastInbound(null)
        }
      } catch (inboundErr) {
        console.warn(
          '[AdminCentralIntegracoesTab] Erro ao consultar última inbound Suri:',
          inboundErr,
        )
      }
    } catch (err) {
      console.error('[AdminCentralIntegracoesTab] Erro ao carregar configurações:', err)
      toast({
        title: 'Aviso',
        description: 'Não foi possível carregar todas as configurações da central.',
        variant: 'destructive',
      })
    }
  }

  const loadLeadsAndCampaigns = async (funnelPeriodDays?: number) => {
    const period = funnelPeriodDays ?? funnelDays
    setLeadsLoading(true)
    setCampaignsLoading(true)
    setFunnelLoading(true)
    try {
      const [leadsRes, campRes, funnelRes] = await Promise.all([
        listCrmWebhookLeads(100),
        getCampaignMetricsLast30Days(),
        getConversionFunnelData(period),
      ])
      setLeadsList(leadsRes.items)
      setLeadsTotal(leadsRes.total)
      setCampaignMetrics(campRes)
      setFunnelData(funnelRes)
    } catch (err) {
      console.warn(
        '[AdminCentralIntegracoesTab] Erro ao carregar dados de leads/campanhas/funil:',
        err,
      )
    } finally {
      setLeadsLoading(false)
      setCampaignsLoading(false)
      setFunnelLoading(false)
    }
  }

  // Seletor de período do funil: refaz a consulta com o número de dias escolhido
  const handleFunnelPeriodChange = async (days: number) => {
    setFunnelDays(days)
    setFunnelLoading(true)
    try {
      const funnelRes = await getConversionFunnelData(days)
      setFunnelData(funnelRes)
    } catch (err) {
      console.warn('[AdminCentralIntegracoesTab] Erro ao refazer consulta do funil:', err)
    } finally {
      setFunnelLoading(false)
    }
  }

  // Exportar Engajamento para CSV via Blob (BOM + ';' — compatível com Excel)
  const handleExportEngagementCsv = () => {
    if (campaignMetrics.length === 0) {
      toast({
        title: 'Nenhum dado de engajamento',
        description: 'Não há métricas de engajamento consolidadas no período.',
        variant: 'destructive',
      })
      return
    }

    setExportingEngagement(true)
    try {
      const headers = [
        'Campanha',
        'Canal / Origem',
        'Cliques WhatsApp',
        'Aberturas de E-mail',
        'Interações',
        'Taxa de Engajamento (%)',
      ]

      const escapeCsv = (str: string | undefined | null) => {
        if (!str) return '""'
        const val = String(str).replace(/"/g, '""')
        return `"${val}"`
      }

      const rows = campaignMetrics.map((c) => [
        escapeCsv(c.campanha),
        escapeCsv(c.canal),
        c.wa_clicks,
        c.email_opens,
        c.interacoes,
        c.taxa_engajamento.toFixed(1),
      ])

      const csvContent =
        '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n')

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const dataStr = new Date().toISOString().slice(0, 10)
      link.setAttribute('href', url)
      link.setAttribute('download', `engajamento-mudarcurso-${dataStr}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toast({
        title: 'Exportação Concluída',
        description: `${campaignMetrics.length} linhas de engajamento exportadas em CSV.`,
      })
    } catch (err) {
      console.error('[AdminCentralIntegracoesTab] Erro ao exportar engajamento:', err)
      toast({
        title: 'Falha na Exportação',
        description: 'Não foi possível gerar o arquivo CSV de engajamento.',
        variant: 'destructive',
      })
    } finally {
      setExportingEngagement(false)
    }
  }

  useEffect(() => {
    void loadAllConfigs()
    void loadLeadsAndCampaigns()
  }, [])

  // -------------------------------------------------------------
  // Filtro de Leads e Exportação CSV
  // -------------------------------------------------------------
  const filteredLeads = leadsList.filter((lead) => {
    const matchesSearch =
      !leadSearchTerm.trim() ||
      (lead.nome && lead.nome.toLowerCase().includes(leadSearchTerm.toLowerCase())) ||
      (lead.email && lead.email.toLowerCase().includes(leadSearchTerm.toLowerCase())) ||
      (lead.telefone && lead.telefone.toLowerCase().includes(leadSearchTerm.toLowerCase())) ||
      (lead.campanha && lead.campanha.toLowerCase().includes(leadSearchTerm.toLowerCase()))

    const matchesOrigem =
      leadOrigemFilter === 'todos' ||
      (lead.origem_canal && lead.origem_canal.toLowerCase() === leadOrigemFilter.toLowerCase()) ||
      (!lead.origem_canal && leadOrigemFilter === 'webhook')

    return matchesSearch && matchesOrigem
  })

  // Exportar Leads para CSV via Blob
  const handleExportLeadsCsv = () => {
    if (filteredLeads.length === 0) {
      toast({
        title: 'Nenhum lead para exportar',
        description: 'Não há registros correspondentes aos filtros selecionados.',
        variant: 'destructive',
      })
      return
    }

    setExportingLeads(true)
    try {
      // Cabeçalho em português conforme requisito
      const headers = [
        'Nome',
        'E-mail',
        'Telefone',
        'Origem / Canal',
        'Campanha / UTM',
        'Interesse',
        'Status',
        'Data de Cadastro',
      ]

      const escapeCsv = (str: string | undefined | null) => {
        if (!str) return '""'
        const val = String(str).replace(/"/g, '""')
        return `"${val}"`
      }

      const rows = filteredLeads.map((l) => [
        escapeCsv(l.nome || 'Não informado'),
        escapeCsv(l.email || ''),
        escapeCsv(l.telefone || ''),
        escapeCsv(l.origem_canal || 'webhook'),
        escapeCsv(l.campanha || l.payload_raw?.utm_campaign || 'Geral'),
        escapeCsv(l.curso_interesse || 'Geral'),
        escapeCsv(l.status || 'novo'),
        escapeCsv(l.created ? new Date(l.created).toLocaleString('pt-BR') : ''),
      ])

      const csvContent =
        '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n')

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const dataStr = new Date().toISOString().slice(0, 10)
      link.setAttribute('href', url)
      link.setAttribute('download', `leads-mudarcurso-${dataStr}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toast({
        title: 'Exportação Concluída',
        description: `${filteredLeads.length} leads exportados com sucesso em CSV.`,
      })
    } catch (err) {
      console.error('[AdminCentralIntegracoesTab] Erro ao exportar leads:', err)
      toast({
        title: 'Falha na Exportação',
        description: 'Não foi possível gerar o arquivo CSV dos leads.',
        variant: 'destructive',
      })
    } finally {
      setExportingLeads(false)
    }
  }

  // Exportar Campanhas para CSV via Blob
  const handleExportCampaignsCsv = () => {
    if (campaignMetrics.length === 0) {
      toast({
        title: 'Nenhuma campanha para exportar',
        description: 'Não há métricas de campanhas consolidadas no período.',
        variant: 'destructive',
      })
      return
    }

    setExportingCampaigns(true)
    try {
      const headers = [
        'Campanha',
        'Canal / Origem',
        'Visitas Registradas',
        'Leads Gerados',
        'Taxa de Conversão (%)',
        'Cliques WhatsApp',
        'Aberturas de E-mail',
        'Interações Totais',
        'Taxa de Engajamento (%)',
      ]

      const escapeCsv = (str: string | undefined | null) => {
        if (!str) return '""'
        const val = String(str).replace(/"/g, '""')
        return `"${val}"`
      }

      const rows = campaignMetrics.map((c) => [
        escapeCsv(c.campanha),
        escapeCsv(c.canal),
        c.visitas,
        c.leads,
        c.taxa_conversao.toFixed(1),
        c.wa_clicks,
        c.email_opens,
        c.interacoes,
        c.taxa_engajamento.toFixed(1),
      ])

      const csvContent =
        '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n')

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const dataStr = new Date().toISOString().slice(0, 10)
      link.setAttribute('href', url)
      link.setAttribute('download', `campanhas-engajamento-mudarcurso-${dataStr}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toast({
        title: 'Exportação Concluída',
        description: `${campaignMetrics.length} campanhas exportadas com sucesso em CSV.`,
      })
    } catch (err) {
      console.error('[AdminCentralIntegracoesTab] Erro ao exportar campanhas:', err)
      toast({
        title: 'Falha na Exportação',
        description: 'Não foi possível gerar o arquivo CSV das campanhas.',
        variant: 'destructive',
      })
    } finally {
      setExportingCampaigns(false)
    }
  }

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

  // Teste REAL de conexão: chama o endpoint do servidor /backend/v1/crm/ping
  // (hook crm_sync.js), que faz a chamada HTTP de verdade à URL salva, mede a
  // latência e traduz os erros (401/403/404/5xx/timeout/host inexistente).
  const handleTestCrm = async () => {
    const targetUrl = crmUrl.trim()
    if (!targetUrl) {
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
      const res: CrmPingResult = await pingCrmWebhookServer(targetUrl)
      setCrmTestResult({ success: res.success, message: res.message })
      toast({
        title: res.success ? 'Conexão OK' : 'Falha na conexão com o CRM',
        description: res.message,
        variant: res.success ? 'default' : 'destructive',
      })
    } catch (err: any) {
      const msg =
        err?.response?.message ||
        err?.message ||
        'Não foi possível executar o teste de conexão no servidor.'
      setCrmTestResult({ success: false, message: msg })
      toast({
        title: 'Falha na conexão com o CRM',
        description: msg,
        variant: 'destructive',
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
        // Mesma regra do backend (suri_integration.js): só /flow/hook conta como configurado
        const isFull = suriWebhookHasFlowPath(suriUrl)
        setSuriStatus(isFull ? 'configurado' : 'aguardando_webhook')
        toast({
          title: isFull ? 'Webhook Suri Salvo' : 'Configuração pendente',
          description: isFull
            ? 'URL do Webhook Customizado configurada e ativada no fluxo Suri AI!'
            : 'URL salva, mas sem path de fluxo. Crie o Webhook Customizado no portal da Suri (Fluxos→Webhooks) e cole a URL do fluxo.',
          variant: isFull ? 'default' : 'destructive',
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
              <PlaceholderValueBadge value={crmUrl} className="mt-2" />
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
                      {typeof crmTestResult.response_time_ms === 'number' && (
                        <span className="font-normal"> · {crmTestResult.response_time_ms}ms</span>
                      )}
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
              <PlaceholderValueBadge value={suriUrl} className="mt-2" />
            </CardHeader>

            <CardContent className="space-y-4 pt-1">
              {/* STATUS REAL do webhook (regra do backend suri_integration.js) + ÚLTIMA MENSAGEM RECEBIDA */}
              <div
                className={`p-3 rounded-lg text-xs flex items-start gap-2 border ${
                  suriStatus === 'configurado'
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800'
                }`}
              >
                {suriStatus === 'configurado' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                )}
                <div className="flex-1 space-y-1.5">
                  <span className="font-semibold block mb-0.5">
                    {suriStatus === 'configurado'
                      ? 'Webhook Suri: VERDE — disparo pelo path /flow/hook ativo'
                      : 'Webhook Suri: VERMELHO — aguardando Webhook Customizado no portal da Suri'}
                  </span>
                  {suriStatus === 'configurado' ? (
                    <span className="block">
                      A URL salva contém o path de fluxo. Os disparos de WhatsApp usam
                      exclusivamente esta URL do Webhook Customizado.
                    </span>
                  ) : (
                    <span className="block">
                      A URL salva não contém path de fluxo.{' '}
                      <span className="font-semibold">
                        Crie o Webhook Customizado no portal da Suri (Fluxos→Webhooks) e cole a URL
                        do fluxo
                      </span>{' '}
                      no campo abaixo. Enquanto isso, o backend registra todo disparo como{' '}
                      <span className="font-mono">aguardando_webhook</span>.
                    </span>
                  )}
                  {!suriLastInbound && suriStatus === 'configurado' && (
                    <span className="block opacity-70 text-[10px] mt-1">
                      Nenhuma mensagem recebida ainda — cadastre a URL de recebimento
                      (/backend/v1/suri/webhook) no portal da Suri para começar a receber eventos.
                    </span>
                  )}
                  {suriLastInbound && (
                    <div className="mt-2 p-2 rounded-md bg-background/70 border border-inherit space-y-0.5">
                      <span className="text-[10px] font-black uppercase tracking-wider opacity-70 block">
                        Última mensagem recebida
                      </span>
                      <span className="block break-words">{suriLastInbound.text}</span>
                      <span className="block opacity-70 text-[10px]">
                        Evento: {suriLastInbound.eventType} ·{' '}
                        {new Date(suriLastInbound.created).toLocaleString('pt-BR')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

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

              {/* URL de recebimento: cadastre este endpoint no portal da Suri para entregar as mensagens recebidas */}
              <div className="p-3 rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50/60 dark:bg-violet-950/30 space-y-2">
                <p className="text-xs font-semibold text-violet-900 dark:text-violet-200 flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                  URL de recebimento de mensagens (cadastre no portal da Suri)
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Copie o endpoint público deste backend e cadastre-o no portal da Suri
                  (configurações do canal/webhook) para que as mensagens recebidas cheguem ao
                  Assistente MudarCurso.
                </p>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={suriReceiptWebhookUrl}
                    aria-label="URL de recebimento do webhook da Suri"
                    className="font-mono text-xs bg-background rounded-lg h-9 select-all"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopySuriReceipt}
                    className="gap-1.5 shrink-0 h-9 px-3 font-bold text-xs"
                    aria-label="Copiar URL de recebimento do webhook da Suri"
                  >
                    {copiedSuriReceipt ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" /> Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copiar
                      </>
                    )}
                  </Button>
                </div>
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

                <Badge variant="outline" className="text-xs font-mono" aria-live="polite">
                  {adsFilledCount > 0 ? `Conectado · ${adsFilledCount} ID(s)` : 'Pendente'}
                </Badge>
              </div>
              <div className="mt-2">
                <PlaceholderValueBadge
                  value={
                    [
                      adsConfig.meta_pixel_id,
                      adsConfig.ga_measurement_id,
                      adsConfig.tiktok_pixel_id,
                      adsConfig.microsoft_clarity_id,
                      adsConfig.google_ads_conversion_id,
                      adsConfig.linkedin_insight_tag,
                      adsConfig.pinterest_tag_id,
                      adsConfig.taboola_pixel_id,
                    ]
                      .filter(Boolean)
                      .join(', ') || ''
                  }
                  contextLabel="nesta seção"
                />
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
                  <div className="flex items-center justify-between">
                    <Label htmlFor="ga_measurement_id" className="text-xs font-medium">
                      Google Analytics 4 (GA4 ID)
                    </Label>
                    <Badge
                      variant="secondary"
                      className="text-[10px] bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    >
                      Eventos de Trabalho Ativos
                    </Badge>
                  </div>
                  <Input
                    id="ga_measurement_id"
                    placeholder="G-99MUDARCURSO"
                    value={adsConfig.ga_measurement_id}
                    onChange={(e) =>
                      setAdsConfig({ ...adsConfig, ga_measurement_id: e.target.value })
                    }
                    className="font-mono text-xs"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Injeta o gtag e dispara automaticamente eventos de trabalho do portal:{' '}
                    <span className="font-mono">lead_recebido</span>,{' '}
                    <span className="font-mono">campanha_utm_detectada</span>,{' '}
                    <span className="font-mono">etapa_funil_alcancada</span> e{' '}
                    <span className="font-mono">clique_whatsapp</span>.
                  </p>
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
              <div className="mt-2">
                <PlaceholderValueBadge
                  value={[adminEmail, leadsEmail].filter(Boolean).join(', ') || ''}
                  contextLabel="nesta seção"
                />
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
      {/* SEÇÃO 5: FUNIL DE CONVERSÃO COM ETAPAS REAIS */}
      {/* ======================================================== */}
      <Card className="shadow-sm border-border/80">
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-lg">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  Funil de Conversão com Etapas Reais
                </CardTitle>
                <CardDescription className="text-xs">
                  Progresso do tráfego às matrículas: Visitas → Cadastros → Leads → Matrículas
                </CardDescription>
              </div>
            </div>

            <div className="flex flex-col gap-2 shrink-0 self-start sm:self-auto">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Período do funil"
              >
                {FUNNEL_PERIODS.map((p) => (
                  <Button
                    key={p.days}
                    variant={funnelDays === p.days ? 'default' : 'outline'}
                    size="sm"
                    disabled={funnelLoading}
                    onClick={() => void handleFunnelPeriodChange(p.days)}
                    className="h-8 text-xs px-2.5"
                  >
                    {p.label}
                  </Button>
                ))}
              </div>
              <div className="flex items-center justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleExportEngagementCsv}
                  disabled={exportingEngagement || campaignMetrics.length === 0}
                  className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground gap-1"
                >
                  {exportingEngagement ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Download className="h-3 w-3" />
                  )}
                  Exportar Engajamento (CSV)
                </Button>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6 p-4 sm:p-6">
          {funnelLoading && !funnelData ? (
            <div className="py-12 flex flex-col items-center justify-center text-center text-muted-foreground gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
              <p className="text-sm">Calculando etapas do funil...</p>
            </div>
          ) : !funnelData || !funnelData.tem_dados_reais ? (
            <div className="py-8 px-6 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
              <div className="h-12 w-12 rounded-full bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                <Activity className="h-6 w-6" />
              </div>
              <h4 className="text-base font-semibold text-foreground">
                Nenhum tráfego registrado no período
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                As etapas do funil são calculadas a partir de visitas reais (
                <span className="font-mono">campaign_visits</span>), cadastros de usuários (
                <span className="font-mono">users</span>), leads (
                <span className="font-mono">crm_leads</span>) e matrículas (
                <span className="font-mono">enrollments</span>).
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Resumo em cards das 4 etapas */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {funnelData.etapas.map((etapa, idx) => {
                  const StepIcon = FUNNEL_STEP_ICONS[etapa.icone] || Activity
                  return (
                    <div
                      key={etapa.id}
                      className="p-3.5 rounded-lg border bg-card/60 relative overflow-hidden flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                          <StepIcon className="h-3 w-3" />
                          Etapa {idx + 1}
                        </span>
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {idx === 0 ? 'Topo' : `${etapa.taxa_etapa_anterior}% conv.`}
                        </Badge>
                      </div>
                      <div>
                        <div className="text-2xl font-bold font-mono text-foreground tracking-tight">
                          {etapa.contagem.toLocaleString('pt-BR')}
                        </div>
                        <div className="text-xs font-semibold text-foreground/90 truncate mt-0.5">
                          {etapa.nome.split('. ')[1] || etapa.nome}
                        </div>
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-2 flex items-center justify-between">
                        <span>% do Topo:</span>
                        <span className="font-mono font-medium text-foreground">
                          {etapa.taxa_topo}%
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Barra Visual Proporcional do Funil */}
              <div className="space-y-3 pt-2 border-t">
                <span className="text-xs font-semibold text-foreground block">
                  Representação Visual do Fluxo de Conversão:
                </span>
                <div className="space-y-2">
                  {funnelData.etapas.map((etapa, idx) => {
                    const maxContagem = Math.max(...funnelData.etapas.map((e) => e.contagem), 1)
                    const percentualLargura = Math.max(
                      12,
                      Math.round((etapa.contagem / maxContagem) * 100),
                    )
                    return (
                      <div key={`bar-${etapa.id}`} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-primary" />
                            {etapa.nome}
                          </span>
                          <span className="text-muted-foreground font-mono">
                            {etapa.contagem.toLocaleString('pt-BR')} ({etapa.taxa_topo}% do topo)
                          </span>
                        </div>
                        <div className="h-3 w-full bg-muted/60 rounded-full overflow-hidden flex">
                          <div
                            className={`h-full ${etapa.cor} transition-all duration-500 rounded-full`}
                            style={{ width: `${percentualLargura}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ======================================================== */}
      {/* SEÇÃO 6: PAINEL DE LEADS REAIS (CRM Webhook Leads) */}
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

            <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportLeadsCsv}
                disabled={exportingLeads || filteredLeads.length === 0}
                className="gap-1.5 h-8 text-xs bg-background text-foreground hover:bg-muted"
              >
                {exportingLeads ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-blue-600" />
                )}
                Exportar Leads (CSV)
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadLeadsAndCampaigns()}
                disabled={leadsLoading}
                className="gap-1.5 h-8 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${leadsLoading ? 'animate-spin' : ''}`} />
                Atualizar Leads
              </Button>
            </div>
          </div>

          {/* Filtros de Leads */}
          <div className="pt-3 flex flex-col sm:flex-row gap-2 items-center">
            <div className="relative flex-1 w-full">
              <Input
                placeholder="Buscar por nome, e-mail, telefone ou campanha..."
                value={leadSearchTerm}
                onChange={(e) => setLeadSearchTerm(e.target.value)}
                className="h-8 text-xs pr-8"
              />
              {leadSearchTerm && (
                <button
                  onClick={() => setLeadSearchTerm('')}
                  className="absolute right-2.5 top-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              <select
                value={leadOrigemFilter}
                onChange={(e) => setLeadOrigemFilter(e.target.value)}
                className="h-8 text-xs rounded-md border border-input bg-background px-2 py-1 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="todos">Todos os Canais</option>
                <option value="webhook">Webhook CRM</option>
                <option value="facebook_ads">Meta / Facebook</option>
                <option value="google_ads">Google Ads</option>
                <option value="landing_page">Landing Page</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
            </div>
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
                  {filteredLeads.map((lead) => (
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
      {/* SEÇÃO 7: PAINEL DE CAMPANHAS E ENGAJAMENTO (ÚLTIMOS 30 DIAS) */}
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
                  Painel de Campanhas & Engajamento
                  <Badge
                    variant="outline"
                    className="text-xs font-mono bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300"
                  >
                    Últimos 30 dias
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">
                  Métricas reais: Visitas, Leads, Conversão e Eventos de Engajamento (WhatsApp,
                  E-mails e Interações)
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCampaignsCsv}
                disabled={exportingCampaigns || campaignMetrics.length === 0}
                className="gap-1.5 h-8 text-xs bg-background text-foreground hover:bg-muted"
              >
                {exportingCampaigns ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-emerald-600" />
                )}
                Exportar Campanhas (CSV)
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadLeadsAndCampaigns()}
                disabled={campaignsLoading}
                className="gap-1.5 h-8 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${campaignsLoading ? 'animate-spin' : ''}`} />
                Atualizar Métricas
              </Button>
            </div>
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
                    <th className="py-2.5 px-3 text-right">Cliques WhatsApp</th>
                    <th className="py-2.5 px-3 text-right">Aberturas E-mail</th>
                    <th className="py-2.5 px-3 text-right">Taxa Engajamento</th>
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
                        <span className="truncate max-w-[180px]">{item.campanha}</span>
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
                        {item.visitas > 0 ? item.visitas.toLocaleString('pt-BR') : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-primary">
                        {item.leads > 0 ? item.leads.toLocaleString('pt-BR') : '—'}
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
                          {item.taxa_conversao > 0 ? `${item.taxa_conversao.toFixed(1)}%` : '—'}
                          {item.taxa_conversao > 0 && <ArrowUpRight className="h-3 w-3" />}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        {item.wa_clicks > 0 ? (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {item.wa_clicks.toLocaleString('pt-BR')}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        {item.email_opens > 0 ? (
                          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                            {item.email_opens.toLocaleString('pt-BR')}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        <span
                          className={`font-semibold ${
                            item.taxa_engajamento >= 10
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : item.taxa_engajamento > 0
                                ? 'text-foreground'
                                : 'text-muted-foreground'
                          }`}
                        >
                          {item.taxa_engajamento > 0 ? `${item.taxa_engajamento.toFixed(1)}%` : '—'}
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

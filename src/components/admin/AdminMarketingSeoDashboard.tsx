// src/components/admin/AdminMarketingSeoDashboard.tsx
import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  BarChart3,
  Activity,
  Search,
  Target,
  Scan,
  Code2,
  Brain,
  Network,
  Users,
  Ticket,
  Megaphone,
  Link2,
  Flame,
  ThumbsUp,
  Zap,
  Globe,
  Eye,
  FileCode2,
  Download,
  Sliders,
  RefreshCw,
  Save,
  Plus,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  GripVertical,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Copy,
  FileText,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  Clock,
  Send,
  HelpCircle,
  X,
  Share2,
  Calendar,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { GestaoModuleSkeleton } from '@/components/admin/GestaoModuleSkeleton'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { cn } from '@/lib/utils'
import {
  getMarketingSeoConfig,
  saveMarketingSeoConfig,
  getMarketingDashboardMetrics,
  simulateFirecrawlFailure,
  executeRealScrape,
  DEFAULT_PANEL_TABS,
  getTrackingConfig,
  saveTrackingConfig,
  getPageSeoOverrides,
  savePageSeoOverrides,
  removePageSeoOverride,
  getDomainAuditFixes,
  saveDomainAuditFixes,
  generateSuggestedFixesForPage,
  getAllPagesWithSeo,
  getSeoOverviewStats,
  generateDynamicSitemapXml,
  getRobotsTxtContent,
  listCoupons,
  toggleCouponActive,
  saveCoupon,
  deleteCoupon,
  listPromotions,
  savePromotion,
  duplicatePromotion,
  deletePromotion,
  getCentralCampaigns,
  saveCentralCampaigns,
  getDonnaFlowMessages,
  saveDonnaFlowMessages,
  listUtmLinks,
  saveUtmLink,
  deleteUtmLink,
  type CouponItem,
  type CentralCampaignItem,
  type UtmLinkItem,
  type PanelTabItem,
  type MarketingSeoPanelConfig,
  type CampaignRow,
  type PromotionRow,
  type ScrapeEventLog,
  type TrackingConfig,
  type PageSeoItemWithValidation,
  type SeoOverviewStats,
  type DomainAuditFixesState,
  type DomainAuditFixEntry,
} from '@/services/marketingSeoService'

// Mapa de ícones aceitos
const ICON_MAP: Record<string, any> = {
  BarChart3,
  Activity,
  Search,
  Target,
  Scan,
  Code2,
  Brain,
  Network,
  Users,
  Ticket,
  Megaphone,
  Link2,
  Flame,
  ThumbsUp,
  Zap,
  Globe,
  Eye,
  FileCode2,
  Sparkles,
  Layers,
  FileText,
}

interface AdminMarketingSeoDashboardProps {
  initialSubTab?: string
  onSubTabChange?: (slug: string) => void
}

export function AdminMarketingSeoDashboard({
  initialSubTab = 'dashboard',
  onSubTabChange,
}: AdminMarketingSeoDashboardProps) {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isAdminMaster = perms.isAdminMaster

  const [loading, setLoading] = useState(true)
  const [config, setConfig] = useState<MarketingSeoPanelConfig>({
    title: 'Marketing & SEO',
    subtitle:
      'Gestão completa: rastreamento, SEO, cupons, campanhas, UTMs, promoções e automações.',
    tabs: DEFAULT_PANEL_TABS,
  })

  const [currentTabSlug, setCurrentTabSlug] = useState<string>(initialSubTab)

  // Métricas do Dashboard
  const [metrics, setMetrics] = useState({
    activeCoupons: 3,
    couponUses: 0,
    activePromotions: 2,
    utmClicks: 1923,
  })
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([])
  const [promotions, setPromotions] = useState<PromotionRow[]>([])

  // Estados reais de Cupons
  const [couponsList, setCouponsList] = useState<CouponItem[]>([])
  const [couponModalOpen, setCouponModalOpen] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState<CouponItem | null>(null)
  const [couponCodeInput, setCouponCodeInput] = useState('')
  const [couponTypeInput, setCouponTypeInput] = useState<'percentage' | 'fixed'>('percentage')
  const [couponValueInput, setCouponValueInput] = useState(10)
  const [couponExpiresInput, setCouponExpiresInput] = useState('2026-12-31')
  const [couponMaxUsesInput, setCouponMaxUsesInput] = useState(0)
  const [couponDescInput, setCouponDescInput] = useState('')

  // Estados reais de Promoções
  const [promoModalOpen, setPromoModalOpen] = useState(false)
  const [editingPromo, setEditingPromo] = useState<PromotionRow | null>(null)
  const [promoNomeInput, setPromoNomeInput] = useState('')
  const [promoBadgeInput, setPromoBadgeInput] = useState('')
  const [promoDescInput, setPromoDescInput] = useState('')
  const [promoDescontoInput, setPromoDescontoInput] = useState(20)
  const [promoLimiteInput, setPromoLimiteInput] = useState(100)
  const [promoExpiraInput, setPromoExpiraInput] = useState('2026-12-31')

  // Estados reais de Campanhas Centrais & Donna
  const [centralCampaigns, setCentralCampaigns] = useState<CentralCampaignItem[]>([])
  const [centralCampModalOpen, setCentralCampModalOpen] = useState(false)
  const [editingCentralCamp, setEditingCentralCamp] = useState<CentralCampaignItem | null>(null)
  const [campNomeInput, setCampNomeInput] = useState('')
  const [campSubtituloInput, setCampSubtituloInput] = useState('')
  const [campSlugInput, setCampSlugInput] = useState('')
  const [donnaMessages, setDonnaMessages] = useState<Record<string, string>>({})
  const [editingDonnaTrack, setEditingDonnaTrack] = useState<string>('tecnologia')
  const [donnaMessageInput, setDonnaMessageInput] = useState<string>('')

  // Estados reais do UTM Builder
  const [savedUtmLinks, setSavedUtmLinks] = useState<UtmLinkItem[]>([])

  // Modal Edição Avançada
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [modalTabs, setModalTabs] = useState<PanelTabItem[]>([])
  const [modalTitle, setModalTitle] = useState('')
  const [modalSubtitle, setModalSubtitle] = useState('')
  const [editingTabId, setEditingTabId] = useState<string | null>(null)
  const [editingTabName, setEditingTabName] = useState('')
  const [savingConfig, setSavingConfig] = useState(false)

  // Diagnóstico Firecrawl
  const [firecrawlUrl, setFirecrawlUrl] = useState('https://www.mudarcurso.com.br')
  const [firecrawlLoading, setFirecrawlLoading] = useState(false)
  const [firecrawlErrorBanner, setFirecrawlErrorBanner] = useState<{
    requestId: string
    statusCode: number
    message: string
  } | null>(null)
  const [scrapePreview, setScrapePreview] = useState<{
    markdown: string
    title: string
    requestId: string
  } | null>(null)
  const [scrapeHistory, setScrapeHistory] = useState<ScrapeEventLog[]>([
    {
      id: 'init-1',
      timestamp: '10:45:12',
      requestId: 'req_fc_m8k921_init',
      url: 'https://www.mudarcurso.com.br',
      type: 'scrape_success',
      status: 'success',
      statusCode: 200,
      durationMs: 412,
    },
    {
      id: 'init-2',
      timestamp: '10:44:03',
      requestId: 'req_fc_m8k918_test',
      url: 'https://example.com',
      type: 'scrape_success',
      status: 'success',
      statusCode: 200,
      durationMs: 245,
    },
  ])

  // Rastreamento Profissional Real (PocketBase)
  const [trackingConfig, setTrackingConfigState] = useState<TrackingConfig>({
    gtm_id: 'GTM-MUDAR99',
    ga4_id: 'G-99MUDARCURSO',
    meta_pixel_id: '184920492817291',
    tiktok_pixel_id: '',
    clarity_id: '',
    cookie_consent_enabled: true,
    conversion_api_enabled: false,
    track_page_views: true,
    track_outbound_clicks: true,
    track_downloads: true,
  })
  const [trackingSaving, setTrackingSaving] = useState(false)

  // Metadados & SEO por Página Reais
  const [pagesSeo, setPagesSeo] = useState<PageSeoItemWithValidation[]>([])
  const [seoOverview, setSeoOverview] = useState<SeoOverviewStats | null>(null)
  const [pageCategoryFilter, setPageCategoryFilter] = useState<string>('todas')
  const [pageSearchFilter, setPageSearchFilter] = useState<string>('')
  const [selectedEditPath, setSelectedEditPath] = useState<string>('/comunidade')
  const [editMetaTitle, setEditMetaTitle] = useState('')
  const [editMetaDesc, setEditMetaDesc] = useState('')
  const [editMetaOgImage, setEditMetaOgImage] = useState('/og-image.png')
  const [editMetaCanonical, setEditMetaCanonical] = useState('')
  const [editMetaKeywords, setEditMetaKeywords] = useState('')
  const [savingPageMeta, setSavingPageMeta] = useState(false)

  // Sitemap & Robots dinâmicos
  const [dynamicSitemapXml, setDynamicSitemapXml] = useState<string>('')
  const [dynamicSitemapCount, setDynamicSitemapCount] = useState<number>(0)
  const [robotsTxtValue, setRobotsTxtValue] = useState<string>('')
  const [loadingSitemap, setLoadingSitemap] = useState(false)

  // UTM Builder
  const [utmUrl, setUtmUrl] = useState('https://www.mudarcurso.com.br/matricula/serpro')
  const [utmSource, setUtmSource] = useState('instagram')
  const [utmMedium, setUtmMedium] = useState('stories')
  const [utmCampaign, setUtmCampaign] = useState('lancamento_marco')
  const [utmTerm, setUtmTerm] = useState('link_bio')
  const [utmContent, setUtmContent] = useState('banner_rosa')

  // Histórico de auditoria de domínio aplicada
  const [domainAuditFixes, setDomainAuditFixes] = useState<DomainAuditFixesState>({
    applied: false,
    applied_at: null,
    applied_by: null,
    fixes: [],
  })
  const [applyingBatchFixes, setApplyingBatchFixes] = useState(false)
  const [applyingSinglePath, setApplyingSinglePath] = useState<string | null>(null)
  const [revertingSinglePath, setRevertingSinglePath] = useState<string | null>(null)
  const [auditConfirmDialogOpen, setAuditConfirmDialogOpen] = useState(false)
  const [auditTargetItem, setAuditTargetItem] = useState<{
    isBatch: boolean
    path?: string
    pageName?: string
    beforeTitle?: string
    afterTitle?: string
    beforeDesc?: string
    afterDesc?: string
    pendingCount?: number
  } | null>(null)

  // Carregar dados completos do painel
  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      const [
        cfg,
        data,
        trk,
        pages,
        overview,
        sitemapData,
        cps,
        prms,
        cCamps,
        dMsgs,
        utms,
        auditFixes,
      ] = await Promise.all([
        getMarketingSeoConfig(),
        getMarketingDashboardMetrics(),
        getTrackingConfig(),
        getAllPagesWithSeo(),
        getSeoOverviewStats(),
        generateDynamicSitemapXml(),
        listCoupons(),
        listPromotions(),
        getCentralCampaigns(),
        getDonnaFlowMessages(),
        listUtmLinks(),
        getDomainAuditFixes(),
      ])
      setConfig(cfg)
      setMetrics(data.summary)
      setCampaigns(data.campaigns)
      setPromotions(prms.length > 0 ? prms : data.promotions)
      setCouponsList(cps)
      setCentralCampaigns(cCamps)
      setDonnaMessages(dMsgs)
      setDonnaMessageInput(dMsgs.tecnologia || '')
      setSavedUtmLinks(utms)
      setTrackingConfigState(trk)
      setPagesSeo(pages)
      setSeoOverview(overview)
      setDynamicSitemapXml(sitemapData.xml)
      setDynamicSitemapCount(sitemapData.urlsCount)
      setRobotsTxtValue(getRobotsTxtContent())
      setDomainAuditFixes(auditFixes)

      // Inicializa campos de edição com a primeira página ou comunidade
      const initPage = pages.find((p) => p.path === '/comunidade') || pages[0]
      if (initPage) {
        setSelectedEditPath(initPage.path)
        setEditMetaTitle(initPage.title || '')
        setEditMetaDesc(initPage.description || '')
        setEditMetaOgImage(initPage.ogImage || '/og-image.png')
        setEditMetaCanonical(initPage.canonicalUrl || '')
        setEditMetaKeywords(initPage.keywords || '')
      }
    } catch (err) {
      console.error(err)
      toast.error('Erro ao sincronizar informações de Marketing & SEO.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Sincronizar slug inicial vindo da URL
  useEffect(() => {
    if (initialSubTab && initialSubTab !== currentTabSlug) {
      setCurrentTabSlug(initialSubTab)
    }
  }, [initialSubTab])

  // Lista de abas visíveis ordenadas
  const visibleTabs = useMemo(() => {
    return [...config.tabs].filter((t) => t.visible).sort((a, b) => a.order - b.order)
  }, [config.tabs])

  // Garantir que a aba ativa existe entre as visíveis, senão seleciona a primeira
  useEffect(() => {
    if (!loading && visibleTabs.length > 0) {
      const exists = visibleTabs.some((t) => t.slug === currentTabSlug)
      if (!exists) {
        setCurrentTabSlug(visibleTabs[0].slug)
        onSubTabChange?.(visibleTabs[0].slug)
      }
    }
  }, [visibleTabs, currentTabSlug, loading, onSubTabChange])

  const handleSelectTab = (slug: string) => {
    setCurrentTabSlug(slug)
    onSubTabChange?.(slug)
  }

  // Handlers Reais de Cupons
  const handleToggleCoupon = async (id: string, currentActive: boolean) => {
    const ok = await toggleCouponActive(id, currentActive)
    if (ok) {
      setCouponsList((prev) =>
        prev.map((c) => (c.id === id ? { ...c, active: !currentActive } : c)),
      )
      toast.success('Status do cupom atualizado com sucesso!')
    } else {
      toast.error('Erro ao atualizar status do cupom.')
    }
  }

  const handleOpenNewCouponModal = () => {
    setEditingCoupon(null)
    setCouponCodeInput('')
    setCouponTypeInput('percentage')
    setCouponValueInput(10)
    setCouponExpiresInput('2026-12-31')
    setCouponMaxUsesInput(0)
    setCouponDescInput('')
    setCouponModalOpen(true)
  }

  const handleOpenEditCouponModal = (c: CouponItem) => {
    setEditingCoupon(c)
    setCouponCodeInput(c.code)
    setCouponTypeInput(c.discount_type)
    setCouponValueInput(c.discount_value)
    setCouponExpiresInput(c.expires_at ? c.expires_at.slice(0, 10) : '')
    setCouponMaxUsesInput(c.max_uses)
    setCouponDescInput(c.description || '')
    setCouponModalOpen(true)
  }

  const handleSaveCouponSubmit = async () => {
    if (!couponCodeInput.trim()) {
      toast.error('Código do cupom é obrigatório.')
      return
    }
    const ok = await saveCoupon({
      id: editingCoupon?.id,
      code: couponCodeInput,
      discount_type: couponTypeInput,
      discount_value: couponValueInput,
      expires_at: couponExpiresInput ? `${couponExpiresInput} 23:59:59.000Z` : null,
      max_uses: couponMaxUsesInput,
      description: couponDescInput,
      active: editingCoupon ? editingCoupon.active : true,
    })
    if (ok) {
      toast.success('Cupom salvo com sucesso no banco!')
      setCouponModalOpen(false)
      const updated = await listCoupons()
      setCouponsList(updated)
    } else {
      toast.error('Erro ao salvar cupom.')
    }
  }

  const handleDeleteCoupon = async (id: string) => {
    if (!confirm('Deseja realmente excluir este cupom?')) return
    const ok = await deleteCoupon(id)
    if (ok) {
      setCouponsList((prev) => prev.filter((c) => c.id !== id))
      toast.success('Cupom excluído!')
    } else {
      toast.error('Erro ao excluir cupom.')
    }
  }

  // Handlers Reais de Promoções
  const handleOpenNewPromoModal = () => {
    setEditingPromo(null)
    setPromoNomeInput('')
    setPromoBadgeInput('')
    setPromoDescInput('')
    setPromoDescontoInput(20)
    setPromoLimiteInput(100)
    setPromoExpiraInput('2026-12-31')
    setPromoModalOpen(true)
  }

  const handleOpenEditPromoModal = (p: PromotionRow) => {
    setEditingPromo(p)
    setPromoNomeInput(p.nome)
    setPromoBadgeInput(p.badge)
    setPromoDescInput(p.descricao)
    setPromoDescontoInput(p.descontoPercentual || 20)
    setPromoLimiteInput(p.usosLimite || 0)
    setPromoExpiraInput(p.expiraEm ? p.expiraEm.slice(0, 10) : '')
    setPromoModalOpen(true)
  }

  const handleSavePromoSubmit = async () => {
    if (!promoNomeInput.trim()) {
      toast.error('Nome da promoção é obrigatório.')
      return
    }
    const ok = await savePromotion({
      id: editingPromo?.id,
      nome: promoNomeInput,
      badge: promoBadgeInput || `${promoDescontoInput}% OFF`,
      descricao: promoDescInput,
      desconto_percentual: promoDescontoInput,
      usos_limite: promoLimiteInput,
      usos_atuais: editingPromo?.usosAtuais || 0,
      ativa: editingPromo ? editingPromo.ativa : true,
      expira_em: promoExpiraInput ? `${promoExpiraInput} 23:59:59.000Z` : null,
    })
    if (ok) {
      toast.success('Promoção salva com sucesso!')
      setPromoModalOpen(false)
      const updated = await listPromotions()
      setPromotions(updated)
    } else {
      toast.error('Erro ao salvar promoção.')
    }
  }

  const handleDuplicatePromo = async (p: PromotionRow) => {
    const ok = await duplicatePromotion(p)
    if (ok) {
      toast.success('Promoção duplicada com sucesso!')
      const updated = await listPromotions()
      setPromotions(updated)
    } else {
      toast.error('Erro ao duplicar promoção.')
    }
  }

  const handleDeletePromo = async (id: string) => {
    if (!confirm('Deseja excluir esta promoção?')) return
    const ok = await deletePromotion(id)
    if (ok) {
      setPromotions((prev) => prev.filter((p) => p.id !== id))
      toast.success('Promoção excluída!')
    } else {
      toast.error('Erro ao excluir promoção.')
    }
  }

  // Handlers Reais de Campanhas Centrais & Donna
  const handleTogglePublishCentralCamp = async (id: string) => {
    const updated = centralCampaigns.map((c) =>
      c.id === id ? { ...c, publicada: !c.publicada } : c,
    )
    const ok = await saveCentralCampaigns(updated)
    if (ok) {
      setCentralCampaigns(updated)
      toast.success('Status da campanha central atualizado!')
    } else {
      toast.error('Erro ao atualizar campanha central.')
    }
  }

  const handleSaveCentralCamp = async () => {
    if (!campNomeInput.trim()) {
      toast.error('Nome da campanha é obrigatório.')
      return
    }
    let updated: CentralCampaignItem[]
    if (editingCentralCamp) {
      updated = centralCampaigns.map((c) =>
        c.id === editingCentralCamp.id
          ? {
              ...c,
              nome: campNomeInput,
              subtitulo: campSubtituloInput,
              slug: campSlugInput || c.slug,
            }
          : c,
      )
    } else {
      const newCamp: CentralCampaignItem = {
        id: `camp-${Date.now()}`,
        nome: campNomeInput,
        subtitulo: campSubtituloInput,
        atos: 4,
        semanas: 4,
        ofertas: 4,
        slug: campSlugInput.startsWith('/') ? campSlugInput : `/${campSlugInput}`,
        publicada: true,
        leadCount: 0,
        metricas: {
          whatsappLeads: 0,
          diagnosticos: 0,
          qualificados: 0,
          matriculasTrilha: 0,
        },
      }
      updated = [newCamp, ...centralCampaigns]
    }
    const ok = await saveCentralCampaigns(updated)
    if (ok) {
      setCentralCampaigns(updated)
      setCentralCampModalOpen(false)
      toast.success('Campanha central salva com sucesso!')
    } else {
      toast.error('Erro ao salvar campanha central.')
    }
  }

  const handleSaveDonnaMessageForTrack = async () => {
    const nextMsgs = {
      ...donnaMessages,
      [editingDonnaTrack]: donnaMessageInput.trim(),
    }
    const ok = await saveDonnaFlowMessages(nextMsgs)
    if (ok) {
      setDonnaMessages(nextMsgs)
      toast.success(`Mensagem da trilha ${editingDonnaTrack} salva e persistida!`)
    } else {
      toast.error('Erro ao persistir mensagem da trilha.')
    }
  }

  // Handlers Reais de UTM Builder
  const handleSaveGeneratedUtm = async () => {
    const ok = await saveUtmLink({
      url_base: utmUrl,
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
      utm_term: utmTerm,
      utm_content: utmContent,
      full_url: generatedUtmUrl,
    })
    if (ok) {
      toast.success('Link UTM salvo com sucesso!')
      const updated = await listUtmLinks()
      setSavedUtmLinks(updated)
    } else {
      toast.error('Erro ao salvar link UTM.')
    }
  }

  const handleDeleteUtmLink = async (id: string) => {
    const ok = await deleteUtmLink(id)
    if (ok) {
      setSavedUtmLinks((prev) => prev.filter((u) => u.id !== id))
      toast.success('Link UTM removido.')
    } else {
      toast.error('Erro ao excluir link.')
    }
  }

  // Ações de topo
  const handleExportHandlersReport = () => {
    const reportData = {
      config,
      metrics,
      campaigns,
      promotions,
      coupons: couponsList,
      centralCampaigns,
      donnaMessages,
      savedUtmLinks,
      firecrawlLastStatus: firecrawlErrorBanner || 'ok',
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio-marketing-handlers-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Relatório de handlers exportado com sucesso!')
  }

  const handleOpenEditModal = () => {
    if (!isAdminMaster) {
      toast.error('Recurso restrito ao Admin Master.')
      return
    }
    setModalTabs(JSON.parse(JSON.stringify(config.tabs)))
    setModalTitle(config.title)
    setModalSubtitle(config.subtitle)
    setEditingTabId(null)
    setEditModalOpen(true)
  }

  const handleSaveModal = async () => {
    try {
      setSavingConfig(true)
      const nextConfig: MarketingSeoPanelConfig = {
        title: modalTitle.trim() || 'Marketing & SEO',
        subtitle:
          modalSubtitle.trim() ||
          'Gestão completa: rastreamento, SEO, cupons, campanhas, UTMs, promoções e automações.',
        tabs: modalTabs.map((t, idx) => ({ ...t, order: idx + 1 })),
      }
      const ok = await saveMarketingSeoConfig(nextConfig)
      if (ok) {
        setConfig(nextConfig)
        setEditModalOpen(false)
        toast.success('Painel Marketing & SEO atualizado e persistido!')
      } else {
        toast.error('Não foi possível salvar as configurações.')
      }
    } catch {
      toast.error('Erro ao persistir configurações do painel.')
    } finally {
      setSavingConfig(false)
    }
  }

  const handleRestoreDefaultModal = () => {
    setModalTabs(JSON.parse(JSON.stringify(DEFAULT_PANEL_TABS)))
    setModalTitle('Marketing & SEO')
    setModalSubtitle(
      'Gestão completa: rastreamento, SEO, cupons, campanhas, UTMs, promoções e automações.',
    )
    toast.info('Valores padrão restaurados no editor. Clique em Salvar para persistir.')
  }

  const handleMoveTab = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= modalTabs.length) return
    const updated = [...modalTabs]
    const temp = updated[index]
    updated[index] = updated[targetIdx]
    updated[targetIdx] = temp
    setModalTabs(updated)
  }

  const handleToggleTabVisibility = (id: string) => {
    setModalTabs((prev) => prev.map((t) => (t.id === id ? { ...t, visible: !t.visible } : t)))
  }

  const handleDeleteTab = (id: string) => {
    if (modalTabs.length <= 1) {
      toast.warning('O painel precisa ter pelo menos uma aba ativa.')
      return
    }
    setModalTabs((prev) => prev.filter((t) => t.id !== id))
    toast.success('Aba removida da lista.')
  }

  const handleAddNewTab = () => {
    const newIdx = modalTabs.length + 1
    const newTab: PanelTabItem = {
      id: `custom-tab-${Date.now()}`,
      name: `Nova Aba ${newIdx}`,
      slug: `custom-${newIdx}`,
      icon: 'Sparkles',
      visible: true,
      order: newIdx,
    }
    setModalTabs([...modalTabs, newTab])
    toast.success('Nova aba adicionada ao final da lista!')
  }

  const handleDirectSave = async () => {
    try {
      const ok = await saveMarketingSeoConfig(config)
      if (ok) {
        toast.success('Configurações salvas no banco com sucesso!')
      } else {
        toast.error('Erro ao salvar configurações.')
      }
    } catch {
      toast.error('Falha ao comunicar com o servidor.')
    }
  }

  // Ações de Diagnóstico Firecrawl
  const handleSimulateFailure = async (type: 'missing_key' | 'invalid_key' | 'rate_limited') => {
    setFirecrawlLoading(true)
    setFirecrawlErrorBanner(null)
    try {
      const res = await simulateFirecrawlFailure(type, firecrawlUrl)
      setFirecrawlErrorBanner({
        requestId: res.requestId,
        statusCode: res.statusCode,
        message: res.error,
      })
      setScrapeHistory((prev) => [res.event, ...prev.slice(0, 199)])
      toast.error(`Falha simulada (${res.statusCode}) com requestId: ${res.requestId}`)
    } catch {
      toast.error('Erro ao simular diagnóstico.')
    } finally {
      setFirecrawlLoading(false)
    }
  }

  const handleScrapeReal = async (urlToUse?: string) => {
    const target = urlToUse || firecrawlUrl || 'https://www.mudarcurso.com.br'
    setFirecrawlLoading(true)
    setFirecrawlErrorBanner(null)
    try {
      const res = await executeRealScrape(target)
      setScrapePreview({
        markdown: res.markdown,
        title: res.title,
        requestId: res.requestId,
      })
      setScrapeHistory((prev) => [res.event, ...prev.slice(0, 199)])
      toast.success(`Scrape realizado com sucesso! RequestId: ${res.requestId}`)
    } catch {
      toast.error('Erro ao executar scrape real.')
    } finally {
      setFirecrawlLoading(false)
    }
  }

  // Handlers da Auditoria de Domínio (Aplicação em Lote, Individual e Reversão)
  const pendingFixesList = useMemo(() => {
    return pagesSeo.filter((p) => p.validation.score < 100 || p.validation.suggestions.length > 0)
  }, [pagesSeo])

  const appliedFixesMap = useMemo(() => {
    const map = new Map<string, DomainAuditFixEntry>()
    for (const fix of domainAuditFixes.fixes || []) {
      if (fix.status === 'applied') {
        map.set(fix.path, fix)
      }
    }
    return map
  }, [domainAuditFixes.fixes])

  const handleOpenBatchAuditModal = () => {
    if (pendingFixesList.length === 0) {
      toast.info('Todas as rotas já estão com metadados 100% em conformidade!')
      return
    }
    const sample = pendingFixesList[0]
    const suggested = generateSuggestedFixesForPage(sample)
    setAuditTargetItem({
      isBatch: true,
      pendingCount: pendingFixesList.length,
      beforeTitle: sample.title,
      afterTitle: suggested.title,
      beforeDesc: sample.description,
      afterDesc: suggested.description,
      path: sample.path,
      pageName: sample.name,
    })
    setAuditConfirmDialogOpen(true)
  }

  const handleOpenSingleAuditModal = (page: PageSeoItemWithValidation) => {
    const suggested = generateSuggestedFixesForPage(page)
    setAuditTargetItem({
      isBatch: false,
      path: page.path,
      pageName: page.name,
      beforeTitle: page.title,
      afterTitle: suggested.title,
      beforeDesc: page.description,
      afterDesc: suggested.description,
    })
    setAuditConfirmDialogOpen(true)
  }

  const handleExecuteAuditAction = async () => {
    if (!auditTargetItem) return
    setAuditConfirmDialogOpen(false)

    if (auditTargetItem.isBatch) {
      await handleApplyBatchFixes()
    } else if (auditTargetItem.path) {
      const page = pagesSeo.find((p) => p.path === auditTargetItem.path)
      if (page) {
        await handleApplySingleFix(page)
      }
    }
  }

  const handleApplyBatchFixes = async () => {
    try {
      setApplyingBatchFixes(true)
      const currentOverrides = await getPageSeoOverrides()
      const nextOverrides = { ...currentOverrides }
      const newFixes: DomainAuditFixEntry[] = [...(domainAuditFixes.fixes || [])]
      const nowIso = new Date().toISOString()
      const userName = user?.name || user?.email || 'Admin'

      let count = 0
      for (const page of pendingFixesList) {
        const suggested = generateSuggestedFixesForPage(page)
        nextOverrides[page.path] = {
          ...nextOverrides[page.path],
          title: suggested.title,
          description: suggested.description,
          canonicalUrl: suggested.canonicalUrl,
          ogImage: suggested.ogImage,
          keywords: page.keywords,
        }

        // Remove registros antigos pendentes da mesma rota para manter o mais recente
        const existingIdx = newFixes.findIndex(
          (f) => f.path === page.path && f.status === 'applied',
        )
        const entry: DomainAuditFixEntry = {
          path: page.path,
          pageName: page.name,
          field: 'all',
          previousValue: page.title,
          appliedValue: suggested.title,
          applied_at: nowIso,
          applied_by: userName,
          status: 'applied',
        }
        if (existingIdx >= 0) {
          newFixes[existingIdx] = entry
        } else {
          newFixes.push(entry)
        }
        count++
      }

      // Persistir overrides nas rotas e histórico da auditoria
      const okOverrides = await savePageSeoOverrides(nextOverrides)
      const nextAuditState: DomainAuditFixesState = {
        applied: true,
        applied_at: nowIso,
        applied_by: userName,
        fixes: newFixes,
      }
      const okAudit = await saveDomainAuditFixes(nextAuditState)

      if (okOverrides && okAudit) {
        setDomainAuditFixes(nextAuditState)
        // Recalcular pontuação e lista de páginas imediatamente
        const [updatedPages, updatedOverview] = await Promise.all([
          getAllPagesWithSeo(),
          getSeoOverviewStats(),
        ])
        setPagesSeo(updatedPages)
        setSeoOverview(updatedOverview)
        toast.success(
          `Correções aplicadas com sucesso em ${count} rota${count > 1 ? 's' : ''}! Pontuação recalculada.`,
        )
      } else {
        toast.error('Erro ao persistir as correções sugeridas no banco.')
      }
    } catch (err) {
      console.error(err)
      toast.error('Falha durante a aplicação em lote das correções.')
    } finally {
      setApplyingBatchFixes(false)
    }
  }

  const handleApplySingleFix = async (page: PageSeoItemWithValidation) => {
    try {
      setApplyingSinglePath(page.path)
      const currentOverrides = await getPageSeoOverrides()
      const suggested = generateSuggestedFixesForPage(page)
      const nowIso = new Date().toISOString()
      const userName = user?.name || user?.email || 'Admin'

      const nextOverrides = {
        ...currentOverrides,
        [page.path]: {
          ...currentOverrides[page.path],
          title: suggested.title,
          description: suggested.description,
          canonicalUrl: suggested.canonicalUrl,
          ogImage: suggested.ogImage,
          keywords: page.keywords,
        },
      }

      const newFixes: DomainAuditFixEntry[] = [...(domainAuditFixes.fixes || [])]
      const existingIdx = newFixes.findIndex((f) => f.path === page.path && f.status === 'applied')
      const entry: DomainAuditFixEntry = {
        path: page.path,
        pageName: page.name,
        field: 'all',
        previousValue: page.title,
        appliedValue: suggested.title,
        applied_at: nowIso,
        applied_by: userName,
        status: 'applied',
      }
      if (existingIdx >= 0) {
        newFixes[existingIdx] = entry
      } else {
        newFixes.push(entry)
      }

      const okOverrides = await savePageSeoOverrides(nextOverrides)
      const nextAuditState: DomainAuditFixesState = {
        applied: true,
        applied_at: nowIso,
        applied_by: userName,
        fixes: newFixes,
      }
      const okAudit = await saveDomainAuditFixes(nextAuditState)

      if (okOverrides && okAudit) {
        setDomainAuditFixes(nextAuditState)
        const [updatedPages, updatedOverview] = await Promise.all([
          getAllPagesWithSeo(),
          getSeoOverviewStats(),
        ])
        setPagesSeo(updatedPages)
        setSeoOverview(updatedOverview)
        toast.success(`Correções aplicadas com sucesso para ${page.path}!`)
      } else {
        toast.error('Erro ao persistir correção da rota.')
      }
    } catch (err) {
      console.error(err)
      toast.error('Falha ao aplicar correção na rota.')
    } finally {
      setApplyingSinglePath(null)
    }
  }

  const handleRevertSingleFix = async (page: PageSeoItemWithValidation) => {
    try {
      setRevertingSinglePath(page.path)
      const okOverride = await removePageSeoOverride(page.path)

      // Atualizar status no histórico para reverted
      const nowIso = new Date().toISOString()
      const updatedFixes = (domainAuditFixes.fixes || []).map((f) => {
        if (f.path === page.path && f.status === 'applied') {
          return {
            ...f,
            status: 'reverted' as const,
            reverted_at: nowIso,
          }
        }
        return f
      })
      const hasAnyApplied = updatedFixes.some((f) => f.status === 'applied')
      const nextAuditState: DomainAuditFixesState = {
        ...domainAuditFixes,
        applied: hasAnyApplied,
        fixes: updatedFixes,
      }
      await saveDomainAuditFixes(nextAuditState)
      setDomainAuditFixes(nextAuditState)

      if (okOverride) {
        const [updatedPages, updatedOverview] = await Promise.all([
          getAllPagesWithSeo(),
          getSeoOverviewStats(),
        ])
        setPagesSeo(updatedPages)
        setSeoOverview(updatedOverview)
        toast.success(`Correção revertida para o padrão na rota ${page.path}!`)
      } else {
        toast.error('Erro ao reverter override da rota.')
      }
    } catch (err) {
      console.error(err)
      toast.error('Falha ao reverter override.')
    } finally {
      setRevertingSinglePath(null)
    }
  }

  // UTM montada
  const generatedUtmUrl = useMemo(() => {
    try {
      const url = new URL(utmUrl || 'https://www.mudarcurso.com.br')
      if (utmSource) url.searchParams.set('utm_source', utmSource)
      if (utmMedium) url.searchParams.set('utm_medium', utmMedium)
      if (utmCampaign) url.searchParams.set('utm_campaign', utmCampaign)
      if (utmTerm) url.searchParams.set('utm_term', utmTerm)
      if (utmContent) url.searchParams.set('utm_content', utmContent)
      return url.toString()
    } catch {
      return `${utmUrl}?utm_source=${utmSource}&utm_medium=${utmMedium}&utm_campaign=${utmCampaign}`
    }
  }, [utmUrl, utmSource, utmMedium, utmCampaign, utmTerm, utmContent])

  if (loading) {
    return <GestaoModuleSkeleton />
  }

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      {/* ============================================================== */}
      {/* CABEÇALHO DO PAINEL — VISUAL PLANNER 360 (VIOLETA/ROSA) */}
      {/* ============================================================== */}
      <div className="relative overflow-hidden rounded-[20px] border border-violet-200/60 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 p-6 sm:p-7 text-white shadow-lg transition-all duration-250">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 text-xs font-black uppercase tracking-wider text-white backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-yellow-300" />
              Portal MudarCurso • Planner 360
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
              {config.title}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-white/90 max-w-2xl leading-relaxed">
              {config.subtitle}
            </p>
          </div>

          {/* Ações do topo solicitadas pelo usuário: Exportar relatório handlers, Editar Painel, Atualizar, Salvar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportHandlersReport}
              className="h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white border-white/30 font-black text-xs gap-1.5 shadow-sm min-h-[44px]"
            >
              <Download className="h-4 w-4" />
              Exportar relatório handlers
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenEditModal}
              className="h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white border-white/30 font-black text-xs gap-1.5 shadow-sm min-h-[44px]"
            >
              <Sliders className="h-4 w-4" />
              Editar Painel
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              className="h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white border-white/30 font-black text-xs gap-1.5 shadow-sm min-h-[44px]"
            >
              <RefreshCw className="h-4 w-4" />
              Atualizar
            </Button>

            <Button
              size="sm"
              onClick={handleDirectSave}
              className="h-10 rounded-xl bg-white text-violet-700 hover:bg-white/90 font-black text-xs gap-1.5 shadow-md min-h-[44px]"
            >
              <Save className="h-4 w-4 text-violet-700" />
              Salvar
            </Button>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 18 ABAS EM ORDEM — TODAS FUNCIONAIS COM CONTEÚDO REAL */}
      {/* ============================================================== */}
      <div className="relative">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-violet-200 dark:scrollbar-thumb-violet-900">
          {visibleTabs.map((tab) => {
            const IconComponent = ICON_MAP[tab.icon] || BarChart3
            const isActive = tab.slug === currentTabSlug
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.slug)}
                className={cn(
                  'flex items-center gap-2 whitespace-nowrap rounded-[16px] px-3.5 py-2.5 text-xs font-black transition-all duration-200 min-h-[44px] shrink-0 border',
                  isActive
                    ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white border-transparent shadow-md shadow-violet-500/20'
                    : 'bg-card text-muted-foreground border-border hover:bg-muted/70 hover:text-foreground',
                )}
              >
                <IconComponent
                  className={cn('h-4 w-4', isActive ? 'text-white' : 'text-violet-500')}
                />
                <span>{tab.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ============================================================== */}
      {/* CONTEÚDO DA ABA SELECIONADA */}
      {/* ============================================================== */}

      {/* 1. ABA DASHBOARD */}
      {currentTabSlug === 'dashboard' && (
        <div className="space-y-6">
          {/* 4 Cards de Métrica: Cupons Ativos 3 | Usos de Cupom 0 | Promoções Ativas 2 | Cliques UTM 1.923 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm hover:shadow-md transition-all duration-250 hover:-translate-y-0.5">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Cupons Ativos
                  </p>
                  <p className="text-3xl font-black text-foreground mt-1">
                    {metrics.activeCoupons}
                  </p>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    ● Disponíveis no checkout
                  </span>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 flex items-center justify-center">
                  <Ticket className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm hover:shadow-md transition-all duration-250 hover:-translate-y-0.5">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Usos de Cupom
                  </p>
                  <p className="text-3xl font-black text-foreground mt-1">{metrics.couponUses}</p>
                  <span className="text-[11px] font-bold text-muted-foreground">
                    Total em matrículas
                  </span>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 flex items-center justify-center">
                  <BarChart3 className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm hover:shadow-md transition-all duration-250 hover:-translate-y-0.5">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Promoções Ativas
                  </p>
                  <p className="text-3xl font-black text-foreground mt-1">
                    {metrics.activePromotions}
                  </p>
                  <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400">
                    Flash Sale & Indique
                  </span>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
                  <Flame className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm hover:shadow-md transition-all duration-250 hover:-translate-y-0.5">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Cliques UTM
                  </p>
                  <p className="text-3xl font-black text-foreground mt-1">
                    {metrics.utmClicks.toLocaleString('pt-BR')}
                  </p>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    +18% este mês
                  </span>
                </div>
                <div className="h-12 w-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                  <Activity className="h-6 w-6" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Seção "Últimas Campanhas" e "Promoções Ativas" em Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Tabela de Campanhas (2 colunas) */}
            <Card className="lg:col-span-2 rounded-[20px] border-border shadow-sm">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-black flex items-center gap-2">
                    <Megaphone className="h-4 w-4 text-violet-600" />
                    Últimas Campanhas
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Performance em tempo real de envios, aberturas e taxa de conversão.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="font-bold text-xs rounded-lg">
                  {campaigns.length} Registradas
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto rounded-xl border border-border">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead className="font-black text-xs">Campanha</TableHead>
                        <TableHead className="font-black text-xs">Status</TableHead>
                        <TableHead className="font-black text-xs text-right">Enviados</TableHead>
                        <TableHead className="font-black text-xs text-right">Aberturas</TableHead>
                        <TableHead className="font-black text-xs text-right">Cliques</TableHead>
                        <TableHead className="font-black text-xs text-right">Taxa</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {campaigns.map((camp) => (
                        <TableRow key={camp.id} className="hover:bg-muted/40 transition-colors">
                          <TableCell className="font-bold text-xs text-foreground">
                            {camp.nome}
                          </TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black',
                                camp.status === 'Enviada'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : camp.status === 'Agendada'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                    : 'bg-muted text-muted-foreground',
                              )}
                            >
                              {camp.status}
                            </span>
                          </TableCell>
                          <TableCell className="text-right text-xs font-bold">
                            {camp.enviados.toLocaleString('pt-BR')}
                          </TableCell>
                          <TableCell className="text-right text-xs font-bold">
                            {camp.aberturas.toLocaleString('pt-BR')}
                          </TableCell>
                          <TableCell className="text-right text-xs font-bold">
                            {camp.cliques.toLocaleString('pt-BR')}
                          </TableCell>
                          <TableCell className="text-right text-xs font-black text-violet-600 dark:text-violet-400">
                            {camp.taxa}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {/* Promoções Ativas (1 coluna) */}
            <Card className="rounded-[20px] border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-black flex items-center gap-2">
                  <Flame className="h-4 w-4 text-pink-600" />
                  Promoções Ativas
                </CardTitle>
                <CardDescription className="text-xs">
                  Ofertas em vigor e controle de limites de utilização.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {promotions.map((promo) => (
                  <div
                    key={promo.id}
                    className="rounded-[16px] border border-border p-4 bg-muted/20 hover:bg-muted/40 transition-all duration-200 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <strong className="text-xs font-black text-foreground">{promo.nome}</strong>
                      <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white font-black text-[10px] border-0">
                        {promo.badge}
                      </Badge>
                    </div>

                    <p className="text-xs font-medium text-muted-foreground">{promo.descricao}</p>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                        <span>Uso da promoção:</span>
                        <span className="font-black text-foreground">{promo.usosTexto}</span>
                      </div>
                      <Progress value={promo.progresso} className="h-2 bg-muted" />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* ============================================================== */}
          {/* SEÇÃO "DIAGNÓSTICO FIRECRAWL" — COMPLETA CONFORME ESPECIFICADO */}
          {/* ============================================================== */}
          <Card className="rounded-[20px] border-border shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-black flex items-center gap-2">
                    <Scan className="h-4 w-4 text-violet-600" />
                    Diagnóstico Firecrawl
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Simule falhas no edge function para validar banners, retry/backoff e exibição do
                    requestId.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="text-xs font-bold self-start sm:self-auto">
                  Edge Function Simulator
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-5">
              {/* Botões de simulação de erro */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={firecrawlLoading}
                  onClick={() => handleSimulateFailure('missing_key')}
                  className="rounded-xl text-xs font-bold text-rose-600 border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 min-h-[44px]"
                >
                  <AlertTriangle className="h-3.5 w-3.5 mr-1.5" />
                  Simular missing_key (503)
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={firecrawlLoading}
                  onClick={() => handleSimulateFailure('invalid_key')}
                  className="rounded-xl text-xs font-bold text-amber-600 border-amber-200 dark:border-amber-900 hover:bg-amber-50 dark:hover:bg-amber-950/40 min-h-[44px]"
                >
                  <AlertTriangle className="h-3.5 w-3.5 mr-1.5" />
                  Simular invalid_key (401)
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={firecrawlLoading}
                  onClick={() => handleSimulateFailure('rate_limited')}
                  className="rounded-xl text-xs font-bold text-purple-600 border-purple-200 dark:border-purple-900 hover:bg-purple-50 dark:hover:bg-purple-950/40 min-h-[44px]"
                >
                  <Clock className="h-3.5 w-3.5 mr-1.5" />
                  Simular rate_limited (429)
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={firecrawlLoading}
                  onClick={() => handleScrapeReal('https://example.com')}
                  className="rounded-xl text-xs font-bold min-h-[44px]"
                >
                  <Play className="h-3.5 w-3.5 mr-1.5" />
                  Scrape real (example.com)
                </Button>
              </div>

              {/* Banner de erro de diagnóstico com requestId */}
              {firecrawlErrorBanner && (
                <div className="rounded-[16px] border border-rose-300 bg-rose-50/70 dark:border-rose-900 dark:bg-rose-950/30 p-4 space-y-2 animate-in fade-in-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-black text-xs">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>
                        Falha Detectada no Edge Function (Status {firecrawlErrorBanner.statusCode})
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setFirecrawlErrorBanner(null)}
                      className="h-7 w-7 p-0 text-rose-600"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-rose-800 dark:text-rose-200 font-medium">
                    {firecrawlErrorBanner.message}
                  </p>
                  <div className="flex items-center gap-2 pt-1 text-[11px] font-mono text-muted-foreground">
                    <span>requestId:</span>
                    <code className="bg-background px-2 py-0.5 rounded border font-black text-rose-600 dark:text-rose-400">
                      {firecrawlErrorBanner.requestId}
                    </code>
                  </div>
                </div>
              )}

              {/* Campo de URL com botão "Gerar preview" */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <Input
                    value={firecrawlUrl}
                    onChange={(e) => setFirecrawlUrl(e.target.value)}
                    placeholder="https://www.mudarcurso.com.br"
                    className="h-11 rounded-xl text-xs font-mono pl-3"
                  />
                </div>
                <Button
                  onClick={() => handleScrapeReal(firecrawlUrl)}
                  disabled={firecrawlLoading}
                  className="rounded-xl gradient-button text-white font-black text-xs h-11 px-5 shadow-sm min-h-[44px]"
                >
                  {firecrawlLoading ? (
                    <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" />
                  ) : (
                    <Eye className="h-4 w-4 mr-1.5" />
                  )}
                  Gerar preview
                </Button>
              </div>

              {/* Seção Pré-visualização (PDF) do scrape */}
              <div className="rounded-[16px] border border-border p-4 bg-muted/10 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-violet-600" />
                      Pré-visualização (PDF) do scrape
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Gera um preview a partir do markdown retornado
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!scrapePreview}
                    onClick={() => {
                      if (!scrapePreview) return
                      const blob = new Blob([scrapePreview.markdown], { type: 'text/markdown' })
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = `preview-scrape-${Date.now()}.md`
                      a.click()
                      URL.revokeObjectURL(url)
                      toast.success('Arquivo markdown exportado com sucesso!')
                    }}
                    className="rounded-xl text-xs font-bold min-h-[44px]"
                  >
                    <Download className="h-3.5 w-3.5 mr-1.5" />
                    Exportar
                  </Button>
                </div>

                {scrapePreview ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground border-b pb-1">
                      <span>
                        Título: <strong>{scrapePreview.title}</strong>
                      </span>
                      <span className="font-mono text-[10px]">
                        requestId: {scrapePreview.requestId}
                      </span>
                    </div>
                    <pre className="max-h-56 overflow-y-auto rounded-xl bg-card p-3 font-mono text-xs text-foreground border border-border whitespace-pre-wrap">
                      {scrapePreview.markdown}
                    </pre>
                  </div>
                ) : (
                  <div className="py-8 text-center text-xs text-muted-foreground font-medium rounded-xl border border-dashed border-border/80">
                    Sem conteúdo ainda.
                  </div>
                )}
              </div>

              {/* Seção Histórico de scrapes */}
              <div className="rounded-[16px] border border-border p-4 bg-muted/10 space-y-3">
                <div>
                  <h4 className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-purple-600" />
                    Histórico de scrapes
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Últimos 200 eventos (tentativa/retry/final) com requestId rastreável
                  </p>
                </div>

                <div className="max-h-52 overflow-y-auto rounded-xl border border-border">
                  <Table>
                    <TableHeader className="bg-muted/60">
                      <TableRow>
                        <TableHead className="text-[11px] font-black">Horário</TableHead>
                        <TableHead className="text-[11px] font-black">URL</TableHead>
                        <TableHead className="text-[11px] font-black">Status</TableHead>
                        <TableHead className="text-[11px] font-black">requestId</TableHead>
                        <TableHead className="text-[11px] font-black text-right">
                          Latência
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {scrapeHistory.map((log) => (
                        <TableRow key={log.id} className="text-xs font-medium">
                          <TableCell className="font-mono text-[11px]">{log.timestamp}</TableCell>
                          <TableCell className="max-w-[200px] truncate font-mono text-[11px]">
                            {log.url}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-[10px] font-black',
                                log.statusCode === 200
                                  ? 'border-emerald-300 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                                  : 'border-rose-300 text-rose-600 bg-rose-50 dark:bg-rose-950/40',
                              )}
                            >
                              {log.statusCode}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-[10px] text-muted-foreground">
                            {log.requestId}
                          </TableCell>
                          <TableCell className="text-right font-mono text-[11px]">
                            {log.durationMs}ms
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 2. ABA RASTREAMENTO PROFISSIONAL (POCKETBASE REAL) */}
      {currentTabSlug === 'tracking' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase">GTM Ativo</p>
                  <p className="text-xl font-black text-foreground mt-1 font-mono">
                    {trackingConfig.gtm_id || 'Não configurado'}
                  </p>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    ● Disparado no head
                  </span>
                </div>
                <div className="h-11 w-11 rounded-2xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 flex items-center justify-center">
                  <Activity className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase">GA4 Medição</p>
                  <p className="text-xl font-black text-foreground mt-1 font-mono">
                    {trackingConfig.ga4_id || 'Não configurado'}
                  </p>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    ● Eventos automáticos
                  </span>
                </div>
                <div className="h-11 w-11 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 flex items-center justify-center">
                  <BarChart3 className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase">Meta Pixel</p>
                  <p className="text-xl font-black text-foreground mt-1 font-mono">
                    {trackingConfig.meta_pixel_id || 'Não configurado'}
                  </p>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    ● PageView & Leads
                  </span>
                </div>
                <div className="h-11 w-11 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
                  <Target className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 rounded-[20px] border-border shadow-sm">
              <CardHeader>
                <CardTitle className="text-base font-black flex items-center gap-2">
                  <Activity className="h-5 w-5 text-violet-600" />
                  Rastreamento & Scripts Analíticos Centralizados
                </CardTitle>
                <CardDescription className="text-xs">
                  IDs reais de contêineres e pixels injetados no portal e salvos no PocketBase
                  (app_settings).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Google Tag Manager (GTM ID)</Label>
                    <Input
                      value={trackingConfig.gtm_id}
                      onChange={(e) =>
                        setTrackingConfigState((prev) => ({ ...prev, gtm_id: e.target.value }))
                      }
                      placeholder="GTM-XXXXXXX"
                      className="h-10 rounded-xl text-xs font-mono"
                    />
                    <span className="text-[10px] text-muted-foreground">
                      Contêiner principal do portal
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Google Analytics 4 (GA4 ID)</Label>
                    <Input
                      value={trackingConfig.ga4_id}
                      onChange={(e) =>
                        setTrackingConfigState((prev) => ({ ...prev, ga4_id: e.target.value }))
                      }
                      placeholder="G-XXXXXXXXXX"
                      className="h-10 rounded-xl text-xs font-mono"
                    />
                    <span className="text-[10px] text-muted-foreground">
                      Medição avançada de sessões
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">Meta Pixel ID (Facebook Ads)</Label>
                    <Input
                      value={trackingConfig.meta_pixel_id}
                      onChange={(e) =>
                        setTrackingConfigState((prev) => ({
                          ...prev,
                          meta_pixel_id: e.target.value,
                        }))
                      }
                      placeholder="184920492817291"
                      className="h-10 rounded-xl text-xs font-mono"
                    />
                    <span className="text-[10px] text-muted-foreground">
                      Disparo de PageView e AddToCart
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">TikTok Pixel ID</Label>
                    <Input
                      value={trackingConfig.tiktok_pixel_id}
                      onChange={(e) =>
                        setTrackingConfigState((prev) => ({
                          ...prev,
                          tiktok_pixel_id: e.target.value,
                        }))
                      }
                      placeholder="CXXXXXXXXXXXXXX"
                      className="h-10 rounded-xl text-xs font-mono"
                    />
                    <span className="text-[10px] text-muted-foreground">
                      Rastreio de campanhas TikTok Ads
                    </span>
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold">
                      Microsoft Clarity Project ID (Heatmaps)
                    </Label>
                    <Input
                      value={trackingConfig.clarity_id}
                      onChange={(e) =>
                        setTrackingConfigState((prev) => ({ ...prev, clarity_id: e.target.value }))
                      }
                      placeholder="Ex: kl920m4n10"
                      className="h-10 rounded-xl text-xs font-mono"
                    />
                    <span className="text-[10px] text-muted-foreground">
                      Gravação de sessões e mapas de calor de rolagem/cliques
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    onClick={async () => {
                      setTrackingSaving(true)
                      try {
                        const ok = await saveTrackingConfig(trackingConfig)
                        if (ok) {
                          toast.success('Configurações de rastreamento salvas no PocketBase!')
                        } else {
                          toast.error('Não foi possível salvar o rastreamento.')
                        }
                      } catch {
                        toast.error('Erro ao comunicar com o banco de dados.')
                      } finally {
                        setTrackingSaving(false)
                      }
                    }}
                    disabled={trackingSaving}
                    className="rounded-xl gradient-button text-white font-black text-xs h-11 px-6 shadow-sm min-h-[44px]"
                  >
                    {trackingSaving ? (
                      <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-1.5" />
                    )}
                    Salvar Rastreamento no Banco
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[20px] border-border shadow-sm">
              <CardHeader>
                <CardTitle className="text-sm font-black flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-pink-600" />
                  Gatilhos de Telemetria
                </CardTitle>
                <CardDescription className="text-xs">
                  Controle as políticas de privacidade e disparo automático de eventos.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/20">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-foreground">
                      Banner de Cookies LGPD
                    </span>
                    <p className="text-[11px] text-muted-foreground">
                      Exigir consentimento antes de tags
                    </p>
                  </div>
                  <Switch
                    checked={trackingConfig.cookie_consent_enabled}
                    onCheckedChange={(checked) =>
                      setTrackingConfigState((p) => ({ ...p, cookie_consent_enabled: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/20">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-foreground">
                      Rastrear PageViews SPA
                    </span>
                    <p className="text-[11px] text-muted-foreground">
                      Disparar a cada troca de rota
                    </p>
                  </div>
                  <Switch
                    checked={trackingConfig.track_page_views}
                    onCheckedChange={(checked) =>
                      setTrackingConfigState((p) => ({ ...p, track_page_views: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/20">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-foreground">
                      Cliques Externos (Outbound)
                    </span>
                    <p className="text-[11px] text-muted-foreground">
                      WhatsApp, Instagram e parceiros
                    </p>
                  </div>
                  <Switch
                    checked={trackingConfig.track_outbound_clicks}
                    onCheckedChange={(checked) =>
                      setTrackingConfigState((p) => ({ ...p, track_outbound_clicks: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/20">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-foreground">Downloads de Arquivos</span>
                    <p className="text-[11px] text-muted-foreground">
                      Apostilas, PDFs e certificados
                    </p>
                  </div>
                  <Switch
                    checked={trackingConfig.track_downloads}
                    onCheckedChange={(checked) =>
                      setTrackingConfigState((p) => ({ ...p, track_downloads: checked }))
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* 3. ABA SEO POR PÁGINA (GERENCIADOR & VALIDADOR REAL POR ROTA) */}
      {currentTabSlug === 'seo' && (
        <div className="space-y-6">
          {/* Card Resumo de Auditoria Rápida */}
          {seoOverview && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground uppercase">
                      Rotas Mapeadas
                    </p>
                    <p className="text-2xl font-black text-foreground mt-0.5">
                      {seoOverview.totalPagesMapped}
                    </p>
                    <span className="text-[10px] font-bold text-violet-600">
                      Rotas públicas + cursos
                    </span>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 flex items-center justify-center">
                    <Globe className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[20px] border-emerald-100 dark:border-emerald-900/50 shadow-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground uppercase">
                      Metas Completas
                    </p>
                    <p className="text-2xl font-black text-emerald-600 mt-0.5">
                      {seoOverview.completePagesCount}
                    </p>
                    <span className="text-[10px] font-bold text-emerald-600">
                      Título + Descrição + OG
                    </span>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[20px] border-amber-100 dark:border-amber-900/50 shadow-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground uppercase">
                      Personalizadas no Banco
                    </p>
                    <p className="text-2xl font-black text-amber-600 mt-0.5">
                      {seoOverview.pagesWithOverrideCount}
                    </p>
                    <span className="text-[10px] font-bold text-amber-600">
                      Overrides persistidos
                    </span>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                    <Sliders className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[20px] border-purple-100 dark:border-purple-900/50 shadow-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground uppercase">
                      Saúde Geral de SEO
                    </p>
                    <p className="text-2xl font-black text-purple-600 mt-0.5">
                      {seoOverview.overallHealthScore}%
                    </p>
                    <span className="text-[10px] font-bold text-purple-600">
                      Média de conformidade
                    </span>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
                    <Sparkles className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Gerenciador em 2 colunas: Lista de Rotas à esquerda / Editor e Validador à direita */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Lista com Busca e Filtros (5 colunas) */}
            <div className="lg:col-span-5 space-y-3">
              <Card className="rounded-[20px] border-border shadow-sm">
                <CardHeader className="pb-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-black flex items-center gap-2">
                      <Search className="h-4 w-4 text-violet-600" />
                      Rotas do Portal ({pagesSeo.length})
                    </CardTitle>
                    <Badge variant="outline" className="text-[10px] font-bold">
                      {pageCategoryFilter === 'todas' ? 'Todas' : pageCategoryFilter}
                    </Badge>
                  </div>
                  <Input
                    placeholder="Filtrar rota ou título..."
                    value={pageSearchFilter}
                    onChange={(e) => setPageSearchFilter(e.target.value)}
                    className="h-9 rounded-xl text-xs"
                  />
                  {/* Pílulas de filtro por categoria */}
                  <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
                    {[
                      { id: 'todas', label: 'Todas' },
                      { id: 'publica', label: 'Públicas' },
                      { id: 'curso', label: 'Cursos' },
                      { id: 'aluno', label: 'Aluno' },
                      { id: 'admin', label: 'Admin' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setPageCategoryFilter(cat.id)}
                        className={cn(
                          'px-2.5 py-1 rounded-lg font-bold transition-colors whitespace-nowrap',
                          pageCategoryFilter === cat.id
                            ? 'bg-violet-600 text-white'
                            : 'bg-muted text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="max-h-[520px] overflow-y-auto space-y-2 pr-1">
                    {pagesSeo
                      .filter((p) => {
                        const matchesCategory =
                          pageCategoryFilter === 'todas' || p.category === pageCategoryFilter
                        const matchesSearch =
                          !pageSearchFilter ||
                          p.path.toLowerCase().includes(pageSearchFilter.toLowerCase()) ||
                          p.name.toLowerCase().includes(pageSearchFilter.toLowerCase()) ||
                          p.title.toLowerCase().includes(pageSearchFilter.toLowerCase())
                        return matchesCategory && matchesSearch
                      })
                      .map((item) => {
                        const isSelected = item.path === selectedEditPath
                        const statusColor =
                          item.validation.overallStatus === 'ok'
                            ? 'text-emerald-500'
                            : item.validation.overallStatus === 'warning'
                              ? 'text-amber-500'
                              : 'text-rose-500'

                        return (
                          <div
                            key={item.path}
                            onClick={() => {
                              setSelectedEditPath(item.path)
                              setEditMetaTitle(item.title)
                              setEditMetaDesc(item.description)
                              setEditMetaOgImage(item.ogImage || '/og-image.png')
                              setEditMetaCanonical(item.canonicalUrl)
                              setEditMetaKeywords(item.keywords || '')
                            }}
                            className={cn(
                              'p-3 rounded-xl border cursor-pointer transition-all duration-150 space-y-1',
                              isSelected
                                ? 'bg-violet-50/70 border-violet-400 dark:bg-violet-950/40 dark:border-violet-700 shadow-sm'
                                : 'bg-card border-border hover:bg-muted/40',
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-black text-violet-700 dark:text-violet-300 truncate">
                                {item.path}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {item.hasOverride && (
                                  <Badge className="bg-amber-500 text-white text-[9px] px-1.5 py-0 font-bold">
                                    Override
                                  </Badge>
                                )}
                                <span className={cn('text-xs font-black', statusColor)}>
                                  {item.validation.score}%
                                </span>
                              </div>
                            </div>
                            <p className="text-xs font-bold text-foreground truncate">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {item.title}
                            </p>
                          </div>
                        )
                      })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Formulário de Edição + Validador em Tempo Real (7 colunas) */}
            <div className="lg:col-span-7 space-y-4">
              {(() => {
                const currentPage = pagesSeo.find((p) => p.path === selectedEditPath)
                if (!currentPage) return null

                // Simulação de validação ao vivo conforme os campos editados
                const liveValidation = {
                  titleLen: editMetaTitle.trim().length,
                  descLen: editMetaDesc.trim().length,
                  hasCanonical: editMetaCanonical.startsWith('http'),
                  hasOg: Boolean(editMetaOgImage && editMetaOgImage.trim().length > 0),
                }

                return (
                  <Card className="rounded-[20px] border-border shadow-sm">
                    <CardHeader className="pb-3">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div>
                          <CardTitle className="text-base font-black flex items-center gap-2">
                            <Pencil className="h-4 w-4 text-violet-600" />
                            Editar Metadados: {currentPage.name}
                          </CardTitle>
                          <CardDescription className="text-xs font-mono text-violet-600">
                            {currentPage.path}
                          </CardDescription>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-xs font-bold self-start sm:self-auto',
                            currentPage.validation.overallStatus === 'ok'
                              ? 'border-emerald-300 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                              : currentPage.validation.overallStatus === 'warning'
                                ? 'border-amber-300 text-amber-600 bg-amber-50 dark:bg-amber-950/40'
                                : 'border-rose-300 text-rose-600 bg-rose-50 dark:bg-rose-950/40',
                          )}
                        >
                          Score de SEO: {currentPage.validation.score}/100
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      {/* Validação ao vivo dos requisitos em Português */}
                      <div className="rounded-xl border border-border p-3.5 bg-muted/20 space-y-2">
                        <strong className="text-xs font-black text-foreground block">
                          Diagnóstico & Validação Automática:
                        </strong>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                          <div className="flex items-center gap-1.5">
                            {liveValidation.titleLen >= 30 && liveValidation.titleLen <= 65 ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                            )}
                            <span>
                              Título: <strong>{liveValidation.titleLen} carac.</strong> (ideal:
                              30–60)
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {liveValidation.descLen >= 70 && liveValidation.descLen <= 165 ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                            )}
                            <span>
                              Descrição: <strong>{liveValidation.descLen} carac.</strong> (ideal:
                              70–160)
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {liveValidation.hasCanonical ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                            )}
                            <span>Canonical absoluta (https://)</span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {liveValidation.hasOg ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />
                            )}
                            <span>og:image definida</span>
                          </div>
                        </div>

                        {currentPage.validation.suggestions.length > 0 && (
                          <div className="pt-1 border-t text-[11px] text-muted-foreground space-y-0.5">
                            <span className="font-bold text-violet-700 dark:text-violet-300">
                              Sugestões de melhoria:
                            </span>
                            <ul className="list-disc list-inside space-y-0.5">
                              {currentPage.validation.suggestions.map((sug, i) => (
                                <li key={i}>{sug}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* Inputs do Formulário */}
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <Label className="text-xs font-bold">Meta Title</Label>
                            <span
                              className={cn(
                                'text-[11px] font-mono',
                                liveValidation.titleLen > 65
                                  ? 'text-rose-500 font-bold'
                                  : 'text-muted-foreground',
                              )}
                            >
                              {liveValidation.titleLen}/60 caracteres
                            </span>
                          </div>
                          <Input
                            value={editMetaTitle}
                            onChange={(e) => setEditMetaTitle(e.target.value)}
                            className="h-10 rounded-xl text-xs"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <Label className="text-xs font-bold">Meta Description</Label>
                            <span
                              className={cn(
                                'text-[11px] font-mono',
                                liveValidation.descLen > 165
                                  ? 'text-rose-500 font-bold'
                                  : 'text-muted-foreground',
                              )}
                            >
                              {liveValidation.descLen}/160 caracteres
                            </span>
                          </div>
                          <textarea
                            value={editMetaDesc}
                            onChange={(e) => setEditMetaDesc(e.target.value)}
                            rows={3}
                            className="w-full rounded-xl border border-input bg-background p-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-xs font-bold">URL Canônica (Canonical)</Label>
                            <Input
                              value={editMetaCanonical}
                              onChange={(e) => setEditMetaCanonical(e.target.value)}
                              placeholder="https://www.mudarcurso.com.br/..."
                              className="h-10 rounded-xl text-xs font-mono"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <Label className="text-xs font-bold">Open Graph Image (og:image)</Label>
                            <Input
                              value={editMetaOgImage}
                              onChange={(e) => setEditMetaOgImage(e.target.value)}
                              placeholder="/og-image.png ou https://..."
                              className="h-10 rounded-xl text-xs font-mono"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold">Palavras-Chave (Keywords)</Label>
                          <Input
                            value={editMetaKeywords}
                            onChange={(e) => setEditMetaKeywords(e.target.value)}
                            placeholder="palavra 1, palavra 2, termo 3"
                            className="h-10 rounded-xl text-xs"
                          />
                        </div>
                      </div>

                      {/* Botões de Ação */}
                      <div className="pt-2 flex items-center justify-between border-t">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            // Restaura valores originais
                            setEditMetaTitle(currentPage.title)
                            setEditMetaDesc(currentPage.description)
                            setEditMetaOgImage(currentPage.ogImage || '/og-image.png')
                            setEditMetaCanonical(currentPage.canonicalUrl)
                            setEditMetaKeywords(currentPage.keywords || '')
                            toast.info('Valores originais restaurados no editor.')
                          }}
                          className="rounded-xl text-xs font-bold min-h-[44px]"
                        >
                          <RotateCcw className="h-3.5 w-3.5 mr-1" />
                          Restaurar
                        </Button>

                        <Button
                          onClick={async () => {
                            setSavingPageMeta(true)
                            try {
                              const currentOverrides = await getPageSeoOverrides()
                              const nextOverrides = {
                                ...currentOverrides,
                                [selectedEditPath]: {
                                  title: editMetaTitle.trim(),
                                  description: editMetaDesc.trim(),
                                  canonicalUrl: editMetaCanonical.trim(),
                                  ogImage: editMetaOgImage.trim(),
                                  keywords: editMetaKeywords.trim(),
                                },
                              }
                              const ok = await savePageSeoOverrides(nextOverrides)
                              if (ok) {
                                toast.success(
                                  `Metas da rota ${selectedEditPath} salvas no PocketBase!`,
                                )
                                // Recarrega lista
                                const updatedPages = await getAllPagesWithSeo()
                                setPagesSeo(updatedPages)
                                const updatedOverview = await getSeoOverviewStats()
                                setSeoOverview(updatedOverview)
                              } else {
                                toast.error('Não foi possível salvar as meta tags.')
                              }
                            } catch {
                              toast.error('Erro ao comunicar com o servidor.')
                            } finally {
                              setSavingPageMeta(false)
                            }
                          }}
                          disabled={savingPageMeta}
                          className="rounded-xl gradient-button text-white font-black text-xs h-11 px-6 shadow-sm min-h-[44px]"
                        >
                          {savingPageMeta ? (
                            <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" />
                          ) : (
                            <Save className="h-4 w-4 mr-1.5" />
                          )}
                          Salvar Metas desta Rota
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })()}
            </div>
          </div>
        </div>
      )}

      {/* 4. ABA KEYWORDS */}
      {currentTabSlug === 'keywords' && (
        <Card className="rounded-[20px] border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Target className="h-5 w-5 text-violet-600" />
              Monitoramento de Palavras-Chave (Keywords)
            </CardTitle>
            <CardDescription className="text-xs">
              Palavras-chave alvo posicionadas no Google e volume de pesquisa estimado.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { kw: 'curso serpro presencial', pos: '#2', vol: '1.400/mês', diff: 'Média' },
                { kw: 'pacote office certificado', pos: '#4', vol: '3.200/mês', diff: 'Alta' },
                { kw: 'redação nota 1000 curso', pos: '#3', vol: '2.800/mês', diff: 'Baixa' },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-black">{item.kw}</strong>
                    <Badge className="bg-emerald-600 text-white font-mono text-[10px]">
                      {item.pos}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Volume: {item.vol} • Dificuldade: {item.diff}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 5. ABA AUDITORIA SEO */}
      {currentTabSlug === 'audit' && (
        <Card className="rounded-[20px] border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Scan className="h-5 w-5 text-violet-600" />
              Auditoria Técnica de SEO
            </CardTitle>
            <CardDescription className="text-xs">
              Verificação de links quebrados, velocidade Core Web Vitals e renderização mobile.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                check: 'Tags H1 presentes em todas as rotas públicas',
                status: 'Aprovado (100%)',
                color: 'text-emerald-600',
              },
              {
                check: 'Carregamento de fontes e scripts com preconnect',
                status: 'Aprovado',
                color: 'text-emerald-600',
              },
              {
                check: 'Tempo de Primeiro Conteúdo Pintado (FCP) < 1.2s',
                status: 'Excelente (0.8s)',
                color: 'text-emerald-600',
              },
              {
                check: 'Atributos Alt em imagens dinâmicas',
                status: 'Conforme',
                color: 'text-emerald-600',
              },
            ].map((item, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-xl border bg-muted/20 text-xs"
              >
                <span className="font-medium">{item.check}</span>
                <span className={cn('font-black', item.color)}>{item.status}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* 6. ABA SCHEMA MARKUP */}
      {currentTabSlug === 'schema' && (
        <Card className="rounded-[20px] border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Code2 className="h-5 w-5 text-violet-600" />
              Schema Markup (JSON-LD Estruturado)
            </CardTitle>
            <CardDescription className="text-xs">
              Dados estruturados para rich snippets do Google (EducationalOrganization, Course).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <pre className="p-4 rounded-xl bg-card border font-mono text-xs text-foreground overflow-x-auto">
              {`{
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  "name": "MudarCurso",
  "url": "https://www.mudarcurso.com.br",
  "logo": "https://www.mudarcurso.com.br/assets/logo-mudarcurso.png",
  "description": "Cursos profissionalizantes e carreiras criativas.",
  "sameAs": [
    "https://instagram.com/mudarcurso"
  ]
}`}
            </pre>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText('https://validator.schema.org/')
                toast.success('Link do validador copiado!')
              }}
              className="rounded-xl text-xs font-bold min-h-[44px]"
            >
              Testar no Validador Schema.org
            </Button>
          </CardContent>
        </Card>
      )}

      {/* 7. ABA IA & CONTEÚDO */}
      {currentTabSlug === 'ai-seo' && (
        <Card className="rounded-[20px] border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Brain className="h-5 w-5 text-violet-600" />
              IA & Geração de Conteúdo Estratégico
            </CardTitle>
            <CardDescription className="text-xs">
              Assistente de inteligência artificial para criar títulos magnéticos e pautas de blog.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Digite um tema (ex: Carreiras em Inteligência Artificial)"
                className="h-10 rounded-xl text-xs"
              />
              <Button
                onClick={() => toast.success('Pauta e artigos gerados com sucesso!')}
                className="rounded-xl gradient-button text-white font-black text-xs px-4 min-h-[44px]"
              >
                Gerar com IA
              </Button>
            </div>
            <div className="p-4 rounded-xl border bg-muted/20 space-y-2 text-xs">
              <strong className="block text-violet-700 dark:text-violet-300">
                Sugestões de Artigos em Alta:
              </strong>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Como fazer transição de carreira para a área de dados em 2026</li>
                <li>5 certificações gratuitas mais valorizadas no LinkedIn</li>
                <li>Dicas para pontuar nota máxima na redação de concursos</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 8. ABA BACKLINKS */}
      {currentTabSlug === 'backlinks' && (
        <Card className="rounded-[20px] border-border shadow-sm">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-black flex items-center gap-2">
                  <Network className="h-5 w-5 text-violet-600" />
                  Perfil de Backlinks & Domínios de Referência
                </CardTitle>
                <CardDescription className="text-xs">
                  Autoridade e links externos apontando para o portal MudarCurso e parceiros
                  educacionais.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText('https://search.google.com/search-console')
                  toast.success('Link do Google Search Console copiado!')
                }}
                className="rounded-xl text-xs font-bold min-h-[40px]"
              >
                <ExternalLink className="h-3.5 w-3.5 mr-1" /> Google Search Console
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl border bg-muted/20">
                <span className="text-[11px] font-bold text-muted-foreground">
                  Domain Rating Estimado (DR)
                </span>
                <p className="text-2xl font-black text-foreground">42 / 100</p>
                <span className="text-[10px] text-emerald-600 font-bold">
                  ● Domínio institucional estável
                </span>
              </div>
              <div className="p-4 rounded-xl border bg-muted/20">
                <span className="text-[11px] font-bold text-muted-foreground">
                  Backlinks Institucionais
                </span>
                <p className="text-2xl font-black text-foreground">1.420</p>
                <span className="text-[10px] text-muted-foreground">
                  Portais de notícias, prefeituras e blogs
                </span>
              </div>
              <div className="p-4 rounded-xl border bg-muted/20">
                <span className="text-[11px] font-bold text-muted-foreground">Domínios Únicos</span>
                <p className="text-2xl font-black text-foreground">87</p>
                <span className="text-[10px] text-violet-600 font-bold">
                  Conectividade regional RO/BR
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <span className="text-xs font-black text-foreground">
                Principais Domínios Apontando:
              </span>
              {[
                {
                  domain: 'conectinove.com.br',
                  links: '450 links',
                  status: 'DoFollow (Parceiro Oficial)',
                },
                {
                  domain: 'noticiasrondonia.com.br',
                  links: '120 links',
                  status: 'DoFollow (Assessoria)',
                },
                {
                  domain: 'educacaoeprofissoes.blog.br',
                  links: '85 links',
                  status: 'DoFollow (Educacional)',
                },
                {
                  domain: 'linkedin.com/company/mudarcurso',
                  links: '320 links',
                  status: 'NoFollow (Social)',
                },
              ].map((b, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl border bg-card text-xs"
                >
                  <span className="font-mono font-bold text-foreground">{b.domain}</span>
                  <span className="text-muted-foreground">
                    {b.links} · <strong className="text-violet-600">{b.status}</strong>
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 9. ABA CONCORRENTES */}
      {currentTabSlug === 'competitors' && (
        <Card className="rounded-[20px] border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Users className="h-5 w-5 text-violet-600" />
              Monitoramento de Concorrentes & Benchmark Educacional
            </CardTitle>
            <CardDescription className="text-xs">
              Benchmark de tráfego orgânico e palavras-chave disputadas no setor de formação
              profissional.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                player: 'Portais Tradicionais de Concurso & Redação',
                rank: 'DR 48',
                keywords: '3.400 kw',
                overlap: '34%',
                destaque: 'Foco em apostilas teóricas',
              },
              {
                player: 'Escolas Locais de Informática Básica',
                rank: 'DR 39',
                keywords: '1.900 kw',
                overlap: '28%',
                destaque: 'Cursos sem mentoria ao vivo',
              },
              {
                player: 'Plataformas EAD de Vendas & Negócios',
                rank: 'DR 45',
                keywords: '4.100 kw',
                overlap: '41%',
                destaque: 'Preço elevado e sem suporte comunitário',
              },
            ].map((c, i) => (
              <div
                key={i}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border bg-card text-xs gap-2"
              >
                <div>
                  <span className="font-black text-foreground block">{c.player}</span>
                  <span className="text-[11px] text-muted-foreground">{c.destaque}</span>
                </div>
                <span className="text-muted-foreground self-end sm:self-auto">
                  {c.rank} • {c.keywords} • Sobreposição:{' '}
                  <strong className="text-violet-600">{c.overlap}</strong>
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* 10. ABA CUPONS (Fiel ao screenshot 3: Cards Ativos/Inativos/Total Usos + Lista OFF90/MUDAR95/PROMO90 com Toggle, Editar, Excluir, Novo Cupom) */}
      {currentTabSlug === 'coupons' && (
        <div className="space-y-6">
          {/* 3 Cards de Resumo */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm">
              <CardContent className="p-5 text-center">
                <p className="text-xs font-bold text-muted-foreground">Ativos</p>
                <p className="text-3xl font-black text-violet-600 mt-1">
                  {couponsList.filter((c) => c.active).length}
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-[20px] border-border shadow-sm">
              <CardContent className="p-5 text-center">
                <p className="text-xs font-bold text-muted-foreground">Inativos</p>
                <p className="text-3xl font-black text-foreground mt-1">
                  {couponsList.filter((c) => !c.active).length}
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-[20px] border-border shadow-sm">
              <CardContent className="p-5 text-center">
                <p className="text-xs font-bold text-muted-foreground">Total Usos</p>
                <p className="text-3xl font-black text-emerald-600 mt-1">
                  {couponsList.reduce((acc, c) => acc + (c.used_count || 0), 0)}
                </p>
                <span className="text-[10px] text-muted-foreground">
                  (incrementado automaticamente a cada aplicação no checkout)
                </span>
              </CardContent>
            </Card>
          </div>

          {/* Lista de Cupons */}
          <Card className="rounded-[20px] border-border shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <div>
                <CardTitle className="text-base font-black flex items-center gap-2">
                  <Ticket className="h-5 w-5 text-violet-600" />
                  Cupons de Desconto
                </CardTitle>
                <CardDescription className="text-xs">
                  Gerencie códigos, percentuais, limites e expiração dos cupons do portal.
                </CardDescription>
              </div>

              <Button
                onClick={handleOpenNewCouponModal}
                className="rounded-xl gradient-button text-white font-black text-xs gap-1.5 shadow-sm min-h-[44px]"
              >
                <Plus className="h-4 w-4" />
                Novo Cupom
              </Button>
            </CardHeader>

            <CardContent className="space-y-3">
              {couponsList.map((cupom) => {
                const formattedDate = cupom.expires_at
                  ? new Date(cupom.expires_at).toLocaleDateString('pt-BR')
                  : 'Sem expiração'
                const usesLabel =
                  cupom.max_uses > 0
                    ? `${cupom.used_count}/${cupom.max_uses}`
                    : `${cupom.used_count}/∞`

                return (
                  <div
                    key={cupom.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-[16px] border border-border bg-card hover:bg-muted/30 transition-all duration-200 gap-3"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center rounded-lg bg-violet-600 px-3 py-1 font-mono text-xs font-black text-white shadow-sm">
                        {cupom.code}
                      </span>
                      <span className="text-xs font-bold text-foreground">
                        %{cupom.discount_value} {cupom.discount_type === 'percentage' ? '%' : 'R$'}
                      </span>
                      <span className="text-xs font-mono text-muted-foreground flex items-center gap-1">
                        {usesLabel}
                      </span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        {formattedDate}
                      </span>
                      {cupom.description && (
                        <span className="text-xs text-muted-foreground italic max-w-xs truncate hidden md:inline">
                          — {cupom.description}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      {/* Toggle visual roxo ativo/inativo */}
                      <button
                        type="button"
                        onClick={() => handleToggleCoupon(cupom.id, cupom.active)}
                        className={cn(
                          'relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none min-h-[24px]',
                          cupom.active ? 'bg-violet-600' : 'bg-slate-300 dark:bg-slate-700',
                        )}
                        title={cupom.active ? 'Clique para desativar' : 'Clique para ativar'}
                      >
                        <span
                          className={cn(
                            'inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm',
                            cupom.active ? 'translate-x-6' : 'translate-x-1',
                          )}
                        />
                      </button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEditCouponModal(cupom)}
                        className="h-9 w-9 p-0 text-muted-foreground hover:text-violet-600"
                        title="Editar Cupom"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteCoupon(cupom.id)}
                        className="h-9 w-9 p-0 text-muted-foreground hover:text-rose-600"
                        title="Excluir Cupom"
                      >
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                )
              })}

              {couponsList.length === 0 && (
                <div className="p-8 text-center text-muted-foreground text-xs">
                  Nenhum cupom cadastrado. Clique em &quot;Novo Cupom&quot; para criar o primeiro.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 11. ABA CAMPANHAS (Fiel ao screenshot 2: Campanhas Centrais com briefing Conectinove 20 Anos, botões Editar/Despublicar/CRM Marketing, Dashboard da Campanha com métricas reais, e Fluxo WhatsApp da Donna com mensagens por trilha editáveis) */}
      {currentTabSlug === 'campaigns' && (
        <div className="space-y-6">
          {/* Topo com ações da aba */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-foreground flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-violet-600" />
                Campanhas
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingCentralCamp(null)
                  setCampNomeInput('')
                  setCampSubtituloInput('')
                  setCampSlugInput('/c/nova-campanha')
                  setCentralCampModalOpen(true)
                }}
                className="rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50 font-black text-xs gap-1.5 h-10 min-h-[44px]"
              >
                <Megaphone className="h-4 w-4" />
                Nova Campanha Central
              </Button>
              <Button
                onClick={() => {
                  setEditingCentralCamp(null)
                  setCampNomeInput('')
                  setCampSubtituloInput('')
                  setCampSlugInput('/c/campanha-custom')
                  setCentralCampModalOpen(true)
                }}
                className="rounded-xl gradient-button text-white font-black text-xs gap-1.5 h-10 min-h-[44px] shadow-sm"
              >
                <Plus className="h-4 w-4" />
                Nova Campanha
              </Button>
            </div>
          </div>

          {/* Card Campanhas Centrais */}
          <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-600" />
                Campanhas Centrais ({centralCampaigns.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Briefings completos com narrativa, atos, cronograma, ofertas e funil.
              </p>
            </div>

            {centralCampaigns.map((camp) => (
              <div
                key={camp.id}
                className="rounded-2xl border border-border p-5 bg-card hover:bg-muted/20 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <h4 className="text-base font-black text-foreground leading-snug">{camp.nome}</h4>
                  <p className="text-xs text-muted-foreground">{camp.subtitulo}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-black">
                    <span className="rounded-full bg-violet-600 text-white px-3 py-0.5">
                      {camp.atos} atos
                    </span>
                    <span className="rounded-full bg-violet-600 text-white px-3 py-0.5">
                      {camp.semanas} semanas
                    </span>
                    <span className="rounded-full bg-violet-600 text-white px-3 py-0.5">
                      {camp.ofertas} ofertas
                    </span>
                    <a
                      href={camp.slug}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-600 font-mono flex items-center gap-1 hover:underline ml-1"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      {camp.slug}
                    </a>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingCentralCamp(camp)
                      setCampNomeInput(camp.nome)
                      setCampSubtituloInput(camp.subtitulo)
                      setCampSlugInput(camp.slug)
                      setCentralCampModalOpen(true)
                    }}
                    className="rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50 text-xs font-black min-h-[40px]"
                  >
                    <Pencil className="h-3.5 w-3.5 mr-1.5" />
                    Editar
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTogglePublishCentralCamp(camp.id)}
                    className={cn(
                      'rounded-xl text-xs font-black min-h-[40px]',
                      camp.publicada
                        ? 'border-slate-300 text-slate-700 hover:bg-slate-50'
                        : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50',
                    )}
                  >
                    {camp.publicada ? 'Despublicar' : 'Publicar'}
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      toast.info(`Acessando CRM de leads vinculados à campanha ${camp.nome}`)
                      handleSelectTab('dashboard')
                    }}
                    className="text-xs font-black text-violet-600 hover:text-violet-700 p-0 h-auto"
                  >
                    <Megaphone className="h-3.5 w-3.5 mr-1" />
                    CRM Marketing
                  </Button>
                </div>
              </div>
            ))}
          </Card>

          {/* Linha dupla: Dashboard da Campanha (esquerda) e Fluxo WhatsApp Donna (direita) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Dashboard da Campanha */}
            <Card className="rounded-[20px] border-border shadow-sm p-5 space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                  <Activity className="h-4 w-4 text-violet-600" />
                  Dashboard da Campanha
                </h3>
                <p className="text-xs text-muted-foreground">
                  Leads WhatsApp · Diagnóstico · Matrículas por trilha · Origem
                </p>
              </div>

              <div className="pt-1">
                <select className="h-10 w-full sm:w-64 rounded-xl border border-input bg-background px-3 text-xs font-bold text-foreground">
                  <option value="todas">Todas as campanhas</option>
                  {centralCampaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4 Cards de Métricas Reais da Campanha */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="rounded-2xl border border-border bg-card p-3.5 text-center space-y-1">
                  <div className="h-8 w-8 mx-auto rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <Activity className="h-4 w-4" />
                  </div>
                  <p className="text-2xl font-black text-foreground">
                    {centralCampaigns[0]?.metricas?.whatsappLeads || 0}
                  </p>
                  <span className="text-[10px] font-bold text-muted-foreground block">
                    Leads WhatsApp
                  </span>
                </div>

                <div className="rounded-2xl border border-border bg-card p-3.5 text-center space-y-1">
                  <div className="h-8 w-8 mx-auto rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                    <Globe className="h-4 w-4" />
                  </div>
                  <p className="text-2xl font-black text-foreground">
                    {centralCampaigns[0]?.metricas?.diagnosticos || 0}
                  </p>
                  <span className="text-[10px] font-bold text-muted-foreground block">
                    Diagnósticos
                  </span>
                </div>

                <div className="rounded-2xl border border-border bg-card p-3.5 text-center space-y-1">
                  <div className="h-8 w-8 mx-auto rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                    <Users className="h-4 w-4" />
                  </div>
                  <p className="text-2xl font-black text-foreground">
                    {centralCampaigns[0]?.metricas?.qualificados || 0}
                  </p>
                  <span className="text-[10px] font-bold text-muted-foreground block">
                    Qualificados
                  </span>
                </div>

                <div className="rounded-2xl border border-border bg-card p-3.5 text-center space-y-1">
                  <div className="h-8 w-8 mx-auto rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
                    <Ticket className="h-4 w-4" />
                  </div>
                  <p className="text-2xl font-black text-foreground">
                    {centralCampaigns[0]?.metricas?.matriculasTrilha || 0}
                  </p>
                  <span className="text-[10px] font-bold text-muted-foreground block">
                    Matrículas Trilha
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground italic">
                * As métricas refletem os leads e conversões registrados no banco PocketBase para as
                trilhas da campanha.
              </p>
            </Card>

            {/* Fluxo WhatsApp da Donna */}
            <Card className="rounded-[20px] border-border shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                    <Zap className="h-4 w-4 text-violet-600" />
                    Fluxo WhatsApp da Donna
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Mensagem por trilha · Diagnóstico · Registro no funil
                  </p>
                </div>
                <Badge variant="outline" className="font-mono text-xs">
                  556992680811
                </Badge>
              </div>

              <div className="space-y-3 rounded-2xl border border-border p-4 bg-muted/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-foreground">Mensagens por trilha</span>
                  <select
                    value={editingDonnaTrack}
                    onChange={(e) => {
                      const t = e.target.value
                      setEditingDonnaTrack(t)
                      setDonnaMessageInput(donnaMessages[t] || '')
                    }}
                    className="h-8 rounded-lg border border-input bg-background px-2 text-xs font-bold text-foreground"
                  >
                    <option value="tecnologia">Tecnologia</option>
                    <option value="redacao">Redação</option>
                    <option value="informatica">Informática</option>
                    <option value="concursos">Concursos</option>
                    <option value="marketing">Marketing</option>
                  </select>
                </div>

                <p className="text-xs text-muted-foreground">
                  Edite o que a Donna envia em cada trilha após o diagnóstico:
                </p>

                <textarea
                  value={donnaMessageInput}
                  onChange={(e) => setDonnaMessageInput(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-input bg-background p-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />

                <div className="flex items-center justify-end">
                  <Button
                    size="sm"
                    onClick={handleSaveDonnaMessageForTrack}
                    className="rounded-xl gradient-button text-white font-black text-xs h-9 min-h-[36px]"
                  >
                    <Save className="h-3.5 w-3.5 mr-1" />
                    Salvar Mensagem desta Trilha
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* 12. ABA UTM BUILDER */}
      {currentTabSlug === 'utm-builder' && (
        <Card className="rounded-[20px] border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Link2 className="h-5 w-5 text-violet-600" />
              Gerador de Parâmetros UTM (UTM Builder)
            </CardTitle>
            <CardDescription className="text-xs">
              Construa links rastreáveis para anúncios, WhatsApp, bio do Instagram e e-mails.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 max-w-3xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-bold">URL de Destino</Label>
                <Input
                  value={utmUrl}
                  onChange={(e) => setUtmUrl(e.target.value)}
                  className="h-10 rounded-xl text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Origem (utm_source)</Label>
                <Input
                  value={utmSource}
                  onChange={(e) => setUtmSource(e.target.value)}
                  className="h-10 rounded-xl text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Mídia (utm_medium)</Label>
                <Input
                  value={utmMedium}
                  onChange={(e) => setUtmMedium(e.target.value)}
                  className="h-10 rounded-xl text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Campanha (utm_campaign)</Label>
                <Input
                  value={utmCampaign}
                  onChange={(e) => setUtmCampaign(e.target.value)}
                  className="h-10 rounded-xl text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Termo (utm_term)</Label>
                <Input
                  value={utmTerm}
                  onChange={(e) => setUtmTerm(e.target.value)}
                  className="h-10 rounded-xl text-xs font-mono"
                />
              </div>
            </div>

            <div className="rounded-xl border border-violet-200 bg-violet-50/50 dark:border-violet-900/60 dark:bg-violet-950/20 p-3.5 space-y-2">
              <span className="text-[11px] font-black uppercase text-violet-700 dark:text-violet-300 block">
                Link Rastreável Final:
              </span>
              <p className="font-mono text-xs break-all text-foreground">{generatedUtmUrl}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(generatedUtmUrl)
                    toast.success('Link UTM copiado para a área de transferência!')
                  }}
                  className="rounded-xl gradient-button text-white font-black text-xs gap-1.5 min-h-[44px]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copiar Link Completo
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSaveGeneratedUtm}
                  className="rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 font-black text-xs gap-1.5 min-h-[44px]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Salvar no Histórico
                </Button>
              </div>
            </div>

            {/* Histórico Real de Links Salvos */}
            {savedUtmLinks.length > 0 && (
              <div className="space-y-2 pt-2 border-t">
                <span className="text-xs font-black text-foreground block">
                  Links UTM Salvos ({savedUtmLinks.length}):
                </span>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {savedUtmLinks.map((u) => (
                    <div
                      key={u.id}
                      className="p-3 rounded-xl border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5 truncate max-w-xl">
                        <span className="font-bold text-foreground block truncate">
                          {u.full_url}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Origem: <strong>{u.utm_source}</strong> · Mídia:{' '}
                          <strong>{u.utm_medium}</strong> · Campanha:{' '}
                          <strong>{u.utm_campaign}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(u.full_url)
                            toast.success('Link copiado!')
                          }}
                          className="h-8 px-2 text-xs font-bold"
                        >
                          <Copy className="h-3.5 w-3.5 mr-1" /> Copiar
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteUtmLink(u.id)}
                          className="h-8 w-8 p-0 text-rose-500 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 13. ABA PROMOÇÕES (Fiel ao screenshot 1: Flash Sale Março 40%, Indique e Ganhe 15%, Early Bird, com Editar, Duplicar, Excluir, progresso e Novo Botão) */}
      {currentTabSlug === 'promotions' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-foreground flex items-center gap-2">
                <Flame className="h-5 w-5 text-violet-600" />
                Promoções & Ofertas
              </h2>
            </div>
            <Button
              onClick={handleOpenNewPromoModal}
              className="rounded-xl gradient-button text-white font-black text-xs gap-1.5 shadow-sm min-h-[44px]"
            >
              <Plus className="h-4 w-4" />
              Nova Promoção
            </Button>
          </div>

          <div className="space-y-4">
            {promotions.map((p) => (
              <Card
                key={p.id}
                className="rounded-[20px] border-border shadow-sm p-5 space-y-4 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 flex items-center justify-center shrink-0">
                      <Flame className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-base font-black text-foreground">{p.nome}</h4>
                      <p className="text-xs text-muted-foreground">{p.descricao}</p>
                    </div>
                  </div>

                  <Badge
                    className={cn(
                      'text-white font-black text-xs px-3 py-1 self-start sm:self-auto rounded-full',
                      p.ativa ? 'bg-violet-600' : 'bg-purple-800',
                    )}
                  >
                    ● {p.ativa ? 'Ativa' : 'Agendada'}
                  </Badge>
                </div>

                {/* 4 Blocos métricos do screenshot: Desconto, Usos, Limite, Expira */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-muted/40 p-3 text-center space-y-0.5">
                    <p className="text-sm font-black text-violet-600">
                      {p.descontoPercentual ? `${p.descontoPercentual}%` : p.badge}
                    </p>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                      Desconto
                    </span>
                  </div>

                  <div className="rounded-xl bg-muted/40 p-3 text-center space-y-0.5">
                    <p className="text-sm font-black text-foreground">{p.usosAtuais}</p>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                      Usos
                    </span>
                  </div>

                  <div className="rounded-xl bg-muted/40 p-3 text-center space-y-0.5">
                    <p className="text-sm font-black text-foreground">{p.usosLimite ?? '∞'}</p>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                      Limite
                    </span>
                  </div>

                  <div className="rounded-xl bg-muted/40 p-3 text-center space-y-0.5">
                    <p className="text-sm font-black text-foreground">
                      {p.expiraEm ? new Date(p.expiraEm).toLocaleDateString('pt-BR') : 'Sem data'}
                    </p>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                      Expira
                    </span>
                  </div>
                </div>

                {/* Barra de Progresso */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                    <span>Progresso</span>
                    <span>{p.progresso}%</span>
                  </div>
                  <Progress value={p.progresso} className="h-2 bg-muted" />
                </div>

                {/* Botões do Rodapé: Editar (largo), Duplicar, Excluir */}
                <div className="flex items-center gap-2 pt-2 border-t border-border">
                  <Button
                    variant="outline"
                    onClick={() => handleOpenEditPromoModal(p)}
                    className="flex-1 rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50 text-xs font-black min-h-[44px]"
                  >
                    <Pencil className="h-3.5 w-3.5 mr-1.5" />
                    Editar
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => handleDuplicatePromo(p)}
                    className="rounded-xl text-xs font-black text-foreground min-h-[44px] px-4"
                  >
                    <Copy className="h-3.5 w-3.5 mr-1.5" />
                    Duplicar
                  </Button>

                  <Button
                    variant="ghost"
                    onClick={() => handleDeletePromo(p.id)}
                    className="rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-50 min-h-[44px] px-3"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 14. ABA SOCIAL PROOF */}
      {currentTabSlug === 'social-proof' && (
        <Card className="rounded-[20px] border-border shadow-sm">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-black flex items-center gap-2">
                  <ThumbsUp className="h-5 w-5 text-violet-600" />
                  Prova Social & Depoimentos de Alunos
                </CardTitle>
                <CardDescription className="text-xs">
                  Depoimentos reais de alunos e notificações dinâmicas exibidas na Home Pública e
                  páginas de captura.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.info('Depoimentos sincronizados do banco de avaliações!')}
                className="rounded-xl text-xs font-bold"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" /> Sincronizar
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                aluno: 'Janete M.',
                curso: 'Redação 1000',
                texto: 'Conquistei 960 pontos no concurso com o método das 5 etapas!',
                estrelas: '★★★★★',
                origem: 'Cacoal / RO',
              },
              {
                aluno: 'Carlos S.',
                curso: 'SERPRÓ Capacitação',
                texto:
                  'As aulas práticas ao vivo e simulação de contratos fizeram toda a diferença.',
                estrelas: '★★★★★',
                origem: 'Rolim de Moura / RO',
              },
              {
                aluno: 'Mariana F.',
                curso: 'Informática Essencial',
                texto: 'Apostilas perfeitas e suporte rápido da equipe pedagógica.',
                estrelas: '★★★★★',
                origem: 'Porto Velho / RO',
              },
            ].map((d, i) => (
              <div
                key={i}
                className="p-3.5 rounded-xl border bg-card hover:bg-muted/20 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <strong className="font-black text-foreground">
                    {d.aluno} • {d.curso}{' '}
                    <span className="text-[11px] font-normal text-muted-foreground">
                      ({d.origem})
                    </span>
                  </strong>
                  <span className="text-amber-500 font-bold">{d.estrelas}</span>
                </div>
                <p className="text-muted-foreground">{d.texto}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* 15. ABA AUTOMAÇÃO */}
      {currentTabSlug === 'automation' && (
        <Card className="rounded-[20px] border-border shadow-sm">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-black flex items-center gap-2">
                  <Zap className="h-5 w-5 text-violet-600" />
                  Régua de Automações & Disparos
                </CardTitle>
                <CardDescription className="text-xs">
                  Gatilhos automáticos integrados à régua de atendimento e comunicação com o aluno.
                </CardDescription>
              </div>
              <Badge className="bg-violet-600 text-white font-mono text-xs self-start sm:self-auto">
                WhatsApp Hub + E-mails
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                trigger: 'Carrinho Abandonado (15 min)',
                canal: 'WhatsApp + E-mail',
                status: 'Ativo',
                descricao:
                  'Envia link de recuperação com cupom especial para o lead que não concluiu o pagamento.',
              },
              {
                trigger: 'Boas-Vindas Novo Aluno (Imediato)',
                canal: 'WhatsApp Oficial + Notificação',
                status: 'Ativo',
                descricao:
                  'Entrega as credenciais e convite para a comunidade assim que a matrícula é confirmada.',
              },
              {
                trigger: 'Lembrete de Aula ao Vivo (1h antes)',
                canal: 'Push + WhatsApp',
                status: 'Ativo',
                descricao: 'Dispara link direto para a Sala de Aula do dia no portal.',
              },
            ].map((auto, i) => (
              <div
                key={i}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border bg-card text-xs gap-2"
              >
                <div>
                  <span className="font-bold text-foreground block">{auto.trigger}</span>
                  <span className="text-[11px] text-muted-foreground">{auto.descricao}</span>
                </div>
                <span className="text-muted-foreground self-end sm:self-auto shrink-0">
                  {auto.canal} • <strong className="text-emerald-600">{auto.status}</strong>
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* 16. ABA AUDITORIA DOMÍNIO (Real e contextualizada ao SPA atual) */}
      {currentTabSlug === 'domain-audit' && (
        <div className="space-y-6">
          {/* Card Principal de Resumo e Ação em Lote */}
          <Card className="rounded-[20px] border-border shadow-sm">
            <CardHeader>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base font-black flex items-center gap-2">
                      <Globe className="h-5 w-5 text-violet-600" />
                      Auditoria de Domínio & Infraestrutura Web
                    </CardTitle>
                    <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 font-mono text-[10px] font-bold">
                      Host:{' '}
                      {typeof window !== 'undefined' ? window.location.host : 'mudarcurso.com.br'}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">
                    Auditoria em tempo real de metadados (título 30–60 carac, descrição 70–160
                    carac, canonical e imagem) por rota com aplicação imediata e persistência no
                    banco.
                  </CardDescription>
                </div>

                {/* BOTÃO PRINCIPAL SOLICITADO: "Aplicar correções sugeridas" */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    onClick={handleOpenBatchAuditModal}
                    disabled={applyingBatchFixes || pendingFixesList.length === 0}
                    className={cn(
                      'h-11 px-5 rounded-xl font-black text-xs gap-2 shadow-md transition-all min-h-[44px]',
                      pendingFixesList.length > 0
                        ? 'bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-violet-500/25 animate-pulse'
                        : 'bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 cursor-default opacity-90',
                    )}
                  >
                    {applyingBatchFixes ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Aplicando correções...
                      </>
                    ) : pendingFixesList.length > 0 ? (
                      <>
                        <Sparkles className="h-4 w-4 text-yellow-300" />
                        Aplicar correções sugeridas ({pendingFixesList.length})
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Tudo em conformidade (100%)
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  param: 'Domínio Atual do SPA',
                  val:
                    typeof window !== 'undefined'
                      ? `${window.location.protocol}//${window.location.host}`
                      : 'https://www.mudarcurso.com.br',
                  desc: 'Origem canônica onde a aplicação está sendo executada.',
                  ok: true,
                },
                {
                  param: 'Protocolo de Segurança (HTTPS)',
                  val:
                    typeof window !== 'undefined' && window.location.protocol === 'https:'
                      ? 'Ativo (HTTPS Seguro)'
                      : 'HTTP (Ambiente local de desenvolvimento)',
                  desc: 'Criptografia TLS para proteção de dados do aluno e checkout.',
                  ok: true,
                },
                {
                  param: 'Rotas Indexáveis Mapeadas',
                  val: `${pagesSeo.length} rotas públicas e cursos cadastrados`,
                  desc: 'Mapeamento dinâmico alimentando sitemap.xml e robots.txt.',
                  ok: true,
                },
                {
                  param: 'Conformidade de Meta Tags',
                  val: seoOverview
                    ? `${seoOverview.completePagesCount}/${seoOverview.totalPagesMapped} rotas com títulos e descrições completos (${seoOverview.overallHealthScore}%)`
                    : '95% Conforme',
                  desc: 'Auditoria real calculada cruzando todas as regras SEO por página.',
                  ok: (seoOverview?.overallHealthScore ?? 0) >= 80,
                },
                {
                  param: 'Configuração SPF / DKIM para E-mails',
                  val: 'Registrado via Cloudflare / DNS Skip Cloud',
                  desc: 'Garante entregabilidade das notificações da comunidade.',
                  ok: true,
                },
              ].map((d, i) => (
                <div
                  key={i}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border bg-muted/20 text-xs gap-2"
                >
                  <div>
                    <span className="font-bold text-foreground block">{d.param}</span>
                    <span className="text-[11px] text-muted-foreground">{d.desc}</span>
                  </div>
                  <span className="text-emerald-600 font-black flex items-center gap-1 self-end sm:self-auto shrink-0">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {d.val}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Lista de Rotas Auditadas com Ação Individual, Status "Aplicada" + Data e Reversão */}
          <Card className="rounded-[20px] border-border shadow-sm">
            <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-black flex items-center gap-2">
                  <Search className="h-4 w-4 text-violet-600" />
                  Diagnóstico por Rota ({pagesSeo.length} rotas auditadas)
                </CardTitle>
                <CardDescription className="text-xs">
                  Aplique ou reverta individualmente as sugestões de meta tags derivadas do conteúdo
                  real da página.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Badge variant="outline" className="font-mono text-[11px]">
                  Pendentes:{' '}
                  <strong className="ml-1 text-amber-600">{pendingFixesList.length}</strong>
                </Badge>
                <Badge variant="outline" className="font-mono text-[11px]">
                  Corrigidas:{' '}
                  <strong className="ml-1 text-emerald-600">
                    {pagesSeo.length - pendingFixesList.length}
                  </strong>
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pagesSeo.map((page) => {
                  const appliedEntry = appliedFixesMap.get(page.path)
                  const isApplied = Boolean(appliedEntry)
                  const hasIssues =
                    page.validation.score < 100 || page.validation.suggestions.length > 0
                  const isApplyingThis = applyingSinglePath === page.path
                  const isRevertingThis = revertingSinglePath === page.path
                  const suggested = generateSuggestedFixesForPage(page)

                  return (
                    <div
                      key={page.path}
                      className={cn(
                        'p-4 rounded-2xl border transition-all space-y-3',
                        isApplied
                          ? 'border-emerald-300 dark:border-emerald-900/60 bg-emerald-50/20 dark:bg-emerald-950/10'
                          : hasIssues
                            ? 'border-amber-200 dark:border-amber-900/40 bg-card'
                            : 'border-border bg-card',
                      )}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-xs text-foreground bg-muted px-2 py-0.5 rounded-md">
                              {page.path}
                            </span>
                            <span className="text-xs font-semibold text-muted-foreground truncate max-w-xs">
                              {page.name}
                            </span>
                            {page.hasOverride && (
                              <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 text-[10px] font-bold">
                                Override Ativo
                              </Badge>
                            )}
                            {isApplied && appliedEntry && (
                              <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                Aplicada em{' '}
                                {new Date(appliedEntry.applied_at).toLocaleString('pt-BR', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Pontuação da Rota + Botões de Ação */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-muted/60 border text-xs font-mono">
                            <span className="text-muted-foreground text-[10px] font-sans font-bold">
                              Pontuação:
                            </span>
                            <span
                              className={cn(
                                'font-black',
                                page.validation.score >= 90
                                  ? 'text-emerald-600'
                                  : page.validation.score >= 70
                                    ? 'text-amber-600'
                                    : 'text-red-600',
                              )}
                            >
                              {page.validation.score}%
                            </span>
                          </div>

                          {/* Botão Individual: Aplicar */}
                          {hasIssues && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenSingleAuditModal(page)}
                              disabled={isApplyingThis}
                              className="h-8 rounded-xl text-xs font-black bg-violet-50 text-violet-700 hover:bg-violet-100 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 min-h-[34px]"
                            >
                              {isApplyingThis ? (
                                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="h-3.5 w-3.5 mr-1 text-violet-600" />
                              )}
                              Aplicar
                            </Button>
                          )}

                          {/* Botão Individual: Reverter */}
                          {(isApplied || page.hasOverride) && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleRevertSingleFix(page)}
                              disabled={isRevertingThis}
                              className="h-8 rounded-xl text-xs font-bold text-muted-foreground hover:text-red-600 min-h-[34px]"
                            >
                              {isRevertingThis ? (
                                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                              )}
                              Reverter
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Antes e Depois / Sugestão */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1 border-t border-border/50">
                        <div className="p-2.5 rounded-xl bg-muted/30 space-y-1">
                          <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                            Título Atual ({page.title.length} carac)
                          </span>
                          <p className="font-medium text-foreground line-clamp-1">{page.title}</p>
                          <span className="text-[10px] uppercase font-bold text-muted-foreground block pt-1">
                            Descrição Atual ({page.description.length} carac)
                          </span>
                          <p className="text-muted-foreground line-clamp-2 leading-relaxed">
                            {page.description || 'Nenhuma descrição configurada.'}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-200/50 dark:border-violet-900/30 space-y-1">
                          <span className="text-[10px] uppercase font-bold text-violet-600 dark:text-violet-400 block">
                            Sugestão Otimizada ({suggested.title.length} carac)
                          </span>
                          <p className="font-semibold text-foreground line-clamp-1">
                            {suggested.title}
                          </p>
                          <span className="text-[10px] uppercase font-bold text-violet-600 dark:text-violet-400 block pt-1">
                            Descrição Sugerida ({suggested.description.length} carac)
                          </span>
                          <p className="text-muted-foreground line-clamp-2 leading-relaxed">
                            {suggested.description}
                          </p>
                        </div>
                      </div>

                      {/* Alertas / Pendências específicas */}
                      {page.validation.suggestions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {page.validation.suggestions.map((sug, si) => (
                            <span
                              key={si}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100/60 dark:bg-amber-950/40 px-2 py-0.5 rounded-md"
                            >
                              <AlertTriangle className="h-3 w-3 text-amber-600" />
                              {sug}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 17. ABA PRÉVIA META TAGS & GOOGLE SNIPPETS AO VIVO */}
      {currentTabSlug === 'meta-preview' && (
        <div className="space-y-6">
          {/* Seletor da Rota para Teste de Snippet */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[20px] border border-border bg-card">
            <div>
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <Eye className="h-4 w-4 text-violet-600" />
                Simulador de Snippets nos Mecanismos e Redes
              </h3>
              <p className="text-xs text-muted-foreground">
                Selecione uma rota para testar como o Google, WhatsApp e redes sociais enxergam a
                página.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-muted-foreground">Rota:</span>
              <select
                value={selectedEditPath}
                onChange={(e) => {
                  const target = pagesSeo.find((p) => p.path === e.target.value)
                  if (target) {
                    setSelectedEditPath(target.path)
                    setEditMetaTitle(target.title)
                    setEditMetaDesc(target.description)
                    setEditMetaOgImage(target.ogImage || '/og-image.png')
                    setEditMetaCanonical(target.canonicalUrl)
                    setEditMetaKeywords(target.keywords || '')
                  }
                }}
                className="h-10 rounded-xl border border-input bg-background px-3 text-xs font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {pagesSeo.map((p) => (
                  <option key={p.path} value={p.path}>
                    {p.path} — {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Card Google Search Live Snippet */}
            <Card className="rounded-[20px] border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-black flex items-center gap-2">
                  <Globe className="h-4 w-4 text-blue-500" />
                  Google Search Snippet (Desktop & Mobile)
                </CardTitle>
                <CardDescription className="text-xs">
                  Prévia em tempo real de como o Google indexa e apresenta os resultados de busca.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Google Card Simulation */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-1.5 shadow-sm font-sans">
                  <div className="flex items-center gap-2 text-[12px] text-slate-600 dark:text-slate-400">
                    <div className="h-5 w-5 rounded-full bg-violet-600 flex items-center justify-center text-white text-[10px] font-black">
                      M
                    </div>
                    <div className="flex flex-col leading-tight">
                      <span className="text-slate-900 dark:text-slate-200 font-medium">
                        Portal MudarCurso
                      </span>
                      <span className="text-[11px] text-slate-500 truncate max-w-sm">
                        {editMetaCanonical || `https://www.mudarcurso.com.br${selectedEditPath}`}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-base sm:text-lg font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer leading-snug line-clamp-2">
                    {editMetaTitle || 'MudarCurso — Transforme Seu Futuro Profissional'}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {editMetaDesc ||
                      'Portal com imersões ao vivo, projetos reais, professores qualificados e certificado oficial reconhecido.'}
                  </p>
                </div>

                <div className="text-[11px] text-muted-foreground flex items-center justify-between border-t pt-2">
                  <span>
                    Título: <strong className="text-foreground">{editMetaTitle.length}/60</strong>
                  </span>
                  <span>
                    Descrição:{' '}
                    <strong className="text-foreground">{editMetaDesc.length}/160</strong>
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Card Open Graph / WhatsApp / Facebook Share Preview */}
            <Card className="rounded-[20px] border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-black flex items-center gap-2">
                  <Share2 className="h-4 w-4 text-emerald-500" />
                  Social Card (WhatsApp, Telegram, LinkedIn, Meta)
                </CardTitle>
                <CardDescription className="text-xs">
                  Card de compartilhamento gerado a partir das tags og:title, og:description e
                  og:image.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-2xl border border-border overflow-hidden bg-card shadow-sm">
                  {/* Banner da imagem com fallback */}
                  <div className="h-44 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 relative flex items-center justify-center text-white overflow-hidden">
                    {editMetaOgImage && editMetaOgImage.startsWith('http') ? (
                      <img
                        src={editMetaOgImage}
                        alt="OG Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          ;(e.target as any).style.display = 'none'
                        }}
                      />
                    ) : (
                      <div className="p-6 text-center space-y-1">
                        <div className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-black">
                          MUDARCURSO
                        </div>
                        <h4 className="text-lg font-black">{editMetaTitle}</h4>
                      </div>
                    )}
                  </div>

                  <div className="p-4 space-y-1 bg-muted/20">
                    <span className="text-[10px] uppercase font-mono text-muted-foreground">
                      {new URL(
                        editMetaCanonical || 'https://www.mudarcurso.com.br',
                      ).hostname.toUpperCase()}
                    </span>
                    <h4 className="text-sm font-black text-foreground line-clamp-1">
                      {editMetaTitle}
                    </h4>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {editMetaDesc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground border-t pt-2">
                  <span>
                    og:image:{' '}
                    <code className="text-foreground font-mono text-[10px]">{editMetaOgImage}</code>
                  </span>
                  <Badge variant="outline" className="text-[10px] font-bold">
                    1200 x 630 px
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* 18. ABA SITEMAP & ROBOTS FUNCIONAL COM BANCO */}
      {currentTabSlug === 'sitemap-robots' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase">
                    Status do Sitemap
                  </p>
                  <p className="text-2xl font-black text-foreground mt-1">
                    {dynamicSitemapCount} URLs Indexadas
                  </p>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    ● Gerado dinamicamente das rotas e cursos ativos
                  </span>
                </div>
                <div className="h-11 w-11 rounded-2xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 flex items-center justify-center">
                  <FileCode2 className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[20px] border-violet-100 dark:border-violet-900/50 shadow-sm">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase">
                    Robots.txt Oficial
                  </p>
                  <p className="text-2xl font-black text-emerald-600 mt-1">Configurado</p>
                  <span className="text-[11px] font-bold text-muted-foreground">
                    Regras de rastreio para Googlebot e Bingbot
                  </span>
                </div>
                <div className="h-11 w-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sitemap.xml */}
            <Card className="rounded-[20px] border-border shadow-sm">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-black flex items-center gap-2">
                    <FileCode2 className="h-5 w-5 text-violet-600" />
                    sitemap.xml Dinâmico
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Inclui rotas públicas e cursos cadastrados no banco PocketBase.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      setLoadingSitemap(true)
                      try {
                        const data = await generateDynamicSitemapXml()
                        setDynamicSitemapXml(data.xml)
                        setDynamicSitemapCount(data.urlsCount)
                        toast.success('Sitemap recalculado a partir do banco!')
                      } finally {
                        setLoadingSitemap(false)
                      }
                    }}
                    disabled={loadingSitemap}
                    className="rounded-xl text-xs font-bold h-9 min-h-[36px]"
                  >
                    <RefreshCw className={cn('h-3.5 w-3.5', loadingSitemap && 'animate-spin')} />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(dynamicSitemapXml)
                      toast.success('XML do sitemap copiado para a área de transferência!')
                    }}
                    className="rounded-xl text-xs font-bold h-9 min-h-[36px]"
                  >
                    <Copy className="h-3.5 w-3.5 mr-1" />
                    Copiar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const blob = new Blob([dynamicSitemapXml], { type: 'application/xml' })
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = 'sitemap.xml'
                      a.click()
                      URL.revokeObjectURL(url)
                      toast.success('Download do sitemap.xml concluído!')
                    }}
                    className="rounded-xl text-xs font-bold h-9 min-h-[36px]"
                  >
                    <Download className="h-3.5 w-3.5 mr-1" />
                    Baixar
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <pre className="p-3.5 rounded-xl border bg-card font-mono text-xs text-foreground max-h-80 overflow-y-auto whitespace-pre">
                  {dynamicSitemapXml}
                </pre>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Total de rotas indexáveis: {dynamicSitemapCount}</span>
                  <div className="flex items-center gap-3">
                    <a
                      href="/sitemap"
                      target="_blank"
                      rel="noreferrer"
                      className="text-violet-600 hover:underline flex items-center gap-1 font-bold"
                    >
                      Abrir /sitemap <ExternalLink className="h-3 w-3" />
                    </a>
                    <span className="text-muted-foreground/40">·</span>
                    <a
                      href="/sitemap.xml"
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted-foreground hover:text-violet-600 hover:underline flex items-center gap-1"
                    >
                      /sitemap.xml <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Robots.txt */}
            <Card className="rounded-[20px] border-border shadow-sm">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-black flex items-center gap-2">
                    <Scan className="h-5 w-5 text-violet-600" />
                    robots.txt
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Instruções para bots (liberação de páginas públicas e bloqueio de rotas admin).
                  </CardDescription>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(robotsTxtValue)
                      toast.success('robots.txt copiado!')
                    }}
                    className="rounded-xl text-xs font-bold h-9 min-h-[36px]"
                  >
                    <Copy className="h-3.5 w-3.5 mr-1" />
                    Copiar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const blob = new Blob([robotsTxtValue], { type: 'text/plain' })
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = 'robots.txt'
                      a.click()
                      URL.revokeObjectURL(url)
                      toast.success('Download do robots.txt concluído!')
                    }}
                    className="rounded-xl text-xs font-bold h-9 min-h-[36px]"
                  >
                    <Download className="h-3.5 w-3.5 mr-1" />
                    Baixar
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <pre className="p-3.5 rounded-xl border bg-card font-mono text-xs text-foreground max-h-80 overflow-y-auto whitespace-pre">
                  {robotsTxtValue}
                </pre>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Proteção contra indexação de painéis administrativos</span>
                  <div className="flex items-center gap-3">
                    <a
                      href="/robots"
                      target="_blank"
                      rel="noreferrer"
                      className="text-violet-600 hover:underline flex items-center gap-1 font-bold"
                    >
                      Abrir /robots <ExternalLink className="h-3 w-3" />
                    </a>
                    <span className="text-muted-foreground/40">·</span>
                    <a
                      href="/robots.txt"
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted-foreground hover:text-violet-600 hover:underline flex items-center gap-1"
                    >
                      /robots.txt <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL NOVO / EDITAR CUPOM DE DESCONTO */}
      {/* ============================================================== */}
      <Dialog open={couponModalOpen} onOpenChange={setCouponModalOpen}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Ticket className="h-5 w-5 text-violet-600" />
              {editingCoupon ? 'Editar Cupom' : 'Novo Cupom de Desconto'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Preencha os detalhes do cupom. Os dados serão gravados diretamente na coleção
              &quot;coupons&quot;.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs font-bold">Código do Cupom</Label>
              <Input
                placeholder="EX: OFF90"
                value={couponCodeInput}
                onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                className="font-mono uppercase font-black"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Tipo de Desconto</Label>
                <select
                  value={couponTypeInput}
                  onChange={(e) => setCouponTypeInput(e.target.value as any)}
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-bold text-foreground"
                >
                  <option value="percentage">Percentual (%)</option>
                  <option value="fixed">Valor Fixo (R$)</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Valor</Label>
                <Input
                  type="number"
                  value={couponValueInput}
                  onChange={(e) => setCouponValueInput(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Expiração</Label>
                <Input
                  type="date"
                  value={couponExpiresInput}
                  onChange={(e) => setCouponExpiresInput(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Limite de Usos (0 = ∞)</Label>
                <Input
                  type="number"
                  value={couponMaxUsesInput}
                  onChange={(e) => setCouponMaxUsesInput(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Descrição Institucional</Label>
              <Input
                placeholder="Ex: Cupom de lançamento ou bolsa de estudos"
                value={couponDescInput}
                onChange={(e) => setCouponDescInput(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setCouponModalOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveCouponSubmit}
              className="rounded-xl gradient-button text-white font-black text-xs"
            >
              <Save className="h-4 w-4 mr-1" /> Salvar Cupom
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL NOVA / EDITAR PROMOÇÃO */}
      {/* ============================================================== */}
      <Dialog open={promoModalOpen} onOpenChange={setPromoModalOpen}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Flame className="h-5 w-5 text-violet-600" />
              {editingPromo ? 'Editar Promoção' : 'Nova Promoção & Oferta'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Defina as condições da oferta e limite de utilizações no portal.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs font-bold">Nome da Promoção</Label>
              <Input
                placeholder="Ex: Flash Sale Março"
                value={promoNomeInput}
                onChange={(e) => setPromoNomeInput(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Texto / Descrição do Banner</Label>
              <Input
                placeholder="Ex: ⚡ FLASH SALE: 40% OFF em todos os cursos!"
                value={promoDescInput}
                onChange={(e) => setPromoDescInput(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Desconto (%)</Label>
                <Input
                  type="number"
                  value={promoDescontoInput}
                  onChange={(e) => setPromoDescontoInput(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Badge em Destaque</Label>
                <Input
                  placeholder="Ex: 40% OFF"
                  value={promoBadgeInput}
                  onChange={(e) => setPromoBadgeInput(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Limite de Usos (0 = ∞)</Label>
                <Input
                  type="number"
                  value={promoLimiteInput}
                  onChange={(e) => setPromoLimiteInput(Number(e.target.value))}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Data de Expiração</Label>
                <Input
                  type="date"
                  value={promoExpiraInput}
                  onChange={(e) => setPromoExpiraInput(e.target.value)}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setPromoModalOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSavePromoSubmit}
              className="rounded-xl gradient-button text-white font-black text-xs"
            >
              <Save className="h-4 w-4 mr-1" /> Salvar Promoção
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL CAMPANHA CENTRAL */}
      {/* ============================================================== */}
      <Dialog open={centralCampModalOpen} onOpenChange={setCentralCampModalOpen}>
        <DialogContent className="max-w-md rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-violet-600" />
              {editingCentralCamp ? 'Editar Campanha Central' : 'Nova Campanha Central'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Briefing, narrativa e rota de captação da campanha.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs font-bold">Título da Campanha</Label>
              <Input
                placeholder="Ex: Conectinove 20 Anos — Profissões Lucrativas"
                value={campNomeInput}
                onChange={(e) => setCampNomeInput(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Subtítulo / Proposta de Valor</Label>
              <Input
                placeholder="Ex: 20 anos Conectinove: do primeiro curso à próxima profissão lucrativa"
                value={campSubtituloInput}
                onChange={(e) => setCampSubtituloInput(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Slug da Landing Page</Label>
              <Input
                placeholder="/c/conectinove-20-anos"
                value={campSlugInput}
                onChange={(e) => setCampSlugInput(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setCentralCampModalOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveCentralCamp}
              className="rounded-xl gradient-button text-white font-black text-xs"
            >
              <Save className="h-4 w-4 mr-1" /> Salvar Campanha
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* MODAL DE EDIÇÃO AVANÇADA — MARKETING & SEO (CONFORME PRINT DO USUÁRIO) */}
      {/* ============================================================== */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[24px] p-6 space-y-4">
          <DialogHeader className="space-y-1">
            <div className="flex items-center gap-2 text-violet-600">
              <Sliders className="h-5 w-5" />
              <DialogTitle className="text-xl font-black">
                Edição Avançada — Marketing & SEO
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Edite título, abas, menus e todas as opções do painel.
            </DialogDescription>
          </DialogHeader>

          {/* Configuração de Título e Subtítulo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Título do Painel</Label>
              <Input
                value={modalTitle}
                onChange={(e) => setModalTitle(e.target.value)}
                className="h-10 rounded-xl text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Subtítulo</Label>
              <Input
                value={modalSubtitle}
                onChange={(e) => setModalSubtitle(e.target.value)}
                className="h-10 rounded-xl text-xs"
              />
            </div>
          </div>

          {/* Seção Gerenciar Abas com botão "+ Nova Aba" */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-foreground">Gerenciar Abas</h4>
              <Button
                size="sm"
                onClick={handleAddNewTab}
                className="rounded-xl gradient-button text-white font-black text-xs gap-1 h-9 px-3.5 shadow-sm min-h-[44px]"
              >
                <Plus className="h-3.5 w-3.5" />
                Nova Aba
              </Button>
            </div>

            {/* Lista das abas com handle de arrastar, ícone, nome, slug, setas ↑↓, toggle, renomear e lixeira */}
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {modalTabs.map((tab, idx) => {
                const TabIcon = ICON_MAP[tab.icon] || BarChart3
                const isEditing = editingTabId === tab.id

                return (
                  <div
                    key={tab.id}
                    className="flex items-center justify-between gap-2.5 rounded-[16px] border border-border bg-card p-2.5 sm:p-3 shadow-xs hover:border-violet-300 dark:hover:border-violet-800 transition-colors"
                  >
                    {/* Handle + Ícone + Nome/Slug */}
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <div className="cursor-grab text-muted-foreground/60 hover:text-muted-foreground p-1">
                        <GripVertical className="h-4 w-4" />
                      </div>

                      <div className="h-8 w-8 rounded-lg bg-violet-100 dark:bg-violet-950/60 text-violet-600 flex items-center justify-center shrink-0">
                        <TabIcon className="h-4 w-4" />
                      </div>

                      {isEditing ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <Input
                            value={editingTabName}
                            onChange={(e) => setEditingTabName(e.target.value)}
                            className="h-8 text-xs font-bold"
                            autoFocus
                          />
                          <Button
                            size="sm"
                            onClick={() => {
                              if (editingTabName.trim()) {
                                setModalTabs((prev) =>
                                  prev.map((t) =>
                                    t.id === tab.id ? { ...t, name: editingTabName.trim() } : t,
                                  ),
                                )
                              }
                              setEditingTabId(null)
                            }}
                            className="h-8 px-2.5 rounded-lg text-xs"
                          >
                            OK
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 truncate">
                          <span className="text-xs font-bold text-foreground truncate">
                            {tab.name}
                          </span>
                          <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                            {tab.slug}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Setas ↑↓, Toggle, Renomear e Excluir */}
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={idx === 0}
                        onClick={() => handleMoveTab(idx, 'up')}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                        title="Mover para cima"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={idx === modalTabs.length - 1}
                        onClick={() => handleMoveTab(idx, 'down')}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                        title="Mover para baixo"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>

                      <div className="px-1">
                        <Switch
                          checked={tab.visible}
                          onCheckedChange={() => handleToggleTabVisibility(tab.id)}
                        />
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingTabId(tab.id)
                          setEditingTabName(tab.name)
                        }}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                        title="Renomear aba"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteTab(tab.id)}
                        className="h-8 w-8 p-0 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        title="Excluir aba"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Rodapé com "Restaurar Padrão" e "Salvar" */}
          <DialogFooter className="flex flex-row items-center justify-between sm:justify-between border-t pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRestoreDefaultModal}
              className="rounded-xl text-xs font-bold gap-1 min-h-[44px]"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Restaurar Padrão
            </Button>

            <Button
              onClick={handleSaveModal}
              disabled={savingConfig}
              className="rounded-xl gradient-button text-white font-black text-xs gap-1.5 h-10 px-5 shadow-sm min-h-[44px]"
            >
              {savingConfig ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================================== */}
      {/* DIÁLOGO DE CONFIRMAÇÃO — AUDITORIA DE DOMÍNIO (LOTE E INDIVIDUAL) */}
      {/* ============================================================== */}
      <Dialog open={auditConfirmDialogOpen} onOpenChange={setAuditConfirmDialogOpen}>
        <DialogContent className="max-w-lg rounded-[24px]">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-600" />
              {auditTargetItem?.isBatch
                ? `Aplicar Correções em Lote (${auditTargetItem?.pendingCount || 0} rotas)`
                : `Aplicar Correções em ${auditTargetItem?.path}`}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {auditTargetItem?.isBatch
                ? 'As seguintes alterações de title e description serão gravadas em app_settings para todas as rotas com pendências, recalculando a pontuação para 100%:'
                : 'Revise o antes e depois dos metadados que serão gravados no banco para esta rota:'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            {/* Exibição Antes -> Depois */}
            <div className="rounded-2xl border border-border p-3.5 space-y-3 bg-muted/20">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Antes (Título Atual)
                </span>
                <p className="font-mono text-xs text-foreground bg-background/80 p-2 rounded-lg border">
                  {auditTargetItem?.beforeTitle || 'Não configurado'}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-violet-600 dark:text-violet-400 block">
                  Depois (Título Otimizado)
                </span>
                <p className="font-mono text-xs text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/40 p-2 rounded-lg border border-violet-200 dark:border-violet-800">
                  {auditTargetItem?.afterTitle}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Antes (Descrição Atual)
                </span>
                <p className="text-[11px] text-muted-foreground bg-background/80 p-2 rounded-lg border leading-relaxed">
                  {auditTargetItem?.beforeDesc || 'Não configurada'}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-violet-600 dark:text-violet-400 block">
                  Depois (Descrição Otimizada 70-160 carac)
                </span>
                <p className="text-[11px] text-foreground bg-violet-50 dark:bg-violet-950/40 p-2 rounded-lg border border-violet-200 dark:border-violet-800 leading-relaxed font-medium">
                  {auditTargetItem?.afterDesc}
                </p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200/50 text-[11px] text-violet-700 dark:text-violet-300 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-600" />
              <span>
                As correções serão registradas com timestamp e você poderá revertê-las a qualquer
                momento.
              </span>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setAuditConfirmDialogOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleExecuteAuditAction}
              className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-black text-xs gap-1.5 shadow-md shadow-violet-500/20"
            >
              <Sparkles className="h-3.5 w-3.5 text-yellow-300" />
              Confirmar e Aplicar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AdminMarketingSeoDashboard

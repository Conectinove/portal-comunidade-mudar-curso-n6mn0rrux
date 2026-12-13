import React, { useState, useEffect, useRef, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { usePortalLogo } from '@/hooks/usePortalLogo'
import { COLOR_THEMES, type ColorThemeKey } from '@/lib/accessibility'
import { isValidHexColor } from '@/lib/colorValidation'
import {
  getPortalConfig,
  savePortalConfig,
  DEFAULT_PORTAL_CONFIG,
  DEFAULT_PORTAL_PRINTED_MATERIALS,
  DEFAULT_ACCENT_COLOR,
  DEFAULT_MOBILE_NAV,
  MOBILE_NAV_STYLES,
  MOBILE_NAV_CANDIDATES,
  MOBILE_NAV_MAX_ITEMS,
  getBasePaletteState,
  type PortalGlobalConfig,
  type PortalLogoGalleryItem,
  type MobileNavStyle,
  type PortalMobileNavSubItem,
} from '@/services/portalConfigService'
import { MobileNavStyleThumb } from '@/components/navigation/MobileNav'
import { Moon, Sun } from 'lucide-react'
import { THEME_MODE_OPTIONS, type ThemeMode } from '@/contexts/ThemeContext'
import { applyPortalThemeMode } from '@/lib/portalDarkMode'
import { PortalLogoGalleryPanel } from '@/components/admin/PortalLogoGalleryPanel'
import { GoogleAdsSettingsCard } from '@/components/admin/GoogleAdsSettingsCard'
import { GoogleAnalyticsSettingsCard } from '@/components/admin/GoogleAnalyticsSettingsCard'
import { EmailMarketingSettingsCard } from '@/components/admin/EmailMarketingSettingsCard'
import { FacebookAdsSettingsCard } from '@/components/admin/FacebookAdsSettingsCard'
import {
  getEmailMarketingConfig,
  saveEmailMarketingConfig,
  type EmailMarketingConfig,
  DEFAULT_EMAIL_MARKETING_CONFIG,
} from '@/services/emailMarketingIntegrationService'
import {
  PRINTED_TEMPLATES,
  generateMaterialHtml,
  type PrintedMaterialTemplate,
  type PrintedMaterialData,
} from '@/lib/printedMaterialsEngine'
import { useAuth } from '@/contexts/AuthContext'
import { isMasterAdmin } from '@/lib/roles'
import {
  Palette,
  Sparkles,
  Sliders,
  Type,
  Eye,
  Download,
  Printer,
  FileText,
  RotateCcw,
  Check,
  Layout,
  Save,
  Image as ImageIcon,
  Compass,
  ArrowUp,
  ArrowDown,
  BarChart3,
  MessageSquare,
  Upload,
  GraduationCap,
  AlertTriangle,
  Loader2,
} from 'lucide-react'
import logoOficialMudarCurso from '@/assets/logo-m-mudarcurso-icone-roxo-2-5a6a9.png'

interface EdicaoAvancadaPortalModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: () => void
}

/** Card padrão dos painéis internos: ícone + título + descrição no topo */
const PanelCard: React.FC<{
  icon: React.ReactNode
  title: string
  description?: string
  badge?: React.ReactNode
  children: React.ReactNode
  className?: string
}> = ({ icon, title, description, badge, children, className }) => (
  <div className={`rounded-xl border bg-card p-4 space-y-3 ${className || ''}`}>
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 shrink-0 [&>svg]:h-4 [&>svg]:w-4 text-purple-600 dark:text-purple-400">
          {icon}
        </div>
        <div>
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{description}</p>
          )}
        </div>
      </div>
      {badge}
    </div>
    <div className="border-t pt-3">{children}</div>
  </div>
)

/** Par campo de cor: swatch (input color) + input hex com validação inline + contador opcional */
const ColorField: React.FC<{
  id: string
  label: string
  description?: string
  value: string
  fallback: string
  onChange: (hex: string) => void
  maxLength?: number
}> = ({ id, label, description, value, fallback, onChange, maxLength = 7 }) => {
  const trimmed = (value || '').trim()
  const invalid = trimmed.length > 0 && !isValidHexColor(trimmed)
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-semibold">
        {label}
      </Label>
      {description && <p className="text-[11px] text-muted-foreground">{description}</p>}
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          aria-label={`${label} — seletor visual`}
          value={isValidHexColor(trimmed) ? trimmed : fallback}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded border p-0 cursor-pointer bg-background shrink-0"
        />
        <Input
          id={id}
          value={trimmed}
          onChange={(e) => onChange(e.target.value)}
          placeholder={fallback}
          maxLength={maxLength}
          aria-invalid={invalid || undefined}
          className={`text-xs uppercase font-mono h-8 ${invalid ? 'border-destructive focus-visible:ring-destructive' : ''}`}
        />
      </div>
      <div className="min-h-[14px]">
        {invalid && (
          <p className="text-[11px] text-destructive flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Formato inválido — use #RGB ou #RRGGBB (ex:
            #6B03ED).
          </p>
        )}
      </div>
    </div>
  )
}

export const EdicaoAvancadaPortalModal: React.FC<EdicaoAvancadaPortalModalProps> = ({
  open,
  onOpenChange,
  onSaved,
}) => {
  const { toast } = useToast()
  const { user } = useAuth()
  const isMaster = isMasterAdmin(user)
  const { logo: currentPortalLogo, saveLogo: savePortalLogoGlobal } = usePortalLogo()

  const [activeTab, setActiveTab] = useState<
    | 'aparencia'
    | 'identidade'
    | 'logo'
    | 'forum'
    | 'navegacao'
    | 'secoes'
    | 'materiais'
    | 'analytics'
  >('aparencia')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Estado geral da configuração
  const [config, setConfig] = useState<PortalGlobalConfig>(DEFAULT_PORTAL_CONFIG)
  const [emailMarketingConfig, setEmailMarketingConfig] = useState<EmailMarketingConfig>(
    DEFAULT_EMAIL_MARKETING_CONFIG,
  )

  // Confirmação do Redefinir
  const [confirmResetOpen, setConfirmResetOpen] = useState(false)

  // Estado da aba Materiais Impressos
  const [selectedTemplateId, setSelectedTemplateId] =
    useState<PrintedMaterialTemplate['id']>('certificado')
  const [materialData, setMaterialData] = useState<PrintedMaterialData>(() => ({
    ...DEFAULT_PORTAL_PRINTED_MATERIALS,
    date: new Date().toLocaleDateString('pt-BR'),
  }))

  // Canvas / Logo preview ref
  const logoCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const [generatedLogoDataUrl, setGeneratedLogoDataUrl] = useState<string>('')

  const accentColor = config.appearance?.accentColor || DEFAULT_ACCENT_COLOR
  const paletteState = useMemo(() => getBasePaletteState(config), [config])

  // ===== Preview ao vivo: aplica no DOM a cada alteração (persistência só no Salvar) =====
  useEffect(() => {
    if (!open) return
    import('@/services/portalConfigService').then((m) => m.applyPortalConfigToDom(config))
  }, [config, open])

  // Carrega configuração salva
  useEffect(() => {
    if (!open) return
    let mounted = true
    setLoading(true)

    Promise.all([getPortalConfig(), getEmailMarketingConfig()])
      .then(([cfg, emCfg]) => {
        if (!mounted) return
        setConfig(cfg)
        setEmailMarketingConfig(emCfg)
        setMaterialData((prev) => {
          const saved = cfg.printed_materials || {}
          const hasSaved = Object.keys(saved).length > 0
          return {
            ...prev,
            ...saved,
            // Fallback: derivar dos dados de identidade quando nada foi salvo ainda
            schoolName: hasSaved
              ? saved.schoolName || prev.schoolName
              : cfg.identity?.portalName || prev.schoolName,
            contactPhone: hasSaved
              ? saved.contactPhone || prev.contactPhone
              : cfg.identity?.contactPhone || prev.contactPhone,
            contactEmail: hasSaved
              ? saved.contactEmail || prev.contactEmail
              : cfg.identity?.contactEmail || prev.contactEmail,
          }
        })
      })
      .catch((err) => console.warn('Erro ao carregar dados:', err))
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [open])

  const logoStudio = config.logoStudio || DEFAULT_PORTAL_CONFIG.logoStudio

  const drawLogoCanvas = () => {
    const canvas = logoCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = 480
    const height = 160
    canvas.width = width
    canvas.height = height

    // Limpa
    ctx.clearRect(0, 0, width, height)

    // Fundo
    if (logoStudio.shape !== 'none') {
      ctx.fillStyle = logoStudio.bgColor || '#0F0B1F'
      if (logoStudio.shape === 'circle') {
        ctx.beginPath()
        ctx.arc(80, 80, 54, 0, Math.PI * 2)
        ctx.fill()
      } else if (logoStudio.shape === 'square') {
        ctx.beginPath()
        ctx.roundRect(26, 26, 108, 108, 20)
        ctx.fill()
      } else if (logoStudio.shape === 'shield') {
        ctx.beginPath()
        ctx.moveTo(80, 24)
        ctx.lineTo(130, 48)
        ctx.lineTo(130, 96)
        ctx.quadraticCurveTo(80, 136, 80, 136)
        ctx.quadraticCurveTo(30, 96, 30, 96)
        ctx.lineTo(30, 48)
        ctx.closePath()
        ctx.fill()
      }
    }

    // Desenha o ícone / monograma
    const iconX = logoStudio.shape === 'none' ? 48 : 80
    const iconY = 80
    ctx.fillStyle = logoStudio.primaryColor || '#6B03ED'
    ctx.beginPath()
    ctx.arc(iconX, iconY, 24, 0, Math.PI * 2)
    ctx.fill()

    // Letra central no ícone (Monograma)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `bold 22px ${logoStudio.fontFamily || 'Poppins'}, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const initialLetter = (logoStudio.text?.trim()?.charAt(0) || 'M').toUpperCase()
    ctx.fillText(initialLetter, iconX, iconY + 1)

    // Texto Principal
    const textStartX = logoStudio.shape === 'none' ? 90 : 154
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = logoStudio.textColor || '#0F172A'
    ctx.font = `900 28px ${logoStudio.fontFamily || 'Poppins'}, sans-serif`
    ctx.fillText(logoStudio.text?.toUpperCase() || 'MUDARCURSO', textStartX, 75)

    // Destaque de cor no final ou subtítulo
    ctx.fillStyle = logoStudio.primaryColor || '#6B03ED'
    ctx.font = `bold 12px ${logoStudio.fontFamily || 'Poppins'}, sans-serif`
    ctx.fillText(logoStudio.subtitle?.toUpperCase() || 'COMUNIDADE & ENSINO', textStartX, 98)

    // Linha de acento decorativa
    ctx.fillStyle = logoStudio.primaryColor || '#6B03ED'
    ctx.fillRect(textStartX, 106, 60, 3)

    try {
      const dataUrl = canvas.toDataURL('image/png')
      setGeneratedLogoDataUrl(dataUrl)
    } catch (e) {
      console.warn('Erro ao gerar dataUrl:', e)
    }
  }

  useEffect(() => {
    drawLogoCanvas()
  }, [
    logoStudio.text,
    logoStudio.subtitle,
    logoStudio.shape,
    logoStudio.primaryColor,
    logoStudio.bgColor,
    logoStudio.textColor,
    logoStudio.fontFamily,
    logoStudio.iconType,
    activeTab,
  ])

  // Salvar tudo (inclui os dados do material impresso da aba Materiais)
  const handleSaveAll = async () => {
    if (accentColor && !isValidHexColor(accentColor)) {
      toast({
        title: 'Cor de destaque inválida',
        description: 'Corrija o campo de cor na aba Aparência antes de salvar.',
        variant: 'destructive',
      })
      setActiveTab('aparencia')
      return
    }
    setSaving(true)
    try {
      const [res, emRes] = await Promise.all([
        savePortalConfig({ ...config, printed_materials: { ...materialData } }),
        saveEmailMarketingConfig(emailMarketingConfig),
      ])
      if (res.success || emRes.success) {
        toast({
          title: 'Configurações do Portal Atualizadas!',
          description:
            res.persistedInCloud || emRes.persistedInCloud
              ? 'Alterações gravadas no banco de dados e aplicadas em tempo real a todos os usuários.'
              : 'Alterações aplicadas localmente neste navegador com sucesso.',
        })
        onSaved?.()
      } else {
        toast({
          title: 'Aviso ao salvar',
          description:
            'Houve uma instabilidade de rede, mas suas preferências foram salvas na sessão.',
          variant: 'destructive',
        })
      }
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar configurações',
        description: err?.message || 'Falha na gravação.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // Redefinir: volta ao padrão (com confirmação) e aplica na hora
  const handleResetConfirm = () => {
    const resetConfig: PortalGlobalConfig = {
      ...DEFAULT_PORTAL_CONFIG,
      appearance: { ...DEFAULT_PORTAL_CONFIG.appearance },
      updated_at: undefined,
    }
    setConfig(resetConfig)
    setMaterialData({
      ...DEFAULT_PORTAL_PRINTED_MATERIALS,
      date: new Date().toLocaleDateString('pt-BR'),
    })
    setConfirmResetOpen(false)
    import('@/services/portalConfigService').then((m) => m.applyPortalConfigToDom(resetConfig))
    toast({
      title: 'Valores Padrão Restaurados',
      description: 'Clique em Salvar para persistir o padrão do portal.',
    })
  }

  // Aplicar imediatamente (preview ao vivo persistido — usado pela prévia e pela paleta)
  const handleApplyNow = async () => {
    setSaving(true)
    try {
      const res = await savePortalConfig({ ...config, printed_materials: { ...materialData } })
      toast({
        title: 'Prévia aplicada no portal!',
        description: res.persistedInCloud
          ? 'Alterações gravadas no banco e visíveis para todos os usuários.'
          : 'Alterações visíveis neste navegador (falha de rede ao gravar no banco).',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao aplicar',
        description: err?.message || 'Falha ao gravar.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // Modo claro/escuro: aplica imediatamente no <html> e persiste em appearance.themeMode
  const handleThemeModeChange = async (mode: ThemeMode) => {
    setConfig((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, themeMode: mode },
    }))
    applyPortalThemeMode(mode)
    setSaving(true)
    try {
      await savePortalConfig({
        ...config,
        appearance: { ...config.appearance, themeMode: mode },
        printed_materials: { ...materialData },
      })
      toast({
        title: 'Modo de tema aplicado!',
        description:
          mode === 'dark'
            ? 'Portal em modo escuro para todos os usuários.'
            : mode === 'light'
              ? 'Portal em modo claro para todos os usuários.'
              : 'Portal segue a preferência clara/escura do sistema de cada usuário.',
      })
    } catch (err: any) {
      toast({
        title: 'Prévia aplicada — falha ao gravar',
        description: err?.message || 'O modo está ativo neste navegador, mas não foi gravado.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // Aplicar preset da Paleta Rápida: cor no input + aplicada no portal (e persistida)
  const handleQuickPalette = async (hex: string) => {
    setConfig((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, accentColor: hex },
    }))
    setSaving(true)
    try {
      await savePortalConfig({
        ...config,
        appearance: { ...config.appearance, accentColor: hex },
        printed_materials: { ...materialData },
      })
      toast({
        title: 'Paleta aplicada!',
        description: `Cor de destaque global alterada para ${hex} em todo o portal.`,
      })
    } catch (err: any) {
      toast({
        title: 'Prévia aplicada — falha ao gravar',
        description: err?.message || 'A cor está ativa neste navegador, mas não foi gravada.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // Selecionar Paleta Visual Base: marca e aplica imediatamente (persistida no Salvar ou aqui)
  const handleSelectBasePalette = async (themeKey: ColorThemeKey) => {
    setConfig((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, colorTheme: themeKey, basePalette: themeKey },
    }))
    setSaving(true)
    try {
      await savePortalConfig({
        ...config,
        appearance: { ...config.appearance, colorTheme: themeKey, basePalette: themeKey },
        printed_materials: { ...materialData },
      })
    } catch {
      // silencioso: o toast do save acontece no Salvar / aplicar geral
    } finally {
      setSaving(false)
    }
  }

  // Baixar Logo PNG
  const handleDownloadLogoPng = () => {
    if (!generatedLogoDataUrl) return
    const a = document.createElement('a')
    a.href = generatedLogoDataUrl
    a.download = `logo-${(logoStudio.text || 'portal').toLowerCase().replace(/\s+/g, '-')}.png`
    a.click()
    toast({
      title: 'Logo Baixada em PNG!',
      description: 'Arquivo pronto com fundo transparente / proporção ideal.',
    })
  }

  // Baixar Logo SVG
  const handleDownloadLogoSvg = () => {
    const initialLetter = (logoStudio.text?.trim()?.charAt(0) || 'M').toUpperCase()
    const svgContent = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 160" width="480" height="160">
  <defs>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=${logoStudio.fontFamily}:wght@700;900&amp;display=swap');
      .title { font-family: '${logoStudio.fontFamily}', sans-serif; font-weight: 900; font-size: 28px; fill: ${logoStudio.textColor}; }
      .sub { font-family: '${logoStudio.fontFamily}', sans-serif; font-weight: 700; font-size: 12px; fill: ${logoStudio.primaryColor}; letter-spacing: 1.5px; }
      .letter { font-family: '${logoStudio.fontFamily}', sans-serif; font-weight: 900; font-size: 24px; fill: #FFFFFF; }
    </style>
  </defs>
  ${logoStudio.shape === 'circle' ? `<circle cx="80" cy="80" r="54" fill="${logoStudio.bgColor}" />` : ''}
  ${logoStudio.shape === 'square' ? `<rect x="26" y="26" width="108" height="108" rx="20" fill="${logoStudio.bgColor}" />` : ''}
  <circle cx="80" cy="80" r="24" fill="${logoStudio.primaryColor}" />
  <text x="80" y="88" text-anchor="middle" class="letter">${initialLetter}</text>
  <text x="154" y="75" class="title">${(logoStudio.text || 'PORTAL').toUpperCase()}</text>
  <text x="154" y="98" class="sub">${(logoStudio.subtitle || 'COMUNIDADE & ENSINO').toUpperCase()}</text>
  <rect x="154" y="106" width="60" height="3" fill="${logoStudio.primaryColor}" rx="1.5" />
</svg>`.trim()

    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `logo-${(logoStudio.text || 'portal').toLowerCase().replace(/\s+/g, '-')}.svg`
    a.click()
    URL.revokeObjectURL(url)

    toast({
      title: 'Logo Baixada em SVG!',
      description: 'Vetor escalável de alta definição gerado com sucesso.',
    })
  }

  // Manipular upload de imagem de logo
  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Formato inválido',
        description: 'Por favor, selecione um arquivo de imagem (PNG, JPG, SVG ou WEBP).',
        variant: 'destructive',
      })
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      setConfig((prev) => ({
        ...prev,
        logoStudio: {
          ...prev.logoStudio,
          mode: 'custom_image',
          customImageUrl: result,
        },
      }))
      toast({
        title: 'Imagem Carregada!',
        description: 'Clique em "Aplicar no Portal" para definir como a logo ativa.',
      })
    }
    reader.readAsDataURL(file)
  }

  // Ativar/remover/upload na galeria de logos: persiste na hora
  // (portal_config + portal_logo_config global + favicon)
  const handleGalleryChange = async (
    gallery: PortalLogoGalleryItem[],
    activeLogoId: string | null,
  ) => {
    const active = gallery.find((l) => l.id === activeLogoId) || null
    const nextConfig: PortalGlobalConfig = {
      ...config,
      printed_materials: { ...materialData },
      logoStudio: {
        ...config.logoStudio,
        gallery,
        activeLogoId,
        // Logo ativo também vira a imagem de exibição do modo "custom_image"
        mode: active ? 'custom_image' : config.logoStudio.mode,
        customImageUrl: active ? active.url : config.logoStudio.customImageUrl,
      },
      identity: {
        ...config.identity,
        faviconUrl:
          config.logoStudio.syncFavicon && active ? active.url : config.identity?.faviconUrl,
      },
    }
    setConfig(nextConfig)

    setSaving(true)
    try {
      // Ativação (e não apenas remoção) atualiza também o canal global da logo
      if (active) {
        await savePortalLogoGlobal({
          url: active.url,
          alt: active.name || config.identity?.portalName || 'Logo Portal MudarCurso',
        })
      }
      await savePortalConfig(nextConfig)

      // Atualiza favicon na aba se configurado
      if (config.logoStudio.syncFavicon && active && typeof document !== 'undefined') {
        const existingFavicon = document.querySelector<HTMLLinkElement>("link[rel~='icon']")
        if (existingFavicon) {
          existingFavicon.href = active.url
        }
      }
    } catch (err: any) {
      toast({
        title: 'Erro ao atualizar a galeria de logos',
        description: err?.message || 'A logo está ativa na prévia, mas não foi gravada.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // Aplicar logo gerada ou imagem oficial no Portal
  const handleApplyLogoToPortal = async () => {
    const isCustomImage = logoStudio.mode === 'custom_image'
    const logoUrlToApply = isCustomImage
      ? logoStudio.customImageUrl || logoOficialMudarCurso
      : generatedLogoDataUrl

    if (!logoUrlToApply) {
      toast({
        title: 'Nenhuma logo selecionada',
        description: 'Envie uma imagem ou gere o monograma antes de aplicar.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      await savePortalLogoGlobal({
        url: logoUrlToApply,
        alt: logoStudio.text || 'Logo Portal MudarCurso',
      })

      const updatedConfig: PortalGlobalConfig = {
        ...config,
        printed_materials: { ...materialData },
        identity: {
          ...config.identity,
          faviconUrl: logoStudio.syncFavicon ? logoUrlToApply : config.identity?.faviconUrl,
        },
        logoStudio: {
          ...logoStudio,
          dataUrl: generatedLogoDataUrl,
          customImageUrl: isCustomImage ? logoUrlToApply : logoStudio.customImageUrl,
        },
      }
      setConfig(updatedConfig)
      await savePortalConfig(updatedConfig)

      // Atualiza favicon na aba se configurado
      if (logoStudio.syncFavicon && typeof document !== 'undefined') {
        const existingFavicon = document.querySelector<HTMLLinkElement>("link[rel~='icon']")
        if (existingFavicon) {
          existingFavicon.href = logoUrlToApply
        }
      }

      toast({
        title: 'Logo Oficial Aplicada com Sucesso!',
        description:
          'A logo da marca agora está aplicada no topo, rodapé, favicon e materiais em todo o portal.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao aplicar logo',
        description: err?.message || 'Falha ao salvar a nova logo.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // Reordenar itens de navegação
  const handleMoveNavItem = (index: number, direction: 'up' | 'down') => {
    const list = [...config.navigation]
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= list.length) return

    const temp = list[index]
    list[index] = list[targetIndex]
    list[targetIndex] = temp

    const reordered = list.map((item, idx) => ({ ...item, order: idx + 1 }))
    setConfig((prev) => ({ ...prev, navigation: reordered }))
  }

  const handleToggleNavItem = (id: string, visible: boolean) => {
    setConfig((prev) => ({
      ...prev,
      navigation: prev.navigation.map((it) => (it.id === id ? { ...it, visible } : it)),
    }))
  }

  const handleRenameNavItem = (id: string, label: string) => {
    setConfig((prev) => ({
      ...prev,
      navigation: prev.navigation.map((it) => (it.id === id ? { ...it, label } : it)),
    }))
  }

  const handleToggleSection = (id: string, visible: boolean) => {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, visible } : s)),
    }))
  }

  // ===== Menu mobile avançado (estilo + itens, persistidos em portal_config) =====
  const handleSetMobileNavStyle = (style: MobileNavStyle) => {
    setConfig((prev) => ({
      ...prev,
      mobileNavigation: { ...(prev.mobileNavigation ?? DEFAULT_MOBILE_NAV), style },
    }))
  }

  const handleToggleMobileNavItem = (path: string, on: boolean) => {
    setConfig((prev) => {
      const current = prev.mobileNavigation ?? DEFAULT_MOBILE_NAV
      if (!on) {
        return {
          ...prev,
          mobileNavigation: { ...current, paths: current.paths.filter((p) => p !== path) },
        }
      }
      if (current.paths.includes(path) || current.paths.length >= MOBILE_NAV_MAX_ITEMS) return prev
      return { ...prev, mobileNavigation: { ...current, paths: [...current.paths, path] } }
    })
  }

  // Submenus hierárquicos MDS 1.1: por path do item pai, gravados em
  // config.mobileNavigation.submenus — normalizados no load (sobrevive a F5).
  const handleSetNavSubmenu = (parentPath: string, subitems: PortalMobileNavSubItem[]) => {
    setConfig((prev) => {
      const current = prev.mobileNavigation ?? DEFAULT_MOBILE_NAV
      const submenus = { ...(current.submenus ?? {}) }
      if (subitems.length > 0) submenus[parentPath] = subitems
      else delete submenus[parentPath]
      return { ...prev, mobileNavigation: { ...current, submenus } }
    })
  }

  const handleMoveNavSubmenu = (parentPath: string, index: number, delta: number) => {
    setConfig((prev) => {
      const current = prev.mobileNavigation ?? DEFAULT_MOBILE_NAV
      const list = [...(current.submenus?.[parentPath] ?? [])]
      const target = index + delta
      if (target < 0 || target >= list.length) return prev
      ;[list[index], list[target]] = [list[target], list[index]]
      return {
        ...prev,
        mobileNavigation: { ...current, submenus: { ...current.submenus, [parentPath]: list } },
      }
    })
  }

  // Impressão isolada de material
  const handlePrintMaterial = () => {
    const logoToUse = generatedLogoDataUrl || currentPortalLogo?.url || ''
    const html = generateMaterialHtml(selectedTemplateId, materialData, config, logoToUse)

    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      toast({
        title: 'Bloqueador de Pop-up Detectado',
        description:
          'Por favor, autorize pop-ups neste navegador para abrir a janela de impressão.',
        variant: 'destructive',
      })
      return
    }

    printWindow.document.open()
    printWindow.document.write(html)
    printWindow.document.close()

    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.focus()
        printWindow.print()
      }, 350)
    }
  }

  // Download do HTML do material
  const handleDownloadMaterialHtml = () => {
    const logoToUse = generatedLogoDataUrl || currentPortalLogo?.url || ''
    const html = generateMaterialHtml(selectedTemplateId, materialData, config, logoToUse)
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `material-${selectedTemplateId}-${new Date().toISOString().slice(0, 10)}.html`
    a.click()
    URL.revokeObjectURL(url)

    toast({
      title: 'HTML do Material Baixado!',
      description:
        'Arquivo independente pronto para abrir em qualquer navegador ou enviar para gráfica.',
    })
  }

  const PALETTES_SUGGESTIONS = [
    { name: 'Padrão Violeta', hex: '#6B03ED' },
    { name: 'Púrpura Neon', hex: '#9333EA' },
    { name: 'Índigo Moderno', hex: '#4F46E5' },
    { name: 'Azul Conecta', hex: '#0284C7' },
    { name: 'Esmeralda', hex: '#059669' },
    { name: 'Âmbar Dourado', hex: '#D97706' },
    { name: 'Rosa Vibrante', hex: '#DB2777' },
    { name: 'Grafite Escuro', hex: '#0F172A' },
  ]

  const visibleTabs: Array<{ value: typeof activeTab; label: string; icon: React.ReactNode }> = [
    { value: 'aparencia', label: 'Aparência', icon: <Palette className="w-3.5 h-3.5" /> },
    { value: 'identidade', label: 'Identidade', icon: <Type className="w-3.5 h-3.5" /> },
    { value: 'logo', label: 'Logo', icon: <ImageIcon className="w-3.5 h-3.5" /> },
    { value: 'forum', label: 'Fórum', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { value: 'navegacao', label: 'Navegação', icon: <Compass className="w-3.5 h-3.5" /> },
    { value: 'secoes', label: 'Seções', icon: <Layout className="w-3.5 h-3.5" /> },
    ...(isMaster
      ? [
          {
            value: 'analytics' as const,
            label: 'Analytics',
            icon: <BarChart3 className="w-3.5 h-3.5" />,
          },
        ]
      : []),
    { value: 'materiais', label: 'Materiais', icon: <Printer className="w-3.5 h-3.5" /> },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-0 gap-0 overflow-hidden bg-background">
        <DialogHeader className="p-6 pb-4 border-b bg-muted/30">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                <Sliders className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-xl font-bold flex items-center gap-2 flex-wrap">
                  Edição Avançada do Portal
                  <Badge
                    variant="outline"
                    className="border-purple-500/30 text-purple-600 bg-purple-500/10 text-xs"
                  >
                    {isMaster ? 'Admin Master' : 'Perfil Administrativo'}
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Personalização global de aparência, identidade oficial, estúdio de logos,
                  navegação e materiais impressos.
                </DialogDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmResetOpen(true)}
                disabled={saving}
                className="text-xs h-8"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1" />
                Redefinir
              </Button>
              <Button
                size="sm"
                onClick={handleSaveAll}
                disabled={saving}
                className="text-xs h-8 text-white font-semibold shadow-sm"
                style={{ backgroundColor: accentColor }}
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5 mr-1" />
                )}
                {saving ? 'Gravando...' : 'Salvar Alterações'}
              </Button>
            </div>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as any)}
            className="w-full mt-4"
          >
            {/* Mobile (<768px): scroll horizontal; Desktop: grade completa */}
            <div className="overflow-x-auto -mx-1 px-1 pb-1 md:overflow-visible md:mx-0 md:px-0">
              <TabsList className="inline-flex md:grid md:grid-cols-8 h-auto gap-1 bg-muted/60 p-1 w-max md:w-full">
                {visibleTabs.map((tab) => (
                  <TabsTrigger
                    key={tab.value}
                    value={tab.value}
                    className="text-xs gap-1.5 py-1.5 whitespace-nowrap"
                  >
                    {tab.icon}
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </Tabs>
        </DialogHeader>

        {/* Conteúdo rolável */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" /> Carregando configuração do portal...
            </div>
          )}

          {!loading && activeTab === 'aparencia' && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              <div className="rounded-xl border p-4 bg-muted/20 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold flex items-center gap-2">
                      <Palette className="w-4 h-4 text-purple-600" />
                      Cor de Destaque Global do Portal
                    </h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Define a cor mestra aplicada em botões principais, destaques, bordas ativas e
                      temas (padrão {DEFAULT_ACCENT_COLOR}).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Cor de destaque global — seletor visual"
                      value={isValidHexColor(accentColor) ? accentColor : DEFAULT_ACCENT_COLOR}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          appearance: { ...prev.appearance, accentColor: e.target.value },
                        }))
                      }
                      className="w-10 h-10 rounded-lg cursor-pointer border p-0.5 bg-background shadow-xs"
                    />
                    <Input
                      aria-label="Cor de destaque global (hex)"
                      value={accentColor}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          appearance: { ...prev.appearance, accentColor: e.target.value },
                        }))
                      }
                      aria-invalid={
                        (accentColor.trim().length > 0 && !isValidHexColor(accentColor)) ||
                        undefined
                      }
                      className={`w-28 text-xs font-mono uppercase ${
                        accentColor.trim().length > 0 && !isValidHexColor(accentColor)
                          ? 'border-destructive focus-visible:ring-destructive'
                          : ''
                      }`}
                    />
                  </div>
                </div>
                {accentColor.trim().length > 0 && !isValidHexColor(accentColor) && (
                  <p className="text-[11px] text-destructive flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Formato inválido — use #RGB ou #RRGGBB
                    (ex: {DEFAULT_ACCENT_COLOR}). O Salvar bloqueia cores inválidas.
                  </p>
                )}

                <div>
                  <Label className="text-xs text-muted-foreground block mb-2">
                    Paleta Rápida da Marca
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {PALETTES_SUGGESTIONS.map((item) => {
                      const isSelected = accentColor.trim().toLowerCase() === item.hex.toLowerCase()
                      return (
                        <button
                          key={item.hex}
                          type="button"
                          onClick={() => void handleQuickPalette(item.hex)}
                          aria-pressed={isSelected}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                            isSelected
                              ? 'ring-2 ring-purple-600 ring-offset-1 border-transparent shadow-xs'
                              : 'hover:bg-muted/80'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 border"
                            style={{ backgroundColor: item.hex }}
                          />
                          <span>{item.name}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Prévia ao vivo com a cor vigente */}
                <div className="pt-3 border-t">
                  <Label className="text-xs font-semibold block mb-2">
                    Prévia ao vivo (aplicada em tempo real)
                  </Label>
                  <div className="rounded-xl border bg-background p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1 space-y-2">
                      <div
                        className="h-2 rounded-full w-full"
                        style={{
                          background: `linear-gradient(90deg, ${isValidHexColor(accentColor) ? accentColor : DEFAULT_ACCENT_COLOR}, transparent)`,
                        }}
                      />
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Assim que uma opção é alterada aqui, o portal inteiro reflete a mudança na
                        hora. Clique em <strong>Salvar Alterações</strong> (ou em um preset da
                        paleta) para gravar a mudança no banco e mantê-la após recarregar.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        className="text-xs text-white pointer-events-none"
                        style={{ backgroundColor: accentColor }}
                        tabIndex={-1}
                        aria-hidden="true"
                      >
                        Botão Principal
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs pointer-events-none"
                        style={{
                          borderColor: accentColor,
                          color: accentColor,
                        }}
                        tabIndex={-1}
                        aria-hidden="true"
                      >
                        Destaque
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border p-4 bg-muted/20 space-y-3">
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    Paleta Visual Base (Acessibilidade & Estilo)
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Selecione o esquema cromático adotado para os componentes base da comunidade. A
                    escolha é aplicada e persistida no portal.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(Object.keys(COLOR_THEMES) as ColorThemeKey[]).map((themeKey) => {
                    const t = COLOR_THEMES[themeKey]
                    const isSelected = paletteState.colorTheme === themeKey
                    return (
                      <button
                        key={themeKey}
                        type="button"
                        onClick={() => void handleSelectBasePalette(themeKey)}
                        aria-pressed={isSelected}
                        className={`text-left p-2.5 rounded-xl border transition-all ${
                          isSelected
                            ? 'border-purple-600 bg-purple-500/10 ring-1 ring-purple-600'
                            : 'hover:bg-muted/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="text-xs font-bold text-foreground">{t.label}</div>
                          <span
                            className="w-3.5 h-3.5 rounded-full border shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${t.accentFrom}, ${t.accentTo})`,
                            }}
                            aria-hidden="true"
                          />
                        </div>
                        <div className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5">
                          {t.description}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="rounded-xl border p-4 bg-muted/20 space-y-3">
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <Moon className="w-4 h-4 text-indigo-600" />
                    Modo Claro / Escuro do Portal
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Escolha como o portal alterna entre tema claro e escuro. O tema do usuário
                    (preferência individual) continua respeitado quando o modo é "Sistema".
                  </p>
                </div>
                <div
                  className="grid grid-cols-3 gap-2.5"
                  role="group"
                  aria-label="Modo de tema do portal"
                >
                  {THEME_MODE_OPTIONS.map((opt) => {
                    const currentMode = config.appearance?.themeMode || 'light'
                    const isSelected = currentMode === opt.mode
                    const modeDesc =
                      opt.mode === 'dark'
                        ? 'Portal inteiro em tema escuro.'
                        : opt.mode === 'light'
                          ? 'Portal inteiro em tema claro.'
                          : 'Segue o claro/escuro do aparelho de cada usuário.'
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        onClick={() => void handleThemeModeChange(opt.mode)}
                        aria-pressed={isSelected}
                        className={`text-left p-2.5 rounded-xl border transition-all ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-500/10 ring-1 ring-indigo-600'
                            : 'hover:bg-muted/60'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          {opt.mode === 'dark' ? (
                            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <div className="text-xs font-bold">{opt.label}</div>
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">{modeDesc}</div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="rounded-xl border p-4 bg-muted/20 space-y-3">
                <div>
                  <h4 className="text-sm font-semibold">
                    Estilo de Apresentação dos Banners / Hero
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Forma visual como o topo do portal é renderizado para os alunos.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'padrao',
                      label: 'Padrão Oficial',
                      desc: 'Gradiente suave com iluminação roxo-neon e cards flutuantes',
                    },
                    {
                      id: 'gradiente',
                      label: 'Vibrante Gradiente',
                      desc: 'Cores quentes com alta presença visual para lançamentos',
                    },
                    {
                      id: 'minimalista',
                      label: 'Minimalista Clean',
                      desc: 'Fundo neutro e foco total no conteúdo e aulas',
                    },
                  ].map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          appearance: { ...prev.appearance, heroStyle: style.id as any },
                        }))
                      }
                      className={`text-left p-3 rounded-xl border transition-all ${
                        (config.appearance?.heroStyle || 'padrao') === style.id
                          ? 'border-purple-600 bg-purple-500/10 ring-1 ring-purple-600'
                          : 'hover:bg-muted/60'
                      }`}
                    >
                      <div className="text-xs font-bold">{style.label}</div>
                      <div className="text-[11px] text-muted-foreground mt-1">{style.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!loading && activeTab === 'identidade' && (
            <div className="space-y-4 animate-in fade-in-50 duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="id-portal-name" className="text-xs font-semibold">
                    Nome de Exibição do Portal
                  </Label>
                  <Input
                    id="id-portal-name"
                    value={config.identity?.portalName || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        identity: { ...prev.identity, portalName: e.target.value },
                      }))
                    }
                    maxLength={60}
                    placeholder="MudarCurso"
                  />
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-muted-foreground">
                      Aparece no título de páginas, no topo de navegação e em comunicados.
                    </p>
                    <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                      {(config.identity?.portalName || '').length}/60
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="id-portal-tagline" className="text-xs font-semibold">
                    Slogan Oficial (Tagline)
                  </Label>
                  <Input
                    id="id-portal-tagline"
                    value={config.identity?.tagline || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        identity: {
                          ...prev.identity,
                          tagline: e.target.value,
                          taglineUpper: e.target.value.toUpperCase(),
                        },
                      }))
                    }
                    maxLength={120}
                    placeholder="Descubra maneiras criativas de gerar renda."
                  />
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-muted-foreground">
                      Exibido abaixo da logo e em cards de apresentação.
                    </p>
                    <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                      {(config.identity?.tagline || '').length}/120
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="id-portal-footer" className="text-xs font-semibold">
                  Texto do Rodapé Oficial
                </Label>
                <Textarea
                  id="id-portal-footer"
                  value={config.identity?.footerText || ''}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      identity: { ...prev.identity, footerText: e.target.value },
                    }))
                  }
                  rows={2}
                  maxLength={300}
                  placeholder="Portal MudarCurso · Educação que transforma e gera resultados práticos."
                />
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-muted-foreground">
                    Aparece em todas as páginas, abaixo da navegação principal.
                  </p>
                  <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                    {(config.identity?.footerText || '').length}/300
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="id-portal-email" className="text-xs font-semibold">
                    E-mail de Suporte / Contato
                  </Label>
                  <Input
                    id="id-portal-email"
                    type="email"
                    autoComplete="off"
                    value={config.identity?.contactEmail || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        identity: { ...prev.identity, contactEmail: e.target.value },
                      }))
                    }
                    placeholder="oi@mudarcurso.com.br"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="id-portal-phone" className="text-xs font-semibold">
                    Telefone / WhatsApp Oficial
                  </Label>
                  <Input
                    id="id-portal-phone"
                    type="tel"
                    autoComplete="off"
                    value={config.identity?.contactPhone || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        identity: { ...prev.identity, contactPhone: e.target.value },
                      }))
                    }
                    placeholder="(11) 98765-4321"
                  />
                </div>
              </div>
            </div>
          )}

          {!loading && activeTab === 'logo' && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              {/* Seletor de modo da logo: Imagem Oficial vs Monograma */}
              <div className="flex flex-col sm:flex-row items-center justify-between p-3.5 rounded-xl border bg-gradient-to-r from-purple-500/10 via-pink-500/5 to-transparent gap-3">
                <div>
                  <div className="text-xs font-bold text-foreground flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-purple-600" />
                    Modo de Exibição da Logo do Portal
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    Escolha entre usar a imagem oficial da marca MudarCurso ou o monograma
                    tipográfico gerado no estúdio.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={logoStudio.mode === 'custom_image' ? 'default' : 'outline'}
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        logoStudio: {
                          ...prev.logoStudio,
                          mode: 'custom_image',
                          customImageUrl: prev.logoStudio.customImageUrl || logoOficialMudarCurso,
                        },
                      }))
                    }
                    className="text-xs h-8"
                  >
                    Imagem da Marca (Upload/Oficial)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={logoStudio.mode !== 'custom_image' ? 'default' : 'outline'}
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        logoStudio: { ...prev.logoStudio, mode: 'monogram' },
                      }))
                    }
                    className="text-xs h-8"
                  >
                    Monograma Inteligente
                  </Button>
                </div>
              </div>

              {/* Galeria de múltiplos logos (persistida em portal_config.logoStudio.gallery) */}
              <PortalLogoGalleryPanel
                gallery={logoStudio.gallery || []}
                activeLogoId={logoStudio.activeLogoId || null}
                disabled={saving}
                onChange={handleGalleryChange}
              />

              {/* Se estiver no modo Imagem Oficial */}
              {logoStudio.mode === 'custom_image' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-4">
                    <PanelCard
                      icon={<ImageIcon />}
                      title="Logo Oficial da Marca (M Roxo + Ícone)"
                      description={
                        <>
                          A logo oficial da MudarCurso com o &ldquo;M&rdquo; roxo e o selo de
                          comunidade foi pré-carregada. Você também pode enviar outra versão (PNG
                          transparente, SVG, etc.).
                        </>
                      }
                      badge={
                        <Badge
                          variant="outline"
                          className="text-[10px] text-purple-600 border-purple-300"
                        >
                          Disponível
                        </Badge>
                      }
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              logoStudio: {
                                ...prev.logoStudio,
                                customImageUrl: logoOficialMudarCurso,
                              },
                            }))
                          }
                          className="text-xs"
                        >
                          Restaurar Imagem Oficial MudarCurso
                        </Button>
                        <label className="cursor-pointer">
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleLogoFileUpload}
                          />
                          <span className="inline-flex items-center justify-center rounded-md text-xs font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-8 px-3">
                            <Upload className="w-3.5 h-3.5 mr-1.5" /> Fazer Upload de Imagem
                          </span>
                        </label>
                      </div>
                    </PanelCard>

                    <PanelCard
                      icon={<ImageIcon />}
                      title="Favicon da Aba do Navegador"
                      description="Sincroniza automaticamente o ícone da aba do navegador com a logo da marca configurada."
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {(logoStudio.syncFavicon ?? true) ? 'Ativado' : 'Desativado'}
                        </span>
                        <Switch
                          checked={logoStudio.syncFavicon ?? true}
                          onCheckedChange={(checked) =>
                            setConfig((prev) => ({
                              ...prev,
                              logoStudio: { ...prev.logoStudio, syncFavicon: checked },
                            }))
                          }
                        />
                      </div>
                    </PanelCard>
                  </div>

                  <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border p-4 bg-muted/20">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-xs font-bold flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-purple-600" />
                          Preview da Imagem da Marca
                        </Label>
                        <Badge variant="outline" className="text-[10px]">
                          Ativa
                        </Badge>
                      </div>

                      <div className="p-6 rounded-xl border bg-white dark:bg-zinc-950 flex items-center justify-center min-h-[160px] shadow-inner">
                        <img
                          src={logoStudio.customImageUrl || logoOficialMudarCurso}
                          alt="Logo MudarCurso Preview"
                          width={96}
                          height={96}
                          className="max-h-24 w-auto object-contain drop-shadow-md rounded-xl"
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-2 text-center">
                        Esta imagem será utilizada no cabeçalho, rodapé e em todo o portal.
                      </p>
                    </div>

                    <div className="space-y-2 mt-4 pt-3 border-t">
                      <Button
                        onClick={handleApplyLogoToPortal}
                        disabled={saving}
                        className="w-full text-xs font-semibold text-white shadow-xs"
                        style={{ backgroundColor: accentColor }}
                      >
                        <Check className="w-3.5 h-3.5 mr-1.5" />
                        Aplicar Imagem no Portal (Topo & Rodapé)
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Modo Monograma Inteligente */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="logo-text" className="text-xs font-semibold">
                          Texto da Marca
                        </Label>
                        <Input
                          id="logo-text"
                          value={logoStudio.text || ''}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              logoStudio: { ...prev.logoStudio, text: e.target.value },
                            }))
                          }
                          maxLength={24}
                          placeholder="MUDARCURSO"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="logo-subtitle" className="text-xs font-semibold">
                          Subtítulo / Legenda
                        </Label>
                        <Input
                          id="logo-subtitle"
                          value={logoStudio.subtitle || ''}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              logoStudio: { ...prev.logoStudio, subtitle: e.target.value },
                            }))
                          }
                          maxLength={40}
                          placeholder="Comunidade Oficial"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Forma do Emblema / Monograma</Label>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { id: 'circle', label: 'Círculo' },
                          { id: 'square', label: 'Quadrado' },
                          { id: 'shield', label: 'Escudo' },
                          { id: 'none', label: 'Sem Forma' },
                        ].map((shape) => (
                          <button
                            key={shape.id}
                            type="button"
                            onClick={() =>
                              setConfig((prev) => ({
                                ...prev,
                                logoStudio: { ...prev.logoStudio, shape: shape.id as any },
                              }))
                            }
                            className={`py-2 px-3 rounded-lg border text-xs font-medium text-center transition-all ${
                              logoStudio.shape === shape.id
                                ? 'border-purple-600 bg-purple-500/10 ring-1 ring-purple-600 font-bold'
                                : 'hover:bg-muted/60'
                            }`}
                          >
                            {shape.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <ColorField
                        id="logo-primary-color"
                        label="Cor de Destaque"
                        value={logoStudio.primaryColor || ''}
                        fallback="#6B03ED"
                        onChange={(hex) =>
                          setConfig((prev) => ({
                            ...prev,
                            logoStudio: { ...prev.logoStudio, primaryColor: hex },
                          }))
                        }
                      />
                      <ColorField
                        id="logo-bg-color"
                        label="Fundo do Emblema"
                        value={logoStudio.bgColor || ''}
                        fallback="#0F0B1F"
                        onChange={(hex) =>
                          setConfig((prev) => ({
                            ...prev,
                            logoStudio: { ...prev.logoStudio, bgColor: hex },
                          }))
                        }
                      />
                      <ColorField
                        id="logo-text-color"
                        label="Cor do Texto"
                        value={logoStudio.textColor || ''}
                        fallback="#0F172A"
                        onChange={(hex) =>
                          setConfig((prev) => ({
                            ...prev,
                            logoStudio: { ...prev.logoStudio, textColor: hex },
                          }))
                        }
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Tipografia Oficial</Label>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {(['Poppins', 'Inter', 'Lato', 'Montserrat', 'Quicksand'] as const).map(
                          (font) => (
                            <button
                              key={font}
                              type="button"
                              onClick={() =>
                                setConfig((prev) => ({
                                  ...prev,
                                  logoStudio: { ...prev.logoStudio, fontFamily: font },
                                }))
                              }
                              className={`py-1.5 px-2 rounded-lg border text-xs text-center transition-all ${
                                logoStudio.fontFamily === font
                                  ? 'border-purple-600 bg-purple-500/10 ring-1 ring-purple-600 font-bold'
                                  : 'hover:bg-muted/60'
                              }`}
                              style={{ fontFamily: font }}
                            >
                              {font}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border p-4 bg-muted/20">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-xs font-bold flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-purple-600" />
                          Preview da Marca Gerada
                        </Label>
                        <Badge variant="outline" className="text-[10px]">
                          Canvas 480x160
                        </Badge>
                      </div>

                      <div className="p-4 rounded-xl border bg-white dark:bg-zinc-950 flex items-center justify-center min-h-[140px] shadow-inner">
                        <canvas
                          ref={logoCanvasRef}
                          className="max-w-full h-auto object-contain drop-shadow-xs"
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-2 text-center">
                        Monograma inteligente vetorial gerado a partir da primeira letra do nome.
                      </p>
                    </div>

                    <div className="space-y-2 mt-4 pt-3 border-t">
                      <Button
                        onClick={handleApplyLogoToPortal}
                        disabled={saving}
                        className="w-full text-xs font-semibold text-white shadow-xs"
                        style={{ backgroundColor: accentColor }}
                      >
                        <Check className="w-3.5 h-3.5 mr-1.5" />
                        Aplicar no Portal (Topo & Rodapé)
                      </Button>

                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleDownloadLogoPng}
                          className="text-xs"
                        >
                          <Download className="w-3.5 h-3.5 mr-1" />
                          Baixar PNG
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleDownloadLogoSvg}
                          className="text-xs"
                        >
                          <Download className="w-3.5 h-3.5 mr-1" />
                          Baixar SVG
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {!loading && activeTab === 'forum' && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              <div className="rounded-xl border p-5 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-semibold flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-purple-600" />
                      Personalização Visual do Fórum
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      Defina o estilo visual da página do fórum (/comunidade/forum): cor de
                      destaque, layout dos cards de tópicos, textos do banner e visibilidade de
                      contadores.
                    </p>
                  </div>
                  <Badge variant="outline" className="text-xs bg-background">
                    Tema Oficial
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t">
                  <div className="space-y-1.5">
                    <Label htmlFor="forum-banner-title" className="text-xs font-semibold">
                      Título do Banner do Fórum
                    </Label>
                    <Input
                      id="forum-banner-title"
                      value={config.forum?.bannerTitle || ''}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          forum: {
                            ...prev.forum!,
                            bannerTitle: e.target.value,
                          },
                        }))
                      }
                      maxLength={80}
                      placeholder="Fórum da Comunidade"
                    />
                    <span className="text-[10px] text-muted-foreground block text-right">
                      {(config.forum?.bannerTitle || '').length}/80
                    </span>
                  </div>

                  <ColorField
                    id="forum-accent-color"
                    label="Cor de Destaque do Fórum"
                    description="Botões e bordas específicas do fórum (independente da cor global)."
                    value={config.forum?.accentColor || ''}
                    fallback="#6B03ED"
                    onChange={(hex) =>
                      setConfig((prev) => ({
                        ...prev,
                        forum: {
                          ...prev.forum!,
                          accentColor: hex,
                        },
                      }))
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="forum-banner-subtitle" className="text-xs font-semibold">
                    Subtítulo / Mensagem do Fórum
                  </Label>
                  <Textarea
                    id="forum-banner-subtitle"
                    value={config.forum?.bannerSubtitle || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        forum: {
                          ...prev.forum!,
                          bannerSubtitle: e.target.value,
                        },
                      }))
                    }
                    rows={2}
                    maxLength={200}
                    placeholder="Tire dúvidas das aulas, compartilhe insights e fortaleça sua rede de contatos."
                  />
                  <span className="text-[10px] text-muted-foreground block text-right">
                    {(config.forum?.bannerSubtitle || '').length}/200
                  </span>
                </div>

                <div className="space-y-2 pt-2 border-t">
                  <Label className="text-xs font-semibold">Estilo dos Cards de Tópico</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          forum: {
                            ...prev.forum!,
                            cardStyle: 'padrao',
                          },
                        }))
                      }
                      className={`p-3 rounded-xl border text-left text-xs transition-all ${
                        config.forum?.cardStyle !== 'compacto'
                          ? 'border-purple-600 bg-purple-500/10 ring-1 ring-purple-600'
                          : 'hover:bg-muted/60'
                      }`}
                    >
                      <div className="font-bold text-foreground">Padrão Confortável</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        Card com espaçamento generoso, preview de texto e autor em destaque.
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          forum: {
                            ...prev.forum!,
                            cardStyle: 'compacto',
                          },
                        }))
                      }
                      className={`p-3 rounded-xl border text-left text-xs transition-all ${
                        config.forum?.cardStyle === 'compacto'
                          ? 'border-purple-600 bg-purple-500/10 ring-1 ring-purple-600'
                          : 'hover:bg-muted/60'
                      }`}
                    >
                      <div className="font-bold text-foreground">Compacto Otimizado</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        Maior densidade de tópicos por tela, ideal para leitura rápida de dúvidas.
                      </div>
                    </button>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t">
                  <Label className="text-xs font-semibold">Elementos Visíveis nos Tópicos</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="flex items-center justify-between p-2.5 rounded-lg border bg-card">
                      <span className="text-xs">Contagem de Curtidas</span>
                      <Switch
                        checked={config.forum?.showLikesCount ?? true}
                        onCheckedChange={(checked) =>
                          setConfig((prev) => ({
                            ...prev,
                            forum: { ...prev.forum!, showLikesCount: checked },
                          }))
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg border bg-card">
                      <span className="text-xs">Contagem de Visualizações</span>
                      <Switch
                        checked={config.forum?.showViewsCount ?? true}
                        onCheckedChange={(checked) =>
                          setConfig((prev) => ({
                            ...prev,
                            forum: { ...prev.forum!, showViewsCount: checked },
                          }))
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg border bg-card">
                      <span className="text-xs">Contagem de Respostas</span>
                      <Switch
                        checked={config.forum?.showRepliesCount ?? true}
                        onCheckedChange={(checked) =>
                          setConfig((prev) => ({
                            ...prev,
                            forum: { ...prev.forum!, showRepliesCount: checked },
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!loading && activeTab === 'navegacao' && (
            <div className="space-y-4 animate-in fade-in-50 duration-200">
              <div className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-3 text-xs text-blue-700 dark:text-blue-300">
                Configure os itens principais do menu da comunidade. Você pode renomear, ocultar ou
                reordenar as abas. As permissões por papel de usuário configuradas em comunidade
                continuam sendo respeitadas.
              </div>

              <div className="space-y-2">
                {/* ===== Estilo do menu mobile (<640px) — referência GoodBarber ===== */}
                <div className="rounded-xl border bg-card p-3.5 space-y-3">
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      Estilo do menu mobile
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      Como a barra inferior aparece em telas menores que 640px.
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {MOBILE_NAV_STYLES.map((style) => {
                      const active = (config.mobileNavigation?.style ?? 'simples') === style
                      return (
                        <button
                          key={style}
                          type="button"
                          onClick={() => handleSetMobileNavStyle(style)}
                          aria-pressed={active}
                          className={`rounded-xl border p-2 text-left transition-all focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none ${
                            active
                              ? 'border-violet-500 ring-2 ring-violet-500/30 bg-violet-50 dark:bg-violet-900/20'
                              : 'border-violet-100 dark:border-violet-800 hover:bg-muted/30'
                          }`}
                        >
                          <MobileNavStyleThumb style={style} />
                          <span className="mt-1.5 flex items-center gap-1.5">
                            {active && <Check className="h-3.5 w-3.5 text-violet-600" />}
                            <span className="text-xs font-bold capitalize">
                              {style === 'flutuante'
                                ? 'Flutuante'
                                : style === 'lateral'
                                  ? 'Lateral (gaveta)'
                                  : 'Simples (barra fixa)'}
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      Itens da barra mobile
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      Até {MOBILE_NAV_MAX_ITEMS} itens na barra inferior; o restante fica na gaveta
                      de navegação.
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {MOBILE_NAV_CANDIDATES.map((candidate) => {
                      const paths = config.mobileNavigation?.paths ?? DEFAULT_MOBILE_NAV.paths
                      const checked = paths.includes(candidate.path)
                      const disabled = !checked && paths.length >= MOBILE_NAV_MAX_ITEMS
                      return (
                        <div
                          key={candidate.path}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl border bg-card"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-foreground truncate">
                              {candidate.label}
                            </div>
                            <code className="text-[10px] text-muted-foreground">
                              {candidate.path}
                            </code>
                          </div>
                          <Switch
                            checked={checked}
                            disabled={disabled}
                            aria-label={`Exibir ${candidate.label} no menu mobile`}
                            onCheckedChange={(checked) =>
                              handleToggleMobileNavItem(candidate.path, checked)
                            }
                          />
                        </div>
                      )
                    })}
                  </div>
                  {/* ===== Submenus hierárquicos MDS 1.1 (gaveta/lateral) ===== */}
                  <NavSubmenuEditor
                    paths={config.mobileNavigation?.paths ?? DEFAULT_MOBILE_NAV.paths}
                    submenus={config.mobileNavigation?.submenus ?? {}}
                    onSetSubitems={handleSetNavSubmenu}
                    onMove={handleMoveNavSubmenu}
                  />
                </div>

                {config.navigation.map((item, index) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 rounded-xl border bg-card hover:bg-muted/20 transition-all gap-3"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Badge
                        variant="outline"
                        className="w-6 h-6 p-0 flex items-center justify-center text-xs shrink-0"
                      >
                        {index + 1}
                      </Badge>
                      <div className="flex-1 max-w-xs min-w-0">
                        <Input
                          aria-label={`Rótulo do item ${index + 1} (padrão: ${item.originalLabel})`}
                          value={item.label}
                          onChange={(e) => handleRenameNavItem(item.id, e.target.value)}
                          className="h-8 text-xs font-medium"
                          placeholder={item.originalLabel}
                        />
                      </div>
                      <div className="text-[11px] text-muted-foreground hidden md:block truncate">
                        Rota:{' '}
                        <code className="text-[10px] bg-muted px-1 py-0.5 rounded">
                          {item.path}
                        </code>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Mover ${item.label || item.originalLabel} para cima`}
                          disabled={index === 0}
                          onClick={() => handleMoveNavItem(index, 'up')}
                          className="h-7 w-7"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Mover ${item.label || item.originalLabel} para baixo`}
                          disabled={index === config.navigation.length - 1}
                          onClick={() => handleMoveNavItem(index, 'down')}
                          className="h-7 w-7"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </Button>
                      </div>

                      <div className="flex items-center gap-1.5 pl-2 border-l">
                        <Switch
                          checked={item.visible}
                          onCheckedChange={(checked) => handleToggleNavItem(item.id, checked)}
                        />
                        <span className="text-[11px] text-muted-foreground w-12">
                          {item.visible ? 'Visível' : 'Oculto'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && activeTab === 'secoes' && (
            <div className="space-y-4 animate-in fade-in-50 duration-200">
              <div className="rounded-lg bg-purple-500/10 border border-purple-500/20 p-3 text-xs text-purple-700 dark:text-purple-300">
                Ative ou desative a visibilidade global dos módulos da comunidade para todos os
                alunos.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {config.sections.map((section) => (
                  <div
                    key={section.id}
                    className="p-3.5 rounded-xl border bg-card flex items-start justify-between gap-3 hover:bg-muted/20 transition-all"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground">{section.title}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {section.description}
                      </div>
                    </div>
                    <Switch
                      checked={section.visible}
                      onCheckedChange={(checked) => handleToggleSection(section.id, checked)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && isMaster && activeTab === 'analytics' && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              {/* Card Dedicado Google Analytics 4 */}
              <GoogleAnalyticsSettingsCard
                value={config.analytics}
                onChange={(gaCfg) => {
                  setConfig((prev) => ({
                    ...prev,
                    analytics: gaCfg,
                  }))
                }}
              />

              {/* Card E-mail Marketing & Automação de Leads */}
              <EmailMarketingSettingsCard
                value={emailMarketingConfig}
                onChange={setEmailMarketingConfig}
              />

              {/* Card Google Ads Integrado */}
              <GoogleAdsSettingsCard
                value={config.google_ads}
                onChange={(adsCfg) => {
                  setConfig((prev) => ({
                    ...prev,
                    google_ads: adsCfg,
                  }))
                }}
              />

              {/* Card Facebook Ads & Conversions API */}
              <FacebookAdsSettingsCard />

              {/* Card Plataformas de Cursos (Externo) */}
              <div className="rounded-xl border p-5 bg-card space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center font-bold text-sm">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold flex items-center gap-2">
                        Plataformas de Cursos (Externo)
                        <Badge variant="outline" className="text-[10px] bg-muted/50">
                          Webhook Inbound / Outbound
                        </Badge>
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Integração configurável para sincronizar matrículas, conclusão de aulas e
                        eventos com plataformas externas de LMS/membros.
                      </p>
                    </div>
                  </div>
                  {config.external_lms_webhook?.trim() ? (
                    <Badge
                      variant="outline"
                      className="text-xs self-start sm:self-auto border-emerald-300 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10"
                    >
                      Configurado
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="text-xs self-start sm:self-auto border-amber-300 text-amber-700 dark:text-amber-400 bg-amber-500/10"
                    >
                      Não configurado
                    </Badge>
                  )}
                </div>

                <div className="space-y-3 pt-2 border-t">
                  <div className="space-y-1.5">
                    <Label htmlFor="lms-webhook-url" className="text-xs font-medium">
                      URL de Webhook da Plataforma Externa
                    </Label>
                    <Input
                      id="lms-webhook-url"
                      type="url"
                      autoComplete="off"
                      placeholder="https://sua-plataforma.com/api/webhooks/mudarcurso"
                      value={config.external_lms_webhook || ''}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          external_lms_webhook: e.target.value,
                        }))
                      }
                      className="text-xs font-mono"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Insira a URL que receberá os payloads de progresso de alunos e emissão de
                      certificados.
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-muted-foreground">
                      Status da conexão:{' '}
                      <strong className="font-semibold text-foreground">
                        {config.external_lms_webhook?.trim()
                          ? 'URL configurada — pronta para receber eventos de teste'
                          : 'Aguardando preenchimento da URL'}
                      </strong>
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="text-xs h-8"
                      disabled={!config.external_lms_webhook?.trim()}
                      onClick={async () => {
                        if (!config.external_lms_webhook?.trim()) {
                          toast({
                            title: 'URL obrigatória',
                            description: 'Informe a URL do webhook antes de testar a conexão.',
                            variant: 'destructive',
                          })
                          return
                        }
                        try {
                          toast({
                            title: 'Testando conexão',
                            description: 'Enviando ping para o webhook da plataforma externa...',
                          })
                          await fetch(config.external_lms_webhook, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              event: 'ping_test',
                              portal: 'MudarCurso',
                              timestamp: new Date().toISOString(),
                            }),
                            mode: 'no-cors',
                          })
                          toast({
                            title: 'Disparo enviado',
                            description:
                              'Verifique o log de recebimento na sua plataforma externa.',
                          })
                        } catch (err: any) {
                          toast({
                            title: 'Falha no teste de conexão',
                            description: err?.message || 'Erro de rede ou CORS.',
                            variant: 'destructive',
                          })
                        }
                      }}
                    >
                      Testar Conexão
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!loading && activeTab === 'materiais' && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              <div>
                <Label className="text-xs font-bold mb-2 block">
                  Escolha o Modelo do Material Impresso
                </Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {PRINTED_TEMPLATES.map((tmpl) => {
                    const isSelected = selectedTemplateId === tmpl.id
                    return (
                      <button
                        key={tmpl.id}
                        type="button"
                        onClick={() => setSelectedTemplateId(tmpl.id)}
                        className={`text-left p-3 rounded-xl border transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'border-purple-600 bg-purple-500/10 ring-1 ring-purple-600'
                            : 'hover:bg-muted/60'
                        }`}
                      >
                        <div>
                          <Badge variant="outline" className="text-[10px] mb-1.5 font-semibold">
                            {tmpl.badge}
                          </Badge>
                          <div className="text-xs font-bold text-foreground">{tmpl.title}</div>
                          <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">
                            {tmpl.description}
                          </p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="rounded-xl border p-4 bg-muted/20 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Dados do Material Selecionado
                  </h4>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleDownloadMaterialHtml}
                      className="text-xs h-8"
                    >
                      <Download className="w-3.5 h-3.5 mr-1" />
                      Baixar HTML
                    </Button>
                    <Button
                      size="sm"
                      onClick={handlePrintMaterial}
                      className="text-xs h-8 text-white font-semibold shadow-xs"
                      style={{ backgroundColor: accentColor }}
                    >
                      <Printer className="w-3.5 h-3.5 mr-1" />
                      Imprimir / Gerar PDF
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="mat-school" className="text-[11px]">
                      Nome da Escola / Instituição
                    </Label>
                    <Input
                      id="mat-school"
                      value={materialData.schoolName}
                      onChange={(e) =>
                        setMaterialData((prev) => ({ ...prev, schoolName: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="mat-instructor" className="text-[11px]">
                      Instrutor / Diretor
                    </Label>
                    <Input
                      id="mat-instructor"
                      value={materialData.instructorName}
                      onChange={(e) =>
                        setMaterialData((prev) => ({ ...prev, instructorName: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="mat-course" className="text-[11px]">
                      Título do Curso / Evento
                    </Label>
                    <Input
                      id="mat-course"
                      value={materialData.courseTitle}
                      onChange={(e) =>
                        setMaterialData((prev) => ({ ...prev, courseTitle: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                {selectedTemplateId === 'certificado' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <Label htmlFor="mat-student" className="text-[11px]">
                        Nome do Aluno (Certificado)
                      </Label>
                      <Input
                        id="mat-student"
                        value={materialData.studentName || ''}
                        onChange={(e) =>
                          setMaterialData((prev) => ({ ...prev, studentName: e.target.value }))
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="mat-workload" className="text-[11px]">
                        Carga Horária (Horas)
                      </Label>
                      <Input
                        id="mat-workload"
                        type="number"
                        value={materialData.workloadHours || 60}
                        onChange={(e) =>
                          setMaterialData((prev) => ({
                            ...prev,
                            workloadHours: Number(e.target.value) || 0,
                          }))
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="mat-city" className="text-[11px]">
                      Cidade - UF
                    </Label>
                    <Input
                      id="mat-city"
                      value={materialData.cityState}
                      onChange={(e) =>
                        setMaterialData((prev) => ({ ...prev, cityState: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="mat-phone" className="text-[11px]">
                      WhatsApp / Contato
                    </Label>
                    <Input
                      id="mat-phone"
                      type="tel"
                      autoComplete="off"
                      value={materialData.contactPhone}
                      onChange={(e) =>
                        setMaterialData((prev) => ({ ...prev, contactPhone: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="mat-date" className="text-[11px]">
                      Data
                    </Label>
                    <Input
                      id="mat-date"
                      value={materialData.date}
                      onChange={(e) =>
                        setMaterialData((prev) => ({ ...prev, date: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="mat-additional" className="text-[11px]">
                    Texto Complementar / Mensagem
                  </Label>
                  <Textarea
                    id="mat-additional"
                    value={materialData.additionalText}
                    onChange={(e) =>
                      setMaterialData((prev) => ({ ...prev, additionalText: e.target.value }))
                    }
                    rows={2}
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-purple-600" />
                    Preview em Tempo Real do Material
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    A logo oficial gerada ou cadastrada é injetada automaticamente.
                  </span>
                </div>

                <div className="border rounded-xl overflow-hidden shadow-xs bg-white dark:bg-zinc-900 h-[380px]">
                  <iframe
                    title="Preview do Material Impresso"
                    srcDoc={generateMaterialHtml(
                      selectedTemplateId,
                      materialData,
                      config,
                      generatedLogoDataUrl || currentPortalLogo?.url || '',
                    )}
                    className="w-full h-full border-0 bg-white"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>

      {/* Confirmação do Redefinir (AlertDialog, foco preso + Escape) */}
      <Dialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Redefinir configurações do portal?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Todas as 8 abas voltam aos valores padrão de fábrica (cor de destaque{' '}
              {DEFAULT_ACCENT_COLOR}, textos de identidade originais, navegação e seções
              restauradas). O portal é rebaixado imediatamente ao padrão nesta prévia. Clique em
              &ldquo;Salvar Alterações&rdquo; depois para persistir.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setConfirmResetOpen(false)}>
              Cancelar
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={handleResetConfirm}
              className="text-white font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Redefinir tudo
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}

export default EdicaoAvancadaPortalModal

import React, { useState, useEffect, useRef } from 'react'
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
import {
  getPortalConfig,
  savePortalConfig,
  DEFAULT_PORTAL_CONFIG,
  DEFAULT_PORTAL_PRINTED_MATERIALS,
  type PortalGlobalConfig,
} from '@/services/portalConfigService'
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
  ExternalLink,
  MessageSquare,
  Upload,
  GraduationCap,
} from 'lucide-react'
import logoOficialMudarCurso from '@/assets/logo-m-mudarcurso-icone-roxo-2-5a6a9.png'

interface EdicaoAvancadaPortalModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: () => void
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
  const [, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Estado geral da configuração
  const [config, setConfig] = useState<PortalGlobalConfig>(DEFAULT_PORTAL_CONFIG)
  const [emailMarketingConfig, setEmailMarketingConfig] = useState<EmailMarketingConfig>(
    DEFAULT_EMAIL_MARKETING_CONFIG,
  )

  // Estado da aba Materiais Impressos
  const [selectedTemplateId, setSelectedTemplateId] =
    useState<PrintedMaterialTemplate['id']>('certificado')
  const [materialData, setMaterialData] = useState<PrintedMaterialData>(
    () =>
      ({
        ...DEFAULT_PORTAL_PRINTED_MATERIALS,
        date: new Date().toLocaleDateString('pt-BR'),
      }) as PrintedMaterialData,
  )

  // Canvas / Logo preview ref
  const logoCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const [generatedLogoDataUrl, setGeneratedLogoDataUrl] = useState<string>('')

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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-0 gap-0 overflow-hidden bg-background">
        <DialogHeader className="p-6 pb-4 border-b bg-muted/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md"
                style={{ backgroundColor: config.appearance?.accentColor || '#6B03ED' }}
              >
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold flex items-center gap-2">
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
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setConfig({
                    ...DEFAULT_PORTAL_CONFIG,
                    printed_materials: { ...DEFAULT_PORTAL_PRINTED_MATERIALS },
                  })
                  setMaterialData({
                    ...DEFAULT_PORTAL_PRINTED_MATERIALS,
                    date: new Date().toLocaleDateString('pt-BR'),
                  })
                  toast({
                    title: 'Valores Padrão Restaurados',
                    description: 'Clique em Salvar para persistir.',
                  })
                }}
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
                style={{ backgroundColor: config.appearance?.accentColor || '#6B03ED' }}
              >
                <Save className="w-3.5 h-3.5 mr-1" />
                {saving ? 'Gravando...' : 'Salvar Alterações'}
              </Button>
            </div>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as any)}
            className="w-full mt-4"
          >
            <TabsList className="grid grid-cols-4 sm:grid-cols-8 h-auto gap-1 bg-muted/60 p-1">
              <TabsTrigger value="aparencia" className="text-xs gap-1.5 py-1.5">
                <Palette className="w-3.5 h-3.5" />
                Aparência
              </TabsTrigger>
              <TabsTrigger value="identidade" className="text-xs gap-1.5 py-1.5">
                <Type className="w-3.5 h-3.5" />
                Identidade
              </TabsTrigger>
              <TabsTrigger value="logo" className="text-xs gap-1.5 py-1.5">
                <ImageIcon className="w-3.5 h-3.5" />
                Logo
              </TabsTrigger>
              <TabsTrigger value="forum" className="text-xs gap-1.5 py-1.5">
                <MessageSquare className="w-3.5 h-3.5" />
                Fórum
              </TabsTrigger>
              <TabsTrigger value="navegacao" className="text-xs gap-1.5 py-1.5">
                <Compass className="w-3.5 h-3.5" />
                Navegação
              </TabsTrigger>
              <TabsTrigger value="secoes" className="text-xs gap-1.5 py-1.5">
                <Layout className="w-3.5 h-3.5" />
                Seções
              </TabsTrigger>
              {isMaster && (
                <TabsTrigger value="analytics" className="text-xs gap-1.5 py-1.5">
                  <BarChart3 className="w-3.5 h-3.5" />
                  Analytics
                </TabsTrigger>
              )}
              <TabsTrigger value="materiais" className="text-xs gap-1.5 py-1.5">
                <Printer className="w-3.5 h-3.5" />
                Materiais
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </DialogHeader>

        {/* Conteúdo rolável */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'aparencia' && (
            <div className="space-y-6 animate-in fade-in-50 duration-200">
              <div className="rounded-xl border p-4 bg-muted/20 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold flex items-center gap-2">
                      <Palette className="w-4 h-4 text-purple-600" />
                      Cor de Destaque Global do Portal
                    </h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Define a cor mestra aplicada em botões principais, destaques, bordas ativas e
                      temas (padrão #6B03ED).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.appearance?.accentColor || '#6B03ED'}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          appearance: { ...prev.appearance, accentColor: e.target.value },
                        }))
                      }
                      className="w-10 h-10 rounded-lg cursor-pointer border p-0.5 bg-background shadow-xs"
                    />
                    <Input
                      value={config.appearance?.accentColor || '#6B03ED'}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          appearance: { ...prev.appearance, accentColor: e.target.value },
                        }))
                      }
                      className="w-28 text-xs font-mono uppercase"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground block mb-2">
                    Paleta Rápida da Marca
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {PALETTES_SUGGESTIONS.map((item) => {
                      const isSelected =
                        config.appearance?.accentColor?.toLowerCase() === item.hex.toLowerCase()
                      return (
                        <button
                          key={item.hex}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              appearance: { ...prev.appearance, accentColor: item.hex },
                            }))
                          }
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
              </div>

              <div className="rounded-xl border p-4 bg-muted/20 space-y-3">
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    Paleta Visual Base (Acessibilidade & Estilo)
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Selecione o esquema cromático adotado para os componentes base da comunidade.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(Object.keys(COLOR_THEMES) as ColorThemeKey[]).map((themeKey) => {
                    const t = COLOR_THEMES[themeKey]
                    const isSelected = (config.appearance?.colorTheme || 'padrao') === themeKey
                    return (
                      <button
                        key={themeKey}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            appearance: { ...prev.appearance, colorTheme: themeKey },
                          }))
                        }
                        className={`text-left p-2.5 rounded-xl border transition-all ${
                          isSelected
                            ? 'border-purple-600 bg-purple-500/10 ring-1 ring-purple-600'
                            : 'hover:bg-muted/60'
                        }`}
                      >
                        <div className="text-xs font-bold text-foreground">{t.label}</div>
                        <div className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">
                          {t.description}
                        </div>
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
                <div className="grid grid-cols-3 gap-3">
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

          {activeTab === 'identidade' && (
            <div className="space-y-4 animate-in fade-in-50 duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Nome de Exibição do Portal</Label>
                  <Input
                    value={config.identity?.portalName || ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        identity: { ...prev.identity, portalName: e.target.value },
                      }))
                    }
                    placeholder="MudarCurso"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Aparece no título de páginas, no topo de navegação e em comunicados.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Slogan Oficial (Tagline)</Label>
                  <Input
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
                    placeholder="Descubra maneiras criativas de gerar renda."
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Exibido abaixo da logo e em cards de apresentação.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Texto do Rodapé Oficial</Label>
                <Textarea
                  value={config.identity?.footerText || ''}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      identity: { ...prev.identity, footerText: e.target.value },
                    }))
                  }
                  rows={2}
                  placeholder="Portal MudarCurso · Educação que transforma e gera resultados práticos."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">E-mail de Suporte / Contato</Label>
                  <Input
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
                  <Label className="text-xs font-semibold">Telefone / WhatsApp Oficial</Label>
                  <Input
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

          {activeTab === 'logo' && (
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

              {/* Se estiver no modo Imagem Oficial */}
              {logoStudio.mode === 'custom_image' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="p-4 rounded-xl border bg-card space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold">
                          Logo Oficial da Marca (M Roxo + Ícone)
                        </Label>
                        <Badge
                          variant="outline"
                          className="text-[10px] text-purple-600 border-purple-300"
                        >
                          Disponível
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        A logo oficial da MudarCurso com o &ldquo;M&rdquo; roxo e o selo de
                        comunidade foi pré-carregada. Você também pode enviar outra versão (PNG
                        transparente, SVG, etc.).
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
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
                    </div>

                    <div className="p-4 rounded-xl border bg-card space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold">Favicon da Aba do Navegador</Label>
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
                      <p className="text-xs text-muted-foreground">
                        Sincroniza automaticamente o ícone da aba do navegador com a logo da marca
                        configurada.
                      </p>
                    </div>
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
                        style={{ backgroundColor: config.appearance?.accentColor || '#6B03ED' }}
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
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Texto da Marca</Label>
                        <Input
                          value={logoStudio.text || ''}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              logoStudio: { ...prev.logoStudio, text: e.target.value },
                            }))
                          }
                          placeholder="MUDARCURSO"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Subtítulo / Legenda</Label>
                        <Input
                          value={logoStudio.subtitle || ''}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              logoStudio: { ...prev.logoStudio, subtitle: e.target.value },
                            }))
                          }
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

                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Cor de Destaque</Label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={logoStudio.primaryColor || '#6B03ED'}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                logoStudio: { ...prev.logoStudio, primaryColor: e.target.value },
                              }))
                            }
                            className="w-8 h-8 rounded border p-0 cursor-pointer bg-background"
                          />
                          <Input
                            value={logoStudio.primaryColor || '#6B03ED'}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                logoStudio: { ...prev.logoStudio, primaryColor: e.target.value },
                              }))
                            }
                            className="text-xs uppercase font-mono h-8"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Fundo do Emblema</Label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={logoStudio.bgColor || '#0F0B1F'}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                logoStudio: { ...prev.logoStudio, bgColor: e.target.value },
                              }))
                            }
                            className="w-8 h-8 rounded border p-0 cursor-pointer bg-background"
                          />
                          <Input
                            value={logoStudio.bgColor || '#0F0B1F'}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                logoStudio: { ...prev.logoStudio, bgColor: e.target.value },
                              }))
                            }
                            className="text-xs uppercase font-mono h-8"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Cor do Texto</Label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={logoStudio.textColor || '#0F172A'}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                logoStudio: { ...prev.logoStudio, textColor: e.target.value },
                              }))
                            }
                            className="w-8 h-8 rounded border p-0 cursor-pointer bg-background"
                          />
                          <Input
                            value={logoStudio.textColor || '#0F172A'}
                            onChange={(e) =>
                              setConfig((prev) => ({
                                ...prev,
                                logoStudio: { ...prev.logoStudio, textColor: e.target.value },
                              }))
                            }
                            className="text-xs uppercase font-mono h-8"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Tipografia Oficial</Label>
                      <div className="grid grid-cols-5 gap-2">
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
                        style={{ backgroundColor: config.appearance?.accentColor || '#6B03ED' }}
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

          {activeTab === 'forum' && (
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
                    <Label className="text-xs font-semibold">Título do Banner do Fórum</Label>
                    <Input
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
                      placeholder="Fórum da Comunidade"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Cor de Destaque do Fórum</Label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={config.forum?.accentColor || '#6B03ED'}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            forum: {
                              ...prev.forum!,
                              accentColor: e.target.value,
                            },
                          }))
                        }
                        className="w-8 h-8 rounded border p-0 cursor-pointer bg-background"
                      />
                      <Input
                        value={config.forum?.accentColor || '#6B03ED'}
                        onChange={(e) =>
                          setConfig((prev) => ({
                            ...prev,
                            forum: {
                              ...prev.forum!,
                              accentColor: e.target.value,
                            },
                          }))
                        }
                        className="text-xs uppercase font-mono h-8"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Subtítulo / Mensagem do Fórum</Label>
                  <Textarea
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
                    placeholder="Tire dúvidas das aulas, compartilhe insights e fortaleça sua rede de contatos."
                  />
                </div>

                <div className="space-y-2 pt-2 border-t">
                  <Label className="text-xs font-semibold">Estilo dos Cards de Tópico</Label>
                  <div className="grid grid-cols-2 gap-3">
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

          {activeTab === 'navegacao' && (
            <div className="space-y-4 animate-in fade-in-50 duration-200">
              <div className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-3 text-xs text-blue-700 dark:text-blue-300">
                Configure os itens principais do menu da comunidade. Você pode renomear, ocultar ou
                reordenar as abas. As permissões por papel de usuário configuradas em comunidade
                continuam sendo respeitadas.
              </div>

              <div className="space-y-2">
                {config.navigation.map((item, index) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 rounded-xl border bg-card hover:bg-muted/20 transition-all gap-3"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <Badge
                        variant="outline"
                        className="w-6 h-6 p-0 flex items-center justify-center text-xs"
                      >
                        {index + 1}
                      </Badge>
                      <div className="flex-1 max-w-xs">
                        <Input
                          value={item.label}
                          onChange={(e) => handleRenameNavItem(item.id, e.target.value)}
                          className="h-8 text-xs font-medium"
                          placeholder={item.originalLabel}
                        />
                      </div>
                      <div className="text-[11px] text-muted-foreground hidden sm:block">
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
                          disabled={index === 0}
                          onClick={() => handleMoveNavItem(index, 'up')}
                          className="h-7 w-7"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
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

          {activeTab === 'secoes' && (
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
                    <div>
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

          {isMaster && activeTab === 'analytics' && (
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
                    <Label className="text-xs font-medium">
                      URL de Webhook da Plataforma Externa
                    </Label>
                    <Input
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

          {activeTab === 'materiais' && (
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
                      style={{ backgroundColor: config.appearance?.accentColor || '#6B03ED' }}
                    >
                      <Printer className="w-3.5 h-3.5 mr-1" />
                      Imprimir / Gerar PDF
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[11px]">Nome da Escola / Instituição</Label>
                    <Input
                      value={materialData.schoolName}
                      onChange={(e) =>
                        setMaterialData((prev) => ({ ...prev, schoolName: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Instrutor / Diretor</Label>
                    <Input
                      value={materialData.instructorName}
                      onChange={(e) =>
                        setMaterialData((prev) => ({ ...prev, instructorName: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Título do Curso / Evento</Label>
                    <Input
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
                      <Label className="text-[11px]">Nome do Aluno (Certificado)</Label>
                      <Input
                        value={materialData.studentName || ''}
                        onChange={(e) =>
                          setMaterialData((prev) => ({ ...prev, studentName: e.target.value }))
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Carga Horária (Horas)</Label>
                      <Input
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
                    <Label className="text-[11px]">Cidade - UF</Label>
                    <Input
                      value={materialData.cityState}
                      onChange={(e) =>
                        setMaterialData((prev) => ({ ...prev, cityState: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">WhatsApp / Contato</Label>
                    <Input
                      value={materialData.contactPhone}
                      onChange={(e) =>
                        setMaterialData((prev) => ({ ...prev, contactPhone: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Data</Label>
                    <Input
                      value={materialData.date}
                      onChange={(e) =>
                        setMaterialData((prev) => ({ ...prev, date: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Texto Complementar / Mensagem</Label>
                  <Textarea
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
    </Dialog>
  )
}

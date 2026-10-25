import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Search,
  Check,
  Save,
  Upload,
  Sparkles,
  Lock,
  Globe,
  Clock,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  Link2,
  Trash2,
  Plus,
  RefreshCw,
  Eye,
  Sliders,
  FileText,
  MousePointerClick,
  Layers,
  ChevronRight,
  ExternalLink,
  Info,
  X,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { AccessDenied } from '@/components/common/AccessDenied'
import {
  getCentralSettings,
  saveAllCentralSettings,
  saveAppSetting,
  type CentralSettings,
  type CentralLinkParam,
  DEFAULT_CENTRAL_SETTINGS,
} from '@/services/centralSettingsService'
import {
  getCentralCustomizationConfig,
  type CentralCustomizationConfig,
} from '@/services/centralCustomizationService'
import { EdicaoAvancadaCentralModal } from '@/components/central/EdicaoAvancadaCentralModal'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

// Seções da Sidebar estilo beehiiv
interface NavSection {
  id: string
  title: string
  icon: React.ComponentType<{ className?: string }>
}

const SECTIONS: NavSection[] = [
  { id: 'informacoes-gerais', title: 'Informações gerais', icon: Sliders },
  { id: 'botao-inscricao', title: 'Texto do botão de inscrição', icon: MousePointerClick },
  { id: 'login-automatico', title: 'Login automático e leitura online', icon: KeyRound },
  { id: 'acesso-conteudo', title: 'Acesso ao conteúdo', icon: Lock },
  { id: 'analise-utm', title: 'Análise UTM', icon: Layers },
  { id: 'parametros-link', title: 'Parâmetros de link personalizados', icon: Link2 },
  { id: 'monetizacao-rede', title: 'Monetização & Rede de Anúncios', icon: TrendingUp },
]

const AVAILABLE_TAGS = [
  'Educação',
  'Carreiras',
  'Tecnologia',
  'Concursos',
  'Redação',
  'Informática',
  'Produtividade',
  'Design & Criação',
  'Marketing Digital',
  'Negócios',
]

export default function Central() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const permissions = getUserPermissions(user)

  // Estados de dados
  const [settings, setSettings] = useState<CentralSettings>(DEFAULT_CENTRAL_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [savingSection, setSavingSection] = useState<string | null>(null)
  const [activeSection, setActiveSection] = useState('informacoes-gerais')
  const [sidebarSearch, setSidebarSearch] = useState('')

  // Edição Avançada (Admin Master)
  const [customization, setCustomization] = useState<CentralCustomizationConfig | null>(null)
  const [advancedEditOpen, setAdvancedEditOpen] = useState(false)

  // Refs para rolagem suave
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({})
  const logoInputRef = useRef<HTMLInputElement>(null)
  const thumbnailInputRef = useRef<HTMLInputElement>(null)

  // Carregar dados iniciais
  useEffect(() => {
    let isMounted = true
    async function loadData() {
      try {
        setLoading(true)
        const data = await getCentralSettings()
        if (isMounted) {
          setSettings(data)
        }
        try {
          const cfg = await getCentralCustomizationConfig()
          if (isMounted) setCustomization(cfg)
        } catch (e) {
          console.warn('Erro ao carregar customização na Central:', e)
        }
      } catch (err) {
        console.error('Erro ao buscar dados da Central:', err)
        toast.error('Erro ao carregar configurações da Central.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadData()
    return () => {
      isMounted = false
    }
  }, [])

  // Observer de interseção para atualizar pílula ativa na rolagem
  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 180
      for (const section of SECTIONS) {
        const el = sectionRefs.current[section.id]
        if (el) {
          const top = el.offsetTop
          const height = el.offsetHeight
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(section.id)
            break
          }
        }
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Se não for admin_master nem papéis admin, tela de Acesso Restrito
  if (!permissions.isAdminMaster) {
    return (
      <AccessDenied
        title="Acesso Restrito — Central de Comando"
        description="Esta central de comando é exclusiva para o Administrador Master da plataforma. Seu perfil atual não possui autorização para alterar as diretrizes globais do portal."
        requiredRole="Admin Master"
        allowedRoles={['admin_master']}
        backUrl="/gestao"
        backLabel="Voltar para a Gestão"
      />
    )
  }

  // Scroll suave até a seção
  const scrollToSection = (id: string) => {
    setActiveSection(id)
    const element = sectionRefs.current[id]
    if (element) {
      const yOffset = -100
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }

  // Salvamento por seção
  const handleSaveSection = async (sectionId: string, keys: (keyof CentralSettings)[]) => {
    try {
      setSavingSection(sectionId)
      const subset: Record<string, any> = {}
      keys.forEach((k) => {
        subset[k] = settings[k]
      })
      await saveAllCentralSettings(subset as Partial<CentralSettings>)
      toast.success('Configurações salvas')
    } catch (err) {
      console.error('Erro ao salvar seção:', err)
      toast.error('Erro ao salvar alterações no banco.')
    } finally {
      setSavingSection(null)
    }
  }

  // Salvar tudo de uma vez (botão fixo no topo)
  const handleSaveAll = async () => {
    try {
      setSavingSection('all')
      await saveAllCentralSettings(settings)
      toast.success('Configurações salvas')
    } catch (err) {
      console.error('Erro ao salvar todas as configurações:', err)
      toast.error('Erro ao persistir configurações.')
    } finally {
      setSavingSection(null)
    }
  }

  // Upload de Imagem genérico (dataURL para persistência imediata e preview)
  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'central_logo_url' | 'central_thumbnail_url',
    label: string,
  ) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Selecione um arquivo de imagem válido (PNG, SVG, JPG, WebP).')
      return
    }

    if (file.size > 3 * 1024 * 1024) {
      toast.error('O arquivo deve ter no máximo 3MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = async () => {
      const result = reader.result as string
      setSettings((prev) => ({ ...prev, [field]: result }))
      try {
        await saveAppSetting(field, result, `Upload de ${label}`)
        toast.success(`${label} carregado e salvo!`)
      } catch {
        toast.error(`Falha ao gravar ${label}.`)
      }
    }
    reader.readAsDataURL(file)
  }

  // Manipulação de tags (máximo 3)
  const toggleTag = (tag: string) => {
    const current = settings.central_tags || []
    if (current.includes(tag)) {
      setSettings({
        ...settings,
        central_tags: current.filter((t) => t !== tag),
      })
    } else {
      if (current.length >= 3) {
        toast.error('Selecione até 3 etiquetas para descrever sua publicação.')
        return
      }
      setSettings({
        ...settings,
        central_tags: [...current, tag],
      })
    }
  }

  // Manipulação de parâmetros customizados de link
  const addLinkParam = () => {
    const newParam: CentralLinkParam = {
      id: `param-${Date.now()}`,
      key: '',
      value: '',
    }
    setSettings((prev) => ({
      ...prev,
      central_custom_link_params: [...prev.central_custom_link_params, newParam],
    }))
  }

  const updateLinkParam = (id: string, keyOrVal: 'key' | 'value', value: string) => {
    setSettings((prev) => ({
      ...prev,
      central_custom_link_params: prev.central_custom_link_params.map((p) =>
        p.id === id ? { ...p, [keyOrVal]: value } : p,
      ),
    }))
  }

  const removeLinkParam = (id: string) => {
    setSettings((prev) => ({
      ...prev,
      central_custom_link_params: prev.central_custom_link_params.filter((p) => p.id !== id),
    }))
  }

  // Filtro da sidebar
  const filteredSections = SECTIONS.filter((s) =>
    s.title.toLowerCase().includes(sidebarSearch.toLowerCase()),
  )

  return (
    <div className="min-h-screen bg-[#fcfbfe] dark:bg-[#0c0916] text-foreground">
      {/* Top Header Bar estilo beehiiv */}
      <div className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur-md px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            to="/comunidade/central"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition rounded-lg px-2.5 py-1.5 hover:bg-muted"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Painel Central</span>
          </Link>
          <div className="h-4 w-px bg-border hidden sm:block" />
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-foreground flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Configurações da Publicação
            </span>
            <Badge
              variant="outline"
              className="bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800 text-[11px] font-black"
            >
              Admin Master
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/comunidade/central/posts/novo/editor')}
            className="hidden sm:inline-flex rounded-xl text-xs font-bold gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-600" />
            Editor Avançado
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open('/', '_blank')}
            className="hidden sm:inline-flex rounded-xl text-xs font-bold gap-1.5"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ver Portal
          </Button>
          {permissions.isAdminMaster && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAdvancedEditOpen(true)}
              className="rounded-xl text-xs font-black border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-violet-600" />
              Edição Avançada
            </Button>
          )}
          <Button
            size="sm"
            onClick={handleSaveAll}
            disabled={savingSection === 'all'}
            className="rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-md shadow-violet-500/20 hover:opacity-95"
          >
            {savingSection === 'all' ? (
              <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5 mr-1.5" />
            )}
            Salvar Tudo
          </Button>
        </div>
      </div>

      {/* Container Principal: Sidebar + Conteúdo */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* SIDEBAR FIXA À ESQUERDA (ESTILO BEEHIIV) */}
          <aside className="w-full lg:w-72 lg:shrink-0 lg:sticky lg:top-20 space-y-4">
            {/* Input de Busca na Sidebar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Procurar... ⌘ K"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                className="pl-9 pr-3 h-10 rounded-xl bg-card border-border/80 text-xs shadow-2xs font-medium focus-visible:ring-violet-500"
              />
            </div>

            {/* Lista de Seções com Pílula Ativa Preenchida */}
            <nav className="rounded-2xl border border-border/80 bg-card p-2 shadow-2xs space-y-1">
              <div className="px-3 py-2 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Configurações da Publicação
              </div>

              {filteredSections.map((section) => {
                const isActive = activeSection === section.id
                const Icon = section.icon
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => scrollToSection(section.id)}
                    className={cn(
                      'w-full flex items-center justify-between text-left px-3 py-2.5 rounded-xl text-xs font-bold transition-all',
                      isActive
                        ? 'bg-violet-600 text-white shadow-sm font-black dark:bg-violet-600'
                        : 'text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5',
                    )}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isActive ? 'text-white' : 'text-violet-600 dark:text-violet-400',
                        )}
                      />
                      <span className="truncate">{section.title}</span>
                    </div>
                    {isActive && <ChevronRight className="h-3.5 w-3.5 shrink-0 ml-1 opacity-80" />}
                  </button>
                )
              })}
            </nav>

            {/* Card Informativo estilo beehiiv */}
            <div className="rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-violet-50/50 via-white to-pink-50/30 dark:from-violet-950/20 dark:to-pink-950/10 p-4 space-y-2">
              <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300 font-extrabold text-xs">
                <Sparkles className="h-4 w-4 text-violet-600 shrink-0" />
                <span>Central do Portal</span>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Configure os parâmetros de newsletter, SEO, rastreamento UTM e identidade da sua
                publicação em um único painel integrado.
              </p>
            </div>
          </aside>

          {/* PAINEL DE FORMULÁRIOS À DIREITA (CARDS COM TÍTULO + DESCRIÇÃO + CAMPO) */}
          <main className="flex-1 w-full space-y-8">
            {/* ========================================================= */}
            {/* 1. INFORMAÇÕES GERAIS */}
            {/* ========================================================= */}
            <section
              id="informacoes-gerais"
              ref={(el) => {
                sectionRefs.current['informacoes-gerais'] = el
              }}
              className="scroll-mt-24 space-y-4"
            >
              <div className="border-b border-border pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-foreground">
                    Informações gerais
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Gerencie as informações globais da sua publicação, como logotipo, nome e
                    descrição.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleSaveSection('informacoes-gerais', [
                      'central_publication_name',
                      'central_publication_description',
                      'central_tags',
                      'central_language',
                      'central_timezone',
                    ])
                  }
                  disabled={savingSection === 'informacoes-gerais'}
                  className="rounded-xl text-xs font-bold gap-1 self-start sm:self-auto"
                >
                  {savingSection === 'informacoes-gerais' ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Salvar
                </Button>
              </div>

              {/* Card: Nome da publicação */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-2">
                <div className="space-y-1">
                  <label className="text-sm font-black text-foreground">Nome da publicação</label>
                  <p className="text-xs text-muted-foreground">
                    O nome público que identifica a newsletter e portal em todos os cabeçalhos.
                  </p>
                </div>
                <Input
                  type="text"
                  value={settings.central_publication_name}
                  onChange={(e) =>
                    setSettings({ ...settings, central_publication_name: e.target.value })
                  }
                  placeholder="MudarCurso.com.br"
                  className="h-11 rounded-xl text-sm font-medium bg-background"
                />
              </div>

              {/* Card: Descrição resumida da publicação */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-2">
                <div className="space-y-1">
                  <label className="text-sm font-black text-foreground">
                    Descrição resumida da publicação
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Apresente aos novos leitores o objetivo e proposta de valor do seu conteúdo.
                  </p>
                </div>
                <Textarea
                  rows={3}
                  value={settings.central_publication_description}
                  onChange={(e) =>
                    setSettings({ ...settings, central_publication_description: e.target.value })
                  }
                  placeholder="Descubra como viver uma vida com propósito..."
                  className="rounded-xl text-sm font-medium bg-background resize-y"
                />
              </div>

              {/* Card: Logotipo da publicação */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-black text-foreground">
                      Logotipo da publicação
                    </label>
                    <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                      Recomendado: 800x800 px
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Este será o logotipo que aparecerá em toda a sua publicação. Ele também será o
                    seu favicon padrão e o logotipo do seu aplicativo móvel.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-5 pt-1">
                  <div className="h-24 w-24 rounded-2xl border border-dashed border-violet-300 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/20 flex items-center justify-center overflow-hidden shrink-0">
                    {settings.central_logo_url ? (
                      <img
                        src={settings.central_logo_url}
                        alt="Logotipo"
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <span className="text-xs font-black text-violet-400">Sem logo</span>
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-3">
                    <input
                      type="file"
                      ref={logoInputRef}
                      onChange={(e) =>
                        handleImageUpload(e, 'central_logo_url', 'Logotipo da publicação')
                      }
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => logoInputRef.current?.click()}
                        className="rounded-xl text-xs font-bold gap-1.5"
                      >
                        <Upload className="h-3.5 w-3.5 text-violet-600" />
                        Carregar imagem
                      </Button>
                      {settings.central_logo_url && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setSettings({ ...settings, central_logo_url: '' })}
                          className="rounded-xl text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" />
                          Remover
                        </Button>
                      )}
                    </div>
                    <Input
                      type="url"
                      placeholder="Ou cole a URL direta da imagem (https://...)"
                      value={settings.central_logo_url}
                      onChange={(e) =>
                        setSettings({ ...settings, central_logo_url: e.target.value })
                      }
                      className="h-9 rounded-xl text-xs bg-background"
                    />
                  </div>
                </div>
              </div>

              {/* Card: Pré-visualização de miniaturas padrão */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-black text-foreground">
                      Pré-visualização de miniaturas padrão
                    </label>
                    <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                      Recomendado: 1200x630 px
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Essa será a miniatura que aparecerá em vários locais nas suas publicações e nas
                    pré-visualizações em navegadores da web.
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="h-40 w-full rounded-2xl border border-dashed border-violet-300 dark:border-violet-800 bg-violet-50/40 dark:bg-violet-950/20 flex items-center justify-center overflow-hidden relative group">
                    {settings.central_thumbnail_url ? (
                      <img
                        src={settings.central_thumbnail_url}
                        alt="Miniatura padrão"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-4">
                        <Upload className="h-6 w-6 text-violet-400 mx-auto mb-1.5" />
                        <span className="text-xs font-bold text-muted-foreground block">
                          Nenhuma miniatura padrão configurada
                        </span>
                        <span className="text-[11px] text-muted-foreground/80">
                          Formatos aceitos: PNG, JPG, WebP (1200 x 630 px)
                        </span>
                      </div>
                    )}
                  </div>

                  <input
                    type="file"
                    ref={thumbnailInputRef}
                    onChange={(e) =>
                      handleImageUpload(
                        e,
                        'central_thumbnail_url',
                        'Pré-visualização de miniaturas padrão',
                      )
                    }
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => thumbnailInputRef.current?.click()}
                      className="rounded-xl text-xs font-bold gap-1.5"
                    >
                      <Upload className="h-3.5 w-3.5 text-violet-600" />
                      Carregar miniatura (1200x630)
                    </Button>
                    {settings.central_thumbnail_url && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSettings({ ...settings, central_thumbnail_url: '' })}
                        className="rounded-xl text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        Remover
                      </Button>
                    )}
                    <Input
                      type="url"
                      placeholder="Ou cole o link direto da imagem"
                      value={settings.central_thumbnail_url}
                      onChange={(e) =>
                        setSettings({ ...settings, central_thumbnail_url: e.target.value })
                      }
                      className="h-9 rounded-xl text-xs bg-background flex-1 min-w-[200px]"
                    />
                  </div>
                </div>
              </div>

              {/* Card: Etiquetas de publicação */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-black text-foreground">
                      Etiquetas de publicação
                    </label>
                    <span className="text-xs font-bold text-muted-foreground">
                      {settings.central_tags.length}/3 selecionadas
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Selecione até 3 etiquetas para descrever sua publicação.
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                    Selecione a(s) etiqueta(s)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {AVAILABLE_TAGS.map((tag) => {
                      const isSelected = settings.central_tags.includes(tag)
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={cn(
                            'px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5',
                            isSelected
                              ? 'bg-violet-600 border-violet-600 text-white shadow-2xs font-black'
                              : 'bg-background border-border text-foreground hover:bg-muted',
                          )}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                          {tag}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Card duplo: Idioma padrão + Fuso horário padrão */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-2">
                  <div className="space-y-1">
                    <label className="text-sm font-black text-foreground">Idioma padrão</label>
                    <p className="text-xs text-muted-foreground">
                      Idioma padrão para comunicações e textos automáticos.
                    </p>
                  </div>
                  <Select
                    value={settings.central_language}
                    onValueChange={(val) => setSettings({ ...settings, central_language: val })}
                  >
                    <SelectTrigger className="h-11 rounded-xl bg-background font-medium text-xs">
                      <SelectValue placeholder="Selecione o idioma" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Português">Português</SelectItem>
                      <SelectItem value="Inglês">Inglês</SelectItem>
                      <SelectItem value="Espanhol">Espanhol</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-2">
                  <div className="space-y-1">
                    <label className="text-sm font-black text-foreground">
                      Fuso horário padrão
                    </label>
                    <p className="text-xs text-muted-foreground">
                      Horário base para envios e expirações de links.
                    </p>
                  </div>
                  <Select
                    value={settings.central_timezone}
                    onValueChange={(val) => setSettings({ ...settings, central_timezone: val })}
                  >
                    <SelectTrigger className="h-11 rounded-xl bg-background font-medium text-xs">
                      <SelectValue placeholder="Selecione o fuso" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Brasília">Brasília (GMT-3)</SelectItem>
                      <SelectItem value="Manaus">Manaus (GMT-4)</SelectItem>
                      <SelectItem value="Fernando de Noronha">
                        Fernando de Noronha (GMT-2)
                      </SelectItem>
                      <SelectItem value="Lisboa">Lisboa (GMT+0)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            {/* ========================================================= */}
            {/* 2. TEXTO DO BOTÃO DE INSCRIÇÃO */}
            {/* ========================================================= */}
            <section
              id="botao-inscricao"
              ref={(el) => {
                sectionRefs.current['botao-inscricao'] = el
              }}
              className="scroll-mt-24 space-y-4"
            >
              <div className="border-b border-border pb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-foreground">
                    Texto do botão de inscrição
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Personalize o CTA de conversão exibido em toda a publicação e nas páginas de
                    captura.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleSaveSection('botao-inscricao', ['central_signup_button_text'])
                  }
                  disabled={savingSection === 'botao-inscricao'}
                  className="rounded-xl text-xs font-bold gap-1"
                >
                  {savingSection === 'botao-inscricao' ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Salvar
                </Button>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-3">
                <div className="space-y-1">
                  <label className="text-sm font-black text-foreground">
                    Texto do botão de inscrição
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Este texto será exibido no botão principal dos formulários de inscrição e caixas
                    de newsletter.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <Input
                    type="text"
                    value={settings.central_signup_button_text}
                    onChange={(e) =>
                      setSettings({ ...settings, central_signup_button_text: e.target.value })
                    }
                    placeholder="Inscreva-me Grátis"
                    className="h-11 rounded-xl text-sm font-medium bg-background flex-1"
                  />
                  <div className="h-11 px-5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm pointer-events-none">
                    Prévia: {settings.central_signup_button_text || 'Inscreva-me Grátis'}
                  </div>
                </div>
              </div>
            </section>

            {/* ========================================================= */}
            {/* 3. LOGIN AUTOMÁTICO E LEITURA ONLINE */}
            {/* ========================================================= */}
            <section
              id="login-automatico"
              ref={(el) => {
                sectionRefs.current['login-automatico'] = el
              }}
              className="scroll-mt-24 space-y-4"
            >
              <div className="border-b border-border pb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-foreground">
                    Login automático e leitura online
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Controle como os assinantes acessam seu conteúdo por meio de links em seus
                    e-mails.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleSaveSection('login-automatico', [
                      'central_magic_link_mode',
                      'central_expired_link_value',
                      'central_expired_link_unit',
                    ])
                  }
                  disabled={savingSection === 'login-automatico'}
                  className="rounded-xl text-xs font-bold gap-1"
                >
                  {savingSection === 'login-automatico' ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Salvar
                </Button>
              </div>

              {/* Card: Login automático */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-black text-foreground">Login automático</label>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    O login automático adiciona um token temporário aos links no rodapé do seu
                    e-mail, permitindo que os assinantes gerenciem suas preferências ou cancelem a
                    assinatura sem precisar fazer login.
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  {/* Opção 1 */}
                  <label
                    onClick={() =>
                      setSettings({ ...settings, central_magic_link_mode: 'auto_newsletter' })
                    }
                    className={cn(
                      'flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all',
                      settings.central_magic_link_mode === 'auto_newsletter'
                        ? 'bg-violet-50/60 border-violet-500/80 dark:bg-violet-950/30'
                        : 'bg-background border-border hover:bg-muted/50',
                    )}
                  >
                    <input
                      type="radio"
                      name="magic_link_mode"
                      checked={settings.central_magic_link_mode === 'auto_newsletter'}
                      onChange={() =>
                        setSettings({ ...settings, central_magic_link_mode: 'auto_newsletter' })
                      }
                      className="mt-0.5 accent-violet-600"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-black text-foreground block">
                        Login automático para newsletters
                      </span>
                      <p className="text-xs text-muted-foreground">
                        Os assinantes da newsletter pulam o login ao gerenciar as preferências.
                      </p>
                    </div>
                  </label>

                  {/* Opção 2 */}
                  <label
                    onClick={() =>
                      setSettings({ ...settings, central_magic_link_mode: 'never_auto' })
                    }
                    className={cn(
                      'flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all',
                      settings.central_magic_link_mode === 'never_auto'
                        ? 'bg-violet-50/60 border-violet-500/80 dark:bg-violet-950/30'
                        : 'bg-background border-border hover:bg-muted/50',
                    )}
                  >
                    <input
                      type="radio"
                      name="magic_link_mode"
                      checked={settings.central_magic_link_mode === 'never_auto'}
                      onChange={() =>
                        setSettings({ ...settings, central_magic_link_mode: 'never_auto' })
                      }
                      className="mt-0.5 accent-violet-600"
                    />
                    <div className="space-y-0.5">
                      <span className="text-xs font-black text-foreground block">
                        Nunca faça login automaticamente
                      </span>
                      <p className="text-xs text-muted-foreground">
                        Os usuários sempre serão solicitados a fazer login antes de acessar suas
                        preferências ou cancelar a assinatura.
                      </p>
                    </div>
                  </label>

                  {/* Nota de rodapé beehiiv */}
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-medium">
                    <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>
                      Qualquer pessoa que receber um e-mail encaminhado poderá usar o token até que
                      ele expire.
                    </span>
                  </div>
                </div>
              </div>

              {/* Card: Leia o link online expirado */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-3">
                <div className="space-y-1">
                  <label className="text-sm font-black text-foreground">
                    Leia o link online expirado
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Por quanto tempo os links lidos online permanecem válidos? O padrão é de 48
                    horas.
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <Input
                    type="number"
                    min={1}
                    max={365}
                    value={settings.central_expired_link_value}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        central_expired_link_value: Number(e.target.value) || 1,
                      })
                    }
                    className="h-11 w-28 rounded-xl text-sm font-bold bg-background text-center"
                  />
                  <Select
                    value={settings.central_expired_link_unit}
                    onValueChange={(val: 'horas' | 'dias') =>
                      setSettings({ ...settings, central_expired_link_unit: val })
                    }
                  >
                    <SelectTrigger className="h-11 w-36 rounded-xl bg-background font-bold text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="horas">horas</SelectItem>
                      <SelectItem value="dias">dias</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            {/* ========================================================= */}
            {/* 4. ACESSO AO CONTEÚDO */}
            {/* ========================================================= */}
            <section
              id="acesso-conteudo"
              ref={(el) => {
                sectionRefs.current['acesso-conteudo'] = el
              }}
              className="scroll-mt-24 space-y-4"
            >
              <div className="border-b border-border pb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-foreground">
                    Acesso ao conteúdo
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Controle quem visualiza suas publicações e como seu site e seus e-mails são
                    exibidos.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleSaveSection('acesso-conteudo', [
                      'central_private_publication',
                      'central_require_approval',
                      'central_retention_flow_enabled',
                      'central_custom_branding_enabled',
                    ])
                  }
                  disabled={savingSection === 'acesso-conteudo'}
                  className="rounded-xl text-xs font-bold gap-1"
                >
                  {savingSection === 'acesso-conteudo' ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Salvar
                </Button>
              </div>

              {/* Toggle 1: Publicação privada */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-black text-foreground">Publicação privada</label>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Quando ativada, essa configuração restringe o acesso a todo o conteúdo,
                      tornando-o disponível apenas para leitores autorizados. Ela também remove
                      todos os formulários de inscrição, garantindo que novos visitantes não possam
                      se cadastrar. Ideal para newsletters internas de empresas, clubes privados,
                      etc.
                    </p>
                  </div>
                  <Switch
                    checked={settings.central_private_publication}
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, central_private_publication: checked })
                    }
                    className="data-[state=checked]:bg-violet-600 shrink-0 mt-1"
                  />
                </div>
              </div>

              {/* Toggle 2: Exigir aprovação do assinante */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-black text-foreground">
                      Exigir aprovação do assinante
                    </label>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Habilite para que os visitantes possam solicitar acesso. Analise e
                      aprove/rejeite solicitações de assinatura na página de assinantes. Controle
                      quem pode visualizar seu conteúdo.
                    </p>
                  </div>
                  <Switch
                    checked={settings.central_require_approval}
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, central_require_approval: checked })
                    }
                    className="data-[state=checked]:bg-violet-600 shrink-0 mt-1"
                  />
                </div>
              </div>

              {/* Toggle 3: fluxo de retenção de assinaturas */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-black text-foreground">
                      fluxo de retenção de assinaturas
                    </label>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Adicione um fluxo de retenção de assinantes que permita que os assinantes
                      pausem suas assinaturas, tanto pagas quanto gratuitas, interrompendo
                      temporariamente o recebimento de todos os e-mails por um período específico,
                      em vez de cancelar a assinatura completamente. Você também pode adicionar
                      descontos para planos pagos e pesquisas a esse fluxo.
                    </p>
                  </div>
                  <Switch
                    checked={settings.central_retention_flow_enabled}
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, central_retention_flow_enabled: checked })
                    }
                    className="data-[state=checked]:bg-violet-600 shrink-0 mt-1"
                  />
                </div>
              </div>

              {/* Card de Recurso Pro: Marca própria */}
              <div className="rounded-2xl border border-violet-200/90 dark:border-violet-900/50 bg-gradient-to-br from-violet-50/50 via-card to-pink-50/30 dark:from-violet-950/20 dark:to-pink-950/10 p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-black text-foreground">Marca própria</label>
                      <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white font-black text-[10px] px-2 py-0.5 border-0 shadow-2xs">
                        Plano Pro
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Remova os selos 'Powered by' para uma experiência perfeita e alinhada à marca.
                    </p>
                  </div>

                  <Switch checked={false} disabled className="opacity-50 shrink-0 mt-1" />
                </div>

                {/* Banner de upgrade estilo screenshot beehiiv */}
                <div className="rounded-xl border border-violet-200 dark:border-violet-800/60 bg-white/80 dark:bg-card/80 p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                    <Sparkles className="h-4 w-4 text-violet-600 shrink-0" />
                    <span>Desbloqueie com plano profissional</span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled
                    className="rounded-xl text-xs font-black border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 cursor-not-allowed opacity-80"
                  >
                    Recurso Exclusivo Pro
                  </Button>
                </div>
              </div>
            </section>

            {/* ========================================================= */}
            {/* 5. ANÁLISE UTM */}
            {/* ========================================================= */}
            <section
              id="analise-utm"
              ref={(el) => {
                sectionRefs.current['analise-utm'] = el
              }}
              className="scroll-mt-24 space-y-4"
            >
              <div className="border-b border-border pb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-foreground">Análise UTM</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Gerencie os parâmetros UTM adicionados aos links em suas postagens na web e
                    e-mails.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleSaveSection('analise-utm', [
                      'central_utm_source',
                      'central_utm_medium',
                      'central_utm_campaign',
                      'central_utm_auto_tagging',
                    ])
                  }
                  disabled={savingSection === 'analise-utm'}
                  className="rounded-xl text-xs font-bold gap-1"
                >
                  {savingSection === 'analise-utm' ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Salvar
                </Button>
              </div>

              {/* Card: Fonte UTM */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-2">
                <div className="space-y-1">
                  <label className="text-sm font-black text-foreground">Fonte UTM</label>
                  <p className="text-xs text-muted-foreground">
                    A fonte padrão é o seu domínio de publicação.
                  </p>
                </div>
                <Input
                  type="text"
                  value={settings.central_utm_source}
                  onChange={(e) => setSettings({ ...settings, central_utm_source: e.target.value })}
                  placeholder="www.mudarcurso.com.br"
                  className="h-11 rounded-xl text-sm font-medium bg-background"
                />
              </div>

              {/* Card: UTM Médio */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-2">
                <div className="space-y-1">
                  <label className="text-sm font-black text-foreground">UTM Médio</label>
                  <p className="text-xs text-muted-foreground">
                    Os meios padrão são 'newsletter' para e-mails e 'referral' para publicações na
                    web.
                  </p>
                </div>
                <Input
                  type="text"
                  value={settings.central_utm_medium}
                  onChange={(e) => setSettings({ ...settings, central_utm_medium: e.target.value })}
                  placeholder="boletim informativo"
                  className="h-11 rounded-xl text-sm font-medium bg-background"
                />
              </div>

              {/* Card: Campanha UTM */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-2">
                <div className="space-y-1">
                  <label className="text-sm font-black text-foreground">Campanha UTM</label>
                  <p className="text-xs text-muted-foreground">
                    A campanha padrão é uma versão amigável para URLs do nome da sua publicação.
                  </p>
                </div>
                <Input
                  type="text"
                  value={settings.central_utm_campaign}
                  onChange={(e) =>
                    setSettings({ ...settings, central_utm_campaign: e.target.value })
                  }
                  placeholder="título de exemplo"
                  className="h-11 rounded-xl text-sm font-medium bg-background"
                />
              </div>

              {/* Toggle: Etiquetagem UTM automática */}
              <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-black text-foreground">
                      Etiquetagem UTM automática
                    </label>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Ative para adicionar automaticamente parâmetros UTM aos links em seus e-mails
                      e postagens na web que ainda não os possuem.
                    </p>
                  </div>
                  <Switch
                    checked={settings.central_utm_auto_tagging}
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, central_utm_auto_tagging: checked })
                    }
                    className="data-[state=checked]:bg-violet-600 shrink-0 mt-1"
                  />
                </div>
              </div>
            </section>

            {/* ========================================================= */}
            {/* 6. PARÂMETROS DE LINK PERSONALIZADOS */}
            {/* ========================================================= */}
            <section
              id="parametros-link"
              ref={(el) => {
                sectionRefs.current['parametros-link'] = el
              }}
              className="scroll-mt-24 space-y-4"
            >
              <div className="border-b border-border pb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black tracking-tight text-foreground">
                    Parâmetros de link personalizados
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Configure parâmetros para passar dados de assinantes para sistemas externos por
                    meio de links em suas postagens.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleSaveSection('parametros-link', ['central_custom_link_params'])
                  }
                  disabled={savingSection === 'parametros-link'}
                  className="rounded-xl text-xs font-bold gap-1"
                >
                  {savingSection === 'parametros-link' ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Salvar
                </Button>
              </div>

              {/* Editor e Card Pro */}
              <div className="rounded-2xl border border-violet-200/90 dark:border-violet-900/50 bg-gradient-to-br from-violet-50/40 via-card to-pink-50/30 dark:from-violet-950/20 dark:to-pink-950/10 p-5 sm:p-6 shadow-2xs space-y-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-black text-foreground">
                      Enviar dados de engajamento para plataformas de anúncios, ferramentas de
                      marketing e patrocinadores.
                    </label>
                    <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white font-black text-[10px] px-2 py-0.5 border-0 shadow-2xs">
                      Plano Pro
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Parâmetros dinâmicos que anexam tags do assinante a links clicados nos posts e
                    e-mails.
                  </p>
                </div>

                {/* Banner de upgrade estilo screenshot beehiiv */}
                <div className="rounded-xl border border-violet-200 dark:border-violet-800/60 bg-white/80 dark:bg-card/80 p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                    <Sparkles className="h-4 w-4 text-violet-600 shrink-0" />
                    <span>Desbloqueie com o Plano Pro</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground font-semibold">
                    Visualização do editor (recurso informativo / desabilitado)
                  </span>
                </div>

                {/* Lista chave/valor (desabilitada conforme especificação) */}
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-12 gap-3 text-[11px] font-black uppercase text-muted-foreground px-1">
                    <div className="col-span-5">Chave do Parâmetro</div>
                    <div className="col-span-6">Valor Dinâmico</div>
                    <div className="col-span-1 text-center">Ações</div>
                  </div>

                  {settings.central_custom_link_params.map((param) => (
                    <div key={param.id} className="grid grid-cols-12 gap-3 items-center">
                      <div className="col-span-5">
                        <Input
                          type="text"
                          value={param.key}
                          disabled
                          placeholder="ex: subscriber_id"
                          className="h-10 rounded-xl text-xs font-medium bg-background/50 cursor-not-allowed"
                        />
                      </div>
                      <div className="col-span-6">
                        <Input
                          type="text"
                          value={param.value}
                          disabled
                          placeholder="ex: {{subscriber.id}}"
                          className="h-10 rounded-xl text-xs font-medium bg-background/50 cursor-not-allowed"
                        />
                      </div>
                      <div className="col-span-1 flex justify-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled
                          className="h-9 w-9 rounded-xl text-muted-foreground/60 cursor-not-allowed"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled
                    className="rounded-xl text-xs font-bold gap-1.5 opacity-60 cursor-not-allowed mt-2"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar parâmetro
                  </Button>
                </div>
              </div>
            </section>

            {/* ========================================================= */}
            {/* 7. MONETIZAÇÃO & REDE DE ANÚNCIOS (BRL pt-BR) */}
            {/* ========================================================= */}
            <section
              id="monetizacao-rede"
              ref={(el) => {
                sectionRefs.current['monetizacao-rede'] = el
              }}
              className="space-y-4 scroll-mt-24"
            >
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-violet-600" />
                  <h2 className="text-lg font-black tracking-tight text-foreground">
                    Monetização & Ganhos da Rede
                  </h2>
                </div>
                <Button
                  size="sm"
                  onClick={() => navigate('/comunidade/central/anuncios')}
                  className="rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-xs"
                >
                  Abrir Rede de Anúncios
                </Button>
              </div>

              <div className="rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-gradient-to-br from-violet-50/50 via-card to-pink-50/30 dark:from-violet-950/20 dark:to-pink-950/10 p-5 space-y-4 shadow-2xs">
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-foreground">
                    Projeção de Monetização da Rede em Reais (pt-BR)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Ganhos calculados com base no CPC qualificado em Reais (R$ 0,80 a R$ 2,50 por
                    clique) de parceiros integrados.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-white dark:bg-card border border-border/80 shadow-2xs space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                      CPC Base Médio
                    </span>
                    <div className="text-2xl font-black text-violet-700 dark:text-violet-300">
                      R$ 1,65
                    </div>
                    <span className="text-[11px] text-muted-foreground font-medium">
                      Faixa: R$ 0,80 a R$ 2,50
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-white dark:bg-card border border-border/80 shadow-2xs space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                      Projeção Mensal (1k inscritos)
                    </span>
                    <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                      R$ 237,60
                    </div>
                    <span className="text-[11px] text-muted-foreground font-medium">
                      4 disparos · CTR 8%
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-white dark:bg-card border border-border/80 shadow-2xs space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                      LTV Médio por Assinante
                    </span>
                    <div className="text-2xl font-black text-pink-600 dark:text-pink-400">
                      R$ 197,00
                    </div>
                    <span className="text-[11px] text-muted-foreground font-medium">
                      Conversão de cursos e comunidade
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>

      {/* Modal de Edição Avançada (Admin Master) */}
      {customization && (
        <EdicaoAvancadaCentralModal
          open={advancedEditOpen}
          onOpenChange={setAdvancedEditOpen}
          config={customization}
          onConfigSaved={(newCfg) => setCustomization(newCfg)}
        />
      )}
    </div>
  )
}

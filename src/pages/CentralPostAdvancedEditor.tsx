import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  ChevronDown,
  Eye,
  Search,
  Undo2,
  Redo2,
  MessageSquare,
  Link2,
  Save,
  ArrowUpDown,
  Sparkles,
  Zap,
  Check,
  ChevronRight,
  Maximize2,
  Smartphone,
  Monitor,
  Droplet,
  Layers,
  Square,
  Anchor,
  X,
  ExternalLink,
  RefreshCw,
  Plus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { AccessDenied } from '@/components/common/AccessDenied'
import {
  getCentralPostById,
  saveCentralPost,
  DEFAULT_POST_STYLES,
  type CentralPost,
  type CentralPostStyles,
} from '@/services/centralNewsletterService'
import { listCentralAdOffers, type CentralAdOffer } from '@/services/centralAdNetworkService'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export default function CentralPostAdvancedEditor() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const permissions = getUserPermissions(user)

  // Estados do Post
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [post, setPost] = useState<Partial<CentralPost>>({
    title: 'New post',
    subtitle: 'Adicionar legenda...',
    status: 'rascunho',
    words_count: 662,
    preview_text: '',
    canvas_bg_color: '#6B03ED',
    post_bg_color: '#F8EAFF',
    border_color: '#6B03ED',
    margin_px: 51,
    margin_mode: 'individual',
    padding_px: 30,
    padding_mode: 'all',
    border_radius_px: 10,
    border_width_px: 0,
    advanced_styles: DEFAULT_POST_STYLES,
  })

  // Alternância de modo de visualização do canvas: 'email' | 'web'
  const [previewMode, setPreviewMode] = useState<'email' | 'web'>('email')

  // Seções colapsáveis do painel de estilo à direita (Preencher, Espaçamento, Contorno)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    preencher: true,
    espacamento: true,
    contorno: true,
  })

  // Banner superior de anúncio dentro do canvas (fiel à captura 1: "Ganhe dinheiro com esta newsletter!")
  const [showAdBanner, setShowAdBanner] = useState(true)
  const [adOffers, setAdOffers] = useState<CentralAdOffer[]>([])

  // Modal / painel lateral colapsado ou aberto
  const [sidebarOpen, setSidebarOpen] = useState(true)

  // Carregar post existente ou novo
  useEffect(() => {
    let isMounted = true
    async function loadPost() {
      try {
        setLoading(true)
        if (id && id !== 'novo') {
          const loaded = await getCentralPostById(id)
          if (loaded && isMounted) {
            setPost(loaded)
          }
        }
        const offers = await listCentralAdOffers()
        if (isMounted) setAdOffers(offers)
      } catch (err) {
        console.error('Erro ao carregar post:', err)
        toast.error('Erro ao carregar post para edição.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    loadPost()
    return () => {
      isMounted = false
    }
  }, [id])

  if (!permissions.isAdminMaster) {
    return (
      <AccessDenied
        title="Acesso Restrito — Editor Avançado"
        description="Esta ferramenta de edição avançada é exclusiva para o Administrador Master."
        requiredRole="Admin Master"
        allowedRoles={['admin_master']}
        backUrl="/comunidade/central"
        backLabel="Voltar para a Central"
      />
    )
  }

  // Estilos em tempo real
  const currentStyles: CentralPostStyles = {
    canvasBg: post.canvas_bg_color || DEFAULT_POST_STYLES.canvasBg,
    postBg: post.post_bg_color || DEFAULT_POST_STYLES.postBg,
    borderColor: post.border_color || DEFAULT_POST_STYLES.borderColor,
    margin: post.margin_px ?? DEFAULT_POST_STYLES.margin,
    marginMode: post.margin_mode || DEFAULT_POST_STYLES.marginMode,
    padding: post.padding_px ?? DEFAULT_POST_STYLES.padding,
    paddingMode: post.padding_mode || DEFAULT_POST_STYLES.paddingMode,
    borderRadius: post.border_radius_px ?? DEFAULT_POST_STYLES.borderRadius,
    borderWidth: post.border_width_px ?? DEFAULT_POST_STYLES.borderWidth,
    fontFamily: post.advanced_styles?.fontFamily || 'Inter',
    textColor: post.advanced_styles?.textColor || '#1f1035',
  }

  // Manipuladores de estilo
  const updateStyle = (key: keyof CentralPostStyles, value: any) => {
    setPost((prev) => {
      const updatedStyles: CentralPostStyles = {
        ...currentStyles,
        [key]: value,
      }
      return {
        ...prev,
        canvas_bg_color: updatedStyles.canvasBg,
        post_bg_color: updatedStyles.postBg,
        border_color: updatedStyles.borderColor,
        margin_px: updatedStyles.margin,
        margin_mode: updatedStyles.marginMode,
        padding_px: updatedStyles.padding,
        padding_mode: updatedStyles.paddingMode,
        border_radius_px: updatedStyles.borderRadius,
        border_width_px: updatedStyles.borderWidth,
        advanced_styles: updatedStyles,
      }
    })
  }

  // Salvar no PocketBase
  const handleSave = async (statusOverride?: 'rascunho' | 'publicado') => {
    try {
      setSaving(true)
      const toSave = {
        ...post,
        id: post.id || (id !== 'novo' ? id : undefined),
        status: statusOverride || post.status || 'rascunho',
      }
      const saved = await saveCentralPost(toSave)
      setPost(saved)
      toast.success(
        statusOverride === 'publicado'
          ? 'Post publicado com sucesso!'
          : 'Alterações salvas com sucesso!',
      )
      if (id === 'novo' && saved.id) {
        navigate(`/comunidade/central/posts/${saved.id}/editor`, { replace: true })
      }
    } catch (err) {
      console.error('Erro ao salvar post:', err)
      toast.error('Erro ao salvar configurações do post no banco.')
    } finally {
      setSaving(false)
    }
  }

  const toggleSection = (s: string) => {
    setOpenSections((prev) => ({ ...prev, [s]: !prev[s] }))
  }

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'D'

  return (
    <div className="min-h-screen bg-[#fcfbfe] dark:bg-[#0c0916] text-foreground flex flex-col antialiased">
      {/* ========================================================= */}
      {/* BARRA SUPERIOR (Fiel à Captura 1) */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-40 h-14 border-b border-border/80 bg-background/95 backdrop-blur-md px-4 flex items-center justify-between gap-3 shadow-2xs">
        {/* Lado Esquerdo: Botão "← Saída" + Breadcrumb de Passos */}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/comunidade/central/posts')}
            className="h-8 rounded-xl text-xs font-bold gap-1 border-border/80 hover:bg-muted"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Saída</span>
          </Button>

          <div className="h-4 w-px bg-border hidden sm:block" />

          {/* Breadcrumb estilo beehiiv: Compor — Público — E-mail — Web — Análise */}
          <nav className="hidden lg:flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span className="text-foreground font-black">Compor</span>
            <span>—</span>
            <span className="hover:text-foreground cursor-pointer">Público</span>
            <span>—</span>
            <span className="hover:text-foreground cursor-pointer">E-mail</span>
            <span>—</span>
            <span className="hover:text-foreground cursor-pointer">Web</span>
            <span>—</span>
            <span className="hover:text-foreground cursor-pointer">Análise</span>
          </nav>
        </div>

        {/* Centro / Direita: Status, Palavras, Ícones, Pré-visualização, Próximo, Avatar */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Status Badge: Rascunho | Inicializado ● */}
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-muted/40 text-[11px] font-bold text-muted-foreground">
            <span className="text-foreground font-black capitalize">
              {post.status || 'Rascunho'}
            </span>
            <span>|</span>
            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              Inicializado{' '}
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </span>
          </div>

          {/* Contador de palavras: 662 palavras */}
          <div className="hidden sm:flex items-center gap-1 text-xs font-semibold text-muted-foreground px-2 py-1">
            <span className="font-mono text-[11px] font-bold">{post.words_count || 662}</span>
            <span>palavras</span>
          </div>

          {/* Barra de Ações Rápidas (Ícones estilo beehiiv: buscar, desfazer/refazer, comentário, link, salvar, ordenar) */}
          <div className="hidden xl:flex items-center gap-1 border-l border-r border-border px-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Buscar"
            >
              <Search className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Desfazer"
              onClick={() => toast.info('Desfazer última alteração')}
            >
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Refazer"
              onClick={() => toast.info('Refazer alteração')}
            >
              <Redo2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Comentários"
            >
              <MessageSquare className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Copiar link"
              onClick={() => {
                navigator.clipboard.writeText(window.location.href)
                toast.success('Link do editor copiado!')
              }}
            >
              <Link2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleSave()}
              disabled={saving}
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Salvar rascunho"
            >
              {saving ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Ordenar blocos"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Botão Próximo (escuro) */}
          <Button
            size="sm"
            onClick={() => handleSave('publicado')}
            disabled={saving}
            className="h-8 rounded-xl bg-[#0f0a1d] hover:bg-[#1f153d] text-white font-black text-xs px-3 shadow-sm"
          >
            {saving ? <RefreshCw className="h-3 w-3 animate-spin mr-1" /> : null}
            Próximo
          </Button>

          {/* Pré-visualização com Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 rounded-xl text-xs font-bold gap-1 border-border/80"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Pré-visualização</span>
                <ChevronDown className="h-3 w-3 opacity-60 ml-0.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-48 rounded-xl p-1.5 text-xs font-semibold"
            >
              <DropdownMenuItem onClick={() => setPreviewMode('email')} className="cursor-pointer">
                Visualização E-mail
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setPreviewMode('web')} className="cursor-pointer">
                Visualização Web
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => window.open(`/comunidade/post/${post.slug || 'preview'}`, '_blank')}
                className="cursor-pointer text-violet-600 font-bold"
              >
                Abrir em Nova Aba
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Avatar do Autor */}
          <div className="h-7 w-7 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-black text-xs flex items-center justify-center border border-emerald-500/30">
            {userInitial}I
          </div>

          {/* Alternar visibilidade do painel de estilo */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground lg:hidden"
            title="Estilo"
          >
            <Layers className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* ========================================================= */}
      {/* CORPO DO EDITOR: CANVAS CENTRAL (ROXO) + PAINEL DE ESTILO */}
      {/* ========================================================= */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* CANVAS ROXO (Cor de fundo configurável ao vivo) */}
        <main
          className="flex-1 overflow-y-auto p-4 sm:p-8 flex flex-col items-center justify-start transition-colors duration-200 relative min-h-[calc(100vh-56px)]"
          style={{ backgroundColor: currentStyles.canvasBg }}
        >
          {/* Banner de Anúncio Flutuante Dentro do Canvas (Fiel à Captura 1) */}
          {showAdBanner && (
            <div className="w-full max-w-[680px] rounded-2xl bg-white dark:bg-card border border-border shadow-xl p-4 sm:p-5 mb-6 space-y-3 relative animate-in fade-in zoom-in-95">
              <button
                type="button"
                onClick={() => setShowAdBanner(false)}
                className="absolute top-3 right-3 p-1 rounded-md text-muted-foreground hover:bg-muted"
                title="Fechar banner"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="space-y-0.5 pr-6">
                <h4 className="text-sm font-black text-foreground">
                  Ganhe dinheiro com esta newsletter!
                </h4>
                <p className="text-xs text-muted-foreground">
                  Faça upgrade para o plano Lite para resgatá-los e começar a ganhar.
                </p>
              </div>

              {/* Logos de Parceiros (Particle, Kalshi, Front + 12 mais) */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="px-3 py-1.5 rounded-lg border border-border bg-muted/30 font-black text-xs tracking-wider">
                  PARTICLE
                </div>
                <div className="px-3 py-1.5 rounded-lg border border-border bg-muted/30 font-black text-xs text-emerald-600 tracking-wider">
                  Kalshi
                </div>
                <div className="px-3 py-1.5 rounded-lg border border-border bg-muted/30 font-black text-xs text-indigo-600 tracking-wider">
                  Front
                </div>
                <span className="text-xs font-bold text-muted-foreground">+ 12 mais</span>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/comunidade/central/anuncios')}
                  className="w-full py-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 font-extrabold text-xs flex items-center justify-center gap-1.5 hover:bg-violet-100 transition"
                >
                  <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                  <span>Veja as ofertas disponíveis</span>
                </button>
              </div>
            </div>
          )}

          {/* CARTÃO DO POST — O NÚCLEO DO EDITOR AO VIVO (Captura 1) */}
          <div
            className={cn(
              'w-full transition-all duration-150 relative shadow-2xl',
              previewMode === 'email' ? 'max-w-[640px]' : 'max-w-[800px]',
            )}
            style={{
              backgroundColor: currentStyles.postBg,
              borderColor: currentStyles.borderColor,
              borderWidth: `${currentStyles.borderWidth}px`,
              borderStyle: currentStyles.borderWidth > 0 ? 'solid' : 'none',
              borderRadius: `${currentStyles.borderRadius}px`,
              padding: `${currentStyles.padding}px`,
              marginTop: `${currentStyles.margin}px`,
              marginBottom: `${currentStyles.margin}px`,
              color: currentStyles.textColor,
              fontFamily: currentStyles.fontFamily,
            }}
          >
            {/* Âncoras Roxas Laterais (Alças de seleção fiéis à captura 1) */}
            <div className="absolute -left-3 top-1/3 -translate-y-1/2 h-7 w-7 rounded-lg bg-violet-700 text-white flex items-center justify-center shadow-md cursor-grab active:cursor-grabbing">
              <Anchor className="h-3.5 w-3.5" />
            </div>
            <div className="absolute -left-3 top-2/3 -translate-y-1/2 h-7 w-7 rounded-lg bg-violet-700 text-white flex items-center justify-center shadow-md cursor-grab active:cursor-grabbing">
              <Anchor className="h-3.5 w-3.5" />
            </div>

            {/* Conteúdo do Post Editável */}
            <div className="space-y-4">
              {/* Título do Post (Editável) */}
              <input
                type="text"
                value={post.title || ''}
                onChange={(e) => setPost({ ...post, title: e.target.value })}
                placeholder="New post"
                className="w-full text-3xl sm:text-4xl font-black tracking-tight bg-transparent border-0 p-0 focus:outline-none focus:ring-0 text-inherit placeholder:opacity-50"
              />

              {/* Legenda (Editável estilo rosa/roxo da captura 1) */}
              <input
                type="text"
                value={post.subtitle || ''}
                onChange={(e) => setPost({ ...post, subtitle: e.target.value })}
                placeholder="Adicionar legenda..."
                className="w-full text-base sm:text-lg font-bold text-pink-600 dark:text-pink-400 bg-transparent border-0 p-0 focus:outline-none focus:ring-0 placeholder:text-pink-400/60"
              />

              {/* Link: Leia Online */}
              <div>
                <a
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className="text-xs font-bold text-violet-700 dark:text-violet-300 underline hover:opacity-80"
                >
                  Leia Online
                </a>
              </div>

              {/* Bloco de Conteúdo Fiel à Captura 1 */}
              <div className="space-y-4 pt-3 border-t border-black/10 dark:border-white/10">
                {/* Título com Emoji: PÍLULAS INSPIRE-ME AÇÃO! */}
                <h3 className="text-lg sm:text-xl font-black text-pink-600 dark:text-pink-400 tracking-tight flex items-center gap-2">
                  <span>🧠</span>
                  <span>PÍLULAS INSPIRE-ME AÇÃO!</span>
                </h3>

                <p className="text-sm font-semibold text-violet-900 dark:text-violet-200 leading-relaxed">
                  Você tem dois minutos? Comece suas manhãs com uma DOSE de inspiração carregada de
                  energia nuclear que vai acender o seu dia.
                </p>

                {/* Linha com Destaques e Emojis da Captura 1 */}
                <div className="flex flex-wrap items-center gap-2 text-xs font-black text-foreground">
                  <span className="italic underline">Diga “oi”👋</span>
                  <span>|</span>
                  <span className="underline">Comunidade 👥</span>
                  <span>|</span>
                  <span className="underline">Seja Premium 📶</span>
                  <span>|</span>
                  <span className="underline">Afiliado 💸</span>
                </div>

                {/* Bloco Centralizado: PARE E FLUA! */}
                <div className="text-center py-2 space-y-1">
                  <span className="text-xs font-black uppercase tracking-wider text-pink-600 dark:text-pink-400 block">
                    PARE E FLUA!
                  </span>
                  <h4 className="text-base sm:text-lg font-black text-foreground tracking-tight">
                    Extraia da SUA sabedoria interior.
                  </h4>
                </div>

                {/* Box de Citação / Destaque com Borda Roxa fina */}
                <div className="rounded-xl border border-violet-400/60 dark:border-violet-600/60 p-4 bg-white/40 dark:bg-black/20 text-xs sm:text-sm italic font-medium leading-relaxed text-foreground">
                  "Quanto mais você expande os horizontes da sua imaginação, mais descobre que a
                  verdadeira abundância sempre esteve ao seu alcance."
                </div>

                {/* Área de Texto Livre para Redigir o Restante do Post */}
                <div className="pt-2">
                  <Textarea
                    rows={4}
                    value={post.content_text || ''}
                    onChange={(e) => {
                      const text = e.target.value
                      const words = text.trim() ? text.trim().split(/\s+/).length : 0
                      setPost({
                        ...post,
                        content_text: text,
                        words_count: words + 600, // soma do template
                      })
                    }}
                    placeholder="Continue digitando o corpo do seu post aqui... O estilo avançado à direita se aplica em tempo real em todo o cartão."
                    className="rounded-xl bg-white/60 dark:bg-black/30 border border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium resize-y"
                  />
                </div>
              </div>
            </div>

            {/* Toggle Flutuante Inferior: "Postagem por e-mail | Postagem na web" (Captura 1) */}
            <div className="mt-8 flex justify-center">
              <div className="inline-flex items-center p-1 rounded-xl bg-white/90 dark:bg-card/90 backdrop-blur-md border border-border shadow-md text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewMode('email')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg transition-all',
                    previewMode === 'email'
                      ? 'bg-muted text-foreground font-black shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Postagem por e-mail
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('web')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg transition-all',
                    previewMode === 'web'
                      ? 'bg-muted text-foreground font-black shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Postagem na web
                </button>
              </div>
            </div>
          </div>
        </main>

        {/* ========================================================= */}
        {/* PAINEL DIREITO DE ESTILO AVANÇADO (Fiel à Captura 1) */}
        {/* ========================================================= */}
        <aside
          className={cn(
            'w-80 shrink-0 border-l border-border/80 bg-background/95 backdrop-blur-md flex flex-col justify-between transition-all z-20',
            sidebarOpen ? 'block' : 'hidden lg:block',
          )}
          style={{ height: 'calc(100vh - 56px)' }}
        >
          {/* Topo do Painel: "Estilo > Post" + Botão de Layout */}
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-black tracking-tight text-foreground">
              <span className="text-muted-foreground">Estilo</span>
              <span className="text-muted-foreground">&gt;</span>
              <span className="text-violet-600 dark:text-violet-400">Post</span>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleSave()}
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
              title="Salvar Estilo"
            >
              <Save className="h-4 w-4" />
            </Button>
          </div>

          {/* Lista de Grupos Colapsáveis */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
            {/* --------------------------------------------------------- */}
            {/* GRUPO 1: PREENCHER (Tela, Publicar, Fronteira postal) */}
            {/* --------------------------------------------------------- */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => toggleSection('preencher')}
                className="w-full flex items-center justify-between font-black text-xs text-foreground uppercase tracking-wider py-1"
              >
                <div className="flex items-center gap-2">
                  <Droplet className="h-3.5 w-3.5 text-violet-600" />
                  <span>Preencher</span>
                </div>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform text-muted-foreground',
                    openSections.preencher ? 'rotate-180' : '',
                  )}
                />
              </button>

              {openSections.preencher && (
                <div className="space-y-3 pt-1">
                  {/* Cor da Tela (Canvas #6B03ED) */}
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-muted-foreground">Tela</span>
                    <div className="flex items-center gap-2">
                      <div className="relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-card shadow-2xs">
                        <input
                          type="color"
                          value={currentStyles.canvasBg}
                          onChange={(e) => updateStyle('canvasBg', e.target.value)}
                          className="h-4 w-4 rounded cursor-pointer border-0 p-0 bg-transparent"
                        />
                        <span className="font-mono text-[11px] font-black uppercase">
                          {currentStyles.canvasBg}
                        </span>
                        <ChevronRight className="h-3 w-3 text-muted-foreground opacity-60" />
                      </div>
                    </div>
                  </div>

                  {/* Cor do Post / Publicar (#F8EAFF) */}
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-muted-foreground">Publicar</span>
                    <div className="flex items-center gap-2">
                      <div className="relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-card shadow-2xs">
                        <input
                          type="color"
                          value={currentStyles.postBg}
                          onChange={(e) => updateStyle('postBg', e.target.value)}
                          className="h-4 w-4 rounded cursor-pointer border-0 p-0 bg-transparent"
                        />
                        <span className="font-mono text-[11px] font-black uppercase">
                          {currentStyles.postBg}
                        </span>
                        <ChevronRight className="h-3 w-3 text-muted-foreground opacity-60" />
                      </div>
                    </div>
                  </div>

                  {/* Cor da Fronteira Postal (#6B03ED) */}
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-muted-foreground">Fronteira postal</span>
                    <div className="flex items-center gap-2">
                      <div className="relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-card shadow-2xs">
                        <input
                          type="color"
                          value={currentStyles.borderColor}
                          onChange={(e) => updateStyle('borderColor', e.target.value)}
                          className="h-4 w-4 rounded cursor-pointer border-0 p-0 bg-transparent"
                        />
                        <span className="font-mono text-[11px] font-black uppercase">
                          {currentStyles.borderColor}
                        </span>
                        <ChevronRight className="h-3 w-3 text-muted-foreground opacity-60" />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="h-px bg-border/80" />

            {/* --------------------------------------------------------- */}
            {/* GRUPO 2: ESPAÇAMENTO (Margem, Acolchoamento 30) */}
            {/* --------------------------------------------------------- */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => toggleSection('espacamento')}
                className="w-full flex items-center justify-between font-black text-xs text-foreground uppercase tracking-wider py-1"
              >
                <div className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-violet-600" />
                  <span>Espaçamento</span>
                </div>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform text-muted-foreground',
                    openSections.espacamento ? 'rotate-180' : '',
                  )}
                />
              </button>

              {openSections.espacamento && (
                <div className="space-y-4 pt-1">
                  {/* Margem: input + px + botões aplicar 4 lados/individual */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-muted-foreground">Margem</span>
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center border border-border rounded-lg bg-card px-2 py-0.5 shadow-2xs">
                          <input
                            type="number"
                            min={0}
                            max={120}
                            value={currentStyles.margin}
                            onChange={(e) =>
                              updateStyle('margin', Math.max(0, parseInt(e.target.value) || 0))
                            }
                            className="w-10 text-center font-bold text-xs bg-transparent border-0 p-0 focus:outline-none"
                          />
                          <span className="text-[10px] text-muted-foreground font-mono">px</span>
                        </div>

                        {/* Botões de aplicar aos 4 lados / individual */}
                        <button
                          type="button"
                          onClick={() => updateStyle('marginMode', 'all')}
                          className={cn(
                            'p-1.5 rounded-lg border text-muted-foreground transition',
                            currentStyles.marginMode === 'all'
                              ? 'bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300'
                              : 'bg-card border-border hover:bg-muted',
                          )}
                          title="Aplicar aos 4 lados"
                        >
                          <Square className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStyle('marginMode', 'individual')}
                          className={cn(
                            'p-1.5 rounded-lg border text-muted-foreground transition',
                            currentStyles.marginMode === 'individual'
                              ? 'bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300'
                              : 'bg-card border-border hover:bg-muted',
                          )}
                          title="Lados individuais"
                        >
                          <Maximize2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Acolchoamento (Padding): controles ⊤/⊥ e valor 30 */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-muted-foreground">Acolchoamento</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateStyle('paddingMode', 'all')}
                          className={cn(
                            'p-1.5 rounded-lg border text-muted-foreground transition',
                            currentStyles.paddingMode === 'all'
                              ? 'bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300'
                              : 'bg-card border-border hover:bg-muted',
                          )}
                        >
                          <Square className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStyle('paddingMode', 'vertical')}
                          className={cn(
                            'p-1.5 rounded-lg border text-muted-foreground transition',
                            currentStyles.paddingMode === 'vertical'
                              ? 'bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-950/60 dark:text-violet-300'
                              : 'bg-card border-border hover:bg-muted',
                          )}
                        >
                          <Maximize2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {/* Controles de direção superior/inferior */}
                    <div className="flex items-center justify-between border border-border rounded-xl bg-card p-1.5">
                      <div className="flex items-center gap-1 text-[11px] font-mono text-muted-foreground px-2">
                        <span>⊤</span>
                        <span>/</span>
                        <span>⊥</span>
                      </div>
                      <div className="flex items-center gap-1 pr-1">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={currentStyles.padding}
                          onChange={(e) =>
                            updateStyle('padding', Math.max(0, parseInt(e.target.value) || 0))
                          }
                          className="w-12 text-center font-black text-xs bg-muted/40 rounded-lg py-1 border-0 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="h-px bg-border/80" />

            {/* --------------------------------------------------------- */}
            {/* GRUPO 3: CONTORNO (Raio do Canto 10px, Largura da borda 0px) */}
            {/* --------------------------------------------------------- */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => toggleSection('contorno')}
                className="w-full flex items-center justify-between font-black text-xs text-foreground uppercase tracking-wider py-1"
              >
                <div className="flex items-center gap-2">
                  <Square className="h-3.5 w-3.5 text-violet-600" />
                  <span>Contorno</span>
                </div>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform text-muted-foreground',
                    openSections.contorno ? 'rotate-180' : '',
                  )}
                />
              </button>

              {openSections.contorno && (
                <div className="space-y-4 pt-1">
                  {/* Raio do canto: input (10) + slider */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-muted-foreground">raio do canto</span>
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center border border-border rounded-lg bg-card px-2 py-0.5 shadow-2xs">
                          <input
                            type="number"
                            min={0}
                            max={60}
                            value={currentStyles.borderRadius}
                            onChange={(e) =>
                              updateStyle(
                                'borderRadius',
                                Math.max(0, parseInt(e.target.value) || 0),
                              )
                            }
                            className="w-10 text-center font-bold text-xs bg-transparent border-0 p-0 focus:outline-none"
                          />
                          <span className="text-[10px] text-muted-foreground font-mono">px</span>
                        </div>
                        <button
                          type="button"
                          className="p-1.5 rounded-lg border border-border bg-card text-muted-foreground hover:bg-muted"
                        >
                          <Square className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    {/* Slider */}
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={currentStyles.borderRadius}
                      onChange={(e) => updateStyle('borderRadius', parseInt(e.target.value) || 0)}
                      className="w-full accent-violet-600"
                    />
                  </div>

                  {/* Largura da borda: input (0) + slider */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-muted-foreground">Largura da borda</span>
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center border border-border rounded-lg bg-card px-2 py-0.5 shadow-2xs">
                          <input
                            type="number"
                            min={0}
                            max={20}
                            value={currentStyles.borderWidth}
                            onChange={(e) =>
                              updateStyle('borderWidth', Math.max(0, parseInt(e.target.value) || 0))
                            }
                            className="w-10 text-center font-bold text-xs bg-transparent border-0 p-0 focus:outline-none"
                          />
                          <span className="text-[10px] text-muted-foreground font-mono">px</span>
                        </div>
                        <button
                          type="button"
                          className="p-1.5 rounded-lg border border-border bg-card text-muted-foreground hover:bg-muted"
                        >
                          <Square className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    {/* Slider */}
                    <input
                      type="range"
                      min={0}
                      max={12}
                      value={currentStyles.borderWidth}
                      onChange={(e) => updateStyle('borderWidth', parseInt(e.target.value) || 0)}
                      className="w-full accent-violet-600"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Rodapé do Painel de Estilo: Botão Salvar e Status */}
          <div className="p-4 border-t border-border bg-muted/20 space-y-2">
            <Button
              onClick={() => handleSave()}
              disabled={saving}
              className="w-full rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-md shadow-violet-500/20"
            >
              {saving ? (
                <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5 mr-1.5" />
              )}
              Salvar Estilo do Post
            </Button>
            <div className="text-[11px] text-center text-muted-foreground font-medium">
              Aplicações ao vivo persistem por post
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
